/** Only call with a validated, unexpired OAuth state and configured redirect URI. */
export function oauthFeedback(res, { state, redirectUri, statusCode = 200, error, message = 'GitHub 登录完成。' }) {
  const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let origin;
  try { origin = new URL(redirectUri).origin; } catch { /* No trusted completion target. */ }
  const trusted = state?.popup === true && typeof state.nonce === 'string' && /^[0-9a-f-]{36}$/i.test(state.nonce) && origin;
  const payload = JSON.stringify({ type: state?.purpose === 'configuration-publication' ? 'cairn-configuration-auth-complete' : 'cairn-review-auth-complete', nonce: state?.nonce, status: error ? 'error' : 'ok', ...(error ? { error, message } : {}) }).replace(/</g, '\\u003c');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
  return res.status(statusCode).send(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${error ? '登录未完成' : '登录完成'}</title><main><h1>${error ? '本次登录未完成' : '登录完成'}</h1><p>${escape(message)}</p>${error ? `<p>关联错误：${escape(error)}</p>` : ''}<p>可关闭此窗口，返回原页面查看状态或重试。</p><a href="/">返回本站</a></main>${trusted ? `<script>if(window.opener&&!window.opener.closed){window.opener.postMessage(${payload},${JSON.stringify(origin)});window.close();}</script>` : ''}</html>`);
}
