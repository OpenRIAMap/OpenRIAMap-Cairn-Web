import {digest,identifier,keys,readJson,record} from '../core/configuration/material';
import {addressKey,checked,copy,nextToken,type Address,type Workspace} from './model';

export type Fingerprint=(text:string)=>Promise<{sha256:string;byteLength:number}>;
type Ref={ref:string;sha256:string;byteLength:number;mediaType:'application/json'};
type Manifest=Address&{format:'studio.workspace/1';generation:number;scope:string[];
  base:Ref;working:Ref;buffers:Ref[];resources:Ref[];frozenCandidate?:Ref};
type Packet={manifest:Manifest;manifestSha256:string;files:Record<string,string>};

function noCredentials(value:unknown){
  if(typeof value==='string'&&/(?:[?&](?:q-signature|x-amz-signature|x-cos-security-token)=|^Bearer [^ ]+)/i.test(value))throw Error('CREDENTIAL_FORBIDDEN');
  if(!record(value)&&!Array.isArray(value))return;
  for(const [key,item] of Object.entries(value)){
    if(/^(?:__proto__|password|cookie|set-cookie|authorization|credentials|accessToken|refreshToken|sessionToken|grant|secretKey|privateKey|signedUrl|uploadUrl|receipt)$/i.test(key))
      throw Error('CREDENTIAL_FORBIDDEN');
    noCredentials(item);
  }
}
function verifyRef(ref:Ref){
  if(!record(ref)||!keys(ref,['ref','sha256','byteLength','mediaType'])||ref.mediaType!=='application/json'||
      !digest(ref.sha256)||!Number.isSafeInteger(ref.byteLength)||ref.byteLength<0)throw Error('WORKSPACE_REF_INVALID');
}
// Separate objects, never a path resolver. The digest binds the UTF-8 file text including whitespace.
export async function exportWorkspace(source:Workspace,hash:Fingerprint):Promise<Packet>{
  const w=checked(copy(source));
  const files:Record<string,string>={};
  async function part(ref:string,value:unknown):Promise<Ref>{
    noCredentials(value);
    const text=JSON.stringify(value);
    files[ref]=text;
    const out={ref,...await hash(text),mediaType:'application/json' as const};
    verifyRef(out);return out;
  }
  const parts=(kind:string,map:Record<string,string>)=>Promise.all(Object.entries(map).map(([key,text],i)=>part(kind+'/'+i,{key,text})));
  const manifest:Manifest={format:'studio.workspace/1',projectId:w.projectId,environmentId:w.environmentId,workspaceId:w.workspaceId,
    generation:w.generation,scope:w.scope,base:await part('base',w.base),
    working:await part('working',{config:w.config,audit:w.audit,session:w.session,baseUnknown:w.baseUnknown}),
    buffers:await parts('buffers',w.buffers),resources:await parts('resources',w.resources)};
  if(w.frozenCandidate)manifest.frozenCandidate=await part('candidate',w.frozenCandidate);
  return {manifest,manifestSha256:(await hash(JSON.stringify(manifest))).sha256,files};
}
export async function importWorkspace(text:string,hash:Fingerprint,expected?:Address):Promise<Workspace>{
  const raw=readJson(text);
  if(!record(raw)||!keys(raw,['manifest','manifestSha256','files'])||!record(raw.manifest)||!record(raw.files))throw Error('WORKSPACE_PACKET_INVALID');
  const {manifest:m,files,manifestSha256}=raw as Packet;
  if(m.format!=='studio.workspace/1'||!keys(raw.manifest,['format','projectId','environmentId','workspaceId','generation','scope','base','working','buffers','resources'],['frozenCandidate'])||
     !Array.isArray(m.buffers)||!Array.isArray(m.resources)||!digest(manifestSha256)||
     manifestSha256!==(await hash(JSON.stringify(m))).sha256)throw Error('WORKSPACE_MANIFEST_INVALID');
  if(expected&&addressKey(m)!==addressKey(expected))throw Error('WORKSPACE_MISMATCH');
  const used=new Set<string>();
  async function load(ref:Ref,name:string){
    verifyRef(ref);
    if(ref.ref!==name||used.has(name)||typeof files[name]!=='string')throw Error('WORKSPACE_FILE_MISSING');
    used.add(name);
    const result=await hash(files[name]);
    if(result.sha256!==ref.sha256||result.byteLength!==ref.byteLength)throw Error('WORKSPACE_DIGEST_MISMATCH');
    const value=readJson(files[name]);
    if(!record(value))throw Error('WORKSPACE_FILE_INVALID');
    noCredentials(value);
    return value;
  }
  async function list(kind:string,refs:Ref[]){
    const pairs=await Promise.all(refs.map(async(ref,i)=>{
      const row=await load(ref,kind+'/'+i);
      if(!keys(row,['key','text'])||!identifier(row.key)||typeof row.text!=='string')throw Error('WORKSPACE_FILE_INVALID');
      return [row.key,row.text] as const;
    }));
    if(new Set(pairs.map(([k])=>k)).size!==refs.length)throw Error('WORKSPACE_DUPLICATE');
    return Object.fromEntries(pairs);
  }
  const working=await load(m.working,'working');
  if(!keys(working,['config','audit'],['baseUnknown','session']))throw Error('WORKSPACE_FILE_INVALID');
  const result={projectId:m.projectId,environmentId:m.environmentId,workspaceId:m.workspaceId,generation:m.generation,
    scope:m.scope,base:await load(m.base,'base'),...working,buffers:await list('buffers',m.buffers),
    resources:await list('resources',m.resources),...('frozenCandidate'in m?{frozenCandidate:await load(m.frozenCandidate!,'candidate')}:{})};
  if(used.size!==Object.keys(files).length)throw Error('WORKSPACE_EXTRA_FILES');
  return checked(result as unknown as Workspace);
}

export interface StoragePort{
  read(key:string):Promise<{token:number;text:string}|undefined>;
  /** Compare token and replace atomically, including the first write. */
  replace(key:string,expected:number,text:string):Promise<number>;
}
export function workspaceStore(port:StoragePort,hash:Fingerprint){
  return {
    async read(address:Address){
      const item=await port.read(addressKey(address));
      if(!item)return;
      nextToken(item.token,item.token);
      return {token:item.token,workspace:await importWorkspace(item.text,hash,address)};
    },
    async save(workspace:Workspace,expected:number){
      // A token proves freshness, not readability. Do not let a downgraded client
      // erase a newer envelope, damaged content or another project's workspace.
      const key=addressKey(workspace);
      const packet=await exportWorkspace(workspace,hash);
      const previous=await port.read(key);
      const token=nextToken(previous?.token??0,expected);
      if(previous)await importWorkspace(previous.text,hash,packet.manifest);
      // Another editor can write during validation. The port must still compare
      // the original token atomically at the point of replacement.
      const actual=await port.replace(key,expected,JSON.stringify(packet));
      if(actual!==token)throw Error('WORKSPACE_TOKEN_MISMATCH');
      return actual;
    }
  };
}
