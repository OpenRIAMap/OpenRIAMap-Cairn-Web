import { randomUUID } from 'node:crypto';
import { safeCauses } from './_configurationPublicationFailure.mjs';

const transient = new Set(['ETIMEDOUT','ESOCKETTIMEDOUT','UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT','ECONNRESET','ECONNREFUSED','EPIPE','UND_ERR_SOCKET','EAI_AGAIN','EHOSTUNREACH','ENETUNREACH']);
const gateway = new Set([502,503,504]);

function classify(error, stage) {
  const {names,codes}=safeCauses(error);
  const has=pattern=>codes.some(code=>pattern.test(code));
  const category=has(/TLS|CERT|VERIFY_LEAF|SIGNED_CERT/)?'tls':
    names.includes('TimeoutError')||has(/TIMEOUT|TIMEDOUT/)?'timeout':
    has(/ENOTFOUND|EAI_AGAIN/)?'dns':has(/RESET|REFUSED|SOCKET|EPIPE|UNREACH/)?'connection':
    stage==='parse'?'invalid-response':stage==='identity'?'identity':stage==='http'?'http':'unavailable';
  return {category,names,codes};
}

// Only replay audited, side-effect-free operations. Several apparently read-only
// review operations (including list) write audit records. Never infer from HTTP.
function readBudget(operation, action) {
  switch (operation) {
    case 'contribution-audit-query':
    case 'contribution-audit-detail':
    case 'contribution-audit-coverage':
    case 'identity': return 25000;
    case 'configuration-static-read': return 10000;
    case 'configuration-active-read': return 15000;
    case 'public-release-feed':
    case 'public-release-detail': return 25000;
    case 'maintenance': return action === 'inspect' ? 25000 : 0;
    default: return 0;
  }
}

export function diagnosticIdFor(id) {
  return typeof id==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id) ? id : randomUUID();
}

function providerDetails(network, id, attempt) {
  if (network?.diagnosticId !== id || network.attempt !== attempt ||
      !['github-token','github-team'].includes(network.stage)) return {};
  const category=['dns','tls','connection','timeout','http','invalid-response','unavailable'].includes(network.category)
    ? network.category : 'unavailable';
  const status=network.providerStatus;
  return {providerStage:network.stage,providerCategory:category,
    ...(Number.isInteger(status)&&status>=100&&status<=599?{providerStatus:status}:{}),
    ...safeProviderCode(network.code)};
}

function safeProviderCode(code) {
  const known=safeCauses({code}).codes[0];
  return known ? {providerCode:known} : {};
}

function retryable(d, names, codes, payload, response) {
  if (names.includes('AbortError') || d.category==='tls' || response?.headers?.get?.('retry-after')) return false;
  if (d.upstreamStatus >= 400) {
    if (d.providerStage && d.upstreamStatus===500 && payload?.error==='dispatcher-failed') {
      if (payload.network.retryAfter === true || d.providerCategory === 'tls') return false;
      return d.providerStatus ? gateway.has(d.providerStatus) :
        d.providerCategory==='timeout'||transient.has(d.providerCode);
    }
    // Gateway failures may be HTML. Domain errors, throttling and denials are final.
    return gateway.has(d.upstreamStatus) && !payload?.diagnostic &&
      (!payload?.error || ['bad-gateway','gateway-timeout','service-unavailable'].includes(payload.error));
  }
  return ['forward','body'].includes(d.stage) && (names.includes('TimeoutError') || codes.some(c=>transient.has(c)));
}

function failedPayload(payload, diagnostic, configuration) {
  const {stage,category,diagnosticId}=diagnostic;
  const storage=payload?.diagnostic;
  const details=storage?.category==='storage'?{
    diagnostic:{category:'storage',...Object.fromEntries(['operation','scope','stage','providerCode','providerRequestId'].flatMap(key=>
      typeof storage[key]==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(storage[key])?[[key,storage[key]]]:[])),
      ...(Number.isSafeInteger(storage.providerStatusCode)?{providerStatusCode:storage.providerStatusCode}:{})}
  }:{};
  const code=configuration?'formal-configuration-unavailable':stage==='http'&&typeof payload?.error==='string'&&
    /^(?:role|review|relay|invalid|maintenance|data|dispatcher|world|project|configuration|contribution|archive|submit|authentication|release|audit|gallery|github|authorization|storage|cos|team|package|unsupported|workflow)-[a-z0-9_-]{1,120}$/.test(payload.error)?payload.error:'review-control-'+category;
  const ref=code==='dispatcher-command-pending' && typeof payload?.deliveryId==='string' &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(payload.deliveryId) ? {deliveryId:payload.deliveryId} : {};
  return {...(stage==='http'&&!configuration?details:{}),...ref,error:code,diagnosticId,network:diagnostic};
}

// A single deadline and at most two attempts, each signed anew. Never log the
// URL, principal, cookies, signed request, provider messages or response body.
export async function diagnosedJson(operation, send, validate, configuration=false, options={}) {
  const diagnosticId=diagnosticIdFor(options.diagnosticId);
  const start=performance.now(), elapsed=()=>Math.round(performance.now()-start);
  const budget=readBudget(operation,options.action);
  const region=process.env.VERCEL_REGION;
  const context={diagnosticId,operation:typeof operation==='string'&&/^[a-z-]{1,64}$/.test(operation)?operation:'unknown',
    region:/^[a-z0-9-]{2,20}$/.test(region??'')?region:undefined};
  for (let attempt=1;;attempt++) {
    const began=elapsed();
    const limit=operation==='configuration-static-read'?6000:operation==='configuration-active-read'?10000:14000;
    const signal=budget?AbortSignal.timeout(Math.max(1,Math.min(limit,budget-began))):undefined;
    let response,headersMs,bodyMs,stage='forward',payload;
    const timing=()=>({diagnosticId,attempt,elapsedMs:elapsed(),attemptMs:elapsed()-began,
      headersMs,bodyMs,upstreamStatus:response?.status});
    try {
      console.info(JSON.stringify({event:'cairn-forward-started',...context,attempt,elapsedMs:began}));
      response=await send(diagnosticId,attempt,signal);
      headersMs=elapsed()-began;
      stage='body';
      if(typeof response.text==='function'){
        const text=await response.text();
        bodyMs=elapsed()-began-headersMs;
        stage='parse';
        payload=JSON.parse(text);
      } else {
        stage='parse';
        payload=await response.json();
      }
      if(response.ok===false||response.status>=400){stage='http';throw Error();}
      if(validate){stage='identity';if(!validate(payload))throw Error();}
      console.info(JSON.stringify({
        event:'cairn-forward-completed',...context,...timing()}));
      return {status:response.status??200,payload};
    }catch(error){
      const {names,codes,category}=classify(error,stage);
      const status=response?.status>=400&&response.status<=599?response.status:configuration?503:502;
      const diagnostic={...timing(),stage,category,...(codes[0]?{code:codes[0]}:{}),...providerDetails(payload?.network,diagnosticId,attempt)};
      const retry=attempt===1 && budget-elapsed()>1250 && retryable(diagnostic,names,codes,payload,response);
      const request=response?.headers?.get?.('x-request-id');
      console.error(JSON.stringify({event:'cairn-forward-failed',...context,...diagnostic,names,codes,retry,
        upstreamRequestId:/^[a-f0-9-]{12,64}$/i.test(request??'')?request:undefined}));
      if(retry) {
        await new Promise(resolve=>setTimeout(resolve,150+Math.floor(Math.random()*100)));
        if (budget-elapsed()>=1000) continue;
      }
      return {status,payload:failedPayload(payload,diagnostic,configuration)};
    }
  }
}

export function forwardDispatcher(body, base, secret, sign, fetcher, options={}) {
  return diagnosedJson(body.operation, (id,attempt,signal)=>{
    const signed=sign(body,secret);
    return fetcher(base.replace(/\/$/,'')+'/v1/review-intents', {
      method:'POST', redirect:'error', signal,
      headers:{'content-type':'application/json','x-cairn-timestamp':signed.timestamp,
        'x-cairn-signature':signed.signature,'x-cairn-diagnostic':id,'x-cairn-attempt':String(attempt)},
      body:JSON.stringify(body),
    });
  },options.validate,options.configuration,{diagnosticId:options.diagnosticId,action:body.request?.action});
}
