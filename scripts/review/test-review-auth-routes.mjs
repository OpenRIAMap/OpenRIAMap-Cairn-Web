import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import sessionHandler from '../../api/auth/github/session.mjs';
import logoutHandler from '../../api/auth/github/logout.mjs';
import startHandler from '../../api/auth/github/start.mjs';
import callbackHandler from '../../api/auth/github/callback.mjs';
import { sign } from '../../api/_reviewAuth.mjs';

function response() {
  return {
    statusCode: null, payload: null, headers: {},
    status(value) { this.statusCode = value; return this; },
    json(value) { this.payload = value; return this; },
    send(value) { this.payload = value; return this; },
    setHeader(key, value) { this.headers[key] = value; },
    redirect(status, value) { this.statusCode = status; this.redirectTo = value; return this; },
  };
}

const secret = 'session-test-secret';
const payload = Buffer.from(JSON.stringify({ login: 'alice', expiresAt: Date.now() + 60_000 })).toString('base64url');
const cookie = `${payload}.${crypto.createHmac('sha256', secret).update(payload).digest('base64url')}`;
const environment = {
  CAIRN_REVIEW_AUTOMATION_ENABLED: 'true',
  CAIRN_REVIEW_AUTOMATION_STAGE: 'staging',
  CAIRN_SESSION_SIGNING_SECRET: secret,
  CAIRN_CONTROL_API_BASE: 'https://dispatcher.example.test',
  CAIRN_BROKER_TO_DISPATCHER_SECRET: 'dispatcher-test-secret',
  CAIRN_GITHUB_OAUTH_CLIENT_ID: 'test-client',
  CAIRN_GITHUB_OAUTH_CLIENT_SECRET: 'test-client-secret',
  CAIRN_GITHUB_OAUTH_REDIRECT_URI: 'https://cmap.example.test/api/auth/github/callback',
};
const original = process.env;
process.env = { ...process.env, ...environment };
const fetchBeforeSession = globalThis.fetch;
let identityCalls = 0;
globalThis.fetch = async (url) => {
  if (String(url).includes('/v1/review-intents')) {
    identityCalls += 1;
    return { ok: true, json: async () => ({ roles: ['contributor'] }) };
  }
  throw new Error(`Unexpected request: ${String(url)}`);
};
try {
  const authenticated = response();
  await sessionHandler({ method: 'GET', headers: { cookie: `cairn_review_session=${encodeURIComponent(cookie)}` } }, authenticated);
  assert.equal(authenticated.statusCode, 200);
  assert.deepEqual(authenticated.payload, { status: 'authenticated', principalId: 'alice', roles: ['contributor'], authorization: 'granted' });
  const fastAdmission = response();
  await sessionHandler({ method: 'GET', query: { includeRoles: '0' }, headers: { cookie: `cairn_review_session=${encodeURIComponent(cookie)}` } }, fastAdmission);
  assert.deepEqual(fastAdmission.payload, { status: 'authenticated', principalId: 'alice', roles: [], authorization: 'not-checked' });
  assert.equal(identityCalls, 1, 'fast review admission must not call Dispatcher identity');
  const cases = [
    ['empty', true, { roles: [] }, 'none'],
    ['http-error', false, { roles: [] }, 'failed'],
    ['invalid-roles', true, { roles: ['unexpected'] }, 'failed'],
    ['no-roles', true, {}, 'failed'],
    ['bad-json', true, null, 'failed'],
  ];
  const savedFetch = globalThis.fetch;
  for (const [name, ok, body, authorization] of cases) {
    globalThis.fetch = async () => ({ok, json: async () => { if(body === null) throw Error('invalid-json'); return body; }});
    const result=response();
    await sessionHandler({method:'GET',headers:{cookie:`cairn_review_session=${encodeURIComponent(cookie)}`}},result);
    assert.equal(result.payload.status,'authenticated',name);
    assert.equal(result.payload.authorization,authorization,name);
    assert.equal(result.headers['Cache-Control'],'no-store');
  }
  globalThis.fetch = async () => { throw Error('network-failed'); };
  const network=response();
  await sessionHandler({method:'GET',headers:{cookie:`cairn_review_session=${encodeURIComponent(cookie)}`}},network);
  assert.equal(network.payload.authorization,'failed');
  const trace = crypto.randomUUID();
  const entries = [], oldInfo = console.info, oldError = console.error;
  console.info = console.error = row => entries.push(row);
  try {
    const read = async (simulate, expected, count) => {
      const attempts = [];
      globalThis.fetch = async (_url, request) => {
        attempts.push(request);
        assert.equal(request.headers['x-cairn-diagnostic'],trace);
        assert.equal(request.headers['x-cairn-attempt'],String(attempts.length));
        assert.ok(request.signal);
        const timestamp = request.headers['x-cairn-timestamp'];
        assert.equal(request.headers['x-cairn-signature'],crypto.createHmac('sha256',environment.CAIRN_BROKER_TO_DISPATCHER_SECRET)
          .update(timestamp+'.'+request.body).digest('base64url'));
        return simulate(attempts.length);
      };
      const result = response();
      await sessionHandler({method:'GET',headers:{cookie:'cairn_review_session='+cookie,'x-cairn-diagnostic':trace}},result);
      assert.equal(result.statusCode,200);
      assert.equal(result.headers['X-Cairn-Diagnostic-Id'],trace);
      assert.equal(result.payload.authorization,expected);
      assert.equal(attempts.length,count);
      if (count===2) assert.notEqual(attempts[0].headers['x-cairn-signature'],attempts[1].headers['x-cairn-signature']);
      if (expected==='failed') {
        assert.deepEqual(result.payload.roles,[]);
        assert.equal(result.payload.network.attempt,count);
        assert.equal(result.payload.network.diagnosticId,trace);
        assert.ok(result.payload.network.elapsedMs>=0);
        assert.doesNotMatch(JSON.stringify(result.payload),/private-test/);
      }
      return result.payload.network;
    };
    const fail = () => { throw new TypeError('private-test',{cause:Object.assign(Error('private-test'),{code:'UND_ERR_CONNECT_TIMEOUT'})}); };
    await read(n=>n===1?fail():Response.json({principalId:'alice',roles:['maintainer']}),'granted',2);
    const exhausted=await read(fail,'failed',2);
    assert.equal(exhausted.code,'UND_ERR_CONNECT_TIMEOUT');
    assert.equal(exhausted.category,'timeout');
    await read(()=>Response.json({principalId:'bob',roles:['maintainer']}),'failed',1);
    const provider = (attempt, overrides={}) => Response.json({error:'dispatcher-failed',network:{
      diagnosticId:trace,attempt,stage:'github-team',category:'http',providerStatus:503,detail:'private-test',...overrides,
    }},{status:500});
    const terminal=await read(n=>provider(n),'failed',2);
    assert.equal(terminal.providerStage,'github-team');
    assert.equal(terminal.providerStatus,503);
    await read(n=>provider(n,{retryAfter:true}),'failed',1);
    await read(n=>provider(n,{providerStatus:403}),'failed',1);
    await read(n=>provider(n,{diagnosticId:crypto.randomUUID()}),'failed',1);
    await read(n=>provider(n,{stage:'github-token',category:'tls',providerStatus:null}),'failed',1);
    assert.ok(entries.map(row=>JSON.parse(row)).some(x=>x.attempt===2&&x.event==='cairn-forward-completed'));
    assert.doesNotMatch(entries.join(''),/private-test|alice|secret|signature|cookie|dispatcher\.example/);
  } finally { console.info=oldInfo; console.error=oldError; }
  globalThis.fetch=savedFetch;
  const anonymous = response();
  await sessionHandler({ method: 'GET', headers: {} }, anonymous);
  assert.deepEqual(anonymous.payload, { status: 'anonymous' });
  const loggedOut = response();
  logoutHandler({ method: 'POST' }, loggedOut);
  assert.equal(loggedOut.statusCode, 200);
  assert.equal(loggedOut.payload.status, 'anonymous');
  assert.match(String(loggedOut.headers['Set-Cookie']), /Max-Age=0/);
  const popupStart = response();
  startHandler({ query: { mode: 'popup', nonce: 'db1d906f-398a-4bc7-b0cd-ec4e8e415896' } }, popupStart);
  assert.equal(popupStart.statusCode, 302);
  const authorizationUrl = new URL(popupStart.redirectTo);
  assert.equal(authorizationUrl.origin, 'https://github.com');
  assert.equal(authorizationUrl.pathname, '/login/oauth/authorize');
  assert.equal(authorizationUrl.searchParams.get('client_id'), 'test-client');
  assert.ok(authorizationUrl.searchParams.get('state'));
  const invalidPopupStart = response();
  startHandler({ query: { mode: 'popup', nonce: 'not-a-nonce' } }, invalidPopupStart);
  assert.equal(invalidPopupStart.statusCode, 400);
  assert.match(invalidPopupStart.payload, /invalid-oauth-popup-nonce/);
  const fetchBeforeCallback = globalThis.fetch;
  globalThis.fetch = async (url) => String(url).includes('access_token')
    ? { ok: true, json: async () => ({ access_token: 'test-token' }) }
    : { ok: true, json: async () => ({ login: 'alice' }) };
  try {
    const popupCallback = response();
    const nonce = '77d8c020-2ec0-4bf9-9f22-2cb10d1a2087';
    await callbackHandler({ query: { code: 'test-code', state: sign({ nonce, popup: true, expiresAt: Date.now() + 60_000 }, secret) } }, popupCallback);
    assert.equal(popupCallback.statusCode, 200);
    assert.match(String(popupCallback.headers['Set-Cookie']), /cairn_review_session=/);
    assert.match(String(popupCallback.payload), /cairn-review-auth-complete/);
    assert.match(String(popupCallback.payload), /https:\/\/cmap\.example\.test/);
    assert.match(String(popupCallback.payload), new RegExp(nonce));
    for (const kind of ['cancel','token','user','network','json','invalid-state','expired']) {
      globalThis.fetch = async (url) => {
        if(kind==='network')throw Error('private-internal-details');
        if(kind==='json')return {ok:true,json:async()=>{throw Error('secret-json');}};
        return {ok:!(kind==='token'&&String(url).includes('access_token'))&&!(kind==='user'&&String(url).includes('/user')),json:async()=>String(url).includes('access_token')?{access_token:'private-token'}:{login:'alice'}};
      };
      const result=response(),state=kind==='invalid-state'?'invalid':sign({nonce,popup:true,expiresAt:Date.now()+(kind==='expired'?-1000:60000)},secret);
      await callbackHandler({query:{state,...(kind==='cancel'?{error:'access_denied'}:{code:'private-code'})}},result);
      assert.ok(result.statusCode>=400,kind);
      assert.equal(result.headers['Set-Cookie'],undefined,kind);
      assert.match(result.payload,/登录未完成/,kind);
      assert.doesNotMatch(result.payload,/private-token|private-code|private-internal-details|secret-json/,kind);
      assert.equal(result.payload.includes('postMessage'),!['invalid-state','expired'].includes(kind),kind);
    }
  } finally {
    globalThis.fetch = fetchBeforeCallback;
  }
} finally {
  globalThis.fetch = fetchBeforeSession;
  process.env = original;
}
console.log('Review auth routes: PASS');
