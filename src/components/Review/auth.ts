export type ReviewAuthSessionState = {
  status: 'anonymous' | 'authenticated' | 'expired' | 'unavailable';
  principalId?: string;
  roles?: string[];
  /** Feedback only. Every protected operation still authorizes on the server. */
  authorization?: 'not-checked' | 'granted' | 'none' | 'failed';
  message?: string;
  diagnosticSummary?: string;
};

/**
 * Entry admission only needs to establish that the browser has an active
 * same-origin login session.  Role resolution remains available to every
 * view that actually presents or performs review operations.
 */
export type ReviewAuthSessionOptions = {
  includeRoles?: boolean;
};

export interface ReviewAuthPort {
  getSession(options?: ReviewAuthSessionOptions): Promise<ReviewAuthSessionState>;
  /** Opens a short-lived provider popup and resolves after the parent session is refreshed. */
  beginLogin(options?: {signal?:AbortSignal}): Promise<void>;
  logout(): Promise<void>;
}

export function normalizeReviewAuthSession(value: unknown): ReviewAuthSessionState {
  if (!value || typeof value !== 'object') return { status: 'unavailable', message: '登录服务返回的会话内容无效，请刷新状态。' };
  const input = value as Record<string, unknown>;
  const status = input.status;
  if (status !== 'anonymous' && status !== 'authenticated' && status !== 'expired' && status !== 'unavailable') return { status: 'unavailable', message: '登录服务返回了未知会话状态，请刷新状态。' };
  const principalId = typeof input.principalId === 'string' && input.principalId.trim() ? input.principalId.trim() : undefined;
  const roles = status!=='authenticated'||input.authorization!=='granted'||!principalId ? [] : Array.isArray(input.roles) ? input.roles.filter((role): role is string => typeof role === 'string' && !!role.trim()) : undefined;
  const authorization = ['not-checked', 'granted', 'none', 'failed'].includes(String(input.authorization)) ? input.authorization as ReviewAuthSessionState['authorization'] : 'not-checked';
  return { status, ...(principalId ? { principalId } : {}), ...(roles ? { roles } : {}), ...(status === 'authenticated' ? { authorization } : {}), ...(typeof input.message === 'string' ? { message: input.message } : {}) };
}
