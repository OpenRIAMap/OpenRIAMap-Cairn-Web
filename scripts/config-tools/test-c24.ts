import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildRoadGraph,roadNetworkFromRecords,type RoadFeature} from '../../src/core/project/roadNetwork';
import {createNavigationContext} from '../../src/core/project/navigationRuntime';
import {roadDisplayPlan,roadDisplayChains,type RoadDisplaySource} from '../../src/components/Rules/rendering/roadDisplayPlan';
import {normalizeAssistGrid,snapAssistGrid} from '../../src/components/Mapping/tools/assistGridMath';
import {migratePackageToContract} from '../../src/configStudio/contractMigration';
import {validateNativeStructure} from '../../src/configStudio/nativeContractValidation';
import type {ConfigPackageV3} from '../../src/configStudio/types';

const road=(id:string,coords:number[][],level=0,extra:Partial<RoadFeature>={}):RoadFeature=>({id,name:id,level,coords:coords.map(([x,z])=>({x,y:-64,z})),oneway:false,enter:true,exit:true,selfJunction:false,...extra});
const style={color:'#ff0000',weight:4,opacity:.5,lineCap:'round' as const,lineJoin:'round' as const,dash:[],dashOffset:0,halo:{color:'#737373',widthPx:1,cutout:true}};
const source=(id:string,extra:Partial<RoadDisplaySource>={}):RoadDisplaySource=>({uid:id,id,pane:'roads',style,...extra});
const straight=[road('a',[[-20,0],[0,0]]),road('b',[[0,0],[20,0]])],before=JSON.stringify(straight),graph=buildRoadGraph(straight,1.5);
assert.equal(JSON.stringify(straight),before,'building a graph never edits input records');
const joined=roadDisplayPlan(graph,[source('a'),source('b')]);assert.equal(joined.groups.length,1);assert.equal(joined.groups[0].sources.length,2);assert.equal(roadDisplayChains(joined.groups[0].segments).length,1);
const different=roadDisplayPlan(graph,[source('a'),source('b',{style:{...style,color:'#ffffff'}})]);assert.equal(different.groups.length,2);assert(different.joints.length>0,'different styles still share a physical junction');
const crossings=[road('a',[[-20,0],[20,0]]),road('b',[[0,-20],[0,20]],1)];
const noConnection=buildRoadGraph(crossings,1.5);assert.equal(noConnection.connectors.length,0);assert.equal(roadDisplayPlan(noConnection,[source('a'),source('b')]).joints.length,0);
const endpointToLine=buildRoadGraph([crossings[0],road('b',[[0,20],[0,0]],1)],1.5);assert.equal(endpointToLine.connectors.length,0,'cross-level endpoint-to-line must not gain an automatic connection');
const connected=buildRoadGraph([road('a',[[-20,0],[0,0]]),road('b',[[0,0],[20,0]],1)],1.5);assert(connected.connectors.length>0);assert(roadDisplayPlan(connected,[source('a'),source('b')]).joints.length>0);
const offsetConnected=buildRoadGraph([road('a',[[-20,0],[0,0]]),road('b',[[.5,0],[20,0]],1)],1.5);assert(offsetConnected.connectors.length>0);
const offsetHidden=roadDisplayPlan(offsetConnected,[source('a')]);assert.equal(offsetHidden.groups[0].segments.length,offsetConnected.segIndex.filter(segment=>segment.edgeRef.roadId==='a').length,'a hidden connector endpoint must not leave a derived short segment');
const explicit=buildRoadGraph([crossings[0],{...crossings[1],connectL:[{mode:'middle',tgt:'a'}]}],1.5);assert(explicit.connectors.length>0);assert(roadDisplayPlan(explicit,[source('a'),source('b')]).joints.length>0);
assert.equal(roadDisplayPlan(graph,[source('a')]).groups[0].sources.length,1,'hidden roads never enter display groups');
const dashed={...style,dash:[4,3]};assert.deepEqual(roadDisplayPlan(graph,[source('a',{style:dashed}),source('b',{style:dashed})]).groups[0].style.dash,[4,3]);

// Migration assertions use the immutable c23 source, independent of later publication.
const base=JSON.parse(fs.readFileSync('public/configuration/releases/a5e596f1d02169f0aeb4e8f74be4b9eb39de4f38924f1063434284b8457939c1/config.json','utf8')) as ConfigPackageV3;
assert.equal(base.contractRevision,23);const original=JSON.stringify(base),next=migratePackageToContract(base,24).config;
assert.equal(JSON.stringify(base),original);assert.equal(next.application!.preferences.roadContinuousRendering,false);assert.deepEqual(next.nodes,base.nodes);assert.deepEqual(next.workflows,base.workflows);assert.equal(next.revision,base.revision);
next.application!.preferences.roadContinuousRendering=true;assert.deepEqual(validateNativeStructure(next),[]);
for(const value of ['true',1,{},null]){const bad=structuredClone(next);(bad.application!.preferences as any).roadContinuousRendering=value;assert(validateNativeStructure(bad).some(issue=>issue.path.endsWith('/roadContinuousRendering')));}
assert(validateNativeStructure({...next,contractRevision:23}).some(issue=>issue.path.endsWith('/roadContinuousRendering')));
const context=createNavigationContext(next.application!,next);context.settings.road.enabled=false;
const records=[{ID:'test-road',World:'zth',Class:'ROD',Kind:'PRI',Name:'test',Type:'Polyline',Level:0,CoordL:[[[0,-64,0],[100,-64,0]]]}];
const first=roadNetworkFromRecords('test',records,context,'same');assert(first.segIndex.length>0,'display graph remains available with the navigation entry disabled');assert.equal(roadNetworkFromRecords('test',records,context,'same'),first,'base graph is reused');
for(const width of ['.25','.5','1','1.5','3']){const grid=normalizeAssistGrid('0','0','10','#ffffff',width);assert.equal(grid.widthPx,Number(width));assert.deepEqual(snapAssistGrid({x:.2,z:4},grid,1).point,{x:0,z:4});}
assert.equal(normalizeAssistGrid('0','0','10','#000000').widthPx,1);
for(const width of ['','0','-1','NaN','Infinity'])assert.throws(()=>normalizeAssistGrid('0','0','10','#ffffff',width));
console.log('c24: shared graph/connector semantics, display chains, style boundaries, disabled navigation, cache, migration, strict Boolean contract and grid width passed.');

// Accepted near-corner events must attach to live edges, not orphan split nodes.
const nearCorner=[road('ring',[[-748.5,1000],[-748.5,982],[-750,940]],1),road('south',[[-748.5,981.5],[-770,981.5]],1)];
const linked=(graph:ReturnType<typeof buildRoadGraph>,left:string,right:string)=>{
 const starts=graph.segIndex.filter(s=>s.edgeRef.roadId===left).flatMap(s=>[s.n1,s.n2]),ends=new Set(graph.segIndex.filter(s=>s.edgeRef.roadId===right).flatMap(s=>[s.n1,s.n2])),visited=new Set<string>(),queue=[...starts];
 while(queue.length){const id=queue.pop()!;if(ends.has(id))return true;if(visited.has(id))continue;visited.add(id);for(const e of graph.edgesFrom.get(id)??[])queue.push(e.to);}return false;
};
const rawNear=structuredClone(nearCorner),nearGraph=buildRoadGraph(nearCorner,1.5);assert(linked(nearGraph,'ring','south'));assert.deepEqual(nearCorner,rawNear);
assert(!linked(buildRoadGraph([nearCorner[0],{...nearCorner[1],level:2}],1.5),'ring','south'),'different-level middle intersection stays disconnected');
assert(!linked(buildRoadGraph([nearCorner[0],{...nearCorner[1],blacklist:['ring']}],1.5),'ring','south'));
assert(!linked(buildRoadGraph([nearCorner[0],{...nearCorner[1],connectLConfigured:true,connectL:[{mode:'endpoint',tgt:'missing'}]}],1.5),'ring','south'));
assert(linked(buildRoadGraph([nearCorner[0],{...nearCorner[1],connectL:[{mode:'middle',tgt:'ring'}],blacklist:['ring']}],1.5),'ring','south'),'explicit middle survives near-end split de-dup and ignores own blacklist');
assert(!linked(buildRoadGraph([{...nearCorner[0],connectL:[{mode:'endpoint',tgt:'missing'}]},{...nearCorner[1],connectL:[{mode:'middle',tgt:'ring'}]}],1.5),'ring','south'),'both exclusive sides must authorize the same event');
const modes=buildRoadGraph([{...nearCorner[0],modes:['WALK']},{...nearCorner[1],modes:['HORSE']}],1.5);assert(!linked(modes,'ring','south'));
const parallel=[road('a',[[0,0],[50,0]]),road('b',[[0,1],[50,1]])];assert(!linked(buildRoadGraph(parallel,1.5),'a','b'),'nearby parallel records must not fuse');
const middleNear=[road('a',[[-20,0],[0,0],[20,0]]),road('b',[[1,20],[1,1],[20,20]])];assert(!linked(buildRoadGraph(middleNear,1.5),'a','b'),'non-intersecting middle vertices do not become a road junction');
for(const c of nearGraph.connectors){assert(nearGraph.segIndex.some(s=>s.n1===c.n1||s.n2===c.n1));assert(nearGraph.segIndex.some(s=>s.n1===c.n2||s.n2===c.n2));}
console.log('Near-corner topology, actual edge endpoints, blacklist/exclusive/mode/level boundaries and no nearby-middle fusion passed.');
