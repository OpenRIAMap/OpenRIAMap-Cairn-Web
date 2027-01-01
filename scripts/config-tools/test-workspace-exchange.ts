import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluate,newDraft,isCandidate,type Candidate} from '../../src/components/Mapping/core/collaboration/candidate';
import {dispatch,exportOrder,acceptPart,previewPart,resumeHost,sessionText,undoPart,saveFields,supply,isOrder,validateIssued,type Working,type Sheet} from '../../src/components/Mapping/core/collaboration/localSession';
import {json,identify,sha256} from '../../src/components/Mapping/core/collaboration/evidence';
import type {Selections} from '../../src/components/Mapping/core/collaboration/changes';

const contextRef='ffe20fe592ebd983550c8a9d32048d21d85117a6081c2f7fe4a0e72a8fe05277';
const source=readFileSync('public/configuration/releases/'+contextRef+'/config.json','utf8');
const config=JSON.parse(source),env={worldId:'zth',records:[],originals:[],config,contextRef};
const candidate:Candidate={format:'local.candidate/1',task:{taskId:'form',worldId:'zth',contextRef,flowRef:'v3-natural-point',
  intent:'create',locale:'zh-CN',evaluationTime:'2026-12-31T19:55:06.175Z'},input:{inputs:{World:'zth',actor:''},captures:{},classifications:{},references:{}}};
const host='local-test';
const origin=await identify(new File([JSON.stringify(candidate)],'form.json'));
assert.equal(await sha256(source),contextRef);
const copy=structuredClone;
const local=newDraft(env,candidate,origin);
assert.notEqual(local.task.taskId,candidate.task.taskId);
const result=evaluate(env,local.task,local.input);
assert(result.pending.length>1&&result.fields.includes('A'));
assert(!isCandidate({...candidate,hostId:host}));
for(const patch of [{worldId:'eden'},{contextRef:'b'.repeat(64)},{intent:'edit'},{flowRef:'unknown'},
  {flowRef:'external-trp-integrated'},{locale:''},{evaluationTime:'today'}])
  assert.throws(()=>newDraft(env,{...candidate,task:{...candidate.task,...patch}},origin));
for(const patch of [{inputs:{World:'eden'}},{references:{D:'dangling'}},{inputs:{unexpected:true}},{captures:{unknown:{coordinates:[]}}}])
  assert.throws(()=>newDraft(env,{...candidate,input:{...candidate.input,...patch}},origin));
assert.throws(()=>newDraft({...env,config:{...config,projectId:'other'}},candidate,origin));
const mixed=json('{"B":0,"C":null,"D":false}');
assert.deepEqual(mixed,{B:0,C:null,D:false});
assert.throws(()=>json('{"a":1,"\\u0061":2}'));
assert.throws(()=>json('{"__proto__":[] }'));
const nameKey='A',key=result.targets[0].key;
const request={key,fields:[nameKey]};
const before=copy(local);
before.input.inputs.A='A';
const a=await dispatch(env,before,host,[request]);
assert(!local.host);
const s=a.host!.stored.session;
const sheet=exportOrder(env,a,s.pending[0],host);
assert(isOrder(sheet));
assert.equal(sheet.order.role,'single-feature');
assert.deepEqual(sheet.order.fields,['A']);
assert.equal(await dispatch(env,a,host,[request]),a);
for(const o of [{dimensionId:'wrong'},{unit:'m'},{role:'up'},{axes:['x','z']},{source:'survey'},{fields:['World']},{minPoints:3}]){
  assert.throws(()=>validateIssued(env,{...sheet,order:{...sheet.order,...o}}));
}
const raw=(sheet:Sheet,id='r',x=12,fields:object={})=>JSON.stringify({format:'workflow.part/1',contextRef,sessionId:sheet.session.sessionId,
  baseRevision:sheet.session.revision,partId:sheet.order.partId,role:sheet.order.role,resultId:id,axes:sheet.order.axes,source:'world',points:[[x,64,-55]],fields,attachments:[]});
const original=raw(sheet,'reply',12,{A:{state:'value',value:'B'}});
const snap=JSON.stringify(a);
const plan=await previewPart(env,a,host,original);
assert.equal(JSON.stringify(a),snap);
assert.equal(plan.changes.length,2);
assert(!plan.changes[1].proposal);
await assert.rejects(()=>acceptPart(env,a,host,original,plan,{}));
assert.equal(JSON.stringify(a),snap);
const selections:Selections={[plan.changes[1].id]:{side:'A'}};
const b=await acceptPart(env,a,host,original,plan,selections);
const bSession=b.host!.stored.session;
assert.equal(b.input.inputs.A,'A');
assert.equal(bSession.revision,1);
assert.equal(b.host!.stored.originals[plan.digest],original);
assert.equal(b.input.captures[key].point?.x,12);
assert.equal((await resumeHost(env,copy(b),host,sessionText(bSession))).input.inputs.A,'A');
assert.equal(await acceptPart(env,b,host,original,plan,selections),b);
await assert.rejects(()=>previewPart(env,b,host,original+' '),/PART_CONFLICT/);
await assert.rejects(()=>resumeHost(env,b,'alien',sessionText(bSession)));
await assert.rejects(()=>resumeHost(env,b,host,sessionText(bSession)+' '));
const noBytes=copy(b);
noBytes.host!.stored.originals={};
await assert.rejects(()=>resumeHost(env,noBytes,host,sessionText(bSession)));
for(const patch of [{fields:{}},{baseRevision:1},{contextRef:'wrong'},{role:'up'},{sessionId:'fake'},{unit:'block'},{dimensionId:'other'},
  {source:'survey'},{axes:['z','x','y']},{points:[[1,2,3],[4,5,6]]},{fields:{B:{state:'unset'}}},{format:'xaero.draft/1'}])
  await assert.rejects(()=>previewPart(env,a,host,JSON.stringify({...JSON.parse(original),...patch})));
const undone=await undoPart(env,b,host);
assert.equal(undone.host!.stored.session.pending.length,1);
assert.equal((await previewPart(env,undone,host,original)).replay,true);
assert.deepEqual(undone.input,before.input);
const stale=await saveFields(env,a,host,{...a.input,inputs:{...a.input.inputs,A:'C'}});
await assert.rejects(()=>previewPart(env,stale,host,original),/STALE_PART/);
const file=await identify(new File(['abc'],'evidence.txt',{type:'text/plain'}));
const descriptor={ref:'materials/a.txt',sha256:file.sha256,byteLength:3,mediaType:'text/plain'};
const missing={...a.host!,expected:[descriptor]};
await assert.rejects(()=>supply(a.host!,descriptor,file));
await assert.rejects(()=>supply(missing,descriptor,{...file,size:2}));
assert(Object.values((await supply(missing,descriptor,file)).assets!).length===1);
const next={...bSession,hostId:'other',revision:bSession.revision+1};
const transferred=sessionText(next);
const receipt={released:true,targetHost:'other',sourceHost:host,sessionId:next.sessionId,priorRevision:bSession.revision,digest:await sha256(transferred),stored:{...b.host!.stored,session:next}};
await assert.rejects(()=>resumeHost(env,b,'other',transferred,{...receipt,released:false}));
const moved=await resumeHost(env,b,'other',transferred,receipt);
await assert.rejects(()=>saveFields(env,moved,host,b.input));
assert.equal(moved.host!.stored.session.hostId,'other');

const two:Working=newDraft(env,{...candidate,task:{...candidate.task,flowRef:'v3-tpp_teleport'}},origin);
const wants=evaluate(env,two.task,two.input).targets.map(t=>({key:t.key,fields:[]}));
assert.equal(wants.length,2);
const sent=await dispatch(env,two,host,wants);
const [oneId,twoId]=sent.host!.stored.session.pending;
const first=raw(exportOrder(env,sent,oneId,host),'one');
const second=raw(exportOrder(env,sent,twoId,host),'two');
const once=await acceptPart(env,sent,host,first,await previewPart(env,sent,host,first),{});
await assert.rejects(()=>previewPart(env,once,host,second),/STALE_PART/);
assert.throws(()=>exportOrder(env,once,twoId,host),/STALE_PART/);
const reissued=await dispatch(env,once,host,[wants[1]],true);
const secondNew=raw(exportOrder(env,reissued,twoId,host),'two2');
const twice=await acceptPart(env,reissued,host,secondNew,await previewPart(env,reissued,host,secondNew),{});
assert.equal(twice.host!.stored.session.pending.length,0);
assert.equal(twice.host!.stored.session.accepted.length,2);
console.log('I04–I07 hosts, reissue, typed decisions, accepted bytes, recovery and stale previews passed');

import JSZip from 'jszip';
import {setRuntimeConfiguration} from '../../src/configRuntime/runtimeDataView';
import {featureIdentityText} from '../../src/core/project/featureIdentity';
import {buildRelayPackageZip} from '../../src/components/Mapping/core/relayPackageSerializer';
import {emptyBoard,boardFingerprint,compareBoards,resolveBoard,validateBoard,type Board} from '../../src/components/Mapping/core/collaboration/relay';
import {openFile} from '../../src/components/Mapping/core/collaboration/read';
import {cell,picked,change,present,absent,choice} from '../../src/components/Mapping/core/collaboration/changes';

setRuntimeConfiguration(config);
const row={ID:'ZBUDNOMNOM_TEST',Name:'Courtyard',World:'zth',Type:'Polygon',Class:'BUD',Kind:'NOM',SKind:'NOM',
  Private:'keep',CreateBy:'Survey',CreateTime:'20261228',ModifityBy:'Survey',ModifityTime:'20261228',
  CoordG:[[[[0,0,0],[10,0,0],[10,0,10],[0,0,10]]],[[[15,0,0],[35,0,0],[35,0,20],[15,0,20]],
    [[16,0,1],[18,0,1],[18,0,3],[16,0,3]],[[24,0,4],[28,0,4],[28,0,8],[24,0,8]]]]};
const payload=(data:unknown)=>new File([typeof data==='string'?data:JSON.stringify(data)],'candidate.txt');
const archive=async(bundle:Record<string,unknown>)=>{
  const zip=new JSZip();
  for(const [path,input] of Object.entries(bundle))zip.file(path,JSON.stringify(input));
  return new File([await zip.generateAsync({type:'uint8array',compression:'DEFLATE'})],'batch.json');
};
for(const [file,expected] of [
  [payload(row),'要素'],[payload({...row,World:0}),'要素'],[payload([row]),'要素'],[payload({features:[row]}),'要素'],[payload(JSON.stringify(row)+'\n'+JSON.stringify({...row,ID:row.ID+'X'})),'要素'],
  [await archive({'old/f.json':row}),'旧版 ZIP'],[payload(candidate),'普通候选'],[payload(sheet),'分派单'],[payload(original),'采集回传'],
  [payload(s),'主持会话'],[payload({format:'rail.observed/1'}),'只读材料']
] as const)assert.equal((await openFile(env,file)).payload.kind,expected);
for(const file of [
  payload(config),payload({format:'workflow.part/2'}),payload({...row,workflows:[]}),payload([row,candidate]),
  payload({items:[row],config:{}}),payload({...row,World:'eden'}),payload({...row,World:12345}),payload({...row,World:false}),payload([row,{schemaVersion:'bad'}]),
  payload('{"ID":"X","ID":"Y"}'),payload('{"features": []}'),new File([new Uint8Array([0xc0,0xbf])],'corrupted.json'),
  await archive({'INDEX.json':{schemaVersion:'unknown'},'f.json':row}),await archive({'f.json':row,'z.json':candidate}),
  await archive({'f.json':row,'F.json':row}),await archive({'Data_Spilt/accidental.json':row}),
  await archive({'../f.json':row}),await archive({'nested.json':row,'notes.txt':row})
])await assert.rejects(()=>openFile(env,file),file.name);
const over=payload('oversized');
Object.defineProperty(over,'size',{value:64*1024**2+1});
await assert.rejects(()=>openFile(env,over));
console.log('I03 typed upload and strict legacy/standard ZIP separation passed');

const base={...row,OID:'Z1111'},other={...row,ID:'ZBUDNOMNOM_OTHER',OID:'Z22',Name:'Other'};
const data={...env,originals:[base,other]};
const board=(record:Record<string,unknown>,original?:Record<string,unknown>)=>{
  const fresh=emptyBoard();fresh.layers.push({record:copy(record),original:original?copy(original):undefined});return fresh;
};
const photo=(key:string)=>{
  const file=new File([Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2lv0AAAAASUVORK5CYII=','base64')),key],'photo.png',{type:'image/png'});
  return {uid:'pic1',originalName:'photo.png',order:1,file};
};
const left=board({...base,Name:'A',Private:'only-A'},base);
(left.layers[0].record.CoordG as number[][][][])[0][0][0][1]=18;
const right=board({...base,Name:'B',ModifityBy:'only-B'},base);
(right.layers[0].record.CoordG as number[][][][])[0][0][0][1]=25;
left.meta.picturesById[row.ID]=[photo('A')];right.meta.picturesById[row.ID]=[photo('B')];
const beforeA=await boardFingerprint(left);
const planAB=await compareBoards(data,left,right);
assert.equal(planAB.changes.length,5);
const firstProposal=planAB.changes.filter(c=>c.proposal);
assert.equal(firstProposal.length,2);
assert.deepEqual(firstProposal.map(c=>[c.field,c.proposal]),[['Private','A'],['ModifityBy','B']]);
const options=(plan:typeof planAB,side:'A'|'B'):Selections=>Object.fromEntries(plan.changes.filter(c=>!c.proposal).map(c=>[c.id,{side}]));
const decisionsAB=options(planAB,'B');
assert.equal(Object.keys(decisionsAB).length,3);
await assert.rejects(()=>resolveBoard(data,left,right,planAB,{}),/尚未处理/);
const noBase=copy(right);
delete noBase.layers[0].original;
const au=await compareBoards(data,left,noBase);
assert.equal(au.changes.filter(c=>!choice(c,{})).length,5);
await assert.rejects(()=>resolveBoard(data,left,noBase,au,decisionsAB));
const merged=await resolveBoard(data,left,right,planAB,decisionsAB);
assert.equal(await boardFingerprint(left),beforeA);
assert.equal(merged.layers[0].record.Private,'only-A');
assert.equal(merged.layers[0].record.ModifityBy,'only-B');
assert.equal(merged.layers[0].record.Name,'B');
assert.equal((merged.layers[0].record.CoordG as number[][][][])[0][0][0][1],25);
assert.equal((merged.layers[0].record.CoordG as number[][][][])[1].length,3);
assert.equal(await sha256(merged.meta.picturesById[row.ID][0].file!),await sha256(right.meta.picturesById[row.ID][0].file!));
const rename=board({...base,ID:'ZBUDNOMNOM_NEXT',Name:'C'},base);
const again=await compareBoards(data,merged,rename),nextMerge=await resolveBoard(data,merged,rename,again,options(again,'A'));
assert.equal(nextMerge.layers[0].record.Name,'B');
assert(nextMerge.meta.picturesById.ZBUDNOMNOM_NEXT);
assert.equal(nextMerge.meta.picturesById[row.ID],undefined);
const reverse=await compareBoards(data,right,left),back=await resolveBoard(data,right,left,reverse,options(reverse,'A'));
assert.deepEqual(back.layers[0].record,merged.layers[0].record);
const clash=board({...row,Name:'Another'}),unknown=await compareBoards(data,left,clash);
assert.equal(unknown.held,1);
await assert.rejects(()=>resolveBoard(data,left,clash,unknown,options(unknown,'B')));
const kept=await resolveBoard(data,left,clash,unknown,options(unknown,'A'));
assert.deepEqual(kept.layers,left.layers);
const bad=copy(right);bad.layers[0].original!.Name='counterfeit';
await assert.rejects(()=>compareBoards(data,left,bad));
const staleMerge=copy(right);staleMerge.layers[0].record.Name='moved';
await assert.rejects(()=>resolveBoard(data,left,staleMerge,planAB,decisionsAB),/改变/);
const values={note:null,enabled:false,alias:'',height:0};
assert.deepEqual(cell(values,'other'),absent);
assert.deepEqual(cell(values,'note'),present(null));
const typed=change('A','height','field',cell(values,'height'),present(7),absent,{manual:true});
assert.throws(()=>picked(typed,{[typed.id]:{side:'manual',text:'"5"'}}));
assert.deepEqual(picked(typed,{[typed.id]:{side:'manual',text:'5'}}),present(5));
const remove=(v:typeof base)=>{
  const d=emptyBoard();d.meta.deleteMarks.push({ID:v.ID,Name:v.Name,worldId:v.World,classCode:v.Class,OID:v.OID,originalRecord:v});return d;
};
const gone=remove(base),del=await compareBoards(data,left,gone);
assert.deepEqual(del.changes.map(i=>i.proposal),[undefined]);
const chosen=await resolveBoard(data,left,gone,del,options(del,'B'));
assert.equal(chosen.layers.length,0);assert.deepEqual(chosen.meta.picturesById,{});
assert.equal(chosen.meta.deleteMarks[0].OID,base.OID);
const migration=board({...base,Kind:'NOM',SKind:'CUL'},base);
const classify=await compareBoards(data,left,migration);
assert.deepEqual(classify.changes.map(c=>c.kind),['classification']);
const orphan=copy(left);orphan.meta.picturesById.Unknown=[photo('orphan')];
await assert.rejects(()=>validateBoard(data,orphan));
console.log('I08–I09 two independent edits, three decisions, no base, duplicate ID, delete, rename, classification, geometry and same-key images passed');
const final=copy(merged);
final.meta.deleteMarks=remove(other).meta.deleteMarks;
async function emit(work:Board){
  const zip=await buildRelayPackageZip({configuration:config,operator:'Fixture',note:'roundtrip',currentWorldId:env.worldId,
    formalRecords:data.originals,draft:work.meta,layers:work.layers.map(({record,original},i)=>({
      mode:'polygon',visible:true,color:'#234',coords:[],id:i+1,originalIdentityRecord:original,
      jsonInfo:{subType:'BUD',featureInfo:record}}))});
  return new File([zip],'roundtrip.zip');
}
// JSZip uses the browser FileReader bridge for File entries. Node has Blob but no FileReader.
if(typeof FileReader==='undefined')Object.defineProperty(globalThis,'FileReader',{configurable:true,value:class {
  onload!:(e:{target:{result:ArrayBuffer}})=>void;
  onerror!:(e:{target:{error:unknown}})=>void;
  readAsArrayBuffer(file:Blob){
    file.arrayBuffer().then(result=>this.onload({target:{result}}),error=>this.onerror({target:{error}}));
  }
}});
const emitted=await emit(final);
const reopened=(await openFile(data,emitted)).payload;
assert(reopened.kind==='中继包');
await validateBoard(data,reopened.board);
assert.deepEqual(reopened.board.layers[0].record,final.layers[0].record);
assert.equal(reopened.board.meta.oidOriginals?.Z1111,await sha256(featureIdentityText(base)));
assert.equal(reopened.board.meta.deleteMarks[0].OID,other.OID);

// Whole-object decisions must cover the bytes that will survive another export.
async function relayRoundTrip(input:Board){
  const {payload}=await openFile(data,await emit(input));
  assert(payload.kind==='中继包');
  await validateBoard(data,payload.board);
  return payload.board;
}
async function requireDecision(a:Board,b:Board,kind:'classification'|'identity'){
  const plan=await compareBoards(data,a,b);
  const unresolved=plan.changes.filter(c=>!choice(c,{}));
  assert.deepEqual(unresolved.map(c=>c.kind),[kind]);
  assert.equal(unresolved[0].proposal,undefined);
  await assert.rejects(()=>resolveBoard(data,a,b,plan,{}),/尚未处理/);
  return plan;
}
const shifted=board(base,base);
(shifted.layers[0].record.CoordG as number[][][][])[0][0][0][1]=18;
const reclassified=board({...base,SKind:'CUL',ID:'ZBUDNOMCUL_NEXT'},base);
const shapeA=await relayRoundTrip(shifted),classB=await relayRoundTrip(reclassified);
for(const [a,b] of [[shapeA,classB],[classB,shapeA]]){
  const plan=await requireDecision(a,b,'classification');
  for(const side of ['A','B'] as const){
    const saved=await relayRoundTrip(await resolveBoard(data,a,b,plan,options(plan,side)));
    assert.deepEqual(saved.layers[0].record,(side==='A'?a:b).layers[0].record);
  }
  const later=copy(b);
  (later.layers[0].record.CoordG as number[][][][])[0][0][0][1]++;
  await assert.rejects(()=>resolveBoard(data,a,later,plan,options(plan,'B')),/改变/);
}
const unchanged=board(base,base);
for(const [a,b,side] of [[unchanged,migration,'B'],[migration,unchanged,'A']] as const){
  const plan=await compareBoards(data,a,b);
  assert.equal(choice(plan.changes[0],{})?.side,side);
  assert.deepEqual((await resolveBoard(data,a,b,plan,{})).layers[0].record,migration.layers[0].record);
}
await requireDecision(board(base),migration,'classification');
const missingField=copy(migration);
delete missingField.layers[0].record.Name;
await requireDecision(unchanged,missingField,'classification');
await requireDecision(unchanged,board({...base,Type:'Point'},base),'classification');
await requireDecision(board({...base,Private:'only-A'},base),migration,'classification');
await requireDecision(board({...base,Private:false},base),board({...base,Private:0,SKind:'CUL'},base),'classification');
const withPhoto=board(base,base);
withPhoto.meta.picturesById[row.ID]=[photo('A')];
for(const incoming of [[],[photo('A')],[photo('B')],[{...photo('A'),deleted:true}]]){
  const alt=copy(migration);
  alt.meta.picturesById[row.ID]=incoming;
  const plan=await requireDecision(withPhoto,alt,'classification');
  const keptPhoto=await relayRoundTrip(await resolveBoard(data,withPhoto,alt,plan,options(plan,'A')));
  assert.equal(await sha256(keptPhoto.meta.picturesById[row.ID][0].file!),await sha256(photo('A').file));
  const later=copy(alt);
  later.meta.picturesById[row.ID]=[photo('changed')];
  await assert.rejects(()=>resolveBoard(data,withPhoto,later,plan,options(plan,'B')),/改变/);
}
const pictured=copy(classB),newId=reclassified.layers[0].record.ID as string;
pictured.meta.picturesById[newId]=[photo('B')];
const imagePlan=await requireDecision(withPhoto,pictured,'classification');
const adopted=await relayRoundTrip(await resolveBoard(data,withPhoto,pictured,imagePlan,options(imagePlan,'B')));
assert.equal(adopted.meta.picturesById[row.ID],undefined);
assert.equal(await sha256(adopted.meta.picturesById[newId][0].file!),await sha256(photo('B').file));
const brandNew={...row,ID:'ZBUDNOMNOM_NEW'};
const newA=await relayRoundTrip(board(brandNew)),newB=board(brandNew);
(newB.layers[0].record.CoordG as number[][][][])[0][0][0][1]=29;
const collision=await relayRoundTrip(newB);
await requireDecision(newA,board({...brandNew,Private:'new field'}),'identity');
assert.equal((await compareBoards(data,newA,copy(newA))).unchanged,1);
collision.layers.push({record:{...row,ID:'ZBUDNOMNOM_EXTRA'}});
const collisionPlan=await requireDecision(newA,collision,'identity');
const held=collisionPlan.changes.find(c=>c.excludeOnly)!;
assert(held);
assert.equal(choice({...held,proposal:'A'},{}),undefined);
await assert.rejects(()=>resolveBoard(data,newA,collision,collisionPlan,options(collisionPlan,'B')));
const accepted=await relayRoundTrip(await resolveBoard(data,newA,collision,collisionPlan,options(collisionPlan,'A')));
assert.equal(accepted.layers.length,2);
assert.deepEqual(accepted.layers.find(l=>l.record.ID===brandNew.ID)?.record,newA.layers[0].record);
assert(accepted.layers.some(l=>l.record.ID==='ZBUDNOMNOM_EXTRA'));
console.log('Whole-object classification and identity decisions, typed edits, images, stale previews and ZIP round trips passed');
assert.equal(await sha256(reopened.board.meta.picturesById[row.ID][0].file!),await sha256(final.meta.picturesById[row.ID][0].file!));
const againZip=await emit(reopened.board);
assert.equal((await openFile(data,againZip)).payload.kind,'中继包');
console.log('I11 production serializer, ZIP validation, reimport and re-export preserved originals, pictures, deletion and all rings');

import {branch,proposal,mergeDrafts,compareDrafts} from '../../src/components/Mapping/core/collaboration/derivation';
const issued=await branch(env,before);
const baseCopy=issued.copies![0].source;
const packageCopy=JSON.parse(await baseCopy.bytes.text());
const receiving=newDraft(env,packageCopy,baseCopy);
assert.notEqual(receiving.task.taskId,issued.task.taskId);
receiving.input.inputs.A='South';
const submitted=await proposal(env,receiving);
const proof=await identify(payload(submitted));
const active={...issued,input:copy(issued.input)};
active.input.inputs.A='North';
const diff=(await compareDrafts(env,active,submitted))!;
assert.equal(diff.changes.length,1);
assert.equal(diff.changes[0].proposal,undefined);
assert.deepEqual(diff.changes[0].base,{present:true,value:'A'});
assert.equal(await compareDrafts(env,local,submitted),undefined);
assert.equal(await compareDrafts(env,active,candidate),undefined);
await assert.rejects(()=>mergeDrafts(env,active,submitted,origin,diff,{}));
await assert.rejects(()=>mergeDrafts(env,active,submitted,proof,diff,{}));
await assert.rejects(()=>mergeDrafts(env,issued,submitted,proof,diff,{}));
const selected=await mergeDrafts(env,active,submitted,proof,diff,{[diff.changes[0].id]:{side:'manual',text:'"Centre"'}});
assert.equal(selected.input.inputs.A,'Centre');
assert.equal(selected.task.taskId,issued.task.taskId);
assert.equal(active.input.inputs.A,'North');
assert.equal(before.input.inputs.A,'A');
await assert.rejects(()=>compareDrafts(env,selected,submitted));
await assert.rejects(()=>compareDrafts(env,{...active,copies:[{...issued.copies![0],parent:'unrelated'}]},submitted));
await assert.rejects(()=>branch(env,b));
await assert.rejects(()=>proposal(env,b));
const damaged=structuredClone(issued);
damaged.copies![0].source.sha256='0'.repeat(64);
await assert.rejects(()=>compareDrafts(env,damaged,submitted));
assert.equal((await compareDrafts(env,issued,submitted))!.changes[0].proposal,'B');
assert.equal((await compareDrafts(env,{...active,input:submitted.input},submitted))!.same.length,1);
console.log('I04/I08 saved copy, fresh host, independent fields, original SHA, explicit three-way selection and duplicate refusal');

import {missingMaterials,repair} from '../../src/components/Mapping/core/collaboration/recovery';
const gap=missingMaterials(noBytes)[0];
assert.equal(gap.kind,'receipt');
await assert.rejects(()=>repair(noBytes,'other',gap,file));
await assert.rejects(()=>repair(noBytes,host,gap,file));
const fixed=await repair(noBytes,host,gap,await identify(payload(original)));
await resumeHost(env,fixed,host,sessionText(bSession));
assert.equal(missingMaterials(fixed).length,0);
await assert.rejects(()=>repair(fixed,host,gap,file));
const photoGap=missingMaterials({...a,host:missing})[0];
const mended=await repair({...a,host:missing},host,photoGap,file);
assert(!missingMaterials(mended).length);
console.log('I05 host-scoped missing materials and exact byte recovery');

// RIA rail orders have one independent assignment per direction and no generic capture key.
const task={...sheet.task,flowRef:'external-railway-integrated'};
const extOrder=(role:string)=>{
  const body={...sheet.order};
  Reflect.deleteProperty(body,'key');
  const order={...body,fields:[],role,minPoints:2,maxPoints:10000};
  const session={...sheet.session,...task,sessionId:task.taskId,
    parts:[{partId:order.partId,state:'open',role}],pending:[order.partId]};
  return {format:'local.order/1',task,input:candidate.input,order,session};
};
for(const role of ['up','down']){
  const dispatched=extOrder(role);
  const read=(await openFile(env,payload(dispatched))).payload;
  assert(read.kind==='只读材料'&&read.description.includes(role==='up'?'上行':'下行'));
  await assert.rejects(()=>openFile(env,payload({...dispatched,order:{...dispatched.order,role:role==='up'?'down':'up'}})));
  await assert.rejects(()=>openFile(env,payload({...dispatched,order:{...dispatched.order,fields:['Trade']}})));
  for(const flowRef of ['external-station-integrated','external-trp-integrated'])
    await assert.rejects(()=>openFile(env,payload({...dispatched,session:{...dispatched.session,flowRef},task:{...task,flowRef}})));
}
const trp=extOrder('marker');
trp.task={...task,flowRef:'external-trp-integrated'};trp.session={...trp.session,...trp.task};
trp.order.minPoints=trp.order.maxPoints=1;
assert((await openFile(env,payload(trp))).payload.kind==='只读材料');
await assert.rejects(()=>openFile(env,payload({...trp,order:{...trp.order,fields:['Trade']}})));
console.log('I10 independent direction-specific receipt scopes, no group takeover, TRP and station boundaries');
