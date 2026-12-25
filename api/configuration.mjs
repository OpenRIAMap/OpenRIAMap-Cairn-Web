import {diagnosedJson, diagnosticIdFor, forwardDispatcher} from './_networkDiagnostic.mjs';
import baseline from '../public/configuration/current.json' with { type: 'json' };
import {signDispatcherRequest} from './review-relay-transfer.mjs';

/** Trusted deployment binding, deliberately independent of uploaded review settings. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method-not-allowed' });
  const map = req.query?.purpose === 'map' || new URL(req.url ?? '/', 'https://cairn.invalid').searchParams.get('purpose') === 'map';
  const business = req.query?.purpose === 'business' || new URL(req.url ?? '/', 'https://cairn.invalid').searchParams.get('purpose') === 'business';
  if (business && process.env.CAIRN_CONFIGURATION_RUNTIME_ENABLED !== 'true') return res.status(503).json({error:'configuration-runtime-not-active'});
  if(process.env.CAIRN_CONFIGURATION_RUNTIME_ENABLED==='true'){
    try{
      const base=process.env.CAIRN_CONTROL_API_BASE,secret=process.env.CAIRN_BROKER_TO_DISPATCHER_SECRET;
      if(!base||!secret)throw Error('configuration-broker-not-configured');
      const diagnosticId=diagnosticIdFor();
      res.setHeader('X-Cairn-Diagnostic-Id',diagnosticId);
      const {status,payload:value}=await forwardDispatcher({operation:'configuration-active-read'},
        base,secret,signDispatcherRequest,fetch,{diagnosticId,configuration:true,validate:v=>!!v?.identity?.configSha256});
      if(status>=400)return res.status(status).json(value);
      res.setHeader('X-Cairn-Configuration-Authority','scf');
      return res.status(200).json(map ? {identity:value.identity,projectAssets:value.projectAssets??null} : value.identity);
    }catch{return res.status(503).json({error:'formal-configuration-unavailable'});}
  }
  const target = process.env.CAIRN_CONFIGURATION_ACTIVE_URL;
  if (!target) return process.env.CAIRN_CONFIGURATION_PUBLICATION_ENABLED==='true' ? res.status(503).json({error:'formal-configuration-binding-required'}) : res.status(200).json(baseline);
  try {
    const url = new URL(target);
    if (url.protocol !== 'https:') throw Error('unsafe deployment binding');
    const diagnosticId=diagnosticIdFor();
    res.setHeader('X-Cairn-Diagnostic-Id',diagnosticId);
    const {status,payload:active}=await diagnosedJson('configuration-static-read',(_id,_attempt,signal)=>fetch(url, { signal, cache: 'no-store', redirect: 'error' }),
      v=>v?.schemaVersion==='cairnmap.configuration-active.v1'&&!!v.identity?.configSha256,true,{diagnosticId});
    if(status>=400)return res.status(status).json(active);
    return res.status(200).json(active.identity);
  } catch { return res.status(503).json({ error: 'formal-configuration-unavailable' }); }
}
