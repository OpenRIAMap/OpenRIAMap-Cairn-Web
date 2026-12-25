import { diagnosticIdFor, forwardDispatcher } from '../../_networkDiagnostic.mjs';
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
    const diagnosticId = diagnosticIdFor(req.headers['x-cairn-diagnostic']);
    res.setHeader('X-Cairn-Diagnostic-Id', diagnosticId);
    const failed = network => res.status(200).json({
      status: 'authenticated', principalId: session.login, roles: [], authorization: 'failed',
      message: '项目权限查询失败，暂无法确认操作权限，请刷新重试。', diagnosticId, network,
    });
    if (!base || !dispatcherSecret) {
      const network = { diagnosticId, stage: 'binding', category: 'unavailable', attempt: 0, elapsedMs: 0 };
      console.error(JSON.stringify({event:'cairn-forward-failed',operation:'identity',...network}));
      return failed(network);
    }
    const body = { operation: 'identity', actor: { principalId: session.login } };
    const {status, payload} = await forwardDispatcher(body, base, dispatcherSecret, signDispatcherRequest, fetch, {
      diagnosticId,
      validate: value => Array.isArray(value?.roles) &&
        (value.principalId === undefined || value.principalId === session.login) &&
        value.roles.every(role => ['maintainer','reviewer','contributor'].includes(role)),
    });
    if (status >= 400) return failed(payload.network);
    const roles = payload.roles;
    return res.status(200).json({ status: 'authenticated', principalId: session.login, roles, authorization: roles.length ? 'granted' : 'none' });
  }
  return res.status(200).json({ status: cookie ? 'expired' : 'anonymous' });
}
