import { diagnostic, pointer, type OperationScope, type Result } from './diagnostics';
import { selectWorld, type WorldIdentity, type WorldIntent, type WorldSelector } from './world';

export const CONTEXT_API_VERSION = '1.0.0';
export interface ProjectInput {
  projectId: string;
  environmentId: string;
  locale: string;
  hostApiVersion: string;
  selection: readonly string[];
}
export interface ContextBindings {
  clock: {now(): number};
  worlds?: readonly WorldIdentity[];
  dimensions?: Readonly<Record<string, string>>;
  /** Supplied by the host after checking the selected implementations. No discovery or I/O. */
  supportedOperations?: readonly string[];
}
export type WorldRef = {projectId: string; worldId: string; prefix: string; numericCode: number};
export type Support = {operation: string; status: 'available' | 'unavailable'; reasons: string[]};
export type ContextHandle = {
  readonly instanceId: string;
  readonly projectId: string;
  readonly environmentId: string;
  readonly locale: string;
  readonly generation: number;
  readonly disposed: boolean;
  now(): number;
  resolveWorld(selector: WorldSelector | undefined, intent: WorldIntent): Result<WorldRef>;
  describeCapabilities(intent?: string): Result<Support[]>;
  /** Lifetime of an in-memory request. A release never rolls back a remote write. */
  begin(cancel: () => void): RequestLease;
  onDispose(release: () => void): () => void;
  resources(): {subscriptions: number; requests: number};
  dispose(): void;
};
export interface RequestLease {
  readonly active: boolean;
  cancel(): void;
  finish(deliver: () => void): boolean;
}

// Only an allocator, scoped to this loaded module. Never a world registry or persistence key.
let sequence = 0;
export function createContext(input: ProjectInput, bindings: ContextBindings,
  selection: readonly string[] = input.selection): Result<ContextHandle> {
  return createGeneration(input, bindings, selection, 'context-' + ++sequence, 0);
}

/** One host owns this function. No global map of projects, services or bindings. */
export function createProjectLifetime() {
  let identity: {instanceId:string; projectId:string; environmentId:string; generation:number} | undefined;
  return (input: ProjectInput, bindings: ContextBindings) => {
    const previous = identity;
    const result = previous && previous.projectId === input.projectId && previous.environmentId === input.environmentId
      ? createGeneration(input, bindings, input.selection, previous.instanceId, previous.generation + 1)
      : createContext(input, bindings);
    if (result.status === 'ok') {
      const {instanceId,projectId,environmentId,generation} = result.value;
      identity = {instanceId,projectId,environmentId,generation};
    }
    return result;
  };
}

function createGeneration(input: ProjectInput, bindings: ContextBindings, selection: readonly string[],
  instanceId: string, generation: number): Result<ContextHandle> {
  const {projectId, environmentId, locale} = input;
  let request = 0;
  const receipt = (operation: string, worldId?: string) => {
    const scope: OperationScope = {module: 'context', operation, contextRef: instanceId};
    if (worldId !== undefined) scope.worldId = worldId;
    return {format: 'operation.result/1' as const, requestId: instanceId + '/' + generation + '/' + ++request,
      scope, diagnostics: [], allowedOperations: []};
  };
  const failure = (operation: string, code: string, path: string): Result<never> => ({
    ...receipt(operation), status: 'unavailable', diagnostics: [diagnostic(code, path, 'rebind')],
  });
  if (input.hostApiVersion !== CONTEXT_API_VERSION) return failure('createContext','API_INCOMPATIBLE','/hostApiVersion');
  if (![projectId,environmentId,locale].every(v => typeof v === 'string' && v.length > 0) ||
      !Array.isArray(input.selection) || !Array.isArray(selection) || typeof bindings.clock?.now !== 'function') {
    return failure('createContext','CONTEXT_INVALID','');
  }
  const worlds = (bindings.worlds ?? []).map(({id,prefix,numericCode,label,enabled,default: primary}) =>
    ({id,prefix,numericCode,label:{...label},enabled,default:primary}));
  for (const [i, w] of worlds.entries()) {
    if (typeof w.id !== 'string' || !w.id || typeof w.prefix !== 'string' || !w.prefix ||
        typeof w.enabled !== 'boolean' || !Number.isSafeInteger(w.numericCode)) {
      return failure('createContext','WORLD_INVALID',pointer('worlds',i));
    }
  }
  const dimensions = new Map(Object.entries(bindings.dimensions ?? {}));
  const selected = new Set(selection.filter(operation => input.selection.includes(operation)));
  const supported = new Set(bindings.supportedOperations ?? []);
  const now = bindings.clock.now.bind(bindings.clock);
  const listeners = new Set<() => void>();
  const requests = new Set<() => void>();
  let disposed = false;
  let closing = false;
  function assertLive() {
    if (closing || disposed) throw Error('CONTEXT_DISPOSED');
  }
  const handle: ContextHandle = {
    instanceId, projectId, environmentId, locale, generation,
    get disposed() { return disposed; },
    now() {
      assertLive();
      const t = now();
      if (!Number.isSafeInteger(t) || Math.abs(t) > 8640000000000000) throw Error('CLOCK_INVALID');
      return t;
    },
    resolveWorld(selector, intent) {
      if (closing || disposed) return failure('resolveWorld','CONTEXT_DISPOSED','');
      const found = selectWorld(worlds, dimensions, selector, intent);
      if ('error' in found) {
        if (found.error === 'WORLD_REQUIRED') return {...receipt('resolveWorld'),status:'missing',
          missing:['worldId'],diagnostics:[diagnostic(found.error,'/selector','supply')]};
        return failure('resolveWorld', found.error, '/selector');
      }
      const {id, prefix, numericCode} = found.world;
      return {...receipt('resolveWorld', id), status: 'ok', value: {projectId, worldId:id, prefix, numericCode}};
    },
    describeCapabilities(intent) {
      if (closing || disposed) return failure('describeCapabilities','CONTEXT_DISPOSED','');
      const value = (intent === undefined ? [...selected] : [intent]).map((operation): Support => {
        const reason = !selected.has(operation) ? 'NOT_SELECTED' : !supported.has(operation) ? 'DEPENDENCY_MISSING' : undefined;
        return {operation, status: reason ? 'unavailable' : 'available', reasons: reason ? [reason] : []};
      });
      return {...receipt('describeCapabilities'), status:'ok', value,
        allowedOperations: value.filter(s => s.status === 'available').map(s => s.operation)};
    },
    begin(cancel) {
      assertLive();
      const stop = () => { if (requests.delete(stop)) cancel(); };
      requests.add(stop);
      return {
        get active() { return !closing && !disposed && requests.has(stop); },
        cancel: stop,
        finish(deliver) {
          if (closing || disposed || !requests.delete(stop)) return false;
          deliver();
          return true;
        },
      };
    },
    onDispose(release) {
      assertLive();
      const stop = () => { if (listeners.delete(stop)) release(); };
      listeners.add(stop);
      return stop;
    },
    resources: () => ({subscriptions:listeners.size, requests:requests.size}),
    dispose() {
      if (closing || disposed) return;
      closing = true;
      let failed = false;
      for (const stop of [...listeners, ...requests]) {
        try { stop(); } catch { failed = true; }
      }
      dimensions.clear();
      worlds.length = 0;
      selected.clear();
      supported.clear();
      disposed = true;
      if (failed) throw Error('CONTEXT_RELEASE_FAILED');
    },
  };
  return {...receipt('createContext'),status:'ok',value:Object.freeze(handle),
    allowedOperations:['resolveWorld','describeCapabilities','dispose']};
}
