// RIA-specific public transport. Only data crosses this boundary. Preserve shared
// edge references (segIndex -> edge), Set membership and Map key types.
import {buildTeleportHubIndex} from '../../core/navigation/teleportHubIndex';
export const generator='ria-browse/1.1';
export const shaPattern=/^[0-9a-f]{64}$/;
export const components=['map','search','rail','road','teleport','links'] as const;
export type Part=typeof components[number];
export type Target={project:string;world:string;group:string;release:string;version:number;binding:number;
 content:string;config:string;gallery:string;revision:number;contract:number;count:number;generator:string};
export type Ref={sha256:string;bytes:number};
export type Manifest={format:'browse/1';target:Target;parts:Record<Part,Ref[]>};
export function check(ok:unknown,reason='invalid'):asserts ok {if(!ok)throw Error('browse-'+reason)}
export function identity(t:Target){
 for(const k of [t.content,t.config,t.gallery])check(typeof k==='string'&&shaPattern.test(k),'identity');
 for(const k of [t.project,t.group,t.release,t.world])check(typeof k==='string'&&/^[\w][\w.-]{0,127}$/.test(k),'scope');
 for(const k of [t.version,t.binding,t.revision,t.contract])check(Number.isSafeInteger(k)&&k>0,'version');
 check(Number.isSafeInteger(t.count)&&t.count>=0&&t.generator===generator,'generator');
 return JSON.stringify([t.project,t.group,t.world,t.release,t.version,t.binding,t.content,t.config,t.gallery,t.contract,t.revision,t.count,t.generator]);
}
export function validRef(r:Ref){check(r&&typeof r.sha256==='string'&&shaPattern.test(r.sha256)&&Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=64*1024*1024,'object');return r}
export const pathOf=(r:Ref)=>'browse/v1/blobs/'+validRef(r).sha256+'.json';
export function verifyManifest(m:Manifest,expected:Target){
 check(m?.format==='browse/1'&&identity(m.target)===identity(expected),'mismatch');
 for(const k of components){
  const parts=m.parts[k];check(Array.isArray(parts)&&parts.length>0&&parts.length<16384&&(k==='map'||parts.length===1),'coverage');
  parts.forEach(validRef)
 }
}
export function packGraph(value:unknown){
 const seen=new Map<object,number>(),table:unknown[]=[];
 function pack(x:any):unknown{
  if(x===undefined)return [];
  if(x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x))return x;
  check(typeof x==='object','non-data');
  if(seen.has(x))return [seen.get(x)];
  const id=table.length;seen.set(x,id);table.push(null);
  if(x instanceof Map)table[id]=['m',Array.from(x,([k,v])=>[pack(k),pack(v)])];
  else if(x instanceof Set)table[id]=['s',Array.from(x,pack)];
  else if(Array.isArray(x))table[id]=['a',x.map(pack)];
  else {check(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null,'object-type');
   table[id]=['o',Object.entries(x).map(([k,v])=>[k,pack(v)])]}
  return [id]
 }
 return {format:'topology/1',root:pack(value),table}
}
export function unpackGraph(wire:any){
 check(wire?.format==='topology/1'&&Array.isArray(wire.table),'graph');
 const refs=wire.table.map(([kind,values]:any[])=>{
  check(Array.isArray(values)&&['m','s','a','o'].includes(kind),'tag');
  return kind==='m'?new Map():kind==='s'?new Set():kind==='a'?[]:{}
 });
 function get(x:any){
  if(!Array.isArray(x)){check(x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x),'atom');return x}
  if(!x.length)return undefined;
  check(x.length===1&&Number.isSafeInteger(x[0])&&x[0]>=0&&x[0]<refs.length,'reference');
  return refs[x[0]]
 }
 wire.table.forEach(([kind,items]:any[],i:number)=>{
  const dst=refs[i];
  for(const v of items){
   if(kind==='s')dst.add(get(v));
   else if(kind==='a')dst.push(get(v));
   else if(kind==='m'){check(!dst.has(get(v[0])),'duplicate');dst.set(get(v[0]),get(v[1]))}
   else {check(typeof v[0]==='string'&&!['__proto__','constructor','prototype'].includes(v[0])&&!Object.prototype.hasOwnProperty.call(dst,v[0]),'key');dst[v[0]]=get(v[1])}
  }
 });
 return get(wire.root)
}
export type Row=Record<string,any>;
export type Prepared={rows:Row[];search:Map<string,any>;hints:Map<string,any>;network:any;target:Target;cells:Map<string,Set<number>>};
export function restoreWorld(m:Manifest,expected:Target,values:Record<Part,any[]>):Prepared{
 verifyManifest(m,expected);
 for(const k of components)check(values[k].length===m.parts[k].length,'coverage');
 const rows:Row[]=[],ids=new Set<string>(),hints=new Map<string,any>(),cells=new Map<string,Set<number>>();
 for(const block of values.map){
  check(block.format==='features/1'&&Array.isArray(block.columns)&&new Set(block.columns).size===block.columns.length,'block');
  for(const key of block.columns)check(typeof key==='string'&&!['__proto__','constructor','prototype'].includes(key),'column');
  for(const [order,fields,hint] of block.entries){
   check(Number.isSafeInteger(order)&&order>=0&&order<expected.count&&!rows[order],'order');
   const row:Row={};
   for(const [i,v] of fields){const k=block.columns[i];check(Number.isSafeInteger(i)&&k&&!Object.prototype.hasOwnProperty.call(row,k),'field');row[k]=v}
   check(typeof row.ID==='string'&&row.ID&&!ids.has(row.ID)&&row.World===expected.world,'record');
   check(hint.rules.length===9&&hint.bounds.length===4&&hint.bounds.every(Number.isFinite)&&hint.cells.includes(block.cell),'bounds');
   const [a,b,c,d]=hint.bounds.map((v:number)=>Math.floor(v/512));
   const total=(c-a+1)*(d-b+1);
   check(a<=c&&b<=d&&[a,b,c,d].every(Number.isSafeInteger)&&hint.order===order,'extent');
   if(total>4096)check(hint.cells.length===1&&hint.cells[0]==='global','global');
   else{
    check(hint.cells.length===total,'coverage');
    let n=0;
    for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)check(hint.cells[n++]===i+','+j,'cell-order');
   }
   for(const cell of hint.cells){check(typeof cell==='string','cell');let s=cells.get(cell);if(!s)cells.set(cell,s=new Set());s.add(order)}
   rows[order]=row;ids.add(row.ID);hints.set(row.ID,hint)
  }
 }
 check(ids.size===expected.count&&rows.length===expected.count,'count');
 for(const hint of hints.values())check(!hint.host||ids.has(hint.host),'host');
 const search=new Map<string,any>(),index=values.search[0];
 check(index.format==='search/1'&&index.count===rows.length,'search');
 for(const x of index.entries){
  check(rows[x.order]?.ID===x.id&&typeof x.hay==='string'&&Number.isFinite(x.priority)&&!search.has(x.id),'entry');
  search.set(x.id,x)
 }
 const rail=unpackGraph(values.rail[0]),road=unpackGraph(values.road[0]),tp=unpackGraph(values.teleport[0]),links=values.links[0];
 check(links.format==='links/1'&&links.ids.length===rows.length&&links.ids.every((v:string,i:number)=>v===rows[i].ID),'links');
 check(index.entries.length===links.searchCount&&road.nodes instanceof Map&&road.edgesFrom instanceof Map&&road.segIndex.length===links.road.length,'road');
 for(const [id,list] of road.edgesFrom){check(road.nodes.has(id)&&Array.isArray(list),'road-source');for(const edge of list)check(road.nodes.has(edge.to),'road-destination')}
 road.segIndex.forEach((s:any,i:number)=>check(road.nodes.has(s.n1)&&road.nodes.has(s.n2)&&s.edgeRef.roadId===links.road[i][2]&&links.road[i][0]===s.n1&&links.road[i][1]===s.n2,'segment'));
 for(const network of [rail.normal,rail.manual]){
  check(network.graph.edgesFrom instanceof Map&&network.buildingPlatforms instanceof Map,'rail');
  for(const [id,edges] of network.graph.edgesFrom)for(const edge of edges)check(edge.from===id&&typeof edge.to==='string','rail-edge')
 }
 check(links.cellSize===512&&links.stations.length===rail.normal.buildingPlatforms.size,'station-count');
 for(const [id,platforms] of links.stations){
  const refs=rail.normal.buildingPlatforms.get(id);
  check(refs&&JSON.stringify(refs)===JSON.stringify(platforms),'station-links');
 }
 const g=tp.graph;
 check(g.internalNodes.length===g.neighborIdx.length&&g.teleportEdges.length===tp.points.length&&tp.points.length===links.teleport.length,'teleport');
 const valid=(i:number)=>Number.isInteger(i)&&i>=0&&i<g.internalNodes.length;
 for(const list of g.neighborIdx)check(list.every(valid),'neighbor');
 const hubs:any[]=[];
 g.teleportEdges.forEach((edge:any,i:number)=>{
  const v=tp.points[i];check(valid(edge.sId)&&valid(edge.tId)&&edge.tpId===v.id&&v.id===links.teleport[i],'teleport-edge');
  if(v.hub)hubs.push({hub:v.hub,node:edge.sId,coord:v.src})
 });
 g.hubs=buildTeleportHubIndex(hubs,g.internalNodes);
 const network={rail,road,teleport:tp,links};
 return {rows,hints,search,cells,network,target:expected}
}
// The caller checks stored length and SHA-256 before invoking this decoder.
// Bound inflation even for a stream whose footer or declared size is false.
export const maxPartBytes=64*1024*1024;
export async function decodePart(value:any){
 if(value?.format!=='browse-gzip/1')return value;
 const {size,data}=value;
 check(Number.isSafeInteger(size)&&size>0&&size<=maxPartBytes&&typeof data==='string'&&data.length<=maxPartBytes,'encoding');
 const binary=atob(data);
 const bytes=new Uint8Array(binary.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const reader=stream.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let total=0,text='';
 try{
  for(;;){
   const chunk=await reader.read();
   if(chunk.done)break;
   total+=chunk.value.byteLength;
   check(total<=size,'expansion');
   text+=decoder.decode(chunk.value,{stream:true});
  }
  check(total===size,'truncated');
  return JSON.parse(text+decoder.decode());
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
export async function consume(expected:Target,manifest:Ref,read:(ref:Ref)=>Promise<any>){
 const m:Manifest=await read(validRef(manifest));verifyManifest(m,expected);
 // Fetch at most four objects across all six components. Preserve block order
 // and check the declared length on duplicate hashes before reusing a read.
 const parts={} as Record<Part,any[]>,unique=new Map<string,Promise<any>>();
 const lengths=new Map<string,number>();
 const queue=components.flatMap(kind=>{
  parts[kind]=[];
  return m.parts[kind].map((ref,index)=>{
   const prev=lengths.get(ref.sha256);
   check(prev===undefined||prev===ref.bytes,'length');
   lengths.set(ref.sha256,ref.bytes);
   return {kind,index,ref};
  });
 });
 let next=0,stopped=false;
 async function worker(){
  try{
   while(!stopped&&next<queue.length){
    const {kind,index,ref}=queue[next++];
    let result=unique.get(ref.sha256);
    if(!result){result=read(ref).then(decodePart);unique.set(ref.sha256,result)}
    parts[kind][index]=await result;
   }
  }catch(error){stopped=true;throw error}
 }
 await Promise.all(Array.from({length:Math.min(4,queue.length)},worker));
 return restoreWorld(m,expected,parts)
}
