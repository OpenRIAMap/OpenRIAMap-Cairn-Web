import {text,serviceMessage} from '../i18n/web';

type Stage='auth'|'review'|'sync'|'gallery'|'upload'|'identity'|'config'|'lock'|'progress';
export type Diagnostic={id:string;stage:Stage;phase:string;status?:number;elapsedMs:number;at:string;server:boolean;write:boolean;cause?:string;upstream?:number;attempt?:number;providerStage?:string;providerStatus?:number;providerCategory?:string;code?:string;providerCode?:string;proxyMs?:number;headersMs?:number;bodyMs?:number};
const history:Diagnostic[]=[];
const attempts=new WeakMap<Response,{at:number;id:string}>();
const domainMessages=new Map([
  ['data-sync-admission-paused','sync.paused'],['data-sync-not-enabled','sync.disabled'],
  ['data-sync-queue-capacity','sync.capacity'],['data-sync-task-not-found','sync.noTask'],
  ['data-sync-target-superseded','sync.superseded'],['data-sync-baseline-unverified','sync.unproven'],
  ['data-sync-takeover-stale','sync.changed'],['data-sync-request-conflict','sync.changed'],
  ['data-sync-retry-unavailable','sync.noRetry'],['review-upload-verification-failed','upload.failed'],
  ['review-upload-reconciliation-pending','upload.pending']
]);
const readOnly=new Set(['list','detail','status','status-board','report','identity','release-feed','release-gate','release-lookup','release-progress',
  'release-detail','revision-upload-progress','public-release-feed','public-release-detail']);
export const isReviewWrite=(operation:unknown)=>!readOnly.has(String(operation));
const id=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36);
export const currentDiagnostics=()=>history.map(row=>({...row}));
export function diagnosticError(stage:Stage,response?:Response,body?:unknown,write=false,phase='http',attempt?:{at:number;id:string}){
  const value=(body??{}) as {diagnosticId?:string;error?:string;network?:{attempt?:number;providerStage?:string;providerCategory?:string;code?:string;providerCode?:string;providerStatus?:number;stage?:string;category?:string;upstreamStatus?:number;elapsedMs?:number;headersMs?:number;bodyMs?:number}};
  const match=response&&attempts.get(response);
  const start=match??attempt;
  const server=typeof value.diagnosticId==='string'&&/^[a-f0-9-]{36}$/i.test(value.diagnosticId);
  const code=String(value.error??'');
  const status=response?.status;
  const known=/^maintenance-(active|draining|stale-grant|version-conflict|state-unavailable|request-conflict|capacity)$/.test(code);
  const label=domainMessages.get(code);
  const domain=label?text(label):serviceMessage(code);
  const received=value.network?.stage;
  if(received&&['parse','forward','identity','http','body','binding'].includes(received))phase=received;
  if(value.network?.category==='timeout')phase='timeout';
  const row:Diagnostic={id:server?value.diagnosticId!:start?.id??id(),at:new Date().toISOString(),server,stage,phase,status,
    elapsedMs:Math.round(Math.max(0,performance.now()-(start?.at??performance.now()))),write};
  const upstream=value.network;
  if(server&&upstream){
    const safeCode=/^(?:ETIMEDOUT|ESOCKETTIMEDOUT|UND_ERR_(?:CONNECT_TIMEOUT|HEADERS_TIMEOUT|BODY_TIMEOUT|SOCKET|ABORTED)|ECONNRESET|ECONNREFUSED|EPIPE|ENETUNREACH|EHOSTUNREACH|ENOTFOUND|EAI_AGAIN|CERT_HAS_EXPIRED|ERR_TLS_CERT_ALTNAME_INVALID|DEPTH_ZERO_SELF_SIGNED_CERT|UNABLE_TO_VERIFY_LEAF_SIGNATURE)$/;
    for(const key of ['code','providerCode'] as const){
      const code=upstream[key];
      if(typeof code==='string'&&safeCode.test(code))row[key]=code;
    }
    if(typeof upstream.attempt==='number'&&[0,1,2].includes(upstream.attempt))row.attempt=upstream.attempt;
    if(upstream.providerStage==='github-team'||upstream.providerStage==='github-token'){
      row.providerStage=upstream.providerStage;
      if(typeof upstream.providerCategory==='string'&&['http','dns','tls','timeout','connection','invalid-response','unavailable'].includes(upstream.providerCategory))row.providerCategory=upstream.providerCategory;
      if(Number.isInteger(upstream.providerStatus)&&upstream.providerStatus!>=100&&upstream.providerStatus!<=599)row.providerStatus=upstream.providerStatus;
    }
    if(['dns','tls','connection','timeout','identity','invalid-response','http','unavailable'].includes(upstream.category??''))row.cause=upstream.category;
    if(Number.isInteger(upstream.upstreamStatus)&&upstream.upstreamStatus!>=100&&upstream.upstreamStatus!<=599)row.upstream=upstream.upstreamStatus;
    for(const [key,v] of [['proxyMs',upstream.elapsedMs],['headersMs',upstream.headersMs],['bodyMs',upstream.bodyMs]] as const){
      if(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<3600000)row[key]=Math.round(v);
    }
  }
  history.push(row);if(history.length>32)history.shift();
  const uncertain=write&&!label&&!known&&(!status||status>=500||status<400);
  const cause=row.cause&&['dns','tls','connection'].includes(row.cause)?row.cause:phase;
  const reason=domain??text('diag.'+([401,403,409,423,429].includes(status??0)?status:cause));
  const help=label||known||[401,403,409,423,429].includes(status??0)?'':uncertain?text('lock.review'):write?'':text('diag.read');
  const summary=[text('stage.'+stage),stage==='auth'&&phase==='identity'?text('diag.auth-invalid'):reason,
    row.providerStage?text('diag.'+row.providerStage):'',
    row.providerStatus?'GitHub HTTP '+row.providerStatus:
      row.providerCategory&&['timeout','dns','tls','connection'].includes(row.providerCategory)?text('diag.'+row.providerCategory):'',
    status&&status>=400?'HTTP '+status:'',
    row.upstream&&row.upstream!==status?text('diag.upstream',{status:row.upstream}):'',
    row.attempt===2?text('diag.auth-attempt',{count:row.attempt}):'',row.elapsedMs+' ms',
    text(server?'diag.server':'diag.local')+' '+row.id,help].filter(Boolean).join(' · ');
  return Object.assign(Error(summary),{status,diagnostic:row,code:known||domain?code:'network-'+phase,uncertain});
}
export async function measuredFetch(stage:Stage,send:()=>Promise<Response>,write=false,signal?:AbortSignal,requestId?:string){
  const attempt={at:performance.now(),id:requestId??id()};
  try{
    const response=await send();
    attempts.set(response,attempt);
    return response;
  }catch(error){
    if((signal?.aborted&&signal.reason?.name!=='TimeoutError')||(error as Error)?.name==='AbortError')throw error;
    throw diagnosticError(stage,undefined,null,write,(error as Error)?.name==='TimeoutError'?'timeout':'loading',attempt);
  }finally{
    sample(stage,performance.now()-attempt.at);
  }
}
export async function readJsonResponse(response:Response,stage:Stage,write=false){
  let body;
  try{body=await response.json();}
  catch(error){
    if((error as Error)?.name==='AbortError')throw error;
    throw diagnosticError(stage,response,null,write,(error as Error)?.name==='TimeoutError'?'timeout':
      (error as Error)?.name==='SyntaxError'?'parse':'body');
  }
  if(!response.ok)throw diagnosticError(stage,response,body,write);
  return body;
}
const times:{event:string;ms:number;at:number}[]=[];
export function sample(event:string,ms:number){
  times.push({event,ms:Math.round(ms*100)/100,at:Math.round(performance.now())});
  if(times.length>512)times.shift();
}
export const localPerformance=()=>times.map(row=>({...row}));

export async function readBinaryResponse(response:Response,stage:Stage){
  try{return await response.arrayBuffer();}
  catch(error){
    if((error as Error)?.name==='AbortError')throw error;
    throw diagnosticError(stage,response,null,false,(error as Error)?.name==='TimeoutError'?'timeout':'body');
  }
}
