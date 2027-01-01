import {isOfflineMode} from '../../../offline/mode';
import {offlineWorld} from '../../../offline/context';
import { getApplicationDefinition, applicationWorld } from '@/core/project/applicationRuntime';
import type {ApplicationSettings, ApplicationSourceSettings} from '@/core/project/applicationTypes';
import { defaultSourceSettings, expandWorldTemplate, resourceGroupForWorld } from '@/core/project/applicationResources';
import {createBrowserDataSourceSelectionStorage} from '@/core/dataSourceSelection/browserStorage';
import {
  createDataSourceSelectionController, parseDataSourceSelectionConfig,
  type DataSourceSelectionController, type DataSourceSelectionPolicy,
} from '#cairn/dataSourceSelection';
import { getOpenRIAMapFormalDataSourceRuntimeConfig } from '@/core/project/openriamapRiaEnvironment';
import { buildRawCompatibleUrlFromParts, getCurrentSourceLinkMode } from './sourceLinkModes';
import { FORMAL_OBJECT_ADAPTER_VERSION, type FormalObjectLayout } from './formalObjectAccess';

export type RuleDataSourceSnapshot = {
  worldId?:string; remoteWorldId?:string; resourceGroupId?:string;
  sourceId:string;label:string;readerKind:string;readerSchemaVersion:string;rootUrl:string;mediaRootUrl:string|null;transportId:string;generation:number;
  objectLayout?:FormalObjectLayout;
};
type Entry={signature:string;controller:DataSourceSelectionController;config:ReturnType<typeof parseDataSourceSelectionConfig>};
const entries=new Map<string,Entry>();
function fingerprint(value:string):number{let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);return hash>>>0;}
function context(worldId?:string, application=getApplicationDefinition(), preview=false){
  const world=worldId?application.worlds.find(world=>world.id===worldId):applicationWorld('');
  if(!world)throw Error(`未定义世界：${worldId}`);
  const group=resourceGroupForWorld(application,world.id),settings=group?.sources??defaultSourceSettings(application);
  const id=group?.id??'legacy',signature=JSON.stringify(settings),existing=entries.get(id);
  let entry=existing;
  if(!entry||entry.signature!==signature){
    const runtime=getOpenRIAMapFormalDataSourceRuntimeConfig(world.id,application),config=parseDataSourceSelectionConfig(runtime.selection);
    for(const source of config.sources){const binding=runtime.bindings.find(binding=>binding.id===source.id);if(!binding||binding.readerKind!==source.readerKind||!binding.rootUrl||!binding.readerSchemaVersion)throw Error(`openriamap-formal-data-source:binding-invalid:${source.id}`);}
    entry={signature,config,controller:createDataSourceSelectionController({sources:config.sources,policy:config.policy,storage:preview?{read:key=>createBrowserDataSourceSelectionStorage().read(key),write:()=>undefined}:createBrowserDataSourceSelectionStorage(),storageKey:config.storageKey})};if(!preview)entries.set(id,entry);
  }
  return {world,group,settings,entry,id};
}
export function getRuleDataSourceSelectionController(worldId?:string):DataSourceSelectionController{return context(worldId).entry.controller;}
export function getRuleDataSourceSelectionPolicy(worldId?:string):DataSourceSelectionPolicy{return {...context(worldId).entry.config.policy};}
export function isFormalGithubTransportSource(sourceId:string|null|undefined,worldId?:string):boolean{return !!sourceId&&context(worldId).settings.github.sourceIds.includes(sourceId);}
export function getFormalGithubTransportSourceIds(worldId?:string):string[]{return [...context(worldId).settings.github.sourceIds];}
function appendPath(root:string,template:string,world:string):string{return [root.replace(/\/+$/,''),expandWorldTemplate(template,world).replace(/^\/+|\/+$/g,'')].filter(Boolean).join('/');}

export function getRuleDataSourceSnapshot(worldId?:string, selectedSourceId?:string, candidate?:ApplicationSettings):RuleDataSourceSnapshot {
  if(isOfflineMode()&&worldId){const pinned=offlineWorld(worldId);if(pinned){if(selectedSourceId&&selectedSourceId!==pinned.source.sourceId)throw Error('离线模式使用快照固定的数据来源。');return {...pinned.source};}}
  const {world,group,settings,entry,id}=context(worldId,candidate,Boolean(candidate)),state=entry.controller.getState();
  // Legacy imported packages retain their old behavior until explicit migration.
  const sourceId=selectedSourceId??(!group&&state.sourceId===settings.defaultSourceId?world.dataSourceId??state.sourceId:state.sourceId);
  const source=settings.items.find(source=>source.id===sourceId);
  if(!source||!source.enabled)throw Error(`openriamap-formal-data-source:active-source-invalid:${sourceId}`);
  let root=source.rootUrl.replace(/\/+$/,''),transport=`direct:${root}`;
  if(source.transport==='github-raw-compatible'){
    if(!settings.github.sourceIds.includes(source.id))throw Error('GitHub 数据源未绑定该组。');
    const mode=candidate?previewLinkMode(settings.linkModes):getCurrentSourceLinkMode(world.id);
    root=buildRawCompatibleUrlFromParts(mode.rawCompatibleBaseUrl,{owner:settings.github.owner,repo:settings.github.repo,branch:settings.github.branch,path:''}).replace(/\/+$/,'');
    transport=`github-raw-compatible:${mode.id}:${root}`;
  }
  const remoteWorldId=world.remoteWorldId??world.id;
  root=appendPath(root,group?.dataPathTemplate??'',remoteWorldId);
  const mediaRootUrl=source.mediaRootUrl?appendPath(source.mediaRootUrl,group?.mediaPathTemplate??'',remoteWorldId):null;
  const signature=JSON.stringify({id,world:world.id,remoteWorldId,settings,path:group?.dataPathTemplate,media:group?.mediaPathTemplate});
  const objectLayout:FormalObjectLayout=source.transport==='github-raw-compatible'?'github-stable-v1':'cos-release-v2';
  const scopedTransport=`${FORMAL_OBJECT_ADAPTER_VERSION}:${objectLayout}:${transport}`;
  return {worldId:world.id,...(group?{resourceGroupId:group.id,remoteWorldId}:{}),sourceId:source.id,label:source.label.zh||source.label.en||source.id,readerKind:source.readerKind,readerSchemaVersion:source.readerSchemaVersion,rootUrl:root,mediaRootUrl,objectLayout,transportId:group?`group:${group.id}:${fingerprint(signature)}:${scopedTransport}`:scopedTransport,generation:fingerprint(signature)*1000000+state.generation};
}
function previewLinkMode(settings: ApplicationSourceSettings['linkModes']) {
  let id: string | null = null;
  try {
    for (const key of [settings.storageKey, ...settings.legacyStorageKeys ?? []]) {
      id = localStorage.getItem(key);
      if (id) break;
    }
  } catch { /* Default link mode is safe when storage is unavailable. */ }
  const mode = settings.items.find(item => item.id === id) ?? settings.items.find(item => item.default) ?? settings.items[0];
  return {id: mode.id, rawCompatibleBaseUrl: mode.baseUrl};
}
export function retiredSourceNotice(worldId?:string):string {
  try{const raw=localStorage.getItem(context(worldId).entry.config.storageKey);if(raw&&JSON.parse(raw).sourceId==='legacy-github')return '旧兼容数据源已退役，请选择并显式应用现役正式来源。';}catch{}
  return '';
}
