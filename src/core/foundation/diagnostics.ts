/** Diagnostics are data. Translation, retry and the RIA transport belong to the host. */
export interface Diagnostic {
  code: string;
  severity: 'error' | 'warning' | 'info';
  path: string;
  recoverability: 'supply' | 'rebind' | 'retryRead' | 'review' | 'none' | 'observe';
  objectId?: string;
  source?: string;
  expected?: unknown;
  actual?: unknown;
  dependencyChain?: string[];
  messageKey?: string;
  params?: Record<string, string | number | boolean>;
}
export interface OperationScope {
  module: string;
  operation: string;
  contextRef: string;
  worldId?: string;
  viewRef?: string;
}
interface Receipt {
  format: 'operation.result/1';
  requestId: string;
  scope: OperationScope;
  diagnostics: Diagnostic[];
  allowedOperations: string[];
}
export type Result<T> = Receipt & (
  | {status: 'ok' | 'limited'; value: T}
  | {status: 'missing'; missing: string[]}
  | {status: 'unavailable' | 'cancelled'}
  | {status: 'pending'; operationRef: string}
);
export function pointer(...parts: (string | number)[]): string {
  return parts.map(p => '/' + String(p).replace(/~/g, '~0').replace(/\//g, '~1')).join('');
}
export function diagnostic(code: string, path: string, recoverability: Diagnostic['recoverability']): Diagnostic {
  return {code, path, recoverability, severity: 'error'};
}
