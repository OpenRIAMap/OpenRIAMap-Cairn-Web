import {diagnostic,type Result} from '../../../src/core/foundation/diagnostics';
import {canUse,immutable,type Binding} from '../data/contract';
import {compile,records,reject,Rejection,type Built} from './build';
import type {Capabilities,Itinerary,Mode,Network,NetworkRoles,Parameters as NetworkParameters,Query,Reasons,View} from './contract';
import {route} from './route';
export * from './contract';
export type {Coordinate} from '../../../src/core/navigation/parameters';
export type {Binding};

const suffix={rail:'Rail',road:'Road',teleport:'Teleport'} as const;
type Entry={view:View;params:NetworkParameters;records:Record<string,unknown>[];graph:Built;handle:Network};
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
let generation=0;

/** Views are already effective records. No reader, browser singleton or shared route registry. */
export function createNavigation(binding:Binding,defaults:NetworkParameters){
  const root=binding.context.instanceId+'/navigation/'+ ++generation+'/';
  let serial=0,closed=false;
  const settings=immutable(clone(defaults));
  let handles=new WeakMap<Network,Entry>();
  let reused=new WeakMap<View,Map<Mode,Entry>>();
  const explanations=new Map<string,{view:View;reasons:Reasons}>();
  const release=()=>{closed=true;handles=new WeakMap();reused=new WeakMap();explanations.clear();};
  const detach=binding.context.onDispose(release);

  function result(module:string,operation:string,view?:View){
    const scope={module,operation,contextRef:binding.contextRef,
      ...(view?{worldId:view.identity.worldId,viewRef:view.key}:{})};
    const info={format:'operation.result/1' as const,requestId:root+ ++serial,scope,allowedOperations:[],diagnostics:[]};
    return {
      ok<T>(value:T):Result<T>{return {...info,status:'ok',value,allowedOperations:[module+'.'+operation]};},
      fail(e:unknown):Result<never>{
        const code=e instanceof Rejection?e.message:'NETWORK_SCHEMA_INVALID';
        const missing=code==='COVERAGE_INCOMPLETE';
        const diagnostics=[diagnostic(code,'',missing?'supply':code==='CANCELLED'?'none':'review')];
        if(missing)return {...info,status:'missing',missing:['coverage'],diagnostics};
        return {...info,status:code==='CANCELLED'?'cancelled':'unavailable',diagnostics};
      }
    };
  }
  function check(view:View,action:string,worldId=view.identity.worldId){
    if(closed||binding.context.disposed||view.closed)reject('VIEW_STALE');
    if(view.identity.worldId!==worldId)reject('WORLD_MISMATCH');
    if(!view.key||view.identity.contextRef!==binding.contextRef)reject('CONTEXT_MISMATCH');
    if(!canUse(binding,worldId,action))reject('NETWORK_DISABLED');
    if(view.coverage!=='complete')reject('COVERAGE_INCOMPLETE');
  }
  function make<M extends Mode>(mode:M,view:View,roles?:NetworkRoles<M>,options?:NetworkParameters):Result<Network<M>>{
    const module='navigation.'+mode,op='build'+suffix[mode];
    const r=result(module,op,view);
    try{
      check(view,module+'.'+op);
      const defaultsOnly=!roles&&!options;
      const cached=defaultsOnly&&reused.get(view)?.get(mode);
      if(cached)return r.ok(cached.handle as Network<M>);
      const params=options?immutable(clone(options)):settings;
      if(params.settings[mode].enabled!==true)reject('NETWORK_DISABLED');
      const p=roles?{...params,settings:{...params.settings,[mode]:{...params.settings[mode],selectors:immutable(roles)}}}:params;
      const data=records(view,p);
      const graph=compile(mode,data,p,view.identity.worldId);
      check(view,module+'.'+op);
      const handle=Object.freeze({mode,worldId:view.identity.worldId,viewRef:view.key,networkRef:root+ ++serial});
      const entry={view,graph,handle,params:p,records:data};
      handles.set(handle,entry);
      if(defaultsOnly){
        const bucket=reused.get(view)??new Map<Mode,Entry>();
        bucket.set(mode,entry);
        reused.set(view,bucket);
      }
      return r.ok(handle);
    }catch(e){return r.fail(e);}
  }
  function eligible(q:Query,caps:Capabilities){
    return {...q,estimates:q.estimates!==false&&caps.estimates!==false,
      useElytra:q.useElytra===true&&caps.elytra===true,
      auxiliaryRoad:q.auxiliaryRoad!==false&&caps.auxiliaryRoad===true};
  }
  async function solve(mode:Mode,handle:Network,q:Query,caps:Capabilities,planning=false):Promise<Result<Itinerary>>{
    const entry=handles.get(handle);
    const module='navigation.'+mode,op='route'+suffix[mode];
    const r=planning?result('navigation','plan',entry?.view):result(module,op,entry?.view);
    try{
      if(!entry||entry.graph.mode!==mode||q.mode!==mode)reject('NETWORK_MISMATCH');
      const {view,params,graph}=entry;
      const {signal,...input}=q;
      const query=eligible(immutable(Object.fromEntries(Object.entries(input).filter(([,v])=>v!==undefined))) as unknown as Query,caps);
      const guard=()=>{
        if(signal?.aborted)reject('CANCELLED');
        check(view,module+'.'+op,query.worldId);
      };
      guard();
      const road=async()=>{
        guard();
        check(view,'navigation.road.buildRoad');
        check(view,'navigation.road.routeRoad');
        const extra=compile('road',entry.records,params,query.worldId);
        if(extra.mode!=='road')reject('NETWORK_SCHEMA_INVALID');
        return extra.graph;
      };
      const trip=await route(graph,params,query,{throwIfAborted(){if(signal?.aborted||view.closed||closed)guard();},
        yieldTask:signal?.yieldTask},query.auxiliaryRoad?road:undefined);
      guard();
      const routeRef=root+ ++serial;
      const estimated=trip.segments.some(s=>s.estimated);
      const itinerary:Itinerary=immutable(clone({...trip,routeRef,mode,viewRef:handle.viewRef,networkRef:handle.networkRef,
        worldId:handle.worldId,estimated}));
      const codes:string[]=[];
      if(trip.segments.some(s=>s.via==='roadWalk'))codes.push('ROAD_WALK');
      if(estimated)codes.push('ESTIMATED');
      if(q.useElytra&&!query.useElytra)codes.push('ELYTRA_UNAVAILABLE');
      if(!codes.length)codes.push('NATIVE_ROUTE');
      if(explanations.size>=128)explanations.delete(explanations.keys().next().value!);
      explanations.set(routeRef,{view,reasons:{routeRef,mode,viewRef:handle.viewRef,ranking:trip.ranking,
        cost:trip.cost,physicalSeconds:trip.physicalSeconds,codes}});
      return r.ok(itinerary);
    }catch(e){return r.fail(e);}
  }
  return {
    rail:{
      buildRail:(v:View,roles?:NetworkRoles<'rail'>,p?:NetworkParameters)=>make('rail',v,roles,p),
      routeRail:(n:Network<'rail'>,q:Query,caps:Capabilities={})=>solve('rail',n,q,caps)
    },
    road:{
      buildRoad:(v:View,roles?:NetworkRoles<'road'>,p?:NetworkParameters)=>make('road',v,roles,p),
      routeRoad:(n:Network<'road'>,travelMode:string,q:Query,caps:Capabilities={})=>solve('road',n,{...q,travelMode},caps)
    },
    teleport:{
      buildTeleport:(v:View,roles?:NetworkRoles<'teleport'>,p?:NetworkParameters)=>make('teleport',v,roles,p),
      routeTeleport:(n:Network<'teleport'>,q:Query,caps:Capabilities={})=>solve('teleport',n,q,caps)
    },
    async plan(query:Query,view:View,capabilities:Capabilities={}):Promise<Result<Itinerary>>{
      const r=result('navigation','plan',view);
      try{
        if(query.signal?.aborted)reject('CANCELLED');
        check(view,'navigation.plan',query.worldId);
        if(!Object.prototype.hasOwnProperty.call(suffix,query.mode))reject('MODE_UNSUPPORTED');
        const network=make(query.mode,view);
        if(network.status!=='ok')reject(network.diagnostics[0].code);
        return await solve(query.mode,network.value,query,capabilities,true);
      }catch(e){return r.fail(e);}
    },
    explain(routeRef:string):Result<Reasons>{
      const item=explanations.get(routeRef);
      const r=result('navigation','explain',item?.view);
      try{
        if(!item)reject('ROUTE_UNKNOWN');
        check(item.view,'navigation.explain');
        return r.ok(immutable(item.reasons));
      }catch(e){return r.fail(e);}
    },
    dispose(){release();detach();}
  };
}

// A single, in-process journey over one effective view. Host labels, records,
// cancellation and optional material already validated by the host stay local.
import {isViewIdentity, type ViewIdentity} from '../data/contract';
import {point} from './build';
import {journeyGraph} from './route';
import {solveJourney, type JourneyOptions} from '../../../src/core/navigation/crossNetwork';
import {journeyDefaults as journeyPolicy} from '../../../src/core/foundation/navigationTypes';
import type {Message, Coordinate, Signal} from '../../../src/core/navigation/parameters';

type JourneyScope = {projectId:string; worldId:string; snapshotRef:string; worldVersion:number};
export type JourneyInput = {
  binding:Binding;
  parameters:NetworkParameters;
  view:ViewIdentity;
  records:Record<string,unknown>[];
  message:Message;
  prepared?:JourneyScope & {topology:unknown};
};
export type JourneyRequest = JourneyScope & {
  start:Coordinate;
  end:Coordinate;
  options:JourneyOptions;
  returns?:readonly {id:string;name:string;point:Coordinate;worldId:string}[];
  budget?:{scanned?:number;expanded?:number};
};

export async function planJourney(input:JourneyInput,request:JourneyRequest,signal?:Signal){
  const {binding,view,parameters,records,prepared}=input;
  const {context}=binding;
  const {projectId,worldId,snapshotRef,worldVersion,options,start,end,budget}=request;
  const current=()=>{
    signal?.throwIfAborted();
    if(context.disposed) throw Error('VIEW_STALE');
    if(context.projectId!==projectId||binding.contextRef!==view.contextRef||
        (parameters.configuration && parameters.configuration.projectId!==projectId)) throw Error('CONTEXT_MISMATCH');
    if(!isViewIdentity(view)||snapshotRef!==view.snapshotRef||worldVersion!==view.worldVersion) throw Error('SNAPSHOT_MISMATCH');
    if(view.worldId!==worldId||context.resolveWorld({by:'id',value:worldId},'read').status!=='ok') throw Error('WORLD_MISMATCH');
  };
  current();
  if(!point(start)||!point(end))throw Error('INVALID_ENDPOINT');
  if(budget&&[budget.scanned,budget.expanded].some(n=>n!==undefined&&(!Number.isSafeInteger(n)||n<=0)))throw Error('INVALID_BUDGET');
  const returns=(request.returns??[]).map(({id,name,point:pos,worldId:idWorld})=>{
    if(idWorld!==worldId) throw Error('WORLD_MISMATCH');
    if(!point(pos))throw Error('INVALID_ENDPOINT');
    return {id,name,point:pos};
  });
  if(records.some(row=>row.World!=null&&row.World!==worldId))throw Error('WORLD_MISMATCH');
  if(prepared&&(prepared.projectId!==projectId||prepared.worldId!==worldId||
      prepared.snapshotRef!==snapshotRef||prepared.worldVersion!==worldVersion||view.overlayRevision!==0))
    throw Error('SNAPSHOT_MISMATCH');
  const graph=journeyGraph(records,parameters,input.message,options,
    {start,end,startLevel:options.startLevel,endLevel:options.endLevel,returns},
    prepared?.topology as ParametersOfGraph);
  const result=await solveJourney(graph,options,parameters.settings.combined??journeyPolicy(),
    parameters.settings.common,signal,budget);
  current();
  // No references into the cached product or the mutable input coordinates.
  return {...result,plans:result.plans.map(plan=>({...plan, legs:plan.legs.map(leg=>({
    ...leg,coords:leg.coords.map(({x,y,z})=>({x,y,z})),
  }))})),complete:result.status!=='truncated'};
}
type ParametersOfGraph = Parameters<typeof journeyGraph>[5];

// Portable operations and host-facing types used by the existing specialist views.
export {
  type SharedRailwayRoles, type RailParameters, journeyDefaults as journeyPolicyDefaults,
  type NavigationSettings, type RailwaySelectors, type RailwayRole,
} from '../../../src/core/foundation/navigationTypes';
export {
  type JourneyOptions, journeyDefaults, type RoadChoices, journeyPreferences, type JourneyPlan,
  crossNetworkLabel,
} from '../../../src/core/navigation/crossNetwork';
export {readNavigationGeometry} from '../../../src/core/navigation/navigationGeometry';
export {
  sharedRailMatches, navigationRailMatches, navigationTable, roadTravelProfiles,
  isRailStationPoint, type Signal as NavigationSignal,
  type NavigationContext as NavigationParameters,
} from '../../../src/core/navigation/parameters';
export {
  buildStationBuildingIndex, type RailOptions, type RuleParsedBundle, readRail, railGraph,
  solveBuildings, type RailQuery, type NavRailNewIntegratedPlan, solveRail, type TransferType,
  type RailNewStaBuildingSearchItem, type RailRideEndpoint, type NavRailPlan,
} from '../../../src/core/navigation/rail';
export {type TurnoutOperation, parseTurnout, defaultTurnoutLine} from '../../../src/core/navigation/railTurnouts';
export {railwayModel, defaultRailwayModelV2} from '../../../src/core/navigation/railwayModel';
export {
  normCoord as normalizeRoadCoordinate, dist2D, solveRoad, type RoadFeature, parseRoadFromRaw,
  type RoadGraphCache, buildRoadGraph, type RoadResult, DEFAULT_EPS as roadTolerance,
} from '../../../src/core/navigation/road';
export {pathsMatch, rawClassification, matchesRaw} from '../../../src/core/navigation/selection';
export {
  normCoord as normalizeTeleportCoordinate, type TeleportInternalGraphCache,
  readTeleportPoints, type TeleportNewSegment, buildTeleportInternalGraph, solveTeleport,
  type TeleportResult, type TeleportPoint,
} from '../../../src/core/navigation/teleport';
export {
  teleportNodeAvailable, teleportAvailabilitySignature,
} from '../../../src/core/navigation/teleportAvailability';
export {buildTeleportHubIndex} from '../../../src/core/navigation/teleportHubIndex';
