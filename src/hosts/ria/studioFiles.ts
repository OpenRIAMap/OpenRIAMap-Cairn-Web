import {checked,exportWorkspace,importWorkspace,copy,type Fingerprint,type Workspace} from '../../studioCore';
import {readJson,record} from '../../core/configuration/material';
import type {WorkspaceCheckpoint} from '../../configStudio/workspaceTypes';
import {verifyCachedProjectGallery} from '../../configRuntime/projectGallery';
import {sha256Bytes} from '../../configRuntime/configurationVerification';
import {readEditAudit} from '../../configStudio/editAudit';

export const fingerprint:Fingerprint=async text=>{
  const bytes=new TextEncoder().encode(text);
  return {byteLength:bytes.byteLength,sha256:await sha256Bytes(bytes)};
};
function encodeOriginal(bytes:Uint8Array){
  let data='';
  for(let i=0;i<bytes.length;i+=16384)data+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(data);
}

/** This adapter is deliberately one-way with respect to authorization and live job IDs. */
export async function portableCopy(value:WorkspaceCheckpoint,workspaceId:string,environmentId='ria'){
  if(value.schemaVersion!=='cairnmap.studio-workspace.v1')throw Error('WORKSPACE_FORMAT_UNKNOWN');
  const {baselineIdentity,baselineSource,editAudit,importedEditAudit,importedDiagnostic,updatedAt}=value;
  const {original,...migration}=value.migration??{};
  const resources:Record<string,string>={};
  if(value.baselineGallery){
    await verifyCachedProjectGallery(value.baselineGallery);
    resources.gallery=JSON.stringify(value.baselineGallery);
  }
  if(original){
    if(await sha256Bytes(original.bytes)!==original.sha256)throw Error('ORIGINAL_DIGEST_MISMATCH');
    resources.original=encodeOriginal(original.bytes);
  }
  const scope=['ria.studio'];
  const frozen=value.frozen;
  const w:Workspace=checked(copy({
    projectId:value.config.projectId,environmentId,workspaceId,scope,
    config:value.config,base:value.baselineConfig??value.config,baseUnknown:!value.baselineConfig,
    generation:value.generation,resources,buffers:value.inputBuffers??{},audit:[],
    session:{schemaVersion:value.schemaVersion,editing:value.session,updatedAt,baselineIdentity,baselineSource,editAudit,
      importedEditAudit,importedDiagnostic,migration:value.migration?migration:undefined,
      original:original?{name:original.name,type:original.type,sha256:original.sha256}:undefined},
    frozenCandidate:frozen?{config:frozen.config,generation:frozen.generation,scope,audit:[],resources}:undefined
  }));
  return exportWorkspace(w,fingerprint);
}

export async function restorePortable(text:string):Promise<WorkspaceCheckpoint>{
  const w=await importWorkspace(text,fingerprint);
  if(w.environmentId!=='ria'||w.scope.length!==1||w.scope[0]!=='ria.studio'||!record(w.session)||
      w.session.schemaVersion!=='cairnmap.studio-workspace.v1')throw Error('WORKSPACE_MISMATCH');
  type Sidecar=Pick<WorkspaceCheckpoint,'updatedAt'|'baselineIdentity'|'baselineSource'|'editAudit'|'importedEditAudit'|'importedDiagnostic'|'migration'>;
  const s=w.session as unknown as Sidecar&{editing?:WorkspaceCheckpoint['session'];original?:{name:string;type:string;sha256:string}};
  if(s.baselineIdentity&&(s.baselineIdentity.projectId!==w.projectId||s.baselineIdentity.packageId!==w.config.packageId||
    (!w.baseUnknown&&s.baselineIdentity.revision!==w.base.revision)))throw Error('BASELINE_MISMATCH');
  if(Object.keys(w.resources).some(k=>!['original','gallery'].includes(k))||!!s.original!==('original'in w.resources))
    throw Error('WORKSPACE_RESOURCES_INVALID');
  const gallery='gallery'in w.resources?readJson(w.resources.gallery) as WorkspaceCheckpoint['baselineGallery']:undefined;
  await verifyCachedProjectGallery(gallery);
  const migration=s.migration?copy(s.migration):undefined;
  if(s.original){
    const bytes=Uint8Array.from(atob(w.resources.original),x=>x.charCodeAt(0));
    if(!migration||await sha256Bytes(bytes)!==s.original.sha256)throw Error('ORIGINAL_DIGEST_MISMATCH');
    migration.original={...s.original,bytes};
  }
  await readEditAudit(s.editAudit,w.config);
  if(s.importedEditAudit)await readEditAudit(s.importedEditAudit.audit,s.importedEditAudit.sourceConfig);
  const detached=w.frozenCandidate;
  // A restored frozen copy is historical evidence only. Do not restore a remotely usable job.
  return {schemaVersion:'cairnmap.studio-workspace.v1',generation:w.generation,config:w.config,
    baselineConfig:w.baseUnknown?undefined:w.base,baselineGallery:gallery,baselineIdentity:s.baselineIdentity,
    baselineSource:s.baselineSource,updatedAt:s.updatedAt,session:s.editing,inputBuffers:w.buffers,
    editAudit:s.editAudit,importedEditAudit:s.importedEditAudit,importedDiagnostic:s.importedDiagnostic,migration,
    frozen:detached?{config:detached.config,generation:detached.generation,jobId:'',requestId:'',snapshotHash:'',archiveHash:''}:undefined};
}
