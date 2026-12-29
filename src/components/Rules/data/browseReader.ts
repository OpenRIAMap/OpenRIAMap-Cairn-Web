import {OID_PROTOCOL,parseFeatureOid} from '../../../core/project/featureIdentity';
import {getFormalConfiguration} from '../../../configRuntime/formalConfiguration';
import {getRuntimeConfiguration} from '../../../configRuntime/runtimeDataView';
import {check,consume,generator,identity,pathOf,type Ref,type Target} from '../../../hosts/ria/browseWire';
import {indexBrowse} from '../../../hosts/ria/browseIndex';
import {fetchFormalObject,formalObjectLayout} from './formalObjectAccess';
import type {FormalWorldRelease} from './formalReleaseReader';
import type {RuleDataSourceSnapshot as Source} from './formalDataSourceRuntime';
import {readTemporaryRuleSourcesForWorld} from './temporaryRuleSession';
export type Mode='product'|'native';
const overrides=new Set<string>();
const guards=new Set<string>();
export function eligible(s:Source){return s.sourceId==='formal-cos'&&formalObjectLayout(s)==='cos-release-v2'}
export function preferenceKey(s:Source){
 return JSON.stringify(['cairn-browse/1',getRuntimeConfiguration()?.projectId,s.resourceGroupId??'default',s.sourceId]);
}
export function preference(s:Source):Mode{
 if(!eligible(s))return 'native';
 try{if(localStorage.getItem(preferenceKey(s))==='native')return 'native'}catch{/* storage disabled */}
 return 'product';
}
export function activeEdit(s:Source){
 return guards.size>0||readTemporaryRuleSourcesForWorld(s.worldId??'').some(t=>t.enabled);
}
export function chosenMode(s:Source):Mode{
 return overrides.has(preferenceKey(s))||activeEdit(s)?'native':preference(s);
}
export function editing(active:boolean){if(active)guards.add('workspace');else guards.delete('workspace')}
export function commitMode(s:Source,mode:Mode,temporary:boolean){
 if(!eligible(s))return;
 const key=preferenceKey(s);
 if(temporary){overrides.add(key);return}
 localStorage.setItem(key,mode);overrides.delete(key);
}
export async function readProduct(s:Source,world:string,r:FormalWorldRelease,signal:AbortSignal){
 const formal=getFormalConfiguration(),runtime=getRuntimeConfiguration();
 check(eligible(s)&&formal&&runtime&&(!s.remoteWorldId||s.remoteWorldId===world),'source');
 const f=formal.identity;
 check(f.revision===runtime.revision&&runtime.contractRevision===f.contractRevision&&runtime.projectId===f.projectId,'runtime');
 const expected:Target={world,project:f.projectId,group:s.resourceGroupId??'default',release:r.releaseId,content:r.contentSha256!,
  version:r.formalVersion!,binding:r.bindingRevision!,config:f.configSha256,gallery:formal.gallery?.sha256??'',
  contract:f.contractRevision,revision:f.revision,count:Number(r.worldManifest.featureCount),generator};
 const fingerprint=identity(expected);
 const pointer=()=>fetchFormalObject<{format:string,target:Target,manifest:Ref}>(s,'browse/v1/current/'+world+'.json',{signal,timeoutMs:4000});
 const first=await pointer();
 check(first.format==='browse-current/1'&&identity(first.target)===fingerprint,'target');
 const prepared=await consume(expected,first.manifest,ref=>fetchFormalObject(s,pathOf(ref),{
  signal,immutablePart:ref.sha256!==first.manifest.sha256,integrity:{sha256:ref.sha256,byteLength:ref.bytes}}));
 const last=await pointer();
 check(last.format===first.format&&last.manifest.sha256===first.manifest.sha256&&identity(last.target)===fingerprint&&
  getFormalConfiguration()===formal&&getRuntimeConfiguration()===runtime,'changed');
 signal.throwIfAborted();
 if(r.worldManifest.identityProtocol===OID_PROTOCOL){
  const ids=prepared.rows.map(row=>row.OID),prefixes=new Set(ids.map(id=>parseFeatureOid(id)?.prefix));
  check(!prefixes.has(undefined)&&prefixes.size<=1&&new Set(ids).size===ids.length,'oid');
 }
 check(r.effectiveReaderProtocol==='openriamap.formal-release-reader.v4'||!prepared.rows.some(row=>row.Class==='RIL'),'rail-version');
 indexBrowse(prepared);
 return {features:prepared.rows,browseRef:first.manifest.sha256};
}
