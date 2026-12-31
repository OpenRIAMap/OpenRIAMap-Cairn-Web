// Exercise both real readers and the Settings store. Only the public object transport is synthetic.
import {getFormalConfiguration} from '../../../src/configRuntime/formalConfiguration';
import {getRuntimeConfiguration,setRuntimeConfiguration} from '../../../src/configRuntime/runtimeDataView';
import {generator,packGraph,pathOf,type Ref} from '../../../src/hosts/ria/browseWire';
import {switchMapMode,useRuleDataStore as store} from '../../../src/store/ruleDataStore';
import {browseTargetPath} from '../../../src/components/Rules/data/browseTarget';
import {chosenMode,editing,preferenceKey} from '../../../src/components/Rules/data/browseReader';
import {getFormalGithubTransportSourceIds,getRuleDataSourceSnapshot} from '../../../src/components/Rules/data/formalDataSourceRuntime';
import {writeTemporaryRuleSources} from '../../../src/components/Rules/data/temporaryRuleSession';
import {formalBytesSha256} from '../../../src/components/Rules/data/formalObjectAccess';
import {abortActiveRuleDatasetRequests,loadWorldRuleDataset} from '../../../src/components/Rules/data/worldRuleDatasetLoader';

const world='zth', source=getRuleDataSourceSnapshot(world);
const release='review-switch', prefix='releases/'+release;
const formal=getFormalConfiguration()!, runtime=getRuntimeConfiguration()!, identity=formal.identity;
const bytes=(obj:unknown)=>new TextEncoder().encode(JSON.stringify(obj));
const digest=(obj:unknown)=>formalBytesSha256(bytes(obj));
const objects=new Map<string,unknown>();
async function blob(value:unknown):Promise<Ref>{
 const ref={sha256:await digest(value),bytes:bytes(value).length};
 objects.set(pathOf(ref),value);
 return ref;
}

const row={ID:'one',World:world,Class:'ISG'};
const chunkKey=prefix+'/data-merge/zth/0.json', catalogKey=prefix+'/manifests/catalog.json';
const chunk={schemaVersion:'openriamap.world-merge-chunk.v2',worldId:world,featureCount:1,features:[{record:row}]};
objects.set(chunkKey,chunk);
objects.set(catalogKey,{schemaVersion:'openriamap.world-chunk-catalog.v2',releaseId:release,worldId:world,
 chunks:[{key:chunkKey,sha256:await digest(chunk),byteLength:bytes(chunk).length,featureCount:1}]});
const worldManifestKey=prefix+'/manifests/worlds/zth.json';
const manifest={schemaVersion:'openriamap.world-release-manifest.v2',releaseId:release,worldId:world,
 featureCount:1,chunkCount:1,chunkCatalogKeys:[catalogKey]};
objects.set(worldManifestKey,manifest);
const group=source.resourceGroupId??'default', content=await digest(row);
const binding={worldId:world,authorityGroupId:group,dataReleaseId:release,operationId:release,worldVersion:7,
 bindingRevision:4,contentSha256:content,worldManifestKey,worldManifestSha256:await digest(manifest),updatedAt:'2026-12-31T00:00:00Z'};
const setKey='current/worlds/_release-set.json';
objects.set(setKey,{schemaVersion:'openriamap.current-release-set.v3',releaseId:release,worlds:[world],
 publicationId:release,indexRevision:4,formalVersion:7,publicationVersion:7,worldBindings:[binding]});

// The offline CI seed carries no COS gallery. Bind a stable synthetic gallery in this page only.
if(!formal.gallery)Object.assign(formal,{gallery:{sha256:await digest({images:[]})}});
const target={world,project:identity.projectId,group,release,version:7,binding:4,content,config:identity.configSha256,
 gallery:formal.gallery?.sha256??'',contract:identity.contractRevision,revision:identity.revision,count:1,generator};
const rail={graph:{edgesFrom:new Map()},buildingPlatforms:new Map()};
const parts={
 map:[await blob({format:'features/1',columns:Object.keys(row),cell:'0,0',entries:[
  [0,Object.values(row).map((v,i)=>[i,v]),{rules:Array(9).fill(null),bounds:[1,2,3,4],order:0,cells:['0,0']}]]})],
 search:[await blob({format:'search/1',count:1,entries:[{order:0,id:row.ID,hay:'one',priority:0}]})],
 rail:[await blob(packGraph({normal:rail,manual:rail}))],
 road:[await blob(packGraph({nodes:new Map(),edgesFrom:new Map(),segIndex:[]}))],
 teleport:[await blob(packGraph({graph:{internalNodes:[],neighborIdx:[],teleportEdges:[]},points:[]}))],
 links:[await blob({format:'links/1',ids:[row.ID],stations:[],road:[],teleport:[],searchCount:1,cellSize:512})],
};
const key=await browseTargetPath(target), entry={format:'browse-current/2',target,manifest:await blob({format:'browse/1',target,parts})};
objects.set(key,entry);
const base=source.rootUrl.replace(/\/+$/,'')+'/', original=window.fetch;
let pointers=0, sets=0, fault='', releaseRead:()=>void;
window.fetch=async(input,init)=>{
 const url=input instanceof Request?input.url:String(input);
 if(!url.startsWith(base))return original(input,init);
 const path=url.slice(base.length).split('?')[0];
 if(!objects.has(path))throw Error('Unexpected fixture path '+path);
 if(path===key){
  pointers++;
  if(fault==='slow'&&pointers===1)await new Promise(resolve=>setTimeout(resolve,4300));
  if(fault==='pause'&&pointers===1)await new Promise<void>(resolve=>{releaseRead=resolve;});
  if(fault==='drift'&&pointers===2)return Response.json({...entry,manifest:parts.map[0]});
 }
 if(path===setKey&&++sets===2&&fault==='runtime')setRuntimeConfiguration({...runtime},[]);
 if(path===pathOf(parts.search[0])&&fault==='corrupt')return Response.json({});
 return Response.json(objects.get(path));
};

const storageKey=preferenceKey(source);
const dataset=()=>store.getState().datasets[world];
store.setState({dataSource:source});
export const fixture={
  async native(temporary=false){await switchMapMode(world,'native',temporary);},
  apply:()=>switchMapMode(world,'product'),
  background:async()=>!!(await loadWorldRuleDataset(world,undefined,source,{mode:'product'})).browseRef,
  edit:editing,
  mount:(enabled:boolean)=>writeTemporaryRuleSources({[world]:[{uid:'sample',worldId:world,items:[],enabled}]}),
  world:(id:string)=>store.setState({dataSource:getRuleDataSourceSnapshot(id)}),
  mirror:()=>store.setState({dataSource:getRuleDataSourceSnapshot(world,getFormalGithubTransportSourceIds(world)[0])}),
  cancel:()=>abortActiveRuleDatasetRequests([world]),
  setPreference:(value:string)=>localStorage.setItem(storageKey,value),
  replace:()=>store.setState({datasets:{[world]:{...dataset()}}}),
  reset(problem=''){pointers=sets=0;fault=problem;},
  resume:()=>releaseRead(),
  restore:()=>setRuntimeConfiguration(runtime,[]),
  remember:()=>{const snapshot=dataset();return ()=>dataset()===snapshot;},
  status:()=>({pointers,selected:chosenMode(source),stored:localStorage.getItem(storageKey),
    product:dataset()?.browseRef===entry.manifest.sha256,id:dataset()?.features[0]?.ID}),
};
