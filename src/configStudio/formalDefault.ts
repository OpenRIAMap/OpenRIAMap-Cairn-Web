import {readLatestVerifiedFormalConfiguration,type FormalConfiguration} from '../configRuntime/formalConfiguration';
import {projectAssetsReadRoot} from '../configRuntime/projectGallery';
import {attachStudio} from './visualLibrary';
import {isOfflineMode} from '../offline/mode';

async function hash(bytes:Uint8Array){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as BufferSource)),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function restoreFormalEditor(value:FormalConfiguration,read:(path:string)=>Promise<Uint8Array>){
 const {identity,config}=value;
 if(!config.studioAuthoring||config.studioWorking)return value;
 if(!/^[0-9a-f]{64}$/.test(identity.manifestSha256)||!/^[0-9a-f]{64}$/.test(identity.configSha256))throw Error('正式配置标识缺失');
 const decode=(b:Uint8Array)=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
 const [manifest,side]=await Promise.all([read('manifest.json'),read('studio.json')]);
 if(await hash(manifest)!==identity.manifestSha256)throw Error('正式清单摘要不符');
 const files=decode(manifest).files as Array<{path:string;sha256:string;byteLength:number}>;
 const member=(path:string)=>files.filter(x=>x.path===path);
 const data=member('studio.json'),body=member('config.json');
 if(data.length!==1||body.length!==1||body[0].sha256!==identity.configSha256||
    data[0].sha256!==await hash(side)||data[0].byteLength!==side.byteLength)throw Error('正式编辑资料与正文不匹配');
 return {...value,config:attachStudio(config,decode(side),identity.configSha256)};
}
export async function fetchFormalDefault(){
 const value=await readLatestVerifiedFormalConfiguration();
 if(!value.config.studioAuthoring)return value;
 if(isOfflineMode())throw Error('请打开已保存的工作区或完整离线配置包，保留原稿');
 return readAuthoringMaterial(value);
}
export async function readAuthoringMaterial(value:FormalConfiguration, signal?:AbortSignal){
 const {identity}=value;
 const deadline=(ms:number)=>signal?AbortSignal.any([signal,AbortSignal.timeout(ms)]):AbortSignal.timeout(ms);
 if(value.source==='cos'){
  const prefix=projectAssetsReadRoot()+'/configuration/studio/'+identity.manifestSha256+'/';
  return restoreFormalEditor(value,async key=>{
   const response=await fetch(prefix+key,{cache:'no-store',redirect:'error',credentials:'omit',signal:deadline(15000)});
   if(!response.ok)throw Error('配套编辑资料读取失败 '+response.status);
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(bytes.length>24*1024*1024)throw Error('配套编辑资料过大');
   return bytes;
  });
 }
 const response=await fetch('/configuration/releases/'+identity.configSha256+'/package.zip',{cache:'no-store',redirect:'error',signal:deadline(30000)});
 if(!response.ok)throw Error('同源完整包未就绪，保留原工作区');
 if(Number(response.headers.get('content-length'))>67108864)throw Error('正式包过大');
 const archive=new File([await response.blob()],'package.zip');
 if(!archive.size)throw Error('同源完整包为空，请检查下载并保留原工作区');
 if(archive.size>67108864)throw Error('正式包过大');
 const {readConfigPackage}=await import('./package');
 await readConfigPackage(archive);
 const zip=await (await import('jszip')).default.loadAsync(await archive.arrayBuffer());
 const body=await zip.file('config.json')!.async('uint8array');
 if(await hash(body)!==identity.configSha256)throw Error('同源配置包与当前配置不一致');
 return restoreFormalEditor(value,path=>zip.file(path)!.async('uint8array'));
}
export async function fetchFormalDefaultConfig(){return (await fetchFormalDefault()).config;}
