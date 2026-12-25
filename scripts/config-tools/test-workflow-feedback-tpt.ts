import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateConfigPackage,workflowSearchFields,resolveEffectiveFields} from '../../src/configStudio/runtime';
import {resolveWorkflowFields} from '../../src/configStudio/fieldReuse';
import {validateV3WorkflowRecords} from '../../src/configStudio/workflowKernel';
import {validateIncomingBatch} from './server-validation-entry';
import {validDesignNotes} from '../../src/configStudio/workflowDesignNotes';
import {remoteFeedback,remoteError} from '../../src/feedback/remoteFeedback';
import {teleportNodeAvailable,teleportAvailabilitySignature} from '../../src/core/project/teleportAvailability';
import type {ConfigPackageV3,SearchProfile} from '../../src/configStudio/types';
const config=JSON.parse(fs.readFileSync('public/configuration/releases/ee5dc23f57ac817c3da3977618d71be8d45f77e8aec1fc4fc071dbf9fe03a947/config.json','utf8')) as ConfigPackageV3;
const feedbackContract=JSON.parse(fs.readFileSync('src/feedback/contract.json','utf8'));assert.equal(createHash('sha256').update(fs.readFileSync('src/feedback/remoteFeedbackCatalog.json')).digest('hex'),feedbackContract.catalogSha256);
const original=JSON.stringify(config),report=validateConfigPackage(config);
assert(report.valid,JSON.stringify(report.issues));assert.equal(report.issues.length,3,JSON.stringify(report.issues));
assert(report.issues.every(item=>item.code==='prefill-source-field-missing'));
assert.equal(report.designNotes?.length,10);assert.equal(new Set(report.designNotes!.map(item=>item.groupRoot)).size,1);
assert.equal(JSON.stringify(config),original);assert(validDesignNotes(report.designNotes));assert(validDesignNotes(undefined));assert(!validDesignNotes([{code:'fake'}]));
const road=resolveWorkflowFields(config,config.workflows.find(row=>row.id==='v3-rod_road')!);
const searches=road.steps.flatMap(s=>s.controls??[]).flatMap(c=>[c,...c.group?.itemFields??[]]).filter(c=>c.search);
for(const c of searches){const search=c.search!;assert(workflowSearchFields(config,search).some(f=>f.key===search.returnField));}
const search=searches[0].search!;
assert.equal(workflowSearchFields(config,search).find(f=>f.key==='CoordP')?.type,'json');
assert.equal(workflowSearchFields(config,{...search,scope:undefined,target:{class:'ROD'}}).find(f=>f.key==='ID')?.type,'string');
assert.deepEqual(workflowSearchFields(config,{...search,scope:undefined,target:{class:''}}),[]);
assert.deepEqual(workflowSearchFields(config,{...search,scope:{rows:[{id:'exclude',condition:'exclude',path:{class:'ROD'}}]}} as SearchProfile),[]);
assert.equal(workflowSearchFields(config,{...search,returnField:'nonexistent'}).find(f=>f.key==='nonexistent'),undefined);
const wf=resolveWorkflowFields(config,config.workflows.find(row=>row.id==='v3-editor-tpp')!);
const node=config.nodes.find(n=>n.path.class==='TPT'&&n.path.kind==='TPP'&&n.path.skind==='NOM'&&n.path.skind2==='NOM')!;
const fields=resolveEffectiveFields(config,node.path);assert(fields.some(f=>f.key==='TGTcoordinate'));
const base={ID:'ZTPTTEST',Name:'test',Type:'Point',World:'zth',Class:'TPT',Kind:'TPP',Skind:'NOM',Skind2:'NOM',Coord:[{x:1,z:2}],TGTcoordinate:{x:1,z:2}};
// Actual result validation must reject JSON that is syntactically valid but
// does not satisfy its coordinate target. No static design note is a bypass.
for(const bad of [{x:1},{x:'1',z:2},{x:Infinity,z:2},[]]){
 const result=[{outputId:wf.outputs[0].id,classification:node.path,geometry:'Point',record:{...base,TGTcoordinate:bad}}] as any;
 assert(validateV3WorkflowRecords(config,wf,result).some(issue=>issue.message.includes('TGTcoordinate')),JSON.stringify({bad,issues:validateV3WorkflowRecords(config,wf,result)}));
}
assert.equal(teleportNodeAvailable({}),true);assert.equal(teleportNodeAvailable({Situation:true}),true);assert.equal(teleportNodeAvailable({Situation:false}),false);assert.equal(teleportNodeAvailable({Situation:'false'}),true);
const items=[{ID:'a',Situation:true}];const sig=teleportAvailabilitySignature(items,()=>true);items[0].Situation=false;assert.notEqual(sig,teleportAvailabilitySignature(items,()=>true));
assert.match(remoteFeedback('DELETE_EXISTING_TARGET','raw English','zh'),/确认后/);assert.equal(remoteFeedback('DELETE_EXISTING_TARGET','raw English','en'),'raw English');
assert.equal(remoteFeedback('future-code','reason','zh'),'reason');assert.match(remoteError('configuration-preflight-receipt-stale','zh'),/过期/);
const c19=JSON.parse(fs.readFileSync('public/configuration/releases/a8952271420dabf94d930eb0ba19499da18a891ca39a71cb512432a7f062cac5/config.json','utf8')) as ConfigPackageV3;
const warp={Class:'TPT',Kind:'WRP',SKind:'ZTH',SKind2:'LAKz',Type:'Point',World:'zth',WRPointI2D:'batch-warp'};
const left={...warp,ID:'left-warp'},right={...warp,ID:'right-warp'};
assert.doesNotThrow(()=>validateIncomingBatch(c19,[left],[]));
assert.doesNotThrow(()=>validateIncomingBatch(c19,[right],[]));
assert.doesNotThrow(()=>validateIncomingBatch(c19,[left,right],[],[],{checkAffectedStructures:true}),'Game names are searchable data, not the binding identity');
assert.throws(()=>validateIncomingBatch(c19,[left,{...right,ID:left.ID}],[]),/configuration-record-id-duplicate/);
const entrances=['left-tpp','right-tpp'].map(ID=>({ID,World:'zth',Class:'TPT',Kind:'TPP',SKind:'NOM',SKind2:'NOM',TGTWarp:'missing-warp-id'}));
assert.throws(()=>validateIncomingBatch(c19,entrances,[],[],{checkAffectedStructures:true}),error=>{
 const issues=(error as {issues:Array<{worldId:string;businessKey:string;affectedFeatures:Array<{id:string}>}>}).issues;
 assert.deepEqual(issues.map(issue=>[issue.worldId,issue.businessKey,issue.affectedFeatures[0].id]),[
   ['zth','missing-warp-id','left-tpp'],['zth','missing-warp-id','right-tpp'],
 ]);
 return true;
});
console.log(JSON.stringify({valid:report.valid,warnings:report.issues.length,designNotes:report.designNotes?.length,originalUnchanged:true}));

import {format,coreText} from '../../src/i18n/core';
import {text as interfaceText,setInterfaceLocale} from '../../src/i18n/web';
import {currentDiagnostics,diagnosticError,measuredFetch,readJsonResponse} from '../../src/feedback/network';
{
 const keys=new Set<string>();
 const placeholders=(value:string)=>[...value.matchAll(/\{([A-Za-z][\w]*)\}/g)].map(m=>m[1]).sort();
 for(const side of ['Web','Core']){
   const raw=fs.readFileSync('src/i18n/CairnMap.'+side+'.lang.json','utf8').replaceAll('\r\n','\n');
   const parsed=JSON.parse(raw);
   assert.equal(raw,JSON.stringify(parsed,null,2)+'\n','Catalog has duplicate keys or unstable formatting');
   for(const [key,row] of Object.entries(parsed.messages) as [string,{zh:string,en:string}][]){
     assert(!keys.has(key),key);keys.add(key);
     assert(row.zh.trim() && typeof row.en==='string',key);
     const legacy=key.match(/\.([a-f0-9]{12})$/);
     if(!legacy)assert(row.en.trim(),key);
     if(row.en)assert.deepEqual(placeholders(row.zh),placeholders(row.en),key);
   }
   if(side==='Web'){
     assert.equal(Object.keys(parsed.feedback).length,244);
     const original=Object.fromEntries(Object.entries(parsed.feedback).slice(0,234));
     assert.equal(createHash('sha256').update(JSON.stringify(original,null,2)+'\n').digest('hex'),
       'f15223fa8dabb96dfb0d0e3c6369e996627614f2e5e57597e36c2e8da4632da2');
     for(const [code,row] of Object.entries(parsed.feedback).slice(234) as [string,any][]){
       assert(!parsed.messages[code]&&row.zh.trim()&&row.en.trim(),code);
     }
     assert.equal(Object.values(parsed.feedback).filter((entry:any)=>!entry.en.trim()).length,134);
     assert.deepEqual(parsed.feedback,JSON.parse(fs.readFileSync('src/feedback/remoteFeedbackCatalog.json','utf8')));
   }
 }
 for(const file of fs.readdirSync('src',{recursive:true}) as string[]){
   if(!/\.tsx?$/.test(file))continue;
   const source=fs.readFileSync('src/'+file,'utf8');
   for(const [,key] of source.matchAll(/(?:webMessage|coreMessage)\('([^']+)'/g))assert(keys.has(key),key);
 }
 assert.equal(coreText('validation.required','zh',{field:'{field}'}),'请填写「{field}」');
 assert.equal(format({zh:'正文',en:''},'fr'),'正文');
 assert.equal(format(undefined,'zh'),'—');
 setInterfaceLocale('en');assert.match(interfaceText('diag.timeout'),/[a-z]/i);setInterfaceLocale('zh');
 const count=currentDiagnostics().length;
 await assert.rejects(measuredFetch('review',()=>Promise.reject(new DOMException('cancelled','AbortError'))),{name:'AbortError'});
 assert.equal(currentDiagnostics().length,count);
 await assert.rejects(readJsonResponse(new Response('<private>'),'review',true),(e:any)=>e.uncertain&&!e.message.includes('private'));
 const bad=diagnosticError('upload',new Response('',{status:423}),{error:'maintenance-active',token:'secret-test'},true);
 assert.match(bad.message,/维护/);assert.equal(bad.uncertain,false);
 const lost=diagnosticError('lock',undefined,{detail:'secret-test'},true,'loading');
 assert.ok(lost.uncertain);assert.equal(lost.diagnostic.server,false);
 for(let i=0;i<35;i++)diagnosticError('sync',undefined,{detail:'secret-test'});
 assert.equal(currentDiagnostics().length,32);
 assert.doesNotMatch(JSON.stringify(currentDiagnostics()),/secret-test/);
}
console.log('Language ownership, parameters, compatibility, cancellation, bounded local diagnostics passed.');

{
 const {localeBundles}=await import('../locale-bundles.mjs');
 const plugin=localeBundles() as any;
 plugin.configResolved({root:process.cwd()});
 let seen=0;
 for(const side of ['Web','Core']){
   const startup=JSON.parse(plugin.load(process.cwd()+'/src/i18n/CairnMap.'+side+'.lang.json'));
   assert(!Object.keys(startup.messages).some(k=>/\.[a-f0-9]{12}$/.test(k)));
 }
 for(const name of fs.readdirSync('src',{recursive:true}) as string[]){
   if(!/\.tsx?$/.test(name))continue;
   const code=fs.readFileSync('src/'+name,'utf8');
   const built=plugin.transform(code,'/src/'+name)?.code??code;
   const keys=[...code.matchAll(/(?:webMessage|coreMessage)\('([^']+\.[a-f0-9]{12})'/g)];
   for(const [,k] of keys)assert(!built.includes("'"+k+"'"),k);
   seen+=keys.length;
 }
 assert(seen>6600);
 setInterfaceLocale('fr','en');
 assert.match(interfaceText('diag.timeout'),/[a-z]/i);
 setInterfaceLocale('zh');
 for(const [code,status] of [['review-revision-conflict',409],['data-sync-admission-paused',409],['data-sync-queue-capacity',429]] as const){
   await assert.rejects(readJsonResponse(Response.json({error:code},{status}),'upload',true),
     (error:any)=>error.code===code&&error.status===status&&!error.uncertain);
 }
 const bad=diagnosticError('upload',new Response('{}'),{error:'https://local.invalid/?signature=PRIVATE_SAMPLE'},false,'verification');
 assert(!bad.message.includes('PRIVATE_SAMPLE'));
}
