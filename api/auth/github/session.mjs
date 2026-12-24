import { signDispatcherRequest, verifySession } from '../../review-relay-transfer.mjs';
import { requireReviewAutomation } from '../../_reviewAutomation.mjs';

function parseCookies(value = '') {
  return Object.fromEntries(value.split(';').map((entry) => entry.trim().split('=').map(decodeURIComponent)).filter(([key, item]) => key && item));
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method-not-allowed' });
  if (!requireReviewAutomation(res)) return;
  const cookie = parseCookies(req.headers.cookie).cairn_review_session;
  const session = verifySession(cookie, process.env.CAIRN_SESSION_SIGNING_SECRET);
  res.setHeader('Cache-Control', 'no-store');
  if (session) {
    // Opening the review shell only requires the signed browser session.  Do
    // not make the launcher wait on the Dispatcher identity round-trip; the
    // status board and every protected operation still request roles using
    // the default (includeRoles) path and the server re-authorizes actions.
    if (req.query?.includeRoles === '0') {
      return res.status(200).json({ status: 'authenticated', principalId: session.login, roles: [], authorization: 'not-checked' });
    }
    const base = process.env.CAIRN_CONTROL_API_BASE;
    const dispatcherSecret = process.env.CAIRN_BROKER_TO_DISPATCHER_SECRET;
    const failed = () => res.status(200).json({ status: 'authenticated', principalId: session.login, roles: [], authorization: 'failed', message: '项目权限查询失败，暂无法确认操作权限，请刷新重试。' });
    if (!base || !dispatcherSecret) return failed();
    try {
      const body = { operation: 'identity', actor: { principalId: session.login } };
      const signed = signDispatcherRequest(body, dispatcherSecret);
      const response = await fetch(`${base.replace(/\/$/, '')}/v1/review-intents`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-cairn-timestamp': signed.timestamp, 'x-cairn-signature': signed.signature }, body: JSON.stringify(body),
      });
      const identity = await response.json();
      if (!response.ok || !Array.isArray(identity?.roles) || !identity.roles.every((role) => ['maintainer', 'reviewer', 'contributor'].includes(role))) return failed();
      const roles = identity.roles;
      return res.status(200).json({ status: 'authenticated', principalId: session.login, roles, authorization: roles.length ? 'granted' : 'none' });
    } catch {
      return failed();
    }
  }
  return res.status(200).json({ status: cookie ? 'expired' : 'anonymous' });
}
