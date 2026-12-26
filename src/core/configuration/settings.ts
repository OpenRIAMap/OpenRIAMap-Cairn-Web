import type {ApplicationSettings,ApplicationPreferences} from '../foundation/applicationTypes';
import {copy,equal,freeze,owns} from './material';

export type Preferences=Partial<Pick<ApplicationPreferences,'language'>> & {
  map?:Partial<ApplicationPreferences['map']>;toolbar?:Partial<ApplicationPreferences['toolbar']>;
};
export type Signals={worldId?:string;activeModules?:readonly string[];unavailableSources?:readonly string[]};
export function settingsFor(app:ApplicationSettings,preferences:Preferences={},signals:Signals={}){
  const prefs=copy(app.preferences),sources:Record<string,string>=Object.create(null);
  const overrides=copy(preferences);
  const warnings:string[]=[];
  for(const [area,value] of Object.entries(overrides)){
    if(area==='language'&&(value==='zh'||value==='en')){prefs.language=value;sources.language='preferences';continue;}
    if((area==='toolbar'||area==='map')&&value&&typeof value==='object'&&!Array.isArray(value)){
      const defaults=prefs[area];
      for(const [key,v] of Object.entries(value)){
        const name=area+'.'+key;
        if(!owns(defaults,key))throw Error('PREFERENCE_INVALID');
        if(typeof v!==typeof defaults[key as keyof typeof defaults]||
          key==='position'&&!['left','right'].includes(v as string)||
          typeof v==='number'&&(!Number.isInteger(v)||Math.abs(v)>8||key==='logicalInitialZoom'&&v<0)){warnings.push(name);continue;}
        Object.assign(defaults,{[key]:v});sources[name]='preferences';
      }
    }else if(area==='language'&&prefs.language)warnings.push(area);
    else throw Error('PREFERENCE_INVALID');
  }
  const world=app.worlds.find(w=>w.enabled&&(signals.worldId===undefined?w.default:w.id===signals.worldId));
  if(!world)throw Error('WORLD_UNKNOWN');
  const modules=app.modules.items.map(m=>({...m,available:m.enabled&&
    !m.exclusiveWith.some(other=>signals.activeModules?.includes(other))}));
  const groups='groups' in app.sources?app.sources:undefined;
  const groupId=groups?.bindings[world.id]??groups?.defaultGroupId;
  const source=groups?groups.groups.find(g=>g.id===groupId&&g.enabled&&!signals.unavailableSources?.includes(g.id)):app.sources;
  const buttons=app.buttons.byWorld[world.id]??app.buttons.fallback;
  return freeze({...copy(app),preferences:prefs,modules:{...copy(app.modules),items:copy(modules)},worldId:world.id,
    availableSource:source?copy(source):null,activeButtons:copy(buttons),warnings,provenance:{default:'application',overrides:sources}});
}
export type Settings = ReturnType<typeof settingsFor>;
export function settingsDiff(before:Settings|undefined,after:Settings|undefined){
  const all=new Set([...Object.keys(before??{}),...Object.keys(after??{})] as (keyof Settings)[]);
  return [...all].filter(key=>!equal(before?.[key],after?.[key]));
}
