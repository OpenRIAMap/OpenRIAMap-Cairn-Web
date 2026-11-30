import assert from 'node:assert/strict';
import {buildRoadGraph,type RoadFeature} from '../../src/core/project/roadNetwork';
import {roadDisplayPlan,roadDisplayChains,type RoadDisplaySource} from '../../src/components/Rules/rendering/roadDisplayPlan';
import {selectStartupConfiguration,withStartupTimeout} from '../../src/configRuntime/formalStartup';

const style={color:'#ddd',weight:4,opacity:.7,lineCap:'round' as const,lineJoin:'round' as const,dash:[],dashOffset:0};
const road=(id:string,points:number[][],level=0):RoadFeature=>({id,name:id,level,coords:points.map(([x,z])=>({x,y:-64,z})),oneway:false,enter:true,exit:true,selfJunction:false});
const source=(id:string):RoadDisplaySource=>({uid:id,id,pane:'roads',style});
for(const points of [
  [[0,0],[10,0],[10.5,.5]],
  [[0,0],[10,0],[10.5,.5],[10.5,10]],
  [[-10,-10],[-.5,-.5],[0,0],[.5,0],[.5,.5],[0,.5],[0,10]],
  [[0,0],[.1,.1],[.2,0],[.3,.1]],
  [[0,0],[10,0],[14,4],[14,10]],
]){
  const records=[road('a',points)],before=JSON.stringify(records),graph=buildRoadGraph(records,1.5);
  const plan=roadDisplayPlan(graph,[source('a')]);
  const chains=plan.groups.flatMap(group=>roadDisplayChains(group.segments));
  const displayed=chains.flatMap(chain=>[chain[0].a,...chain.map(segment=>segment.b)]);
  for(const [x,z]of points)assert(displayed.some(point=>point.x===x&&point.z===z),'every original bend remains in the display');
  assert.equal(plan.groups.flatMap(group=>group.segments).length,points.length-1);
  assert.equal(JSON.stringify(records),before);
}
const roads=[road('a',[[-20,0],[0,0]]),road('b',[[.5,.5],[20,0]])],graph=buildRoadGraph(roads,1.5),before=JSON.stringify([...graph.edgesFrom]);
const joined=roadDisplayPlan(graph,[source('a'),source('b')]);
assert.equal(joined.groups.length,1);
assert(joined.groups[0].segments.some(segment=>segment.a.x===.5&&segment.a.z===.5||segment.b.x===.5&&segment.b.z===.5));
assert.equal(JSON.stringify([...graph.edgesFrom]),before,'display planning never changes navigation edges');
assert.equal(roadDisplayPlan(graph,[source('a')]).groups[0].segments.length,1,'hidden contact leaves no connector');
assert.equal(roadDisplayPlan(buildRoadGraph([road('a',[[-10,0],[10,0]]),road('b',[[0,-10],[0,10]],1)],1.5),[source('a'),source('b')]).joints.length,0);

type Value={identity:string};
const old={identity:'old'},latest={identity:'new'};
let downloads=0,recoveries=0;
const options={readIdentity:async()=>old.identity,readCache:async()=>old,matches:(value:Value,identity:string)=>value.identity===identity,download:async()=>{downloads++;return latest;},recover:async()=>{recoveries++;return old;}};
assert.equal(await selectStartupConfiguration(options),old);assert.equal(downloads,0);
assert.equal(await selectStartupConfiguration({...options,readIdentity:async()=>latest.identity}),latest);assert.equal(downloads,1);assert.equal(recoveries,0);
let resolveIdentity!:(value:string)=>void,activated=false;
const delayed=selectStartupConfiguration({...options,readIdentity:()=>new Promise<string>(resolve=>{resolveIdentity=resolve;})}).then(value=>{activated=true;return value;});
await new Promise(resolve=>setTimeout(resolve,0));assert.equal(activated,false,'cache cannot activate before cloud identity');
resolveIdentity('new');assert.equal(await delayed,latest);
let chooseLocal!:(value:Value)=>void,waiting=false;
const recovery=selectStartupConfiguration({...options,readIdentity:async()=>{throw Error('offline');},recover:async(error,cached)=>{assert.equal(String(error),'Error: offline');assert.equal(cached,old);waiting=true;return new Promise<Value>(resolve=>{chooseLocal=resolve;});}}).then(value=>{activated=true;return value;});
activated=false;await new Promise(resolve=>setTimeout(resolve,0));assert(waiting);assert.equal(activated,false,'failure does not silently use cache');chooseLocal(old);assert.equal(await recovery,old);
await selectStartupConfiguration({...options,readIdentity:async()=>latest.identity,download:async()=>{throw Error('bad hash');},recover:async(error,cached,target)=>{assert.equal(String(error),'Error: bad hash');assert.equal(cached,old);assert.equal(target,'new');return old;}});
await selectStartupConfiguration({...options,readCache:async()=>{throw Error('corrupt cache');},readIdentity:async()=>{throw Error('offline');},recover:async(_error,cached)=>{assert.equal(cached,undefined);return latest;}});
assert.equal(await selectStartupConfiguration({...options,readCache:async()=>undefined}),latest,'missing cache downloads the cloud target');
await assert.rejects(withStartupTimeout(new Promise(()=>{}),5,'bounded timeout'),/bounded timeout/);
assert.equal(await withStartupTimeout(Promise.resolve(latest),100,'unexpected'),latest);
console.log('c24 stability: original short geometry, local joints, unchanged navigation and cloud-before-cache explicit recovery passed.');
