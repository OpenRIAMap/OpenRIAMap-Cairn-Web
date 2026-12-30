import {digest,identifier,keys,readJson,record} from '../core/configuration/index';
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


// Versioned authoring data travels separately from executable display values.
// A binding identifies the definition owner, never a derived classification.
export type VisualValues=Record<string,string|number|boolean>;
export type VisualPreset={id:string;label:string;origin:'builtin'|'project';version:string;geometry:string;
 representation:string;template:string;variantTemplates?:Record<string,string>;base:VisualValues;variants:Record<string,VisualValues>};
export type VisualBinding={key:string;definition:string;version:string;variant:string;fixed:VisualValues};
export type VisualLibrary={format:'b1/1';definitions:VisualPreset[];bindings:VisualBinding[]};
export const visualSlots={
 fontSize:'label.style.size',offsetX:'label.offsetX',offsetY:'label.offsetY',font:'label.style.family',
 iconSize:'style.pointSymbol.icon.item.sizePx',radius:'style.pointSymbol.fallback.size',width:'style.weight',
 opacity:'style.strokeOpacity',fillOpacity:'style.fillOpacity',outline:'style.stroke.color',fill:'style.fill.color',
 placement:'label.candidatePlacement',textHalo:'style.halo.widthPx',cap:'style.lineCap',join:'style.lineJoin',
 dash:'style.dashPreset',bold:'label.style.modifiers.bold',italic:'label.style.modifiers.italic'
} as const;
const b1assert=(test:unknown,reason:string)=>{if(!test)throw Error('B1 · '+reason)};
const b1shape=(o:any,fields:string)=>b1assert(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(' ')===fields.split(' ').sort().join(' '),'资料字段不完整或超出范围');
const b1name=(k:unknown)=>typeof k==='string'&&k.length>0&&k.length<=160&&!['prototype','constructor','__proto__'].includes(k);
const b1slots=(o:VisualValues)=>{
 b1assert(o&&typeof o==='object'&&!Array.isArray(o),'参数须为对象');
 for(const [k,v] of Object.entries(o)){
  b1assert(Object.prototype.hasOwnProperty.call(visualSlots,k),'无权调整 '+k);
  if(['bold','italic'].includes(k))b1assert(typeof v==='boolean',k);
  else if(['font','placement','outline','fill','cap','join','dash'].includes(k))b1assert(b1name(v),k);
  else b1assert(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=4096&&
    (k.startsWith('offset')||v>=0)&&(!/opacity/i.test(k)||v<=1)&&(!['fontSize','iconSize'].includes(k)||v>0),k);
 }
};
export function inspectVisualLibrary(library:VisualLibrary){
 b1shape(library,'format definitions bindings');
 b1assert(library.format==='b1/1'&&Array.isArray(library.definitions)&&Array.isArray(library.bindings)&&library.bindings.length<=50000&&library.definitions.length<=4096,'版本或数量异常');
 const defs=new Map<string,VisualPreset>(),seen=new Set<string>();
 for(const d of library.definitions){
  const overrides=Object.prototype.hasOwnProperty.call(d,'variantTemplates');
  b1shape(d,'id label origin version geometry representation template base variants'+(overrides?' variantTemplates':''));
  if(overrides){
   b1assert(d.variantTemplates&&typeof d.variantTemplates==='object'&&!Array.isArray(d.variantTemplates),'模板覆盖不是映射');
   for(const [id,t] of Object.entries(d.variantTemplates!))
    b1assert(b1name(id)&&b1name(t)&&Object.prototype.hasOwnProperty.call(d.variants,id),'变体模板不存在');
  }
  b1assert([d.id,d.label,d.template,d.representation].every(b1name)&&['Point','LineString','Polygon'].includes(d.geometry)&&
   ['builtin','project'].includes(d.origin)&&typeof d.version==='string'&&/^\d+\.\d+\.\d+$/.test(d.version)&&!defs.has(d.id),'定义重复或版本异常');
  b1slots(d.base);
  b1assert(d.variants&&typeof d.variants==='object'&&!Array.isArray(d.variants)&&Object.keys(d.variants).length>0,'缺少变体');
  for(const [id,v]of Object.entries(d.variants)){b1assert(b1name(id),'非法变体');b1slots(v)}
  defs.set(d.id,d);
 }
 for(const b of library.bindings){
  b1shape(b,'key definition version variant fixed');
  const d=defs.get(b.definition);
  b1assert(typeof b.key==='string'&&!seen.has(b.key)&&d&&d.version===b.version&&b1name(b.variant)&&Object.prototype.hasOwnProperty.call(d.variants,b.variant),'重复、悬空引用或版本漂移');
  b1slots(b.fixed);seen.add(b.key);
 }
 return defs;
}
export function visualOwner(c:{projectId:string;packageId:string},node:string,geometry:string,id:string){
 return JSON.stringify([c.projectId,c.packageId,node,geometry,id]);
}
export function currentAppearance(rule:any):VisualValues{
 const slots:VisualValues={};
 for(const [k,path]of Object.entries(visualSlots)){
  if((k==='fill'||k==='outline')&&rule.style?.[k==='fill'?'fill':'stroke']?.mode!=='fixed')continue;
  const v=path.split('.').reduce((obj,p)=>obj?.[p],rule);
  if(['number','string','boolean'].includes(typeof v))slots[k]=v;
 }
 return slots;
}
export function expandAppearance<R>(rule:R,geometry:string,d:VisualPreset,b:VisualBinding):R{
 const r:any=copy(rule);
 b1assert(r.representation!=='hidden'&&d.geometry===geometry&&d.representation===r.representation&&
 d.id===b.definition&&b.version===d.version&&Object.prototype.hasOwnProperty.call(d.variants,b.variant),'原几何、表示或变体不兼容');
 const available=currentAppearance(r);
 const slots={...d.base,...d.variants[b.variant],...b.fixed};
 b1slots(slots);
 for(const [k,v]of Object.entries(slots)){
  if(!Object.prototype.hasOwnProperty.call(available,k)){
   b1assert(!Object.prototype.hasOwnProperty.call(b.fixed,k),'固定项已失效 '+k);
   continue; // no new icon, image binding, field colour, visibility or disabled part
  }
  const parts=visualSlots[k as keyof typeof visualSlots].split('.');
  const last=parts.pop()!;
  parts.reduce((x,p)=>x[p],r)[last]=v;
 }
 r.logic={...r.logic,templateId:d.variantTemplates?.[b.variant]??d.template};
 return r as R;
}
export function portableVisuals(lib:VisualLibrary,keys:readonly string[]):VisualLibrary{
 inspectVisualLibrary(lib);
 const bindings=lib.bindings.filter(b=>keys.includes(b.key));
 const needed=new Set(bindings.map(b=>b.definition));
 return copy({format:'b1/1',definitions:lib.definitions.filter(d=>needed.has(d.id)),bindings});
}
