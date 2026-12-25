import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../../../src/styles/index.css';
import '../../../src/styles/workspaceSidebar.css';
import '../../../src/styles/colorScheme.css';
import {RichTextEditor} from '../../../src/configStudio/RichTextComponents';
import {richTextToEditor,richTextFromEditor} from '../../../src/configStudio/richTextBridge';
import {applyStyle,changeLink,createRichTextKernel,formatState,linkRange} from '../../../src/configStudio/richTextKernel';
import {richTextFromDOM} from '../../../src/configStudio/richTextDom';
import {emptyRichText,type RichTextDocument} from '../../../src/configStudio/richText';
import {flushConfigInputs} from '../../../src/configStudio/BufferedControl';
import {readInputBuffers} from '../../../src/configStudio/inputBufferStore';
import {SearchBar} from '../../../src/components/Search/SearchBar';
import {ReviewAuthSettingsSection} from '../../../src/components/Settings/ReviewAuthSettingsSection';
import {readReviewSessionResponse} from '../../../src/components/Review/openriamapReviewAuth';
import {type ReviewAuthSessionState} from '../../../src/components/Review/auth';
import {layoutLabelsOnMap,type LabelRequest} from '../../../src/components/Rules/rendering/labelLayout';
import {visiblePointIconBox} from '../../../src/components/Rules/rendering/labelPlacement';
import {createCategoryArtifact,categoryArtifactBlob,readCategoryArtifact,prepareCategoryImport,categoryStableText} from '../../../src/configStudio/categoryArtifact';
import type {ConfigPackageV3} from '../../../src/configStudio/types';

const assert=(ok:unknown,reason:string)=>{if(!ok)throw Error(reason);};
const same=(a:unknown,b:unknown)=>categoryStableText(a)===categoryStableText(b);
const preserved:RichTextDocument={paragraphs:[{runs:[{text:' A👩🏽‍💻\nB ',bold:false,italic:true,fontSize:18,color:'#123456',link:'https://example.test',underline:false},{text:''},{text:'C'}]},{runs:[]},{runs:[{text:'尾段',bold:true}]}]};
const fixture={session:{status:'anonymous'} as ReviewAuthSessionState,authReads:0,anonymous:false,broadcast:true,docs:{about:emptyRichText(),'notice-1':emptyRichText(),'notice-2':emptyRichText()} as Record<string,RichTextDocument>,changes:[] as string[],authorization:'none' as ReviewAuthSessionState['authorization'],readInputBuffers};
function App(){
 const [doc,setDoc]=useState('about'),[version,setVersion]=useState(0),[mobile,setMobile]=useState(false),[theme,setTheme]=useState('dark');
 void version;
 const auth={
   getSession:async()=>{
     fixture.authReads++;
     if(fixture.anonymous)return {status:'anonymous' as const};
     return readReviewSessionResponse(Response.json({
       status:'authenticated',principalId:'fixture-user',roles:fixture.authorization==='granted'?['contributor']:['maintainer'],
       authorization:fixture.authorization,diagnosticId:'fedcba98-1234-4321-abcd-123456789abc',
       network:{stage:'http',category:'http',upstreamStatus:500,providerStage:'github-team',providerCategory:'timeout',
         providerCode:'UND_ERR_CONNECT_TIMEOUT',attempt:2,secret:'private-fixture'},
     }));
   },
   beginLogin:async()=>{
     fixture.anonymous=false;
     fixture.authorization='granted';
     if(fixture.broadcast)window.dispatchEvent(new CustomEvent('ria:review-auth-changed'));
   },
   logout:async()=>{},
 };
 return <main className="p-4 space-y-3"><h1>联合隔离验收</h1><div className="flex gap-2">{Object.keys(fixture.docs).map(id=><button data-doc={id} key={id} onClick={()=>setDoc(id)}>{id}</button>)}<button id="save" onClick={()=>{flushConfigInputs();}}>提交正文</button><button id="mobile" onClick={()=>setMobile(v=>!v)}>切换移动布局</button><button id="theme" onClick={()=>{const next=theme==='dark'?'light':'dark';document.documentElement.dataset.colorScheme=next;setTheme(next);}}>切换主题</button></div><RichTextEditor key={doc} documentId={`fixture:${doc}`} label="测试正文" value={fixture.docs[doc]} onChange={value=>{fixture.docs[doc]=value;fixture.changes.push(doc);setVersion(v=>v+1);}}/><div id="search" style={{maxWidth:mobile?350:600}}><SearchBar variant={mobile?'mobile':'desktop'} stations={[]} landmarks={[]} lines={[]} players={[]} worldId="zth" onSelect={()=>{}}/></div><div id="auth"><ReviewAuthSettingsSection auth={auth} onSessionChange={session=>{fixture.session=session;}}/></div><pre id="saved">{JSON.stringify(fixture.docs[doc])}</pre></main>;
}
// This fixture uses no live world data; prevent SearchBar's legacy index read
// from reaching the cloud. Local files and the native exporter remain real.
const actualFetch=window.fetch.bind(window);
window.fetch=((input:RequestInfo|URL,init?:RequestInit)=>String(input).startsWith('https://openriamap-cairn-data-')?Promise.resolve(new Response('{}',{status:404,headers:{'content-type':'application/json'}})):actualFetch(input,init)) as typeof fetch;
createRoot(document.querySelector('#root')!).render(<App/>);

function kernelChecks(){
 const el=document.createElement('div');document.body.append(el);
 const editor=createRichTextKernel(richTextToEditor(preserved));editor.mount(el);
 const rows:string[]=[];
 try{
  assert(same(richTextFromEditor(editor.getJSON(),preserved),preserved),'c27 no-op lost false, whitespace, empty runs, link or Unicode');rows.push('no-op c27 exact round-trip');
  editor.commands.setTextSelection({from:1,to:3});applyStyle(editor,{bold:true});assert(formatState(editor,'bold')===true,'bold on');applyStyle(editor,{bold:false});assert(formatState(editor,'bold')===false,'bold off');rows.push('true format toggles');
  applyStyle(editor,{color:'#abcdef',fontSize:35});assert(formatState(editor,'color')==='#abcdef','old nested color won');
  editor.commands.undo();assert(formatState(editor,'color')!=='#abcdef','format undo missing');editor.commands.redo();assert(formatState(editor,'color')==='#abcdef','format redo missing');rows.push('format color size undo redo');
  const before=richTextFromEditor(editor.getJSON(),preserved);editor.commands.setTextSelection(editor.state.doc.content.size-1);applyStyle(editor,{bold:false,color:'#654321'});assert(same(richTextFromEditor(editor.getJSON(),preserved),before),'caret format changed old text');editor.commands.insertContent('新字');const after=richTextFromEditor(editor.getJSON(),preserved);assert(JSON.stringify(after).includes('#654321'),'caret marks did not apply to input');assert(same(after.paragraphs[1],preserved.paragraphs[1]),'unmodified paragraph changed');rows.push('caret typing and untouched paragraph');
  editor.commands.setTextSelection({from:1,to:2});const range=linkRange(editor);changeLink(editor,range,'https://new.example.test',range.text);assert(linkRange(editor).href==='https://new.example.test','link address not changed');changeLink(editor,linkRange(editor),null,range.text);assert(!linkRange(editor).href,'link removal failed');rows.push('link address and removal preserve text');
  const dom=document.createElement('div');dom.innerHTML='<p><b>粗体</b><br>下一行</p><p></p><p><a href="javascript:bad()">保留文字</a></p>';const parsed=richTextFromDOM(dom);assert(parsed.paragraphs[0].runs.some(r=>r.text==='\n'),'BR was turned into paragraph');assert(parsed.paragraphs.length===3,'empty paste paragraph lost');assert(!JSON.stringify(parsed).includes('javascript:'),'unsafe pasted link preserved');rows.push('paste newline empty paragraph and URL restrictions');
  return rows;
 }finally{editor.destroy();el.remove();}
}
function symbolChecks(){
 const div=document.createElement('div');div.style.cssText='width:800px;height:500px';document.body.append(div);const map=L.map(div).setView([0,0],5);
 try{
  const anchor=map.getCenter(),p=map.latLngToContainerPoint(anchor);
  const base:LabelRequest={id:'point',featureUid:'point',realPoint:true,text:'Important label',font:'14px sans-serif',anchorLatLng:anchor,placement:'E',offsetX:10,offsetY:0,screenOffsets:true,candidatePlacement:'aroundAnchor',ownSymbolBounds:{radius:7.5,offsetX:0,offsetY:0,anchorPx:p},declutter:{enabled:true,collisionRole:'important',priority:6000,candidates:['E'],allowHide:true,hidePolicy:'hide',explicitCollisionTargets:true,collisionCollideWith:['symbol'],minSpacingPx:0}};
  const obstacle={x:p.x+10,y:p.y-15,w:180,h:30,ownerUid:'other',pointVisibleRect:{x:p.x+10,y:p.y-15,w:180,h:30}};
  const run=(req:LabelRequest,blocker=obstacle)=>layoutLabelsOnMap(map,[req],{avoidRectsPx:[blocker],avoidSpacingPx:0})[0];
  assert(run(base).hidden,'explicit important was exempted from external symbol');
  assert(!run({...base,realPoint:false}).hidden,'BUD/legacy consumer changed');
  assert(!run({...base,declutter:{...base.declutter,collisionCollideWith:['role:important']}}).hidden,'unselected symbol became mandatory');
  assert(!run({...base,declutter:{...base.declutter,collisionAllowOverlap:true}}).hidden,'explicit overlap changed');
  assert(!run({...base,declutter:{...base.declutter,hidePolicy:'showWithoutBlocking'}}).hidden,'showWithoutBlocking changed');
  assert(!run(base,{...obstacle,pointVisibleRect:{x:p.x+300,y:p.y+200,w:5,h:5}}).hidden,'point consumer still used transparent image canvas');
  const b=visiblePointIconBox({x:11,y:13},{iconSize:[40,20],iconAnchor:[8,6],imageHalo:{widthPx:2}},{x:.25,y:.2,w:.5,h:.6});
  assert(same(b,{x:11,y:9,w:24,h:16}),'ink scale, anchor, offset or halo was applied twice');
  return ['explicit symbol wins over important default','legacy/BUD retained','unselected symbols retained','overlap and hide policies retained','visible ink replaces canvas only in scoped path','shared icon metrics halo once'];
 }finally{map.remove();div.remove();}
}
async function nativeRoundtrip(url:string){
 const base=await fetch(url).then(r=>r.json()) as ConfigPackageV3,candidate=structuredClone(base),node=candidate.nodes.find(n=>n.nodeId==='node-683297c5-54f6-44cc-891d-9ed916752c39')!;
 const changes=[];
 for(const rule of node.geometryProfiles.Point!.zoomPriority.rules){if(rule.representation==='hidden')continue;const targets=rule.logic!.overrides!.collision!.collision!.collideWith!;if(!targets.includes('symbol')){targets.push('symbol');changes.push(rule.id);}}
 assert(changes.length===4,'STA branch scope changed');
 const artifact=await createCategoryArtifact(candidate,node.nodeId,'node'),blob=await categoryArtifactBlob(artifact),read=await readCategoryArtifact(new File([blob],'STA.cairn-category.zip'),base),imported=prepareCategoryImport(base,read);
 assert(imported.report.valid&&!imported.conflicts.length,'native import invalid');
 const canonical=(config:ConfigPackageV3)=>({...config,nodes:[...config.nodes].sort((a,b)=>a.nodeId.localeCompare(b.nodeId))});
 const differences:string[]=[];
 const diff=(a:unknown,b:unknown,path:string)=>{if(same(a,b))return;if(!a||!b||typeof a!=='object'||typeof b!=='object'){differences.push(path+': '+JSON.stringify(a)+' -> '+JSON.stringify(b));return;}for(const key of new Set([...Object.keys(a),...Object.keys(b)]))diff((a as any)[key],(b as any)[key],path+'/'+key);};
 diff(canonical(candidate),canonical(imported.config),'');
 const noOp=prepareCategoryImport(base,await createCategoryArtifact(base,node.nodeId,'node'));
 assert(same(canonical({...imported.config,workflows:base.workflows}),canonical(candidate)),'native import modified non-target nodes or settings');
 assert(same(imported.config.workflows,noOp.config.workflows),'workflow differences exceed existing no-op import normalization');
 assert(differences.every(path=>/^\/workflows\/\d+\/steps\/\d+\/controls\/\d+\/required: undefined -> false$/.test(path)),'unexpected importer normalization: '+JSON.stringify(differences.slice(0,30)));
 const reexported=await createCategoryArtifact(imported.config,node.nodeId,'node');assert(same(artifact.payload,reexported.payload),'native export round-trip changed payload');
 return {changes,inheritedImportNormalization:differences,artifactSha256:artifact.sha256,bytes:blob.size,zip:Array.from(new Uint8Array(await blob.arrayBuffer()))};
}
Object.assign(window,{integrationFixture:fixture,runKernelChecks:kernelChecks,runSymbolChecks:symbolChecks,nativeRoundtrip});
