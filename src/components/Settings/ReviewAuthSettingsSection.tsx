import {isOfflineMode} from '../../offline/mode';
import { useCallback, useEffect, useRef, useState } from 'react';
import AppButton from '@/components/ui/AppButton';
import type { ReviewAuthPort, ReviewAuthSessionState } from '@/components/Review/auth';

export type ReviewAuthSettingsSectionProps = {
  auth: ReviewAuthPort;
  title?: string;
  hideTitle?: boolean;
  loginLabel?: string;
  onSessionChange?:(session:ReviewAuthSessionState)=>void;
};

function highestRole(roles?: string[]) {
  const normalized = new Set((roles ?? []).map((role) => role.toLowerCase()));
  if (normalized.has('maintainer')) return '维护者';
  if (normalized.has('reviewer')) return '审核员';
  if (normalized.has('contributor')) return '贡献者';
  return null;
}

function presentation(session: ReviewAuthSessionState): { tone: string; text: string } {
  switch (session.status) {
    case 'authenticated': {
      const account = `已登录：${session.principalId ?? '已验证用户'}`;
      if (session.authorization === 'failed') return { tone: 'text-orange-600', text: `${account}。项目权限查询失败，暂无法确认操作权限，请刷新重试。` };
      if (session.authorization === 'none') return { tone: 'text-orange-600', text: `${account}。当前未获得本项目操作权限，请联系维护者申请加入权限组。` };
      return { tone: 'text-green-600', text: `${account}${highestRole(session.roles) ? `（${highestRole(session.roles)}）` : '。项目权限尚未查询。'}` };
    }
    case 'expired': return { tone: 'text-orange-600', text: session.message || '登录会话已过期，请重新登录。' };
    case 'unavailable': return { tone: 'text-red-600', text: session.message || '审核身份服务暂不可用。' };
    case 'anonymous':
    default: return { tone: 'text-gray-500', text: session.message || '当前未登录审核身份。' };
  }
}

/**
 * Provider-neutral settings section.  The application supplies its own auth
 * port, labels and routes; no provider or OAuth details enter core UI code.
 */
export function ReviewAuthSettingsSection({ auth, title = '登录状态', hideTitle, loginLabel = '登录',onSessionChange }: ReviewAuthSettingsSectionProps) {
  const [session, setSession] = useState<ReviewAuthSessionState>({ status: 'anonymous' });
  useEffect(()=>{onSessionChange?.(session);},[session,onSessionChange]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const serial = useRef(0);
  const loginRequest = useRef<AbortController>();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const refresh = useCallback(async () => {
    const request = ++serial.current;
    setLoginError('');
    if(isOfflineMode()){setSession({status:'unavailable',message:'离线模式不读取审核身份。'});setLoading(false);return;}
    setLoading(true);
    try {
      const next = await auth.getSession();
      if (request === serial.current) setSession(next);
    } catch {
      if (request === serial.current) setSession({ status: 'unavailable', message: '无法读取审核身份状态，请稍后重试。' });
    } finally {
      if (request === serial.current) setLoading(false);
    }
  }, [auth]);
  useEffect(() => () => { serial.current += 1; loginRequest.current?.abort(); }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const onAuthChanged = () => { void refresh(); };
    window.addEventListener('ria:review-auth-changed', onAuthChanged);
    return () => window.removeEventListener('ria:review-auth-changed', onAuthChanged);
  }, [refresh]);
  useEffect(() => {
    const focus = () => {
      sectionRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      sectionRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('ria:focus-review-auth-settings', focus);
    return () => window.removeEventListener('ria:focus-review-auth-settings', focus);
  }, []);
  const view = presentation(session);
  const isAuthenticated = session.status === 'authenticated';
  return (
    <div ref={sectionRef} tabIndex={-1} className="rounded-lg border border-gray-200 bg-white px-3 py-3 space-y-2 outline-none">
      {hideTitle ? null : <div className="text-xs font-semibold text-gray-700">{title}</div>}
      <div className={`text-[11px] leading-relaxed ${view.tone}`}>{loading ? isAuthenticated ? `已登录：${session.principalId ?? '已验证用户'}。正在查询项目权限…` : '正在读取登录状态…' : view.text}</div>
      {loginError ? <p role="alert" className="text-[11px] text-red-600">{loginError}</p> : null}
      {isAuthenticated && session.roles?.length ? <div className="text-[11px] text-gray-500">最高权限：{highestRole(session.roles) ?? session.roles.join('、')}</div> : null}
      <div className="flex gap-2">
        {isAuthenticated ? (
          <AppButton
            className="rounded bg-gray-200 px-3 py-1.5 text-sm text-gray-800 transition-colors hover:bg-gray-300"
            disabled={busy}
            onClick={async () => {
              serial.current += 1;
              setLoginError('');
              setBusy(true);
              try { await auth.logout(); await refresh(); }
              catch { setLoginError('退出登录失败，请稍后重试。'); setLoading(false); }
              finally { setBusy(false); }
            }}
          >
            退出登录
          </AppButton>
        ) : (
          <AppButton
            className="rounded bg-blue-500 px-3 py-1.5 text-sm text-white transition-colors hover:bg-blue-600"
            disabled={busy || session.status === 'unavailable'}
            onClick={() => {
              setLoginError('');
              loginRequest.current = new AbortController();
              setBusy(true);
              void auth.beginLogin({signal:loginRequest.current.signal})
                .then(refresh)
                .catch((error: unknown) => setLoginError(error instanceof Error ? error.message : '登录未完成。'))
                .finally(() => setBusy(false));
            }}
          >
            {loginLabel}
          </AppButton>
        )}
        <AppButton
          className="rounded bg-gray-100 px-3 py-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-200"
          disabled={busy || loading}
          onClick={() => void refresh()}
        >
          刷新状态
        </AppButton>
      </div>
    </div>
  );
}

export default ReviewAuthSettingsSection;
