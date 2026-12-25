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
  if(!json)return {status:'unavailable',message:localPreview?'本地预览未接入审核服务，会话接口没有返回JSON。部署或接入本地后端后，可刷新状态重试。':'登录服务接口返回异常，未取得会话JSON。请检查API部署后刷新状态。'};
  let body:unknown;try{body=await response.json();}catch{return {status:'unavailable',message:'登录服务返回的JSON无效，请刷新状态重试。'};}
  if(!response.ok)return {status:'unavailable',message:message(body,`无法读取 GitHub 登录状态（HTTP ${response.status}）。`)};
  return normalizeReviewAuthSession(body);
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
  window.dispatchEvent(new CustomEvent('ria:review-auth-changed'));
}

/** RIA-owned bridge for the provider-neutral settings component. */
export const openriamapGithubReviewAuth: ReviewAuthPort = {
  async getSession(options: ReviewAuthSessionOptions = {}): Promise<ReviewAuthSessionState> {
    if(isOfflineMode())return {status:'unavailable',message:'离线模式不读取审核身份。'};
    try {
      const path = options.includeRoles === false
        ? reviewEndpoint('session')+'?includeRoles=0'
        : reviewEndpoint('session');
      const response=await fetch(path,{credentials:'same-origin',cache:'no-store'});
      return readReviewSessionResponse(response,['localhost','127.0.0.1','[::1]'].includes(window.location.hostname));
    } catch {
      return { status: 'unavailable', message: '无法连接 GitHub 登录状态服务。' };
    }
  },
  beginLogin: beginPopupLogin,
  async logout(): Promise<void> {
    const { response, body } = await jsonRequest(reviewEndpoint('logout'), { method: 'POST' });
    if (!response.ok) throw new Error(message(body, 'GitHub 登录退出失败。'));
  },
};

export default openriamapGithubReviewAuth;
