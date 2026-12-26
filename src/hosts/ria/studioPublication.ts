import type {ConfigurationIdentity} from '../../configRuntime/formalConfiguration';
import type {ConfigurationDifference} from '../../configStudio/ConfigurationDifferences';
import type {ConfigValidationReport} from '../../configStudio/types';
import {isOfflineMode} from '../../offline/mode';
import {detachedWorkspace} from '../../configStudio/workspaceStorage';

// RIA status can advance deployment. Call only on explicit resume; never observe or retry it.
export const effects={prepare:'write',preflight:'write',confirm:'write',status:'resume'} as const;
export type ServerResult = { jobId?:string; state?:string; revision?:number; configSha256?:string; report?:ConfigValidationReport; identity?:ConfigurationIdentity; upload?:{url:string;headers?:Record<string,string>}; receipt?:string; error?:string; code?:string; message?:string; diagnosticId?:string; actor?:string; summary?:string[];differences?:ConfigurationDifference; manifestSha256?:string; archiveSha256?:string };
export async function command(operation: 'prepare'|'confirm'|'preflight'|'status', body: Record<string, unknown> = {}): Promise<ServerResult> {
  if(detachedWorkspace||isOfflineMode())throw Error('远端基线未核对，当前仅支持本地操作。');
  const response = await fetch('/api/config-publication', { method:'POST', credentials:'same-origin', headers:{'content-type':'application/json'}, body:JSON.stringify({operation,...body}) });
  const result = await response.json() as ServerResult;
  if (!response.ok || result.error&&!result.jobId) {
    const message=result.message ?? result.error ?? `发布请求失败（${response.status}）。`;
    const code=result.code??result.error;
    throw Error((code&&code!==message?code+': ':'')+message+(result.diagnosticId?` 诊断编号：${result.diagnosticId}`:''));
  }
  return result;
}
