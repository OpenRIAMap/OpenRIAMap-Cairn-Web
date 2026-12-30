import {projectAssetsEnabled,projectConfigurationUrl,type ProjectAssetSource} from '../configRuntime/projectGallery';
import { assertConfigurationIdentity, sha256Bytes, type ConfigurationIdentity } from '../configRuntime/formalConfiguration';
import { stableConfigText } from '../configRuntime/configurationFingerprint';

export type PublicationWebState = { state:'ready'|'waiting'|'superseded'|'error'; message:string; source?:ProjectAssetSource; gallerySha256?:string };
export const publicationTargetLabel = (source?: ProjectAssetSource) => source === 'cos' ? 'COS 正式配置回读' : source === 'web' ? 'Web 生产部署核验' : '正式发布来源核验';
/** Authoritative server mode, independent of this browser's local read preference. */
export async function checkPublicationWebDeployment(expected: ConfigurationIdentity, signal?: AbortSignal, projectAssets=projectAssetsEnabled()): Promise<PublicationWebState> {
  let readMode:ProjectAssetSource|undefined;
  try {
    assertConfigurationIdentity(expected);
    const requestSignal=signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000);
    let gallerySha256: string | undefined;
    const read=async()=>{
      const response=await fetch(projectAssets?'/api/configuration?purpose=map':'/configuration/current.json',{cache:'no-store',signal:requestSignal});
      if(!response.ok)throw Error(`正式配置身份读取失败（HTTP ${response.status}）。`);
      const body=await response.json();readMode=body.projectAssets?.mode??'web';if(readMode!=='cos'&&readMode!=='web')throw Error('服务端发布模式无效。');gallerySha256=body.projectAssets?.gallery??undefined;const identity:unknown=projectAssets?body.identity:body;assertConfigurationIdentity(identity);return identity;
    };
    const mismatch=(identity:ConfigurationIdentity):PublicationWebState => identity.packageId===expected.packageId&&identity.projectId===expected.projectId&&identity.revision>expected.revision
      ? {state:'superseded',source:readMode,message:`${publicationTargetLabel(readMode)}：已进入后续发布 r${identity.revision}，请核对当前正式发布。`}
      : {state:'waiting',source:readMode,message:`${publicationTargetLabel(readMode)}：当前仍是配置 r${identity.revision}／契约 c${identity.contractRevision}。${readMode==='cos'?'等待 COS 正式指针生效；无需等待 Web 重部署。':'等待 Web 生产部署。'}`};
    const current=await read();
    if(stableConfigText(current)!==stableConfigText(expected))return mismatch(current);
    const expectedSource = readMode as ProjectAssetSource, expectedGallery = gallerySha256;
    const response=await fetch(expectedSource==='cos'?projectConfigurationUrl(current.configSha256):current.configUrl,{cache:'no-store',signal:requestSignal});
    if(!response.ok)throw Error(`正式配置读取失败（HTTP ${response.status}）。`);
    if(Number(response.headers.get('content-length'))>64*1024*1024)throw Error('正式配置超过读取大小限制。');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.byteLength>64*1024*1024||await sha256Bytes(bytes)!==expected.configSha256)throw Error('配置字节与正式摘要不一致。');
    if(current.contractRevision>=28){
      const config=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if(config.studioAuthoring){
        const {readAuthoringMaterial}=await import('./formalDefault');
        const restored=await readAuthoringMaterial({identity:current,source:expectedSource,config},requestSignal);
        if(!restored.config.studioWorking)throw Error('正式编辑资料尚未完整回读');
      }
    }
    const after=await read();
    if(stableConfigText(after)!==stableConfigText(expected))return mismatch(after);
    if (readMode !== expectedSource || gallerySha256 !== expectedGallery) throw Error('回读期间发布来源或图库发生变化。');
    return {state:'ready',source:expectedSource,gallerySha256:expectedGallery,message:`${publicationTargetLabel(expectedSource)}通过：配置 r${expected.revision}／契约 c${expected.contractRevision}，完整身份及配置摘要一致。${expectedSource==='cos'?' Web 副本同步另行执行，不影响本次发布完成。':''}`};
  }catch(error){return {state:'error',source:readMode,message:`${publicationTargetLabel(readMode)}尚未确认：${error instanceof Error?error.message:String(error)} 可重试回读，原发布任务保持。`};}
}
