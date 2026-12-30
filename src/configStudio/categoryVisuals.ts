import type {ConfigPackageV3,CategoryNode} from './types';
import {stableConfigText} from '../configRuntime/configurationFingerprint';
import {applyLibrary,checkAuthoring,inspectVisualLibrary,libraryOf,owners,portableVisuals,visualOwner,type VisualLibrary} from './visualLibrary';
type Scope={projectId:string;packageId:string;revision:number};
export type VisualFragment=Scope & {mode:'effects'|'linked';library:VisualLibrary};
export type VisualConflict='cancel'|'local'|'rename';
const equal=(x:unknown,y:unknown)=>stableConfigText(x)===stableConfigText(y);
export function subset(c:ConfigPackageV3,nodes:CategoryNode[],effects=false):VisualFragment|undefined{
 if(c.contractRevision!==28)return;
 checkAuthoring(c,true);
 const {projectId,packageId,revision}=c;
 const keys=effects?[]:[...owners({...c,nodes}).keys()];
 return {projectId,packageId,revision,mode:effects?'effects':'linked',library:portableVisuals(libraryOf(c),keys)};
}
export function integrate(c:ConfigPackageV3,part:VisualFragment|undefined,previous:CategoryNode[],incoming:CategoryNode[],
 idMap:Map<string,string>,strategy:VisualConflict,conflicts:string[],changes:string[]){
 if(!part&&c.contractRevision!==28)return;
 if(c.contractRevision!==28)throw Error('套件片段需要 c28');
 const old=new Set(previous.map(n=>n.nodeId));
 const local=structuredClone(libraryOf(c)),before=local.bindings.length;
 local.bindings=local.bindings.filter(b=>!old.has(JSON.parse(b.key)[2]));
 if(!part&&!c.studioWorking)return;
 if(part){
  if(!['effects','linked'].includes(part.mode)||!part.projectId||!part.packageId||!Number.isSafeInteger(part.revision))throw Error('来源缺失');
  inspectVisualLibrary(part.library);
  const needed=new Set(part.library.bindings.map(b=>b.definition));
  if((part.mode==='effects'&&needed.size)||part.library.definitions.some(d=>!needed.has(d.id)))throw Error('分类包含非必要套件依赖');
  const remap=new Map<string,string>();
  for(const d of part.library.definitions){
   const localDef=local.definitions.find(x=>x.id===d.id);
   if(!localDef){local.definitions.push(structuredClone(d));continue}
   if(equal(localDef,d))continue;
   if(strategy==='cancel')conflicts.push('套件同 ID 异内容 '+d.id+'，请选择另存或按本地定义重新展开');
   if(strategy==='local'){changes.push('按本地套件重算 '+d.id);continue}
   const id='project.'+crypto.randomUUID();
   remap.set(d.id,id);local.definitions.push({...structuredClone(d),id,origin:'project'});
   changes.push('套件另存 '+d.id+' → '+id);
  }
  const keys=owners({...c,nodes:incoming});
  for(const b of part.library.bindings){
   const [project,pkg,node,g,r]=JSON.parse(b.key),target=idMap.get(node);
   if(!target||part.projectId!==project||part.packageId!==pkg||b.key!==visualOwner(part,node,g,r))throw Error('来源不一致');
   const key=visualOwner(c,target,g,r),definition=remap.get(b.definition)??b.definition;
   if(!keys.has(key))throw Error('分类不得绑定范围外规则');
   const def=local.definitions.find(d=>d.id===definition)!;
   local.bindings.push({...b,key,definition,version:def.version});
  }
 }
 if(!before&&!local.bindings.length&&!c.studioWorking)return;
 if(!part&&local.bindings.length!==before&&strategy==='cancel')conflicts.push('原分类存在绑定，来源只有效果，确认后保留效果并移除被替换对象的绑定');
 const applied=applyLibrary(c,local);
 if(strategy!=='local'&&!equal(applied.nodes,c.nodes))throw Error('引入内容与套件声明不一致，保留原稿');
 Object.assign(c,applied);
}
export function transferTree(current:ConfigPackageV3,baseline:ConfigPackageV3,staged:ConfigPackageV3,candidate:ConfigPackageV3,code:string){
 if(current.contractRevision!==28||(!current.studioWorking&&!staged.studioWorking))return;
 if(!equal(libraryOf(current),libraryOf(baseline)))throw Error('套件已被其他编辑修改，请重新核验');
 const other=(c:ConfigPackageV3)=>subset(c,c.nodes.filter(n=>n.path.class!==code))?.library;
 if(!equal(other(staged),other(baseline)))throw Error('Class 树不允许修改其他分类的绑定');
 const old=current.nodes.filter(n=>n.path.class===code),nodes=staged.nodes.filter(n=>n.path.class===code);
 const conflicts:string[]=[];
 integrate(candidate,subset(staged,nodes),old,nodes,new Map(nodes.map(n=>[n.nodeId,n.nodeId])),'cancel',conflicts,[]);
 if(conflicts.length)throw Error(conflicts.join('。'));
}