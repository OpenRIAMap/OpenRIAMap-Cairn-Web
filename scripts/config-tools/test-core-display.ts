import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createContext} from '../../src/core/foundation/context';
import type {Result} from '../../src/core/foundation/diagnostics';
import {createDisplay,displaySource,contains,tradeRows,floorVisible,screenVisible,applyOverrides,
  placementPayload,type Feature,type Measures,type State} from '../../src/core/display';
import {compareDisplay} from '../../src/hosts/ria/display';

const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const current=read('public/configuration/current.json'),config=read('public'+current.configUrl);
function ok<T>(result:Result<T>):T{
  if(result.status!=='ok')throw Error(JSON.stringify(result));
  return result.value;
}
function denied(result:Result<unknown>,code:string){
  assert.notEqual(result.status,'ok');
  assert.equal(result.diagnostics[0].code,code);
}
const ops=['display.rules.describeLayer','display.rules.describeFeature','display.layout.layout','display.layout.hit'];
function make(selection=ops){
  const context=ok(createContext({projectId:config.projectId,environmentId:'test',locale:'zh-CN',
    hostApiVersion:'1.0.0',selection},{clock:{now:()=>0},worlds:config.application.worlds,supportedOperations:ops}));
  return {context,...createDisplay({context,contextRef:current.configSha256,worldId:'zth'})};
}
const {context,rules,layout:api}=make();
const binding={worldId:'zth',layers:[{id:'stations',order:3,visible:true,interactive:true}]};
const layer=ok(rules.describeLayer(binding,'stations'));
denied(rules.describeLayer(binding,'missing'),'RULE_INPUT_MISSING');
const state:State={viewRef:'release-1',galleryRef:'r187',zoom:8,mode:'browse',layer};
const feature:Feature={uid:'station',worldId:'zth',type:'Points',meta:{Class:'STA'},geometry:{x:8,y:64,z:4},
  rule:{name:'station',display:{symbol:{enabled:true},label:{enabled:true},visibility:{minZoom:6},
    collision:{priority:500,role:'optional',allowHide:true,hidePolicy:'hide',allowOverlap:false,collideWith:['optionalLabel'],blocks:['optionalLabel']},stability:{enabled:true}}},
  label:{text:'站点',placement:'E',offset:{x:2,y:0},candidatePlacement:'aroundAnchor'},
  symbol:{key:'Exchange_R',anchor:[8,8],size:[16,16],status:'ready'},card:{title:'站点'}};
const plan=ok(rules.describeFeature(feature,state));
assert(plan.visible&&plan.interactive);
assert.equal(ok(rules.describeFeature(feature,{...state,selected:true})).style.collision.role,'required');
assert(!ok(rules.describeFeature(feature,{...state,zoom:5})).visible);
assert(!ok(rules.describeFeature(feature,{...state,layer:{...layer,visible:false}})).visible);
denied(rules.describeFeature({...feature,worldId:'eden'},state),'RULE_INPUT_MISSING');
denied(rules.describeFeature(feature,{...state,cancelled:()=>true}),'CANCELLED');
denied(rules.describeFeature({...feature,geometry:()=>0},state),'RULE_INPUT_MISSING');
const member={enabled:true,hostId:'mall',allMembers:false,selector:'2'};
assert(floorVisible(member,'mall'));assert(!floorVisible(member,'mall','1'));
assert(!floorVisible({...member,hostId:undefined,independent:true,ambiguous:true}));
assert(ok(rules.describeFeature({...feature,member},{...state,activeHost:'mall',selector:'2'})).visible);
assert(!ok(rules.describeFeature({...feature,member},state)).visible);
assert(!screenVisible({minScreenAreaPx:10},{areaPx:9,lengthPx:20}));
assert.equal(tradeRows([{TradeNum:4,Note:' a ',ReceiveItems:[{Count:2}]}],()=> '交易')[0].note,'a');
const override=applyOverrides({id:'a',style:{size:10},conditionalOverrides:[{id:'b',when:[{kind:'fieldEquals',field:'id',value:'yes'}],style:{size:5}}]} as any,
  {zoom:8,field:()=> 'yes',area:()=>0},27);
assert.equal(override?.id,'a:b');
const anchor={x:128,y:128},item={uid:feature.uid,anchor,glyphs:[{text:'站点',size:{w:32,h:18}}]};
const m:Measures={...state,fontRef:'a',projectionRef:'test',viewport:{x:256,y:256},items:[item]};
const first=ok(api.layout([plan,structuredClone(plan)],m));
{
  const peer=make(),twin=createDisplay({context,contextRef:current.configSha256,worldId:'zth'});
  for(const sibling of [peer,twin]){
    const another=ok(sibling.rules.describeFeature({...feature,uid:'other'},state));
    const frame=ok(sibling.layout.layout([another],{...m,items:[{...item,uid:'other'}]}));
    denied(sibling.layout.hit(first,anchor),'LAYOUT_CONTEXT_MISMATCH');
    assert.notEqual(frame.frameRef,first.frameRef);
    denied(api.layout([plan],m,frame.next),'LAYOUT_CONTEXT_MISMATCH');
    denied(api.hit({...first,frameRef:frame.frameRef},anchor),'LAYOUT_CONTEXT_MISMATCH');
    denied(api.hit({...first,measurementRef:'wrong'},anchor),'LAYOUT_CONTEXT_MISMATCH');
    denied(api.hit(frame,anchor),'LAYOUT_CONTEXT_MISMATCH');
    assert.equal(ok(sibling.layout.hit(structuredClone(frame),anchor))[0]?.uid,'other');
    sibling.layout.dispose();
    denied(sibling.layout.hit(frame,anchor),'LAYOUT_CONTEXT_MISMATCH');
  }
  peer.context.dispose();
}
assert.deepEqual(first.accepted.map(d=>[d.uid,d.part]),[['station','symbol'],['station','label']]);
assert.equal(first.rejected.find(d=>d.part==='geometry')?.reason,'absent');
assert.equal(first.viewRef,m.viewRef);assert.equal(first.projectionRef,m.projectionRef);
assert.equal(first.fontRef,m.fontRef);assert(first.measurementRef);
assert.deepEqual(first.drawn,['station']);assert.equal(first.labels.length,1);
const box=first.labels[0].labelRect!;
assert(box && (box.x>=136||box.x+box.w<=120||box.y>=136||box.y+box.h<=120));
assert.equal(ok(api.hit(first,anchor))[0].part,'symbol');
assert.equal(ok(api.hit(first,{x:box.x+1,y:box.y+1}))[0].part,'label');
assert.deepEqual(ok(api.hit(first,{x:0,y:0})),[]);
denied(api.layout([plan],{...m,items:[]}),'MEASUREMENT_PENDING');
const missing=api.layout([plan],{...m,items:[{...item,glyphs:[]}]});
denied(missing,'MEASUREMENT_PENDING');
assert.deepEqual(missing.missing,['station/glyphs']);
const delayed=rules.describeFeature({...feature,symbol:undefined,assetState:'pending'},state);
assert(delayed.status==='limited'&&delayed.value.placeholder);
denied(api.layout([delayed.value],m),'MEASUREMENT_PENDING');
const placeholder=rules.describeFeature({...feature,symbol:{...feature.symbol!,status:'pending'}},state);
assert(placeholder.status==='limited'&&placeholder.value.placeholder);
denied(api.layout([placeholder.value],m),'MEASUREMENT_PENDING');
denied(api.layout([plan],{...m,cancelled:()=>true}),'CANCELLED');
for(const changed of [{fontRef:'b'},{viewRef:'mounted'},{galleryRef:'old'},{zoom:7},{projectionRef:'new'},{viewport:{x:300,y:200}}])
  denied(api.layout([plan],{...m,...changed},first.next),'LAYOUT_CONTEXT_MISMATCH');
denied(api.layout([plan,{...plan,visible:false}],m),'LAYOUT_CONTEXT_MISMATCH');
denied(api.layout([{...plan,contextRef:'stale'}],m),'LAYOUT_CONTEXT_MISMATCH');
assert.equal(ok(api.hit(first,anchor))[0].uid,'station');
const second=ok(api.layout([plan],m,first.next));
assert.deepEqual(second.labels,first.labels);
denied(api.hit(first,anchor),'LAYOUT_CONTEXT_MISMATCH');
const resized=ok(api.layout([plan],{...m,fontRef:'b',items:[{...item,glyphs:[{text:'站点',size:{w:60,h:24}}]}]}));
assert(resized.labels[0].labelRect!.w>box.w);
const old=ok(rules.describeFeature({...feature,symbol:{...feature.symbol!,anchor:[17,17],size:[35,35]}},{...state,galleryRef:'r186'}));
const previous=ok(api.layout([old],{...m,galleryRef:'r186'}));
assert.equal(ok(api.hit(previous,{x:114,y:128}))[0].part,'symbol');
assert.deepEqual(ok(api.hit(ok(api.layout([plan],m)),{x:114,y:128})),[]);
const tie=(uid:string)=>ok(rules.describeFeature({...feature,uid,rule:{...feature.rule,display:{...feature.rule.display,symbol:{enabled:false}}},symbol:undefined,label:{text:'站点',placement:'center',
  declutter:{candidates:['C'],allowHide:true}}},state));
const tied=ok(api.layout([tie('a'),tie('b')],{...m,items:['a','b'].map(uid=>({...item,uid}))}));
assert.equal(tied.labels[0].id,'a');assert(!tied.labels[0].hidden);assert(tied.labels[1].hidden);
assert.deepEqual(tied.accepted.map(d=>d.uid),['a']);
assert(tied.rejected.find(d=>d.uid==='b'&&d.part==='label')?.reason);
assert(!tied.targets.some(t=>t.uid==='b'));
const isolated=ok(api.layout([tie('a'),tie('b')],{...m,measurementRef:'v2',items:['a','b'].map(uid=>({...item,uid,
  geometry:[{kind:'circle' as const,center:anchor,radius:5}]}))}));
assert.equal(isolated.measurementRef,'v2');
assert(isolated.accepted.some(d=>d.uid==='b'&&d.part==='geometry'));
assert(isolated.rejected.some(d=>d.uid==='b'&&d.part==='label'));
assert(!isolated.targets.some(t=>t.uid==='b'&&t.part==='label'));
const upper=ok(rules.describeFeature({...feature,uid:'top',label:undefined},{...state,layer:{...layer,order:8}}));
const overlay=ok(api.layout([upper,plan],{...m,items:[item,{...item,uid:'top'}]}));
assert.deepEqual(ok(api.hit(overlay,anchor)).map(x=>x.uid),['top','station']);
const square=(n:number)=>[{x:-n,y:-n},{x:n,y:-n},{x:n,y:n},{x:-n,y:n}];
assert(!contains({kind:'polygon',rings:[square(9),square(2)]},{x:1,y:1}));
assert(contains({kind:'line',points:[{x:0,y:0},anchor],tolerance:1},{x:3,y:4}));
const available={signature:'same',complete:true};
for(const mode of ['capture','review','temporary'] as const)assert.equal(displaySource(mode,'COS','same',available),'native');
assert.equal(displaySource('browse','GitHub','same',available),'native');
assert.equal(displaySource('browse','COS','same',available),'plan');
assert.equal(displaySource('browse','COS','different',available),'native');
let calls=0;
const run=()=>{calls++;return resized.labels;};
assert(!compareDisplay('off',first.labels,run).checked);assert.equal(calls,0);
assert(compareDisplay('hint',first.labels,run).passed);
assert(!compareDisplay('strict',first.labels,run).passed);
assert(compareDisplay('strict',first.labels,()=>second.labels).passed);
const only=make(ops.slice(0,2));denied(only.layout.layout([plan],m),'LAYOUT_CONTEXT_MISMATCH');
only.layout.dispose();only.context.dispose();
const clicks=ok(api.hit(overlay,anchor));
assert.equal(first.next.history.entries.length,1);
assert.equal(first.next.history.entries[0].candidateName,first.labels[0].candidateName);
const grid=['left','right'].map(uid=>{
  const p=tie(uid);
  p.style.density={enabled:true,gridSizePx:256,maxLabelsPerGrid:1};
  return p;
});
const dense=ok(api.layout(grid,{...m,items:grid.map((p,i)=>({...item,uid:p.feature.uid,anchor:{x:50+i*120,y:60}}))}));
assert.equal(dense.labels.filter(l=>!l.hidden).length,1);
assert(dense.labels.some(l=>l.hiddenReason==='densityLimit'));
let checks=0;
denied(api.layout([plan],{...m,cancelled:()=>++checks===2}),'CANCELLED');
assert.equal(ok(api.hit(dense,{x:1,y:1})).length,0);
const off=ok(rules.describeFeature(feature,{...state,layer:{...layer,visible:false}}));
const blank=ok(api.layout([off],{...m,items:[]}));
assert.equal(blank.rejected.length,3);assert(blank.rejected.every(d=>d.reason==='layer-off'));
assert.deepEqual(blank.accepted,[]);
assert.deepEqual(blank.drawn,[]);
assert.deepEqual(ok(api.hit(blank,anchor)),[]);
denied(api.hit(dense,anchor),'LAYOUT_CONTEXT_MISMATCH');
const reopened=ok(api.layout([plan],m));
assert.deepEqual(reopened.accepted,first.accepted);
assert(dense.rejected.some(d=>d.reason==='densityLimit'));
for(const frame of [first,tied,isolated,dense,blank,reopened]){
  const wire=JSON.parse(JSON.stringify(placementPayload(frame)));
  const {hits,nextState,...properties}=wire;
  const copy={...properties,next:nextState,targets:hits} as typeof first;
  assert.deepEqual(copy,JSON.parse(JSON.stringify(frame)));
  assert.deepEqual([...new Set(copy.accepted.map(d=>d.uid))],copy.drawn);
  assert.equal(new Set([...copy.accepted,...copy.rejected].map(d=>d.uid+'/'+d.part)).size,
    (new Set([...copy.accepted,...copy.rejected].map(d=>d.uid)).size)*3);
  for(const t of copy.targets)assert(copy.accepted.some(d=>t.uid===d.uid&&d.part===t.part));
}
const shifted=ok(rules.describeFeature({...feature,label:{text:'站点',placement:'E',screenOffsets:true,
  offset:{x:26,y:-3},declutter:{candidates:['C']}}},state));
const shiftedLabel=ok(api.layout([shifted],m)).labels[0];
assert.equal(shiftedLabel.labelRect!.x,anchor.x+26);
context.dispose();denied(api.hit(overlay,anchor),'LAYOUT_CONTEXT_MISMATCH');
if(process.env.S06_RECEIPT)writeFileSync(process.env.S06_RECEIPT,JSON.stringify({plan,first,second,resized,previous,tied,clicks,dense,shiftedLabel},null,2));
console.log('S06 display contracts, projection, placement, hit and rollback OK');
