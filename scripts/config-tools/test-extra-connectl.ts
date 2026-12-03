import assert from 'node:assert/strict';
import {buildRoadGraph,parseRoadFromRaw,type RoadFeature,type RoadGraphCache} from '../../src/core/project/roadNetwork';
import {roadDisplayPlan,roadDisplayChains} from '../../src/components/Rules/rendering/roadDisplayPlan';
import {createNavigationContext} from '../../src/core/project/navigationRuntime';
import {defaultApplicationSettings} from '../../src/core/project/applicationDefaults';

const road=(id:string,points:number[][],extra:Partial<RoadFeature>={}):RoadFeature=>({id,name:id,level:0,coords:points.map(([x,z])=>({x,y:-64,z})),oneway:false,enter:true,exit:true,selfJunction:false,...extra});
const declaration=(tgt:string,mode:'endpoint'|'middle'='endpoint')=>[{tgt,mode}];
const reachable=(g:RoadGraphCache,from:string,to:string)=>{
  const start=g.segIndex.find(s=>s.edgeRef.roadId===from)?.n1,targets=new Set(g.segIndex.filter(s=>s.edgeRef.roadId===to).flatMap(s=>[s.n1,s.n2]));
  if(!start)return false;const queue=[start],seen=new Set(queue);
  for(const node of queue){if(targets.has(node))return true;for(const e of g.edgesFrom.get(node)??[])if(!seen.has(e.to)){seen.add(e.to);queue.push(e.to);}}
  return false;
};
const a=road('A',[[-20,0],[20,0]],{connectL:declaration('B'),blacklist:['B','C']});
const b=road('B',[[20,0],[20,20],[0,20],[0,-20]]),c=road('C',[[-5,-10],[-5,10]]);
let graph=buildRoadGraph([a,b,c],1.5);
assert(reachable(graph,'A','B'));assert(!reachable(graph,'A','C'));
assert(!graph.connectors.some(c=>Math.abs(c.a.x)<1&&Math.abs(c.a.z)<1),'endpoint declaration does not connect the middle crossing');
assert(reachable(buildRoadGraph([a,{...b,blacklist:['A']}],1.5),'A','B'),'explicit connection retains priority over target blacklist');
assert(!reachable(buildRoadGraph([a,{...b,connectL:declaration('C')},c],1.5),'A','B'),'two exclusive declarations must both permit the event');
assert(reachable(buildRoadGraph([a,{...b,connectL:declaration('A')}],1.5),'A','B'));

const same=[road('A',[[-20,0],[0,0]],{connectL:declaration('B')}),road('B',[[0,0],[20,0]],{connectL:declaration('A')}),road('C',[[0,0],[0,20]])];
graph=buildRoadGraph(same,1.5);assert(reachable(graph,'A','B'));assert(!reachable(graph,'A','C'),'coincident/quantized endpoints must not bypass exclusive declarations');
for(const extra of [{connectL:declaration('missing')},{connectL:[],connectLConfigured:true}]){
  const g=buildRoadGraph([{...same[0],...extra},same[2]],1.5);assert(!reachable(g,'A','C'));assert(g.connectionDiagnostics?.length);
}
assert(reachable(buildRoadGraph([{...same[0],connectL:[],blacklist:[]},same[2]],1.5),'A','C'),'empty declaration restores natural connection');
assert(!reachable(buildRoadGraph([{...same[0],connectL:[],blacklist:['C']},same[2]],1.5),'A','C'),'clearing ConnectL restores blacklist even at coincident endpoints');
assert(!reachable(buildRoadGraph([{...same[0],connectL:[],blacklist:['C'],connectLConfigured:true},same[2]],1.5),'A','C'));
const cross=[road('A',[[-20,0],[20,0]],{connectL:declaration('B','middle')}),road('B',[[0,-20],[0,20]],{level:1})];
assert(reachable(buildRoadGraph(cross,1.5),'A','B'),'explicit middle may connect across levels');
assert(!reachable(buildRoadGraph([{...cross[0],connectL:declaration('B')},cross[1]],1.5),'A','B'),'wrong geometry never falls back');
assert(!reachable(buildRoadGraph([{...same[0],modes:['WALK']},{...same[1],modes:['HORSE']}],1.5),'A','B'),'mode intersection still applies');

const style={color:'#ddd',weight:4,opacity:.75,lineCap:'round' as const,lineJoin:'round' as const,dash:[],dashOffset:0};
const sources=same.map(r=>({id:r.id,uid:r.id,pane:'roads',style}));
graph=buildRoadGraph(same,1.5);const before=JSON.stringify([...graph.edgesFrom]),plan=roadDisplayPlan(graph,sources);
assert.equal(plan.groups.length,2);assert(!plan.groups.some(group=>group.sources.some(s=>s.id==='A')&&group.sources.some(s=>s.id==='C')));
const connected=plan.groups.find(group=>group.sources.some(s=>s.id==='A'))!;
assert.equal(roadDisplayChains(connected.segments).length,1,'authorized coincident transfer keeps a continuous chain');
assert.equal(JSON.stringify([...graph.edgesFrom]),before,'display cannot mutate the graph');
const context=createNavigationContext(defaultApplicationSettings());
const parsed=parseRoadFromRaw({ID:'invalid-road',Class:'ROD',Kind:'PRI',Type:'Polyline',CoordL:[[[0,-64,0],[10,-64,0]]],ConnectL:[{mode:'bogus',tgt:'C'}]},context);
assert(parsed?.connectLConfigured&&parsed.connectL?.length===0,'invalid nonempty declarations remain distinguishable from empty');
const dense:RoadFeature[]=[];
for(let x=0;x<25;x++)for(let z=0;z<25;z++){
  dense.push(road(`h-${x}-${z}`,[[x*30,z*30],[(x+1)*30,z*30]]));
  dense.push(road(`v-${x}-${z}`,[[x*30,z*30],[x*30,(z+1)*30]]));
}
const unconstrained=buildRoadGraph(dense,1.5);
const constrained=buildRoadGraph([{...dense[0],connectL:declaration(dense[1].id)},...dense.slice(1)],1.5);
assert(constrained.nodes.size<unconstrained.nodes.size+20,'one declaration must not expand every world junction into per-road ports');
console.log('ConnectL exclusive: natural suppression, coincident ports, bilateral modes, cross-level geometry, blacklist priority, diagnostics, immutable geometry and continuous display PASS');
