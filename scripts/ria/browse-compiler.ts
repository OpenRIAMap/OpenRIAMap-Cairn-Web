// Internal RIA build entry. Only the host's verified configuration and public
// formal records are accepted, never an editor, a review package or a local overlay.
import {compileConfigRuntime,resolveGeometryProfile,resolveZoomRule} from '../../src/configStudio/runtime';
import {geometryTypeFromFeatureType} from '../../src/core/geometry/multipartGeometry';
import {symbolField} from '../../src/components/Rules/configRuntime/symbolAssetSources';
import {buildRecordsFromJson} from '../../src/components/Rules/data/buildRecordsFromJson';
import {FeatureStore} from '../../src/components/Rules/data/featureStore';
import {buildStructureIndex,recordPath,structureSelector} from '../../src/configStudio/structureRoleIndex';
import {categorySearchIndex} from '../../src/components/Search/configSearch';
import {readRail,railGraph} from '../../src/core/navigation/rail';
import {parseRoadFromRaw,buildRoadGraph,DEFAULT_EPS} from '../../src/core/navigation/road';
import {readTeleportPoints,buildTeleportInternalGraph} from '../../src/core/navigation/teleport';
import {createNavigationContext,assertNavigationInput} from '../../src/core/project/navigationRuntime';
import {gzipSync} from 'node:zlib';
import {generator,check,identity,packGraph,restoreWorld,consume,maxPartBytes} from '../../src/hosts/ria/browseWire';
export {generator,identity,restoreWorld,consume};
export function encodePart(part:unknown){
 const raw=Buffer.from(JSON.stringify(part));
 check(raw.length<=maxPartBytes,'size');
 if(raw.length<1024)return part;
 const data=gzipSync(raw,{level:4}).toString('base64');
 // Include envelope and base64 overhead in the break-even decision.
 return data.length+80<raw.length?{format:'browse-gzip/1',size:raw.length,data}:part;
}
const cellSize=512;
function extent(row){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,x=0,z=0,n=0;
 const visit=(a)=>{
  if(!Array.isArray(a)||!a.length)throw Error('browse-geometry');
  if(Array.isArray(a[0]))return a.forEach(visit);
  check(a.length>=3&&a.every(Number.isFinite),'position');
  const [u,,v]=a;left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);x+=u;z+=v;n++;
 };
 visit(row.CoordP??row.CoordL??row.CoordG);
 const [a,b,c,d]=[left,top,right,bottom].map(t=>Math.floor(t/cellSize));check([a,b,c,d].every(Number.isSafeInteger),'extent');
 const cells=[];
 if((c-a+1)*(d-b+1)>4096)cells.push('global');
 else for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)cells.push(i+','+j);
 return {bounds:[left,top,right,bottom],anchor:[x/n,z/n],cells};
}
function checkPublic(x){
 if(!x||typeof x!=='object')return;
 for(const [key,v] of Object.entries(x)){
  check(!/^(?:__.*|prototype|constructor|audit|contributionAudit|credentials?|accessToken|token|secret|cookie|authorization|session|draft|privateKey|workspace|preferences|studioWorking)$/i.test(key),'private');
  check(typeof v!=='number'||Number.isFinite(v),'number');
  if(typeof v==='object')checkPublic(v);
 }
}
export function compileWorld(raw,target,rows){
 identity(target);
 check(raw.projectId===target.project&&raw.revision===target.revision&&raw.contractRevision===target.contract&&
  raw.application.worlds.some(x=>x.enabled&&x.id===target.world)&&rows.length===target.count,'configuration');
 const config=compileConfigRuntime(raw),ctx=createNavigationContext(config.application,config);
 const ids=new Set();
 for(const r of rows){
  checkPublic(r);check(r.World===target.world&&typeof r.ID==='string'&&r.ID&&!ids.has(r.ID),'id');ids.add(r.ID)
 }
 const all=buildRecordsFromJson(rows,target.world);
 check(all.length===rows.length,'geometry-coverage');
 const store=new FeatureStore(all),structure=buildStructureIndex(config,store);
 const blocks=new Map(),map=[];
 for(const [order,record]of all.entries()){
  const r=rows[order],hint=extent(r),cell=hint.cells[0];
  let block=blocks.get(cell);
  if(!block||block.entries.length>=512){block={format:'features/1',cell,columns:[],entries:[]};blocks.set(cell,block);map.push(block)}
  const fields=Object.keys(r).map(key=>{
   let col=block.columns.indexOf(key);if(col<0)col=block.columns.push(key)-1;
   return [col,r[key]];
  });
  const profile=resolveGeometryProfile(config,recordPath(record),geometryTypeFromFeatureType(r.Type));
  const rules=Array.from({length:9},(_,z)=>{
   const rule=profile&&resolveZoomRule(profile,z,field=>symbolField(record,field));
   return rule?[profile.zoomPriority.rules.indexOf(rule),rule.id,rule.representation,rule.logic?.templateId]:null
  });
  const parent=structure.hostsByMember.get(record);
  block.entries.push([order,fields,{...hint,rules,host:parent?.featureInfo.ID,level:structureSelector(structure,record),
    layer:r.Class,order,resource:r.Icon}]);
 }
 if(!map.length)map.push({format:'features/1',cell:'empty',columns:[],entries:[]});
 const entries=categorySearchIndex(config,all).entries.map(({order,hay,priority,search})=>({order,id:rows[order].ID,hay,priority,search}));
 const msg=(k)=>k;
 for(const key of ['rail','teleport','road'])if(ctx.settings[key].enabled)assertNavigationInput(ctx,rows,key);
 const parsed=readRail(rows,ctx,msg);
 const rail={normal:railGraph(parsed,ctx,false),manual:railGraph(parsed,ctx,true)};
 const roads=rows.map(r=>parseRoadFromRaw(r,ctx)).filter(Boolean),road=buildRoadGraph(roads,DEFAULT_EPS);
 road.builtAt=0;road.key='prepared';
 const tp=readTeleportPoints(rows,ctx,msg),g=buildTeleportInternalGraph(tp.points,'prepared',24);
 const {hubs:_,...graph}=g;graph.builtAt=0;
 const links={format:'links/1',searchCount:entries.length,ids:Array.from(ids),road:road.segIndex.map(s=>[s.n1,s.n2,s.edgeRef.roadId]),
  teleport:tp.points.map(t=>t.id),stations:Array.from(rail.normal.buildingPlatforms),cellSize};
 return {map,search:[{format:'search/1',entries,count:rows.length}],rail:[packGraph(rail)],road:[packGraph(road)],
  teleport:[packGraph({...tp,graph,knn:24})],links:[links]};
}
