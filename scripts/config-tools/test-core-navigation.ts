import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext} from '../../src/core/foundation/context';
import type {Result} from '../../src/core/foundation/diagnostics';
import {createViews,type DataSlice,type Row} from '../../src/core/data';
import {createNavigation,operations,type Query,type Parameters} from '../../src/core/navigation';
import {createNavigationContext} from '../../src/core/project/navigationRuntime';
import {migrateConfigToR13} from '../../src/configStudio/r13Migration';
import type {MountedFeatureRecord} from '../../src/core/foundation/types';

const receipts:unknown[]=[];
function ok<T>(r:Result<T>):T {
  if(r.status!=='ok')throw Error(JSON.stringify(r));
  if(r.scope.module.startsWith('navigation'))receipts.push(r);
  return r.value;
}
function fail(r:Result<unknown>,code:string){
  assert.equal(r.diagnostics[0]?.code,code,JSON.stringify(r));
  assert(!('value'in r));
  receipts.push(r);
}
const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const base=migrateConfigToR13(read('src/configStudio/defaults/r11-r7.config.json')).config;
const params:Parameters={...createNavigationContext(base.application!,base),
  returns:[{worldId:'zth',id:'home',name:'home',coord:{x:0,y:64,z:0}}]};
const selection=[...operations,'data.view.openView','data.view.query','data.view.close'];
const project=(ops=selection)=>ok(createContext({projectId:'offline',environmentId:'test',locale:'zh',hostApiVersion:'1.0.0',selection:ops},
  {clock:{now:()=>0},supportedOperations:ops,worlds:['zth','eden'].map((id,i)=>({id,numericCode:i,prefix:id.toUpperCase(),enabled:true,label:{zh:id}}))}));
const context=project();
const binding={context,contextRef:context.instanceId};
const source={worldId:'zth',contextRef:binding.contextRef,scope:'all',sourceRef:'offline',worldVersion:1,snapshotRef:'s1'};
const rows:Record<string,any>[]=read('scripts/config-tools/fixtures/navigation-canonical-records.json');
const point=(x:number,z=0)=>({x,y:64,z});
const slice=(records:Row[],worldId='zth'):DataSlice=>({...source,worldId,format:'data.slice/1',records,
  coverage:'complete',truncated:false,evidenceRefs:['fixture']});
const views=()=>createViews(binding,(r,worldId)=>({id:String(r.ID),worldId}));
const open=(data:Row[],worldId='zth')=>ok(views().openView(slice(data,worldId),undefined,'formal'));
const nav=createNavigation(binding,params);
const store=views(),formal=ok(store.openView(slice(rows),undefined,'formal'));
const preview=ok(store.openView(slice(rows),{id:'edit',revision:1,base:source,records:[],remove:[{id:'road-main'}],replace:[]},'preview'));
const q:Query={mode:'road',worldId:'zth',start:point(0),end:point(100),estimates:false};
const road=ok(nav.road.buildRoad(formal));
const [a,b]=await Promise.all([nav.road.routeRoad(road,'WALK',q),nav.plan(q,preview)]);
const original=ok(a);
assert.equal(original.totalDistance,100);
assert.equal(original.estimated,false);
fail(b,'NO_ROUTE');
assert.deepEqual(ok(await nav.plan({...q,travelMode:'WALK'},formal)).segments,original.segments);
assert.equal(ok(nav.explain(original.routeRef)).codes[0],'NATIVE_ROUTE');
fail(await nav.road.routeRoad(road,'UNKNOWN',q),'MODE_UNSUPPORTED');
fail(await nav.plan({...q,worldId:'eden'},formal),'WORLD_MISMATCH');
fail(await nav.plan(q,open(rows.map(row=>({...row,World:'eden'})))),'WORLD_MISMATCH');
const eden=open(rows.map(row=>({...row,World:'eden'})),'eden');
assert.equal(ok(await nav.plan({...q,worldId:'eden',travelMode:'WALK'},eden)).worldId,'eden');
fail(await nav.road.routeRoad({...road},'WALK',q),'NETWORK_MISMATCH');
const partial=views().openView({...slice(rows),coverage:'partial',truncated:true},undefined,'formal');
assert(partial.status==='limited');
fail(await nav.plan(q,partial.value),'COVERAGE_INCOMPLETE');
const aborted=new AbortController();
aborted.abort();
fail(await nav.plan({...q,signal:aborted.signal},formal),'CANCELLED');
const late=nav.plan({...q,travelMode:'WALK'},formal);
formal.close();
fail(await late,'VIEW_STALE');
fail(nav.explain(original.routeRef),'VIEW_STALE');
const current=open(rows);
const changing=new AbortController();
const inFlight=nav.plan({...q,signal:changing.signal,travelMode:'WALK'},current);
changing.abort();
fail(await inFlight,'CANCELLED');
assert.equal(ok(await nav.plan({...q,travelMode:'WALK'},current)).totalDistance,100);
const tpl=rows.find(r=>r.Class==='ROD')!;
const rod=(id:string,x:number,y:number)=>({...tpl,ID:id,CoordL:[[[x,64,0],[y,64,0]]]});
const walk={...q,travelMode:'WALK',estimates:true,end:point(800)};
const islands=open([rod('a',0,100),rod('b',700,800)]);
fail(await nav.plan({...walk,estimates:false},islands),'NO_ROUTE');
fail(await nav.plan(walk,islands,{estimates:false}),'NO_ROUTE');
assert(ok(await nav.plan({...walk,useElytra:true},islands)).segments.some(s=>s.via==='estimatedWalk'));
assert(ok(await nav.plan({...walk,useElytra:true},islands,{elytra:true})).segments.some(s=>s.via==='estimatedElytra'));
fail(await nav.plan(walk,open([{...tpl,Enter:false}])),'ROAD_RESTRICTED');
fail(await nav.plan(walk,open([{...tpl,Mode:['INVALID']}])),'NETWORK_SCHEMA_INVALID');
fail(await nav.plan({...q,start:q.end,end:q.start,travelMode:'WALK'},open([{...tpl,Oneway:true}])),'NO_ROUTE');
assert.equal(ok(await nav.plan({...walk,end:point(6500)},open([rod('a',0,6500)]))).totalDistance,6500);
const railQ:Query={...q,mode:'rail',start:{buildingId:'building-a'},end:{buildingId:'building-b'}};
const rail=ok(nav.rail.buildRail(current));
const direct=ok(await nav.rail.routeRail(rail,railQ,{auxiliaryRoad:true}));
assert.equal(direct.totalDistance,100);
assert(direct.segments.some(s=>s.action==='ride'&&s.featureId==='line-main'));
assert(direct.segments.every(s=>s.via==='rail'));
fail(await nav.plan({...railQ,start:point(-10)},current),'NO_ROUTE');
const trainRows=rows.filter(r=>!['ROD','WRP','TPP'].includes(r.Class));
function island(offset:number){
  const ids=new Set(trainRows.map(r=>r.ID));
  return JSON.parse(JSON.stringify(trainRows),(_,v)=>typeof v==='string'&&ids.has(v)?v+'-2':
    Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?[v[0]+offset,v[1],v[2]]:v);
}
const both=[...trainRows,...island(700)];
const train:Query={...q,mode:'rail',end:point(800)};
fail(await nav.plan(train,open(both)),'NO_ROUTE');
const estimated=ok(await nav.plan({...train,estimates:true},open(both)));
assert(estimated.segments.some(s=>s.via==='estimatedWalk'&&s.estimated));
const off=structuredClone(params);
off.settings.road.enabled=false;
const auxiliary=createNavigation(binding,off);
const connected=open([...both,rod('bridge',0,800)]);
fail(await auxiliary.plan(walk,connected),'NETWORK_DISABLED');
fail(await auxiliary.plan(train,connected),'NO_ROUTE');
const actual=ok(await auxiliary.plan(train,connected,{auxiliaryRoad:true}));
assert(actual.segments.some(s=>s.via==='roadWalk'&&!s.estimated&&s.geometry.length>=2));
assert.equal(actual.estimated,false);
const long=open([...trainRows,...island(6000),rod('spine',0,6100)]);
assert(ok(await nav.plan({...train,end:point(6100)},long,{auxiliaryRoad:true})).segments.some(s=>s.via==='roadWalk'));
fail(await nav.plan({...train,end:point(6100),useElytra:true,estimates:true},long,{elytra:true}),'NO_ROUTE');

const tpQ:Query={...q,mode:'teleport',end:point(1000)};
const tp=ok(nav.teleport.buildTeleport(current));
assert(ok(await nav.teleport.routeTeleport(tp,tpQ)).segments.some(s=>s.featureId==='teleport-main'));
const home=ok(await nav.plan({...tpQ,start:point(-800),returnPointId:'home'},current));
assert.deepEqual(home.segments.map(s=>s.action),['personal_return','teleport']);
fail(await nav.plan({...tpQ,returnPointId:'bad'},current),'RETURN_POINT_UNKNOWN');
fail(await nav.plan({...tpQ,end:point(1001)},current),'NO_ROUTE');
const disabled=rows.map(r=>r.Class==='WRP'?{...r,Situation:false}:r.Class==='TPP'?{...r,TGTcoordinate:point(1000)}:r);
fail(await nav.plan(tpQ,open(disabled)),'TARGET_DISABLED');
const coords=rows.filter(r=>r.Class!=='WRP').map(r=>r.Class==='TPP'?{...r,TGTWarp:'',TGTcoordinate:point(1000)}:r);
assert.equal(ok(await nav.plan(tpQ,open(coords))).segments[0].action,'teleport');

const config=read('public'+read('public/configuration/current.json').configUrl);
const runtime=createNavigationContext(config.application,config);
const line=(id:string,points:number[][])=>({World:'zth',Class:'RIL',Kind:'RLE',ID:id,Name:id,Type:'Polyline',direction:0,color:'#123456',startplf:'起点',endplf:'终点',CoordL:[points]});
const platform=(id:string,x:number,z:number,lid:string)=>({World:'zth',Class:'RIL',Kind:'PLF',ID:id,Name:id,Type:'Points',Situation:true,Connect:true,CoordP:[[x,-64,z]],lines:[{ID:lid,Avaliable:true,Overtaking:false,getin:true,getout:true}]});
const building=(id:string,pid:string,x:number,z:number)=>({World:'zth',Class:'RIL',Kind:'SBP',ID:id,Name:id,Type:'Points',CoordP:[[x,-64,z]],platforms:[{ID:pid}]});
const turnout={World:'zth',Class:'RIL',Kind:'TOJ',ID:'T',Name:'道岔',Type:'Points',CoordP:[[50,-64,0]],Situation:true,Auto:false,Default:'B',Control:'先解锁\n再扳动',lines:[{ID:'A',IOMode:0},{ID:'B',IOMode:2}]} as MountedFeatureRecord;
const records=[line('A',[[0,-64,0],[100,-64,0]]),line('B',[[50,-64,0],[50,-64,100]]),platform('PA',0,0,'A'),platform('PB',100,0,'A'),platform('PC',50,100,'B'),building('S','PA',0,0),building('E','PB',100,0),building('EB','PC',50,100),turnout] as MountedFeatureRecord[];

const actualView=open(records);
const c27=createNavigation(binding,runtime);
const allowed=ok(c27.rail.buildRail(actualView,undefined,{...runtime,allowManualTurnouts:true}));
const straight:Query={...railQ,start:{buildingId:'S'},end:{buildingId:'E'}};
fail(await c27.plan(straight,actualView),'NO_ROUTE');
const manual=ok(await c27.rail.routeRail(allowed,straight));
assert(manual.segments.some(s=>s.turn?.id==='T'&&s.seconds===0));
fail(await c27.rail.routeRail(allowed,{...straight,start:straight.end,end:straight.start}),'NO_ROUTE');
const diverted=ok(await c27.plan({...straight,end:{buildingId:'EB'}},actualView));
assert.equal(diverted.totalDistance,150);
// Auxiliary road use is separately authorized, and never required by a connected rail trip.
const reduced=project(selection.filter(op=>!op.startsWith('navigation.road.')));
const smaller=createNavigation({context:reduced,contextRef:binding.contextRef},params);
assert(ok(await smaller.plan(railQ,current,{auxiliaryRoad:true})).segments.every(s=>s.via==='rail'));
fail(await smaller.plan(walk,current),'NETWORK_DISABLED');
fail(await smaller.plan(train,connected,{auxiliaryRoad:true}),'NETWORK_DISABLED');
const faulty=structuredClone(params);
faulty.settings.rail.parameters.transferCostFactor=0;
fail(nav.rail.buildRail(current,undefined,faulty),'NETWORK_SCHEMA_INVALID');
const broken=structuredClone(records);
(broken[broken.length-1] as any).Default='missing';
fail(c27.rail.buildRail(open(broken)),'NETWORK_SCHEMA_INVALID');
const restricted=structuredClone(tpl);
restricted.Mode=[{code:'HORSE'}];
const alternative={...rod('other',0,100),CoordL:[[[0,64,80],[100,64,80]]]};
fail(await nav.plan({...q,travelMode:'WALK'},open([restricted,alternative])),'ROAD_RESTRICTED');
// Two lines, two distinct station areas in a shared building, a 30 block walk.
const priced=structuredClone(runtime);
priced.settings.rail.parameters.transferCostFactor=2;
priced.settings.rail.parameters.transferWalkSpeed=3;
const station=[
  line('X',[[0,-64,0],[100,-64,0]]),line('Y',[[130,-64,0],[230,-64,0]]),
  platform('p0',0,0,'X'),platform('p1',100,0,'X'),platform('p2',130,0,'Y'),platform('p3',230,0,'Y'),
  building('start','p0',0,0),building('end','p3',230,0),
  {...building('shared','p1',100,0),platforms:[{ID:'p1'},{ID:'p2'}]}];
const costs=createNavigation(binding,priced);
const transfer=ok(await costs.plan({...train,end:point(230),connect:false},open(station)));
const step=transfer.segments.find(s=>s.transferType==='stationTransfer')!;
assert.equal(step.distance,30);
assert.equal(step.costSeconds,5);
assert.equal(step.seconds,10);
assert.equal(transfer.totalDistance,230);
assert.equal(transfer.physicalSeconds-transfer.cost,5);
assert.equal(transfer.transfers,1);
nav.dispose();
fail(await nav.plan(q,current),'VIEW_STALE');
context.dispose();
if(process.argv.includes('--receipts'))console.log(JSON.stringify(receipts));
else console.log('T05/T11 offline navigation passed',receipts.length,'receipts');
