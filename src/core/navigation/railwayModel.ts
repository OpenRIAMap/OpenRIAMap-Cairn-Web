import type {ConfigPackageV3} from '../foundation/types';
import type {RailwayModelV2} from '../foundation/navigationTypes';
export function railwayModel(config:ConfigPackageV3|undefined):RailwayModelV2|undefined {
  const model=config?.application?.preferences.railwayRoles?.model;
  return model?.version==='rail-v2'?model:undefined;
}
/** Authoring defaults become explicit configuration; runtime reads that config. */
export function defaultRailwayModelV2():RailwayModelV2 {
  return {version:'rail-v2',fields:{
    lines:{id:'ID',name:'Name',color:'color'},displayLines:{id:'ID',name:'Name',color:'color'},
    platformFootprints:{id:'ID',name:'Name',stationAreaId:'staID',color:'color'},
    platforms:{id:'ID',name:'Name',lines:'lines',lineId:'ID',enabled:'Situation',stationAreaId:'staID'},
    stationAreas:{id:'ID',name:'Name',displayLineId:'DPLID'},
    stations:{id:'ID',name:'Name',platforms:'platforms',platformId:'ID'},
    turnouts:{id:'ID',name:'Name',lines:'lines',lineId:'ID',enabled:'Situation',lineEnabled:'Avaliable',ioMode:'IOMode',defaultLine:'Default',automatic:'Auto',multiDirection:'MultiDir',control:'Control'}
  }};
}

/** New configuration retires NextOT; old/legacy configurations retain it. */
export function railwayNextOTEnabled(config:ConfigPackageV3|undefined):boolean {
  return config?.nodes.some(n=>n.path.class==='RIL'&&n.path.kind==='PLF'&&n.fields.some(f=>f.key==='lines'&&f.valueSchema?.items?.properties?.NextOT))??true;
}
