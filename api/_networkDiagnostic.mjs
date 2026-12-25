import {randomUUID} from 'node:crypto';
import {safeCauses} from './_configurationPublicationFailure.mjs';

function classify(error, stage) {
  const {names,codes}=safeCauses(error);
  const has=pattern=>codes.some(code=>pattern.test(code));
  const category=names.includes('TimeoutError')||has(/TIMEOUT|TIMEDOUT/)?'timeout':
    has(/ENOTFOUND|EAI_AGAIN/)?'dns':has(/TLS|CERT|VERIFY_LEAF|SIGNED_CERT/)?'tls':
    has(/RESET|REFUSED|SOCKET|EPIPE|UNREACH/)?'connection':
    stage==='parse'?'invalid-response':stage==='identity'?'identity':stage==='http'?'http':'unavailable';
  return {category,names,codes};
}

// Callers supply a normalized operation. Never copy a URL, exception text,
// arbitrary header, input object or response body to diagnostic logs.
export async function diagnosedJson(operation, send, validate, configuration=false) {
  const diagnosticId=randomUUID(), start=performance.now(), elapsed=()=>Math.round(performance.now()-start);
  let response, headersMs,bodyMs,stage='forward',payload;
  try {
    response=await send(diagnosticId);
    headersMs=elapsed();
    stage='body';
    if(typeof response.text==='function'){
      const text=await response.text();
      bodyMs=elapsed()-headersMs;
      stage='parse';
      payload=JSON.parse(text);
    }else{
      stage='parse';
      payload=await response.json();
    }
    if(response.ok===false||response.status>=400){stage='http';throw Error();}
    if(validate){stage='identity';if(!validate(payload))throw Error();}
    return {status:response.status,payload};
  }catch(error){
    const {names,codes,category}=classify(error,stage);
    const status=response?.status>=400&&response.status<=599?response.status:configuration?503:502;
    const diagnostic={diagnosticId,stage,category,elapsedMs:elapsed(),headersMs,bodyMs,upstreamStatus:response?.status};
    const region=process.env.VERCEL_REGION;
    const request=response?.headers?.get?.('x-request-id');
    console.error(JSON.stringify({event:'cairn-forward-failed',operation,...diagnostic,names,codes,
      region:/^[a-z0-9-]{2,20}$/.test(region??'')?region:undefined,
      upstreamRequestId:/^[a-f0-9-]{12,64}$/i.test(request??'')?request:undefined}));
    const storage=payload?.diagnostic;
    const details=storage?.category==='storage'?{
      diagnostic:{category:'storage',...Object.fromEntries(['operation','scope','stage','providerCode','providerRequestId'].flatMap(key=>
        typeof storage[key]==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(storage[key])?[[key,storage[key]]]:[])),
        ...(Number.isSafeInteger(storage.providerStatusCode)?{providerStatusCode:storage.providerStatusCode}:{})}
    }:{};
    const code=configuration?'formal-configuration-unavailable':stage==='http'&&
      /^(?:role|review|relay|invalid|maintenance|data|dispatcher|world|project|configuration|contribution|archive|submit|authentication|release)-[a-z0-9_-]{1,100}$/.test(payload?.error??'')?payload.error:'review-control-'+category;
    // Keep approved domain diagnostics for existing consumers.
    return {status,payload:{...(stage==='http'&&!configuration?details:{}),
      error:code,diagnosticId,network:diagnostic}};
  }
}
