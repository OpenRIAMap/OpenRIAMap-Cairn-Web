import type { Coordinate } from './parameters';
export type CrossNetworkMode = 'roadWalk' | 'estimatedWalk' | 'estimatedElytra';
export type CrossNetworkLeg = {
    mode: CrossNetworkMode;
    coordinates: Coordinate[];
    distance: number;
    seconds: number;
};
export const crossNetworkLabel: Record<CrossNetworkMode, string> = {
    roadWalk: '沿道路步行接驳',
    estimatedWalk: '预计步行接驳',
    estimatedElytra: '预计鞘翅接驳',
};
export type TransferPoint = {
    id: string;
    point: Coordinate;
    enter: boolean;
    exit: boolean;
    level?: number;
};
export const planarDistance = (a: Coordinate, b: Coordinate) => Math.hypot(a.x - b.x, a.z - b.z);
// These limits constrain local, estimated transfers. Existing network paths
// and their length are independent of the transfer search.
const WALK_RANGE = 1200;
const ELYTRA_RANGE = 4800;
export function estimateTransfer(from: TransferPoint, to: TransferPoint, walkSpeed: number, elytraSpeed?: number): CrossNetworkLeg[] {
    const distance = planarDistance(from.point, to.point);
    if (distance <= 0.01)
        return [];
    // Near coincident stacked layers need a real entrance/path between them.
    if (distance < 16 && from.level !== undefined && to.level !== undefined && from.level !== to.level)
        return [];
    const coordinates = [from.point, to.point];
    const legs: CrossNetworkLeg[] = [];
    if (distance <= WALK_RANGE && walkSpeed > 0)
        legs.push({ mode: 'estimatedWalk', coordinates, distance, seconds: distance / walkSpeed });
    if (distance <= ELYTRA_RANGE && elytraSpeed && elytraSpeed > 0)
        legs.push({ mode: 'estimatedElytra', coordinates, distance, seconds: distance / elytraSpeed });
    return legs;
}
/** Weak components are for candidate discovery only. Both solvers keep the
 * original directed edges and run their normal cost function over the overlay. */
import type {Signal} from './parameters';
export function yieldCrossNetwork(signal?:Signal) {
    return signal?.yieldTask?.() ?? Promise.resolve();
}
const transferCache = new WeakMap<object, Map<string, Map<string, TransferPoint[]>>>();
export async function discoverTransfers<E extends {
    to: string;
}>(edges: ReadonlyMap<string, readonly E[]>, points: readonly TransferPoint[], useElytra: boolean, include: (edge: E) => boolean, alternatives = 4, cacheKey?: string, signal?: Signal, searchRoads=false) {
    signal?.throwIfAborted();
    const fingerprint = cacheKey === undefined ? undefined : JSON.stringify([cacheKey, useElytra, searchRoads, alternatives, points.map(p => [p.id,p.point.x,p.point.y,p.point.z,p.enter,p.exit,p.level])]);
    const cached = fingerprint ? transferCache.get(edges)?.get(fingerprint) : undefined;
    if (cached)
        return cached;
    const parent = new Map<string, string>();
    function root(id: string): string {
        if (!parent.has(id))
            parent.set(id, id);
        let node = id;
        while (parent.get(node) !== node)
            node = parent.get(node)!;
        while (id !== node) {
            const next = parent.get(id)!;
            parent.set(id, node);
            id = next;
        }
        return node;
    }
    for (const [from, rows] of edges)
        for (const edge of rows)
            if (include(edge))
                parent.set(root(from), root(edge.to));
    const groups = new Map<string, TransferPoint[]>();
    for (const point of points) {
        const key = root(point.id), group = groups.get(key) ?? [];
        group.push(point);
        groups.set(key, group);
    }
    if (groups.size < 2)
        return new Map<string, TransferPoint[]>();
    // Select perimeter points in multiple directions plus points with the
    // closest boundary pair. Keep candidates with different arrival nodes.
    const portals = new Map<string, TransferPoint>();
    for (const group of groups.values()) {
        if (group.length <= 24) {
            for (const point of group)
                portals.set(point.id, point);
            continue;
        }
        const directions = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
        for (const role of ['enter', 'exit'] as const)
            for (const [dx, dz] of directions) {
                let best: TransferPoint | undefined, value = -Infinity;
                for (const point of group) {
                    if (!point[role])
                        continue;
                    const projection = point.point.x * dx + point.point.z * dz;
                    if (projection > value) {
                        value = projection;
                        best = point;
                    }
                }
                if (best)
                    portals.set(best.id, best);
            }
        // Retain evenly distributed sub-area entrances along extensive networks.
        const cells = new Map<string, TransferPoint>();
        for (const point of group)
            for (const role of ['enter', 'exit'] as const)
                if (point[role]) {
                    const cell = role + ':' + Math.floor(point.point.x / 600) + ':' + Math.floor(point.point.z / 600);
                    if (!cells.has(cell))
                        cells.set(cell, point);
                }
        for (const point of cells.values())
            portals.set(point.id, point);
    }
    const radius = searchRoads ? Infinity : useElytra ? ELYTRA_RANGE : WALK_RANGE;
    type Indexed = {
        point: TransferPoint;
        component: string;
    };
    type Tree = {
        entry: Indexed;
        axis: 'x' | 'z';
        left?: Tree;
        right?: Tree;
    };
    const entries: Indexed[] = [...portals.values()].filter(point => point.enter).map(point => ({ point, component: root(point.id) }));
    const counts = new Map<string, number>();
    for (const entry of entries)
        counts.set(entry.component, (counts.get(entry.component) ?? 0) + 1);
    const build = (rows: Indexed[], depth = 0): Tree | undefined => {
        if (!rows.length)
            return;
        const axis = depth % 2 ? 'z' : 'x';
        rows.sort((a, b) => a.point.point[axis] - b.point.point[axis]);
        const middle = Math.floor(rows.length / 2);
        return { entry: rows[middle], axis, left: build(rows.slice(0, middle), depth + 1), right: build(rows.slice(middle + 1), depth + 1) };
    };
    const tree = build(entries);
    const result = new Map<string, TransferPoint[]>();
    let processed = 0;
    for (const from of portals.values())
        if (from.exit) {
            signal?.throwIfAborted();
            if (++processed % 32 === 0)
                await yieldCrossNetwork(signal);
            const component = root(from.id), nearby = new Map<string, Array<{
                point: TransferPoint;
                distance: number;
            }>>();
            let limit = radius;
            const visit = (node: Tree | undefined) => {
                if (!node)
                    return;
                const { point: to, component: group } = node.entry;
                const delta = from.point[node.axis] - to.point[node.axis];
                visit(delta < 0 ? node.left : node.right);
                const distance = planarDistance(from.point, to.point);
                if (group !== component && distance > 0.01 && distance <= limit && !(distance < 16 && from.level !== undefined && to.level !== undefined && from.level !== to.level)) {
                    const options = nearby.get(group) ?? [];
                    options.push({ point: to, distance });
                    options.sort((a, b) => a.distance - b.distance);
                    if (options.length > alternatives)
                        options.pop();
                    nearby.set(group, options);
                    if (nearby.size > alternatives) {
                        const worst = [...nearby.entries()].sort((a, b) => b[1][0].distance - a[1][0].distance)[0];
                        nearby.delete(worst[0]);
                    }
                    if (nearby.size === alternatives && [...nearby].every(([id, rows]) => rows.length >= Math.min(alternatives, counts.get(id) ?? 0)))
                        limit = Math.min(radius, Math.max(...[...nearby.values()].map(rows => rows[rows.length - 1].distance)));
                }
                if (Math.abs(delta) <= limit)
                    visit(delta < 0 ? node.right : node.left);
            };
            visit(tree);
            const choices = [...nearby.values()].sort((a, b) => a[0].distance - b[0].distance).flat().map(row => row.point);
            if (choices.length)
                result.set(from.id, choices);
        }
    signal?.throwIfAborted();
    if (fingerprint) {
        const cache = transferCache.get(edges) ?? new Map();
        if (cache.size >= 6)
            cache.delete(cache.keys().next().value!);
        cache.set(fingerprint, result);
        transferCache.set(edges, cache);
    }
    return result;
}


import type {CombinedSettings} from '../foundation/navigationTypes';
export type JourneyNetwork='rail'|'road'|'teleport';
type Estimate='gap'|'facility'|'end';
export type JourneyPort=TransferPoint & {network:JourneyNetwork|'origin'|'target';air?:boolean;hub?:string;component?:string};
export type JourneyLeg={
 from:string;to:string;seconds:number;cost?:number;distance:number;label:string;coords:Coordinate[];
 network?:JourneyNetwork;code?:string;transfers?:number;operation?:string;direction?:number;
 estimate?:Estimate;flight?:boolean;reset?:boolean;auxiliary?:boolean;alight?:boolean;line?:string;
};
export type JourneyOptions={
 road:string;continuous:boolean;mixed:boolean;rail:boolean;publicTeleport:boolean;allowTeleport:boolean;
 returnMode:'off'|'compare'|'first';returnId:string;fly:boolean;flightOnlyGaps:boolean;
 walk:'recorded'|'connect'|'shortcut';direct:boolean;flyDirect?:boolean;flyShortcut?:boolean;startLevel?:number;endLevel?:number;manual:boolean;fewTransfers:boolean;
 disable?:Partial<Record<Estimate,boolean>>;limits:CombinedSettings;
};
export function journeyDefaults(limits:CombinedSettings):JourneyOptions{
 return {road:'WALK',continuous:false,mixed:true,rail:true,publicTeleport:true,allowTeleport:true,
  returnMode:'off',returnId:'',fly:false,flightOnlyGaps:false,walk:'connect',direct:false,
  manual:false,fewTransfers:false,limits:JSON.parse(JSON.stringify(limits))};
}
export type RoadChoices=Record<string,Pick<JourneyOptions,'continuous'|'mixed'>>;
export function journeyPreferences(o:JourneyOptions,profiles:RoadChoices={}){
 // Never persist possession, forced returns, manual operations or a larger search.
 const {road,continuous,mixed,rail,publicTeleport,allowTeleport,walk,fewTransfers,disable,flightOnlyGaps,flyShortcut,returnId}=o;
 return {road,rail,publicTeleport,allowTeleport,walk,fewTransfers,disable,flightOnlyGaps,flyShortcut,returnId,
  profiles:{...profiles,[road]:{continuous,mixed}},
  estimates:o.limits.estimates};
}
type PathState={at:string;time:number;cost:number;changes:number;transfers:number;breaks:number;walk:number;flight:number;
 returned:boolean;used:boolean;spent:boolean;main?:JourneyNetwork;previous?:PathState;leg?:JourneyLeg;pending?:Estimate;
 signature:number;order:number;lastRide?:string;leftTrain:boolean;transferCounted:boolean;
 lastLine?:string;roadWalk:number;roadEntry?:JourneyNetwork;viaGap:boolean};
export type JourneyPlan=Pick<PathState,'time'|'cost'|'changes'|'transfers'|'breaks'|'walk'|'flight'|'returned'>&{legs:JourneyLeg[]};
export type JourneyGraph={edges:Map<string,JourneyLeg[]>;ports:JourneyPort[];returns:{id:string;name:string;point:Coordinate}[];
 start:Coordinate;end:Coordinate;startLevel?:number;endLevel?:number;partial?:boolean};
export const journeyTotal=(walk:number,flight:number,w:number,f:number)=>
 (walk===0?0:w>0?walk/w:Infinity)+(flight===0?0:f>0?flight/f:Infinity);
export async function solveJourney(graph:JourneyGraph,options:JourneyOptions,policy:CombinedSettings,
 speed:{walkSpeed:number;elytraSpeed:number},signal?:import('./parameters').Signal,
 searchBudget?:{scanned?:number;expanded?:number}){
 signal?.throwIfAborted();
 const o=options,l=o.limits,walkSpeed=speed.walkSpeed,flySpeed=speed.elytraSpeed;
 const within=(v:number,max:number)=>{if(!Number.isSafeInteger(v)||v<0||v>max)throw Error('联程选择超出项目范围');return v};
 // The equipment rule also applies to access links and the initial reset, not just main legs.
 const exclusive=!o.mixed&&o.road!=='WALK';
 const allowed=(action:'reset'|'finish'|'step',step?:JourneyLeg,state?:PathState)=>{
  if(!exclusive)return true;
  if(action==='reset')return false;
  if(action==='finish')return !!state?.used&&!state.returned&&!state.flight;
  return !step?.flight&&!step?.reset&&(!step?.network||step.network==='road');
 };
 if(o.returnMode==='first'&&!allowed('reset'))throw Error('必须先返回与禁止混用冲突，请修改出行条件');
 const changes=within(l.mainChanges.default,policy.mainChanges.max);
 const budget=(group:keyof CombinedSettings['estimates'],mode:'walk'|'flight')=>
  within(l.estimates[group][mode].default,policy.estimates[group][mode].max);
 const walkTotal=budget('total','walk'),flyTotal=budget('total','flight');
 const start:JourneyPort={id:'@start',point:graph.start,network:'origin',level:graph.startLevel,exit:true,enter:false};
 const end:JourneyPort={id:'@end',point:graph.end,network:'target',level:graph.endLevel,enter:true,exit:false};
 const positions=new Map(graph.ports.map(v=>[v.id,v]));
 positions.set(start.id,start);
 const outgoing=new Map<string,JourneyLeg[]>(),segments=new Map<string,JourneyPort[]>();
 const cell=(v:number)=>Math.floor(v/512);
 const range=Math.max(...(['end','facility','gap'] as const).map(k=>Math.max(budget(k,'walk'),o.fly?budget(k,'flight'):0)),100);
 for(const port of [...graph.ports,end]){
  if(!port.enter)continue;
  const key=cell(port.point.x)+'/'+cell(port.point.z);
  if(!segments.has(key))segments.set(key,[]);
  segments.get(key)!.push(port);
 }
 let partial=!!graph.partial;
 // A mapped endpoint cannot be moved to the other end of a one-way or closed road by an access estimate.
 const onRoad=(v:JourneyPort)=>graph.ports.some(p=>p.network==='road'&&planarDistance(p.point,v.point)<.01);
 const anchorStart=onRoad(start),anchorEnd=onRoad(end);
 const connections=(p:JourneyPort)=>{
  if(outgoing.has(p.id))return outgoing.get(p.id)!;
  const links:JourneyLeg[]=[];
  outgoing.set(p.id,links);
  if(!p.exit)return links;
  const near:JourneyPort[]=[];
  const {x,z}=p.point;
  if(range>16384)near.push(...graph.ports.filter(v=>v.enter),end);
  else for(let i=cell(x-range);i<=cell(x+range);i++)for(let j=cell(z-range);j<=cell(z+range);j++){
   const bucket=segments.get(i+'/'+j);if(bucket)near.push(...bucket);
  }
  for(const to of near){
   const direct=p.network==='origin'&&to===end;
   if(to.id===p.id||(direct&&!o.direct&&!(o.fly&&o.flyDirect)))continue;
   const d=planarDistance(p.point,to.point);
   if(!Number.isFinite(d)||d>range)continue;
   if(p.level!==undefined&&to.level!==undefined&&p.level!==to.level)continue;
   if((p.level&&to.level===undefined)||(to.level&&p.level===undefined))continue;
   const group:Estimate=p.network==='origin'||to===end?'end':p.network===to.network&&p.network!=='teleport'?'gap':'facility';
   if(p.network==='road'&&to.network==='road'&&d<.01)continue;
   const shortcut=(p.network==='road'&&to.network==='road'&&p.component&&p.component===to.component)||
    (d>.01&&((p===start&&anchorStart&&to.network==='road')||(to===end&&anchorEnd&&p.network==='road')));
   if(shortcut&&o.walk!=='shortcut'&&!(o.fly&&o.flyShortcut))continue;
   const real=!!(p.hub&&p.hub===to.hub)||d<.01;
   if(!real&&(o.walk==='recorded'||o.disable?.[group]))continue;
   const canWalk=(!direct||o.direct)&&(!shortcut||o.walk==='shortcut')&&walkSpeed>0&&(real||(d<=budget(group,'walk')&&d<=walkTotal));
   const canFly=!exclusive&&(!direct||o.flyDirect)&&(!shortcut||o.flyShortcut)&&!real&&o.fly&&flySpeed>0&&p.air!==false&&to.air!==false&&(!o.flightOnlyGaps||group==='gap')&&
    d<=budget(group,'flight')&&d<=flyTotal&&(!canWalk||d>policy.shortWalkPreference);
   for(const flight of [false,true]){
    if(flight?!canFly:!canWalk)continue;
    links.push({from:p.id,to:to.id,distance:d,seconds:d/(flight?flySpeed:walkSpeed),
     label:real?'出入口接驳':flight?'估算飞行 · 须核实净空和起降':'估算步行 · 地形未知',
     flight,estimate:real?undefined:group,coords:[p.point,to.point]});
   }
  }
  return links;
 };
 // All ranking components are monotone. A partial route gives a lower bound
 // for every completion, including in passenger-first mode. Stable order only
 // breaks equal scores and never substitutes for a passenger transfer.
 const cards=3;
 const best:PathState[]=[];
 const rank=(a:PathState,b:PathState)=>(o.fewTransfers?a.transfers-b.transfers:0)||
  a.time-b.time||a.cost-b.cost||Number(a.returned)-Number(b.returned)||a.breaks-b.breaks;
 const before=(a:PathState,b:PathState)=>rank(a,b)||a.order-b.order;
 const heap:PathState[]=[],labels=new Map<string,PathState[]>();
 // Intern the visible itinerary, not the polyline. Extending a long path is
 // constant size. Segment splits on the same service keep the same token.
 const ids=new Map<string,number>();
 let order=0;
 function identify(v:PathState){
  const e=v.leg;
  if(!e)return;
  const ride=e.network&&JSON.stringify([e.network,e.code,e.line||e.label,e.direction]);
  const token=e.reset?['return',e.to]:e.operation?['action',e.operation,e.from,e.to,ride,e.direction]:
   e.estimate?['estimate',e.estimate,!!e.flight,Math.round(e.distance/50),
    ...e.coords.map(p=>[Math.round(p.x/64),Math.round(p.z/64)])]:
   ride&&ride!==v.lastRide?['service',ride]:undefined;
  if(e.reset||e.estimate||e.transfers||e.auxiliary)v.lastRide=undefined;
  if(ride)v.lastRide=ride;
  if(token){
   const key=JSON.stringify([v.signature,token]);
   if(!ids.has(key))ids.set(key,ids.size+1);
   v.signature=ids.get(key)!;
  }
 }
 const dominates=(a:PathState,b:PathState)=>rank(a,b)<=0&&a.cost<=b.cost&&a.time<=b.time&&
  a.transfers<=b.transfers&&a.walk<=b.walk&&a.flight<=b.flight;
 const labelKey=(v:PathState)=>JSON.stringify([v.at,v.main,v.changes,v.breaks,v.returned,v.used,v.spent,v.lastLine,
  v.pending,v.viaGap,v.roadEntry,v.roadWalk,v.leftTrain,v.transferCounted,v.lastRide]);
 const visited=new Set<string>();
 function push(v:PathState){
  if(best.length===cards&&rank(v,best[cards-1])>0)return;
  // Reject a circuit, including a free alight/reboard cycle, before it can
  // masquerade as an alternative. A node reached with pending access
  // and the same node reached after a real ride have different exit rights.
  if(visited.has(v.at)){
   for(let p=v.previous;p;p=p.previous)if(p.at===v.at&&p.pending===v.pending&&p.main===v.main&&p.used===v.used)return;
  }
  visited.add(v.at);
  identify(v);
  const key=labelKey(v),rows=labels.get(key)??[];
  // The same suffix can still yield different itineraries. Keep up to
  // three *distinct* dominating prefixes and all incomparable budgets.
  const alternatives=new Set<number>();
  for(const r of rows)if(dominates(r,v)){
   if(r.signature===v.signature)return;
   alternatives.add(r.signature);
   if(alternatives.size>=cards)return;
  }
  labels.set(key,[...rows.filter(r=>r.signature!==v.signature||!dominates(v,r)),v]);
  v.order=order++;
  let i=heap.length;heap.push(v);
  while(i>0){const j=(i-1)>>1;if(before(heap[j],v)<=0)break;heap[i]=heap[j];i=j}
  heap[i]=v;
 }
 function pop(){
  const first=heap[0],tail=heap.pop()!;
  if(heap.length){
   let i=0;
   while(2*i+1<heap.length){
    let j=i*2+1;if(j+1<heap.length&&before(heap[j+1],heap[j])<0)j++;
    if(before(heap[j],tail)>=0)break;
    heap[i]=heap[j];i=j;
   }
   heap[i]=tail;
  }
  return first;
 }
 const init:PathState={at:start.id,time:0,cost:0,changes:0,transfers:0,breaks:0,walk:0,flight:0,returned:false,used:false,spent:false,roadWalk:0,viaGap:false,order:0,signature:0,leftTrain:false,transferCounted:false};
 if(o.returnMode!=='first')push(init);
 if(o.returnMode!=='off'&&allowed('reset')){
  if(!o.allowTeleport)throw Error('已禁止传送，请关闭个人返回');
  const choices=graph.returns.filter(r=>!o.returnId||o.returnId===r.id);
  if(!choices.length)throw Error('返回点不可用，请重新选择');
  for(const r of choices){
   const id='@return/'+r.id;positions.set(id,{...start,level:undefined,id,point:r.point});
   push({...init,at:id,returned:true,spent:true,previous:init,leg:{from:init.at,to:id,seconds:0,distance:0,reset:true,
    operation:'出发前自行返回，指令耗时未计',label:r.name,coords:[r.point]}});
  }
 }
 let scanned=0,expanded=0;
 search:while(heap.length){
  if(best.length===cards&&rank(heap[0],best[cards-1])>0)break;
  if(scanned>=Math.min(60000,searchBudget?.scanned??60000)){partial=true;break}
  if(++scanned%128===0){signal?.throwIfAborted();await signal?.yieldTask?.();signal?.throwIfAborted()}
  const s=pop();
  if(!labels.get(labelKey(s))?.includes(s))continue;
  if(s.at===end.id){
   if((!s.main&&!o.direct&&!(o.fly&&o.flyDirect))||(s.pending&&s.pending!=='end'))continue;
   if(!allowed('finish',undefined,s))continue;
   const index=best.findIndex(x=>x.signature===s.signature);
   if(index<0)best.push(s);
   else if(before(s,best[index])<0)best[index]=s;
   best.sort(before);
   if(best.length>cards)best.pop();
   continue;
  }
  const port=positions.get(s.at);
  const next=graph.edges.get(s.at)??[];
  const links=port&&!s.pending?connections(port):[];
  for(const list of [next,links])for(const edge of list){
   if(expanded>=Math.min(750000,searchBudget?.expanded??750000)){partial=true;break search}
   if(++expanded%4096===0){signal?.throwIfAborted();await signal?.yieldTask?.();signal?.throwIfAborted()}
   if(!allowed('step',edge))continue;
   if(edge.seconds<0||!Number.isFinite(edge.seconds)||edge.distance<0||!Number.isFinite(edge.distance)||
    !Number.isFinite(edge.cost??0)||(edge.cost??0)<0||!Number.isSafeInteger(edge.transfers??0)||(edge.transfers??0)<0)continue;
   const v:PathState={...s,at:edge.to,previous:s,leg:edge,time:s.time+edge.seconds,cost:s.cost+(edge.cost??edge.seconds),transfers:s.transfers+(edge.transfers??0)};
   if(s.main==='rail'){
    if(edge.transfers)v.transferCounted=true;
    if(edge.estimate||edge.auxiliary||edge.alight||edge.network==='road')v.leftTrain=true;
   }
   if(edge.estimate){
    if(s.pending||(!s.main&&port?.network!=='origin'))continue;
    if(edge.flight)v.flight+=edge.distance;else v.walk+=edge.distance;
    if(journeyTotal(v.walk,v.flight,walkTotal,flyTotal)>1+1e-12)continue;
    v.pending=edge.estimate;v.viaGap=true;
    if(s.used||edge.flight)v.spent=true;
   }
   const mode=edge.network;
   if(mode){
    if((mode==='rail'&&!o.rail)||(mode==='teleport'&&(!o.publicTeleport||!o.allowTeleport)))continue;
    if(mode==='road'&&edge.code!=='WALK'){
     if(edge.code!==o.road||(!o.continuous&&s.spent))continue;
     v.used=true;
    }else if(mode!=='road'||s.used)v.spent=true;
    if(edge.distance>.01||mode==='teleport')v.pending=undefined;
    if(mode==='road'&&edge.code==='WALK'&&s.main&&s.main!=='road'){
     v.roadEntry=s.main;v.roadWalk+=edge.distance;
     if(v.roadWalk<=policy.auxiliaryWalkMax&&o.mixed){v.viaGap=false;push(v);continue}
    }
    if(mode===s.main&&s.viaGap&&mode!=='teleport')v.breaks++;
    if(mode!==s.main&&s.main)v.changes++;
    v.roadEntry=undefined;v.roadWalk=0;v.viaGap=false;
    if(mode==='rail'&&s.main==='rail'&&s.leftTrain&&!v.transferCounted)v.transfers++;
    v.leftTrain=false;v.transferCounted=false;
    v.main=mode;v.lastLine=edge.line??(mode===s.main?s.lastLine:undefined);
    if(v.changes>changes||v.breaks>policy.sameNetworkBreaks)continue;
   }else if(!edge.estimate&&edge.distance>.01&&edge.auxiliary)v.pending=undefined;
   if(edge.to===end.id&&v.roadEntry){if(++v.changes>changes)continue;v.main='road'}
   push(v);
  }
 }
 signal?.throwIfAborted();
 const answers:JourneyPlan[]=best.map(s=>{
  const legs:JourneyLeg[]=[];
  for(let v:PathState|undefined=s;v?.leg;v=v.previous)legs.push(v.leg);
  const {time,cost,changes,transfers,breaks,walk,flight,returned}=s;
  return {time,cost,changes,transfers,breaks,walk,flight,returned,legs:legs.reverse()};
 });
 return {plans:answers,scanned,expanded,status:partial?'truncated':answers.length?'ok':o.walk==='recorded'||!o.fly?'restricted':'unreachable'} as const;
}
