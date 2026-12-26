import { createProjectLifetime, CONTEXT_API_VERSION, type ContextHandle } from '../foundation/context';
import {validateApplication} from './applicationValidation';
import {resolveApplicationSettings} from './applicationResources';
import type {ApplicationSettings, ResolvedApplicationWorld} from './applicationTypes';

type Guard = (next: ApplicationSettings) => Promise<boolean>;
interface Host {
  projectId: string;
  environmentId: string;
  defaults: () => ApplicationSettings;
  clock: {now(): number};
  onChange?: (generation: number) => void;
}

/** Web adapter. Instances share no settings, subscriptions, guards or request handles. */
export function createApplicationRuntime(host: Host, initial?: ApplicationSettings) {
  const createContext = createProjectLifetime();
  const listeners = new Set<() => void>();
  const guards = new Set<Guard>();
  function bind(projectId: string, value: ApplicationSettings) {
    const definition = structuredClone(value);
    const settings = resolveApplicationSettings(definition);
    const operations = ['context.resolveWorld', 'context.describeCapabilities'];
    const result = createContext({
      projectId, environmentId: host.environmentId, locale: settings.preferences.language,
      hostApiVersion: CONTEXT_API_VERSION, selection: operations,
    }, {clock: host.clock, worlds: settings.worlds, supportedOperations: operations});
    if (result.status !== 'ok') throw Error(result.diagnostics[0].code);
    return {context: result.value, definition, settings};
  }
  let current = bind(host.projectId, initial ?? host.defaults());
  let generation = 0;
  let closed = false;
  function active() {
    if (closed) throw Error('CONTEXT_DISPOSED');
    return current;
  }
  function subscribe<T>(items: Set<T>, value: T) {
    active();
    items.add(value);
    return () => { items.delete(value); };
  }
  function applicationWorld(id: string): ResolvedApplicationWorld {
    const {worlds} = active().settings;
    const world = worlds.find(w => w.id === id) ?? worlds.find(w => w.enabled && w.default) ?? worlds.find(w => w.enabled);
    if (!world) throw Error('没有已启用世界。');
    return world;
  }
  async function checkApplicationTransition(next: ApplicationSettings): Promise<void> {
    const before = active();
    if (JSON.stringify(next) === JSON.stringify(before.definition)) return;
    for (const guard of guards) {
      if (!await guard(next)) throw Error('总体规则应用已取消，当前工作区草稿保持原状。');
      if (before !== active()) throw Error('STALE_GENERATION');
    }
  }
  function stageApplicationSettings(next?: ApplicationSettings, projectId = host.projectId) {
    const value = next ?? host.defaults();
    const before = active();
    const issues = validateApplication(value);
    if (issues.length) throw Error(issues.map(issue => issue.message).join('；'));
    if (before.context.projectId === projectId && JSON.stringify(value) === JSON.stringify(before.definition))
      return () => { if (before !== active()) throw Error('STALE_GENERATION'); };
    const candidate = structuredClone(value);
    resolveApplicationSettings(candidate);
    return (deferred?:Array<()=>void>) => {
      if(before!==active())throw Error('STALE_GENERATION');
      current = bind(projectId,candidate);
      const revision = ++generation;
      if(deferred){
        deferred.push(()=>before.context.dispose());
        for(const listener of listeners)deferred.push(()=>{if(!closed&&revision===generation)listener();});
        deferred.push(()=>{if(!closed&&revision===generation)host.onChange?.(revision);});
        return;
      }
      // Install the valid candidate before releasing the previous generation. A faulty
      // host teardown must not prevent the active page from receiving its change.
      let teardownError: unknown;
      try { before.context.dispose(); } catch (error) { teardownError = error; }
      for (const listener of listeners) {
        if (closed || revision !== generation) return;
        listener();
      }
      if (!closed && revision === generation) host.onChange?.(revision);
      if (teardownError) throw teardownError;
    };
  }
  function applyApplicationSettings(next?: ApplicationSettings,projectId=host.projectId){
    stageApplicationSettings(next,projectId)();
  }
  return {
    getContext: (): ContextHandle => active().context,
    getApplicationSettings: () => active().settings,
    getApplicationDefinition: () => active().definition,
    getApplicationGeneration: () => generation,
    subscribeApplication: (listener: () => void) => subscribe(listeners, listener),
    registerApplicationGuard: (guard: Guard) => subscribe(guards, guard),
    checkApplicationTransition, applyApplicationSettings, stageApplicationSettings, applicationWorld,
    resources: () => ({listeners: listeners.size, guards: guards.size, ...current.context.resources()}),
    dispose() {
      if (closed) return;
      closed = true;
      listeners.clear();
      guards.clear();
      current.context.dispose();
    },
  };
}
