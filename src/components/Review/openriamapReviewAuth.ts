import {diagnosticError,measuredFetch} from '../../feedback/network';
import {webMessage} from '../../i18n/web';
import {isOfflineMode,assertOnlineOperation} from '../../offline/mode';
import { reviewEndpoint } from '@/core/project/applicationRuntime';
import {
  normalizeReviewAuthSession,
  type ReviewAuthPort,
  type ReviewAuthSessionOptions,
  type ReviewAuthSessionState,
} from '@/components/Review/auth';

type JsonResponse = { response: Response; body: unknown };

async function jsonRequest(path: string, init?: RequestInit): Promise<JsonResponse> {
  assertOnlineOperation('review-auth');
  const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store', ...init });
  let body: unknown = null;
  try { body = await response.json(); } catch {}
  return { response, body };
}

function message(body: unknown, fallback: string): string {
  return body && typeof body === 'object' && typeof (body as Record<string, unknown>).error === 'string'
    ? String((body as Record<string, unknown>).error)
    : fallback;
}

const AUTH_MESSAGE = 'cairn-review-auth-complete';

export async function readReviewSessionResponse(response:Response,localPreview=false):Promise<ReviewAuthSessionState>{
  if(response.status===401)return {status:'expired',message:'GitHub 登录会话已过期，请重新登录。'};
  const json=/\bapplication\/(?:[a-z0-9.-]+\+)?json\b/i.test(response.headers.get('content-type')??'');
  const unavailable=(message:string,phase:string):ReviewAuthSessionState=>({
    status:'unavailable',message,diagnosticSummary:diagnosticError('auth',response,null,false,phase).message,
  });
  if(!json)return unavailable(localPreview?'本地预览未接入审核服务，会话接口没有返回JSON。部署或接入本地后端后，可刷新状态重试。':'登录服务接口返回异常，未取得会话JSON。请检查API部署后刷新状态。','parse');
  let body:unknown;
  try{body=await response.json();}catch(error){
    const phase=(error as Error)?.name==='TimeoutError'?'timeout':error instanceof SyntaxError?'parse':'body';
    return unavailable('登录服务返回的JSON无效，请刷新状态重试。',phase);
  }
  if(!response.ok)return unavailable(`无法读取 GitHub 登录状态（HTTP ${response.status}）。`,'http');
  const session=normalizeReviewAuthSession(body);
  if(session.authorization==='failed'||session.status==='unavailable'){
    session.diagnosticSummary=diagnosticError('auth',response,body,false,session.authorization==='failed'?'http':'identity').message;
  }
  return session;
}

function popupNonce(): string {
  return crypto.randomUUID();
}

/**
 * Complete OAuth in an isolated popup.  The parent never receives a provider
 * token; it accepts only a same-origin, nonce-bound completion message and
 * then reads its normal HttpOnly cookie session.
 */
async function beginPopupLogin(options: {signal?:AbortSignal} = {}): Promise<void> {
  assertOnlineOperation('review-login');
  const nonce = popupNonce();
  const start = new URL(reviewEndpoint('start'), window.location.origin);
  start.searchParams.set('mode', 'popup');
  start.searchParams.set('nonce', nonce);
  const popup = window.open(start.toString(), 'cairn-review-login', 'popup=yes,width=560,height=720,resizable=yes,scrollbars=yes');
  if (!popup) throw new Error(webMessage('web.openriamapReviewAuth.baa3b024af95'));
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => finish(new Error(webMessage('web.openriamapReviewAuth.d5e7119adc6c'))), 5 * 60 * 1000);
    const closed = window.setInterval(() => {
      if (popup.closed) finish(new Error(webMessage('web.openriamapReviewAuth.2f0d664d1222')));
    }, 400);
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== popup || !event.data || typeof event.data !== 'object') return;
      const data = event.data as { type?: unknown; nonce?: unknown; status?: unknown; error?: unknown; message?: unknown };
      if (data.type !== AUTH_MESSAGE || data.nonce !== nonce) return;
      if (data.status === 'ok') finish();
      else if (data.status === 'error') finish(new Error(typeof data.message === 'string' ? data.message : webMessage('web.openriamapReviewAuth.295eba1eebfe')));
    };
    const onAbort = () => finish(new Error(webMessage('web.openriamapReviewAuth.c245e02e8c7e')));
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      window.clearInterval(closed);
      window.removeEventListener('message', onMessage);
      options.signal?.removeEventListener('abort', onAbort);
      if (!popup.closed) popup.close();
      if (error) reject(error);
      else resolve();
    };
    window.addEventListener('message', onMessage);
    options.signal?.addEventListener('abort', onAbort, {once:true});
    if (options.signal?.aborted) onAbort();
  });
  invalidateSessions();
  window.dispatchEvent(new CustomEvent('ria:review-auth-changed'));
}

// Share only unresolved reads on this page. The fast launcher never supplies
// roles. Crossing a login/logout boundary invalidates even late completions.
const pending=new Map<string,Promise<ReviewAuthSessionState>>();
let generation=0;
function invalidateSessions(){
  generation++;
  pending.clear();
}

async function readSession(path:string,epoch:number):Promise<ReviewAuthSessionState>{
  const id=globalThis.crypto?.randomUUID?.();
  const timeout=AbortSignal.timeout(30000);
  try {
    const response=await measuredFetch('auth',()=>fetch(path,{
      credentials:'same-origin',cache:'no-store',signal:timeout,
      headers:id?{'x-cairn-diagnostic':id}:undefined,
    }),false,timeout,id);
    const session=await readReviewSessionResponse(response,typeof window!=='undefined'&&['localhost','127.0.0.1'].includes(window.location.hostname));
    return epoch===generation ? session : {status:'anonymous'};
  } catch(error) {
    if(epoch!==generation)return {status:'anonymous'};
    const summary=(error as {diagnostic?:unknown})?.diagnostic ? (error as Error).message : undefined;
    return {status:'unavailable',message:'无法连接 GitHub 登录状态服务。',diagnosticSummary:summary};
  }
}

/** RIA-owned bridge for the provider-neutral settings component. */
export const openriamapGithubReviewAuth: ReviewAuthPort = {
  async getSession(options: ReviewAuthSessionOptions = {}): Promise<ReviewAuthSessionState> {
    if(isOfflineMode())return {status:'unavailable',message:'离线模式不读取审核身份。'};
    let path:string;
    try { path=reviewEndpoint('session')+(options.includeRoles===false?'?includeRoles=0':''); }
    catch { return {status:'unavailable',message:'无法连接 GitHub 登录状态服务。'}; }
    const previous=pending.get(path);
    if(previous)return previous;
    const task=readSession(path,generation).finally(()=>{
      if(pending.get(path)===task)pending.delete(path);
    });
    pending.set(path,task);
    return task;
  },
  beginLogin: beginPopupLogin,
  async logout(): Promise<void> {
    invalidateSessions();
    const { response, body } = await jsonRequest(reviewEndpoint('logout'), { method: 'POST' });
    invalidateSessions();
    if (!response.ok) throw new Error(message(body, 'GitHub 登录退出失败。'));
  },
};

export default openriamapGithubReviewAuth;
