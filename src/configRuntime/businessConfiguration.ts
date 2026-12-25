import {webMessage} from '../i18n/web';
import {measuredFetch,readJsonResponse,diagnosticError} from '../feedback/network';
import {assertOnlineOperation} from '../offline/mode';
import { assertConfigurationIdentity, getFormalConfiguration, type ConfigurationIdentity } from './formalConfiguration';
import { requestReviewConfirmation } from '../components/Review/ReviewConfirmationHost';

const identityKeys = ['projectId', 'packageId', 'contractRevision', 'revision', 'configSha256', 'manifestSha256', 'releaseId'] as const;
export function businessIdentitiesMatch(web: ConfigurationIdentity, active: ConfigurationIdentity) { return identityKeys.every(key => web[key] === active[key]); }
function describe(value?: ConfigurationIdentity) { return value ? `${value.projectId} / ${value.packageId}\n配置 r${value.revision} · 契约 c${value.contractRevision}\n发布：${value.releaseId}\nSHA-256：${value.configSha256}` : '未获得可验证身份'; }
/** Called only at review admission / relay upload. No pass cache, timer, startup or capture-revision gate. */
export async function checkBusinessConfiguration(fetcher: typeof fetch = fetch, web: ConfigurationIdentity | undefined = getFormalConfiguration()?.identity): Promise<void> {
  assertOnlineOperation('remote-business');
  if (!web) throw Error(webMessage('web.businessConfiguration.030012527421'));
  let active: ConfigurationIdentity;
  try {
    const response = await measuredFetch('identity',()=>fetcher('/api/configuration?purpose=business', { cache: 'no-store', signal: AbortSignal.timeout(18000) }));
    const value:unknown=await readJsonResponse(response,'identity');
    if(response.headers.get('x-cairn-configuration-authority')!=='scf')throw diagnosticError('identity',response,null,false,'identity');
    try{assertConfigurationIdentity(value);}
    catch(error){
      const info=diagnosticError('identity',response,null,false,'identity');
      // The validator's two controlled errors already explain the corrective
      // action. Never include arbitrary URL parser or network error details.
      if(error instanceof Error && error.name==='Error')info.message=error.message+' · '+info.message;
      throw info;
    }
    active=value;
  } catch (error) { throw Error(webMessage('web.businessConfiguration.b80bd9f4eeee',{value0:String(String(error))})); }
  if (!businessIdentitiesMatch(web, active)) throw Error(webMessage('web.businessConfiguration.9d5fc6bd05c2',{value0:String(describe(web)),value1:String(describe(active))}));
}
export async function requireBusinessConfiguration(): Promise<void> {
  try { await checkBusinessConfiguration(); }
  catch (error) { await requestReviewConfirmation({ title: '配置一致性检查未通过', message: error instanceof Error ? error.message : String(error), confirmLabel: webMessage('web.businessConfiguration.3fd47edce45b'), cancelLabel: webMessage('web.businessConfiguration.572cf45ba436'), tone: 'rose' }); throw error; }
}
