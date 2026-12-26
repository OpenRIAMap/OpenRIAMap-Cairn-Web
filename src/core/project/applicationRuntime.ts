import type {ApplicationModuleId} from './applicationTypes';
import {isWorldGroups, resourceGroupForWorld} from './applicationResources';
import {createApplicationRuntime} from './applicationInstance';
import {riaHost} from '../../hosts/ria/host';

// Compatibility facade for this Web document. Embedded previews have their own runtime.
const page = createApplicationRuntime({
  ...riaHost,
  onChange(generation) {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('cairn:application-change',{detail:{generation}}));
  },
});
export const {
  getContext: getApplicationContext, getApplicationSettings, getApplicationDefinition,
  getApplicationGeneration, subscribeApplication, registerApplicationGuard,
  checkApplicationTransition, applyApplicationSettings, stageApplicationSettings, applicationWorld,
} = page;
export const moduleEnabled=(id:ApplicationModuleId)=>getApplicationDefinition().modules.items.find(item=>item.id===id)?.enabled===true;
export function enabledApplicationWorldId(id:string):string{return getApplicationDefinition().worlds.find(world=>world.id===id&&world.enabled)?.id??getApplicationDefinition().worlds.find(world=>world.enabled&&world.default)!.id;}
export function applicationWorldCodeMap():Record<string,number>{return Object.fromEntries(getApplicationDefinition().worlds.flatMap(world=>[[world.id,world.numericCode],[world.id.toLowerCase(),world.numericCode],[world.prefix,world.numericCode],[world.prefix.toLowerCase(),world.numericCode],[String(world.numericCode),world.numericCode]]));}
export function applicationWorldPrefixMap():Record<number,string>{return Object.fromEntries(getApplicationDefinition().worlds.map(world=>[world.numericCode,world.prefix]));}
export function worldUsesSharedInterfaces(worldId:string):boolean {
  const {sources}=getApplicationDefinition();
  return !isWorldGroups(sources)||getApplicationDefinition().worlds.some(world=>world.id===worldId)&&resourceGroupForWorld(getApplicationDefinition(),worldId)?.id===(sources.sharedInterfaceGroupId??sources.defaultGroupId);
}
export function assertReviewWorldContext(payload:unknown,requireContext=false):void {
  const {sources}=getApplicationDefinition();
  if(!isWorldGroups(sources)||sources.groups.length<=1)return;
  let found=false,budget=10000;
  const check=(value:unknown)=>{if(typeof value!=='string'&&typeof value!=='number')return;const world=getApplicationDefinition().worlds.find(world=>world.id===String(value)||String(world.numericCode)===String(value));if(world){found=true;if(!worldUsesSharedInterfaces(world.id))throw Error(`世界 ${world.id} 所属来源组尚未绑定审核服务。`);}};
  const visit=(value:unknown,depth:number)=>{if(depth>16||--budget<0)throw Error('审核来源上下文过大，无法确认目标。');if(Array.isArray(value)){for(const row of value)visit(row,depth+1);return;}if(!value||typeof value!=='object')return;for(const [key,row] of Object.entries(value)){if(key==='worldId'||key==='World')check(row);else if((key==='worldIds'||key==='worlds')&&Array.isArray(row))row.forEach(check);if(row&&typeof row==='object')visit(row,depth+1);}};
  visit(payload,0);
  if(requireContext&&sources.groups.length>1&&!found)throw Error('多服务器上传缺少可确认的世界归属，不能发送到默认审核服务器。');
}
export function reviewEndpoint(key:'start'|'session'|'logout'|'control'|'workflow'|'publicReleases'|'releaseHistory'|'auditQuery'|'auditCoverage'|'auditDetail',worldId?:string):string {
  if(worldId&&!worldUsesSharedInterfaces(worldId))throw Error('此来源组尚未绑定审核服务，不能发送到其他服务器的审核接口。');
  if(!getApplicationDefinition().review.enabled||!moduleEnabled(key==='publicReleases'||key==='releaseHistory'?'publicReleases':'review'))throw Error('审核远端功能未启用。');
  const path=key==='start'||key==='session'||key==='logout'?getApplicationDefinition().review.auth[key]:(getApplicationDefinition().review[key]??(key==='releaseHistory'||key==='auditQuery'||key==='auditCoverage'||key==='auditDetail'?('auditQuery' in getApplicationDefinition().review?undefined:getApplicationDefinition().review.control):undefined));
  if(typeof path!=='string'||!path.trim())throw Error('审核接口尚未配置。');return path;
}
