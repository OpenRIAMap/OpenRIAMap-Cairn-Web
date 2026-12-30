import type {ConfigPackageV3} from './types';
import {stableConfigText} from '../configRuntime/configurationFingerprint';
import {inspectVisualLibrary,visualOwner,expandAppearance,type VisualLibrary,type VisualBinding,type VisualPreset} from '../../packages/studio-core/portable';
export {currentAppearance,portableVisuals,visualOwner,expandAppearance,inspectVisualLibrary} from '../../packages/studio-core/portable';
export type {VisualPreset,VisualLibrary,VisualBinding};
export function libraryOf(c:ConfigPackageV3):VisualLibrary{
 if(c.contractRevision!==28)throw Error('请先升级工作稿到 c28');
 if(c.studioAuthoring&&!c.studioWorking)throw Error('缺少同发布的 studio.json，保留可读正文，禁止覆盖');
 const lib=(c.studioWorking??{format:'b1/1',definitions:[],bindings:[]}) as VisualLibrary;
 inspectVisualLibrary(lib);
 return lib;
}
export function owners(c:ConfigPackageV3){
 const out=new Map<string,{node:string;geometry:string;rule:any}>();
 for(const n of c.nodes)for(const [geometry,profile] of Object.entries(n.geometryProfiles)){
  for(const rule of profile?.zoomPriority?.rules??[]){
   const key=visualOwner(c,n.nodeId,geometry,rule.id);
   if(out.has(key))throw Error('规则组合键重复 '+key);
   out.set(key,{node:n.nodeId,geometry,rule});
  }
 }
 return out;
}
export function checkAuthoring(c:ConfigPackageV3,needed=false){
 if(c.studioWorking===undefined&&!c.studioAuthoring)return;
 if(c.contractRevision!==28||c.studioAuthoring?.entry!=='studio.json'||c.studioAuthoring.format!=='b1/1')throw Error('c28 同发布资料定位无效');
 if(!needed&&c.studioWorking===undefined)return;
 const lib=libraryOf(c),d=inspectVisualLibrary(lib),map=owners(c);
 const templates=new Map(c.engine?.renderTemplates?.map(t=>[t.id,t.geometry]));
 for(const preset of d.values()){
  for(const id of [preset.template,...Object.values(preset.variantTemplates??{})]){
   if(templates.get(id)!==preset.geometry)throw Error('模板缺失或几何不匹配 '+id);
  }
 }
 for(const b of lib.bindings){
  const item=map.get(b.key);
  if(!item)throw Error('缺失定义规则 '+b.key);
  const v=expandAppearance(item.rule,item.geometry,d.get(b.definition)!,b);
  if(stableConfigText(v)!==stableConfigText(item.rule))throw Error('展开值与绑定不一致 '+b.key);
 }
}
export function applyLibrary(c:ConfigPackageV3,library:VisualLibrary,copyKeys:string[]=[]){
 const defs=inspectVisualLibrary(library),next=structuredClone(c),map=owners(next);
 for(const b of library.bindings){
  const item=map.get(b.key);
  if(!item)throw Error('定义已变化，请重新检查');
  Object.assign(item.rule,expandAppearance(item.rule,item.geometry,defs.get(b.definition)!,b));
 }
 next.studioAuthoring={format:'b1/1',entry:'studio.json'};
 next.studioWorking={...library,bindings:library.bindings.filter(b=>!copyKeys.includes(b.key))};
 checkAuthoring(next,true);
 return next;
}
export function bindPreset(c:ConfigPackageV3,keys:string[],preset:VisualPreset,variant:string,fixed:VisualBinding['fixed'],copy=false){
 const lib=structuredClone(libraryOf(c));
 const old=lib.definitions.find(d=>d.id===preset.id);
 if(old&&stableConfigText(old)!==stableConfigText(preset))throw Error('同名异源，须明确采用新版本或另存');
 if(!old)lib.definitions.push(structuredClone(preset));
 lib.bindings=lib.bindings.filter(b=>!keys.includes(b.key));
 for(const key of new Set(keys))lib.bindings.push({key,definition:preset.id,version:preset.version,variant,fixed});
 const result=applyLibrary(c,lib,copy?keys:[]);
 if(copy&&!old)(result.studioWorking as VisualLibrary).definitions.pop();
 return result;
}
export function c28Problems(c:ConfigPackageV3){
 const out:Array<{path:string;message:string}>=[];
 const fail=(message:string)=>out.push({path:'config/application/navigation/combined',message});
 const settings=c.application?.navigation?.combined;
 if(settings){
  if(c.contractRevision!==28)fail('combined 要求 c28');
  const valid=(x:number)=>Number.isSafeInteger(x)&&x>=0;
  for(const value of [settings.mainChanges,...Object.values(settings.estimates).flatMap(x=>[x.walk,x.flight])]){
   if(!valid(value.default)||!valid(value.max)||value.default>value.max)fail('额度须为非负整数，默认值不得超过上限');
  }
  if(![settings.sameNetworkBreaks,settings.shortWalkPreference,settings.auxiliaryWalkMax].every(valid))fail('联程次数和阈值须为非负整数');
 }
 try{checkAuthoring(c)}catch(error){out.push({path:'config/studioAuthoring',message:String(error)})}
 return out;
}
export function runtimeBody(c:ConfigPackageV3){const {studioWorking,...body}=c;return body}
export function encodeStudio(c:ConfigPackageV3,bodySha256:string){
 checkAuthoring(c,true);
 return {format:'b1/1',bodySha256,projectId:c.projectId,packageId:c.packageId,revision:c.revision,library:libraryOf(c)};
}
export function attachStudio(c:ConfigPackageV3,data:any,sha256:string):ConfigPackageV3{
 if(!c.studioAuthoring||!data||Object.prototype.hasOwnProperty.call(c,'studioWorking')||data.format!=='b1/1'||data.bodySha256!==sha256||
 data.projectId!==c.projectId||data.packageId!==c.packageId||data.revision!==c.revision||
 Object.keys(data).sort().join(',')!=='bodySha256,format,library,packageId,projectId,revision')throw Error('编辑资料与正文身份不一致');
 const next={...c,studioWorking:data.library};checkAuthoring(next,true);return next;
}
