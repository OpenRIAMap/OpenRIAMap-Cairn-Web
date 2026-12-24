import crypto from 'node:crypto';
import { oauthFeedback } from '../../_oauthFeedback.mjs';
import { sign } from '../../_reviewAuth.mjs';
import { reviewAutomationEnabled } from '../../_reviewAutomation.mjs';
import { publicationEnabled } from '../../_configurationPublication.mjs';

export default function handler(req, res) {
  const publication=req.query?.purpose==='configuration-publication';
  if(publication&&!publicationEnabled())return oauthFeedback(res,{statusCode:503,error:'configuration-publication-disabled',message:'配置发布身份服务当前未启用。'});
  if(!publication&&!reviewAutomationEnabled())return oauthFeedback(res,{statusCode:503,error:'review-automation-unavailable',message:'审核身份服务当前未启用或不在允许的服务阶段。'});
  const clientId = process.env.CAIRN_GITHUB_OAUTH_CLIENT_ID;
  const redirectUri = process.env.CAIRN_GITHUB_OAUTH_REDIRECT_URI;
  const secret = process.env.CAIRN_SESSION_SIGNING_SECRET;
  if (!clientId || !redirectUri || !secret) return oauthFeedback(res,{statusCode:503,error:'github-oauth-not-configured',message:'登录服务配置暂不可用，请联系维护者。'});
  const popup = req.query?.mode === 'popup';
  const requestedNonce = typeof req.query?.nonce === 'string' ? req.query.nonce : '';
  // The caller-generated nonce binds the completion message to one parent
  // window. It is signed into OAuth state and never authorizes anything.
  if (popup && !/^[0-9a-f-]{36}$/i.test(requestedNonce)) return oauthFeedback(res,{statusCode:400,error:'invalid-oauth-popup-nonce',message:'登录窗口校验不匹配，请从原页面重试。'});
  if(publication&&(!popup||!/^[a-f0-9]{64}$/.test(req.query?.snapshotSha256??'')||!/^[a-f0-9]{64}$/.test(req.query?.baseSha256??'')||!/^[a-f0-9]{64}$/.test(req.query?.baseIdentitySha256??'')))return oauthFeedback(res,{statusCode:400,error:'invalid-configuration-oauth-context',message:'配置发布登录上下文不完整，请从原工作台重试。'});
  const state = sign({ nonce: popup ? requestedNonce : crypto.randomUUID(), popup, expiresAt: Date.now() + 5 * 60 * 1000,...(publication?{purpose:'configuration-publication',snapshotSha256:req.query.snapshotSha256,baseSha256:req.query.baseSha256,baseIdentitySha256:req.query.baseIdentitySha256}:{}) }, secret);
  if(publication)res.setHeader('Set-Cookie',`cairn_configuration_oauth=${encodeURIComponent(state)}; Path=/api/auth/github; HttpOnly; Secure; SameSite=Lax; Max-Age=300`);
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('state', state);
  url.searchParams.set('scope', 'read:user');
  if(publication)url.searchParams.set('prompt','select_account');
  return res.redirect(302, url.toString());
}
