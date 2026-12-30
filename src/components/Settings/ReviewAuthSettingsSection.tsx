import {updateParticipant} from '../Navigation/participant';
import {DiagnosticDetails} from '../../feedback/DiagnosticDetails';
import {webMessage} from '../../i18n/web';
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
  if (normalized.has('maintainer')) return webMessage('web.ReviewAuthSettingsSection.9221f1f7c3c5');
  if (normalized.has('reviewer')) return webMessage('web.ReviewAuthSettingsSection.408f226a3287');
  if (normalized.has('contributor')) return webMessage('web.ReviewAuthSettingsSection.0dd5ba052d62');
  return null;
}

function presentation(session: ReviewAuthSessionState): { tone: string; text: string } {
  switch (session.status) {
    case 'authenticated': {
      const account = `已登录：${session.principalId ?? '已验证用户'}`;
      if (session.authorization === 'failed') return { tone: 'text-orange-600', text: webMessage('web.ReviewAuthSettingsSection.77ce1ad73e38',{value0:String(account)}) };
      if (session.authorization === 'none') return { tone: 'text-orange-600', text: webMessage('web.ReviewAuthSettingsSection.e88b2cc3ae77',{value0:String(account)}) };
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
  useEffect(()=>{updateParticipant(session.status==='authenticated'?session.principalId:undefined);onSessionChange?.(session);},[session,onSessionChange]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const serial = useRef(0);
  const authChanges = useRef(0);
  const loginRequest = useRef<AbortController>();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const refresh = useCallback(async () => {
    const request = ++serial.current;
    setLoginError('');
    if(isOfflineMode()){setSession({status:'unavailable',message:webMessage('web.ReviewAuthSettingsSection.92802eb89fa4')});setLoading(false);return;}
    setLoading(true);
    setSession(previous=>previous.status==='authenticated'
      ? {status:'authenticated',principalId:previous.principalId,roles:[],authorization:'not-checked'} : previous);
    try {
      const next = await auth.getSession();
      if (request === serial.current) setSession(next);
    } catch {
      if (request === serial.current) setSession({ status: 'unavailable', message: webMessage('web.ReviewAuthSettingsSection.ad1243d5710d') });
    } finally {
      if (request === serial.current) setLoading(false);
    }
  }, [auth]);
  useEffect(() => () => { serial.current += 1; loginRequest.current?.abort(); }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const onAuthChanged = () => { authChanges.current++; setSession({status:'anonymous'}); void refresh(); };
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
      <div className={`text-[11px] leading-relaxed ${view.tone}`}>{loading ? isAuthenticated ? webMessage('web.ReviewAuthSettingsSection.a0a6ea3af621',{value0:String(session.principalId ?? '已验证用户')}) : webMessage('web.ReviewAuthSettingsSection.f05584d63708') : view.text}</div>
      {!loading && session.diagnosticSummary ? <>
        <p className="break-words text-xs" role="status">{session.diagnosticSummary}</p>
        <DiagnosticDetails message={session.diagnosticSummary}/>
      </> : null}
      {loginError ? <p role="alert" className="text-[11px] text-red-600">{loginError}</p> : null}
      {isAuthenticated && session.roles?.length ? <div className="text-[11px] text-gray-500">{webMessage('web.ReviewAuthSettingsSection.e17a1ff8e667')}{highestRole(session.roles) ?? session.roles.join('、')}</div> : null}
      <div className="flex gap-2">
        {isAuthenticated ? (
          <AppButton
            className="rounded bg-gray-200 px-3 py-1.5 text-sm text-gray-800 transition-colors hover:bg-gray-300"
            disabled={busy}
            onClick={async () => {
              serial.current += 1;
              setLoginError('');
              setBusy(true);
              setSession({status:'anonymous'});
              try { await auth.logout(); await refresh(); }
              catch { setLoginError(webMessage('web.ReviewAuthSettingsSection.3c7ddca91ebe')); setLoading(false); }
              finally { setBusy(false); }
            }}
          >{webMessage('web.ReviewAuthSettingsSection.3ab8cc15939f')}</AppButton>
        ) : (
          <AppButton
            className="rounded bg-blue-500 px-3 py-1.5 text-sm text-white transition-colors hover:bg-blue-600"
            disabled={busy || session.status === 'unavailable'}
            onClick={() => {
              setLoginError('');
              loginRequest.current = new AbortController();
              setBusy(true);
              const observed = authChanges.current;
              void auth.beginLogin({signal:loginRequest.current.signal})
                // The RIA adapter broadcasts before resolving. Providers without
                // that event still need one explicit read after login.
                .then(() => { if (observed === authChanges.current) return refresh(); })
                .catch((error: unknown) => setLoginError(error instanceof Error ? error.message : webMessage('web.ReviewAuthSettingsSection.6662f1cb42b1')))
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
        >{webMessage('web.ReviewAuthSettingsSection.802a407c7743')}</AppButton>
      </div>
    </div>
  );
}

export default ReviewAuthSettingsSection;
