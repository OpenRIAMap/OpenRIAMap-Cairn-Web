import { sessionCookie, verify, sign } from '../../_reviewAuth.mjs';
import { reviewAutomationEnabled } from '../../_reviewAutomation.mjs';
import { publicationEnabled } from '../../_configurationPublication.mjs';
import { oauthFeedback } from '../../_oauthFeedback.mjs';

export default async function handler(req, res) {
  const secret = process.env.CAIRN_SESSION_SIGNING_SECRET;
  const clientId = process.env.CAIRN_GITHUB_OAUTH_CLIENT_ID;
  const clientSecret = process.env.CAIRN_GITHUB_OAUTH_CLIENT_SECRET;
  const redirectUri = process.env.CAIRN_GITHUB_OAUTH_REDIRECT_URI;
  const state = typeof req.query?.state === 'string' ? verify(req.query.state, secret) : null;
  const publication = state?.purpose === 'configuration-publication';
  let trusted;
  const fail = (statusCode, error, message) => oauthFeedback(res, { state: trusted, redirectUri, statusCode, error, message });
  if (!secret || !clientId || !clientSecret || !redirectUri) return fail(503, 'github-oauth-not-configured', '登录服务配置暂不可用，请联系维护者。');
  if (!state || !Number.isFinite(state.expiresAt) || state.expiresAt <= Date.now() || state.purpose && !publication || state.popup === true && !/^[0-9a-f-]{36}$/i.test(state.nonce ?? '')) return fail(401, 'invalid-oauth-callback', '登录校验已失效或不匹配，请从原页面重新发起登录。');
  if (publication) {
    const cookie = String(req.headers?.cookie ?? '').split(';').map(item => item.trim()).find(item => item.startsWith('cairn_configuration_oauth='));
    let matches = false;
    try { matches = !!cookie && decodeURIComponent(cookie.slice('cairn_configuration_oauth='.length)) === req.query?.state; } catch { /* Invalid cookie encoding. */ }
    if (!matches) return fail(401, 'configuration-oauth-state-mismatch', '配置发布登录校验不匹配，请从原工作台重新登录。');
  }
  trusted = state;
  if (publication && !publicationEnabled()) return fail(503, 'configuration-publication-disabled', '配置发布身份服务当前未启用。');
  if (!publication && !reviewAutomationEnabled()) return fail(503, 'review-automation-unavailable', '审核身份服务当前未启用或不在允许的服务阶段。');
  if (typeof req.query?.error === 'string') return fail(401, req.query.error === 'access_denied' ? 'oauth-access-denied' : 'oauth-provider-error', req.query.error === 'access_denied' ? '你已取消 GitHub 授权，本次登录未完成。' : 'GitHub 未完成授权，请返回原页面重试。');
  if (typeof req.query?.code !== 'string' || !req.query.code) return fail(401, 'oauth-code-missing', '未收到 GitHub 授权结果，请重新发起登录。');
  let user;
  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code: req.query.code, redirect_uri: redirectUri }) });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || typeof token.access_token !== 'string') return fail(502, 'github-token-exchange-failed', 'GitHub 授权结果交换失败，请重试登录。');
    try {
      const userResponse = await fetch('https://api.github.com/user', { headers: { authorization: `Bearer ${token.access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'cairn-review-broker' } });
      user = await userResponse.json();
      if (!userResponse.ok || typeof user.login !== 'string') return fail(502, 'github-user-lookup-failed', '无法读取 GitHub 账号，本次登录未完成，请重试。');
    } catch { return fail(502, 'github-user-lookup-failed', '无法读取 GitHub 账号，本次登录未完成，请重试。'); }
  } catch { return fail(502, 'github-token-exchange-failed', 'GitHub 授权结果交换失败，请重试登录。'); }
  if (publication) {
    const receipt = sign({ purpose: 'configuration-publication', login: user.login, nonce: state.nonce, snapshotSha256: state.snapshotSha256, baseSha256: state.baseSha256, baseIdentitySha256: state.baseIdentitySha256, expiresAt: Date.now() + 15 * 60 * 1000 }, secret);
    res.setHeader('Set-Cookie', [`cairn_configuration_session=${encodeURIComponent(receipt)}; Path=/api/config-publication; HttpOnly; Secure; SameSite=Lax; Max-Age=900`, 'cairn_configuration_oauth=; Path=/api/auth/github; HttpOnly; Secure; SameSite=Lax; Max-Age=0']);
  } else res.setHeader('Set-Cookie', sessionCookie(user.login, secret));
  if (state.popup === true) return oauthFeedback(res, { state: trusted, redirectUri });
  return res.redirect(302, '/');
}
