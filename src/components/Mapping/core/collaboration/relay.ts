import {featureIdentityText,parseFeatureOid} from '@/core/project/featureIdentity';
import {equal, record, owns} from '#cairn/configuration';
import {prepareDownstreamNativeImport} from '../../Workflow/downstreamNativeImport';
import {assertExportStructureTargets,effectiveMappingRecords,mappingRecordWorld} from '../../Workflow/effectiveMappingRecords';
import {railModelRecordIssues} from '@/configStudio/railModelValidation';
import {c26RelationIssues} from '@/configStudio/c26Validation';
import {invalidatedPart} from '@/hosts/ria/workflowParts';
import type {MountedFeatureRecord} from '@/configStudio/types';
import {createEmptyRelayPackageDraft,type RelayDeleteMarkItem,type RelayPackageDraft,type RelayPictureBindingItem} from '../relayPackageDraft';
import type {Environment} from './candidate';
import {ensure,sha256} from './evidence';
import {change,cell,scalar,picked,present,absent,setCell,type Change,type Selections} from './changes';

type Row=Record<string,unknown>;
export interface Layer {
  record:Row;original?:Row;visible?:boolean;color?:string;
  /** Local layer handles only; no business identity is inferred from a layer number. */
  localId?:number;
}
export interface Board {layers:Layer[];meta:RelayPackageDraft}
interface Target {
  id:string;oid?:string;world:string;classCode:string;layer?:Layer;deletion?:RelayDeleteMarkItem;
  pics:RelayPictureBindingItem[];original?:Row;hash?:string;base?:Row;
}
interface Pair {
  before?:Target;after:Target;changes:Change[];same?:string[];
  mode:'object'|'fields'|'identical'|'skip';
}
export interface Comparison {
  pairs:Pair[];changes:Change[];unchanged:number;
  additions:number;deletes:number;updates:number;held:number;recheck:string[];
}
export const emptyBoard=():Board=>({layers:[],meta:createEmptyRelayPackageDraft()});
export const countBoard=(b:Board)=>b.layers.length+b.meta.deleteMarks.length+Object.keys(b.meta.picturesById).length;
export const pictureCount=(b:Board)=>Object.values(b.meta.picturesById).reduce((n,items)=>n+items.length,0);
export function detached(board:Board):Board{
  const copy=structuredClone(board);
  for(const items of Object.values(copy.meta.picturesById))for(const p of items){
    if(p.previewUrl&&!p.file&&!p.externalUrl&&/^blob:/i.test(p.previewUrl))throw Error('照片缺少本地原件，请先在原稿中重新绑定。');
    if(p.file||p.externalUrl)delete p.previewUrl;
  }
  return copy;
}
export function prepared(env:Environment,row:Row){
  const world=mappingRecordWorld(env.config,row.World);
  ensure(env.worldId===world,'要素与当前世界不符。');
  ensure(typeof row.ID==='string'&&row.ID.trim()&&!['constructor','prototype','__proto__'].includes(row.ID),'缺少可用要素 ID。');
  return prepareDownstreamNativeImport(env.config,row,world,env.originals as MountedFeatureRecord[]);
}
async function pictures(list:RelayPictureBindingItem[]){
  const signatures=[];
  for(const p of list){
    ensure(p.file||p.externalUrl||p.previewUrl||p.deleted,'照片缺少文件或明确引用。');
    signatures.push({order:p.order,name:p.originalName,deleted:!!p.deleted,
      ...(p.file?{bytes:p.file.size,sha256:await sha256(p.file)}:{url:p.externalUrl??p.previewUrl})});
  }
  return signatures;
}
async function index(env:Environment,board:Board):Promise<Target[]> {
  const {config,worldId}=env;
  const entries:Target[]=[],used=new Set<string>(),seen=new Set<string>();
  for(const source of [...board.layers.map(layer=>({layer,deletion:undefined})),...board.meta.deleteMarks.map(deletion=>({deletion,layer:undefined}))]){
    const {layer,deletion}=source;
    const row=layer?.record;
    const id=String(row?.ID??deletion?.ID??''),oid=row?.OID??deletion?.OID;
    const world=mappingRecordWorld(config,row?.World??deletion?.worldId??worldId);
    ensure(world===worldId&&!!id&&!['constructor','prototype','__proto__'].includes(id),'请核对要素世界和标识。');
    // Legacy Class migrations explicitly delete the old Class and upsert a new Class at the same ID.
    // Preserve this pair as an indivisible operation, never infer a deletion from an imported feature.
    const migration=deletion&&!oid&&used.has(id)?entries.find(t=>t.id===id&&t.layer&&!t.oid&&!t.deletion):undefined;
    ensure(!used.has(id)||!!migration,'同一工作稿重复使用或同时增删 '+id);used.add(id);
    if(oid!==undefined){
      ensure(typeof oid==='string'&&parseFeatureOid(oid)&&!seen.has(oid),'OID 无效或重复 '+id);seen.add(oid);
    }
    const original=layer?.original??deletion?.originalRecord;
    const hash=oid?board.meta.oidOriginals?.[oid]??(original&&await sha256(featureIdentityText(original))):undefined;
    let base:Row|undefined;
    if(oid&&hash){
      const rows=env.originals.filter(r=>r.OID===oid&&mappingRecordWorld(config,r.World)===world);
      if(rows.length===1&&await sha256(featureIdentityText(rows[0]))===hash)base=rows[0];
      if(original&&(!base||await sha256(featureIdentityText(original))!==hash))throw Error(id+' 的原件已发生变化。');
    }
    if(!oid&&deletion){
      const matches=env.originals.filter(r=>r.ID===id&&r.Class===deletion.classCode&&!r.OID&&mappingRecordWorld(config,r.World)===world);
      ensure(!env.originals.some(r=>r.OID)&&matches.length===1&&original&&equal(matches[0],original),'旧分类删除须提供可定位的原件，且世界、类型和原文均一致 '+id);
      base=matches[0];
    }
    if(migration){
      ensure(!!base&&migration.classCode!==deletion!.classCode,'分类未变化，不能同号增删。');
      Object.assign(migration,{deletion,base,original});
      continue;
    }
    const pics=board.meta.picturesById[id]??[];
    ensure(!deletion||!pics.some(p=>!p.deleted),'删除对象仍有活动图片 '+id);
    entries.push({id,world,classCode:String(row?.Class??deletion?.classCode??''),oid,layer,deletion,pics,original,hash,base});
  }
  for(const [id,items] of Object.entries(board.meta.picturesById))
    ensure(!items.length||used.has(id),'照片找不到所属对象 '+id);
  return entries;
}
const geometry=['CoordP','CoordL','CoordG','coordinate','PLpoints','Linepoints','Conpoints','Flrpoints'];
const classification=['Class','Kind','SKind','SKind2','Skind','Skind2','Type'];
const segment=(row:Row,keys:string[])=>Object.fromEntries(keys.filter(k=>owns(row,k)).map(k=>[k,row[k]]));
const summary=(t?:Target)=>t?present(t.layer?{ID:t.id,OID:t.oid,Name:t.layer.record.Name,photos:t.pics.length,action:'写入'}:
  {ID:t.id,OID:t.oid,action:'删除'}):absent;
function sameItem(a:Target,b:Target){
  return equal(a.layer?.record,b.layer?.record)&&equal(a.deletion,b.deletion);
}
type Images=Awaited<ReturnType<typeof pictures>>;
// Keep complete values in the preview. Rechecking just the visible labels could
// apply an earlier decision to different coordinates or a different photo.
function whole(t:Target|undefined,photos:Images){
  return t?present({ID:t.id,OID:t.oid,originalSha256:t.hash,Name:t.layer?.record.Name,action:t.layer?'写入':'删除',
    record:structuredClone(t.layer?.record),deletion:structuredClone(t.deletion),photos}):absent;
}
function differences(a:Target|undefined,b:Target,aImages:Images,bImages:Images){
  const x=a?.layer?.record??{},y=b.layer?.record??{};
  const fields=[...new Set([...Object.keys(x),...Object.keys(y)])]
    .filter(k=>!geometry.includes(k)&&!equal(cell(x,k),cell(y,k)));
  const gx=segment(x,geometry),gy=segment(y,geometry);
  const outlines=equal(gx,gy)?undefined:structuredClone({a:present(gx),b:present(gy)});
  if(outlines)fields.push('空间轮廓');
  if(!equal(aImages,bImages))fields.push('绑定照片');
  if(!equal(a?.deletion,b.deletion))fields.push('删除标记');
  return {impact:fields.join('、')||'原件依据',outlines};
}
async function comparePair(a:Target|undefined,b:Target):Promise<Pair>{
  const group=(a?.id??b.id)+(b.oid?' · '+b.oid:'');
  const changes:Change[]=[];
  const pair:Pair={before:a,after:b,changes,mode:'object'};
  const aImages=await pictures(a?.pics??[]),bImages=await pictures(b.pics);
  const skip=(reason:string):Pair=>({...pair,mode:'skip',changes:[change(group,'身份待核','identity',
    whole(a,aImages),whole(b,bImages),undefined,{excludeOnly:reason,...differences(a,b,aImages,bImages)})]});
  if(a&&sameItem(a,b)&&equal(aImages,bImages)&&a.hash===b.hash)return {...pair,mode:'identical'};
  if(a?.deletion&&a.base&&!a.oid&&!a.layer&&!b.oid&&b.layer&&!b.deletion&&a.classCode!==b.classCode&&a.world===b.world){
    const prior={...a.base};delete prior.Class;delete prior.Kind;delete prior.SKind;delete prior.SKind2;
    const value={...b.layer.record};delete value.Class;delete value.Kind;delete value.SKind;delete value.SKind2;
    if(equal(prior,value)){
      pair.after={...b,deletion:a.deletion,base:a.base,original:a.original};
      changes.push(change(group,'保留旧类删除与同号改类','classification',summary(a),summary(b),present(a.base),{
        note:'已选择原件。保留旧分类删除项，新分类和要素一起采用。'}));
      return pair;
    }
  }
  if(a&&(!a.oid||a.oid!==b.oid||a.world!==b.world))
    return skip('相同 ID 不能证明同一对象，请在原端确认身份。此项只能排除。');
  if(b.oid&&b.hash&&!b.base)return skip('B 的原件摘要与当前世界不符，请补回正确原件。');
  if(b.deletion&&(!b.oid||!b.base||b.base.ID!==b.id||b.base.Class!==b.classCode))
    return skip('删除标记缺少可核的正式原件，请到原端重选。');
  if(!a){
    if(b.oid&&!b.base)return skip('无正式原件的 OID 不能作为独立新增。');
    changes.push(change(group,b.deletion?'删除':'新增','object',absent,summary(b),undefined,{proposal:b.deletion?undefined:'B'}));
    return pair;
  }
  if(!a.layer||!b.layer){
    changes.push(change(group,'删除与修改','object',summary(a),summary(b),undefined,{note:'照片、原件与删除标记随对象一起处理。'}));
    return pair;
  }
  const x=a.layer.record,y=b.layer.record,base=a.base&&b.base&&a.hash===b.hash?a.base:undefined;
  if(!equal(segment(x,classification),segment(y,classification))){
    // An object choice replaces the entire target. Only preselect a verified
    // one-sided change. There is no common photo baseline in the relay format.
    const safe=base&&!aImages.length&&!bImages.length&&!a.deletion&&!b.deletion&&
      x.Type===y.Type&&x.Class===y.Class&&
      Object.keys(base).every(k=>classification.includes(k)||owns(x,k)&&owns(y,k));
    const proposal=safe&&equal(x,base)?'B':safe&&equal(y,base)?'A':undefined;
    changes.push(change(group,'分类与关联字段','classification',whole(a,aImages),whole(b,bImages),
      base?present(structuredClone(base)):undefined,{proposal,...differences(a,b,aImages,bImages),
        note:'分类变化可能影响可用字段。整项择一，另一方的差异不会保留。'}));
    return pair;
  }
  pair.mode='fields';
  for(const field of new Set([...Object.keys(x),...Object.keys(y)])){
    if(geometry.includes(field)||classification.includes(field)||['OID','World'].includes(field))continue;
    const left=cell(x,field),right=cell(y,field);
    if(equal(left,right)){
      if(base&&!equal(left,cell(base,field)))(pair.same??=[]).push(group+' · '+field);
      continue;
    }
    const kind=field==='ID'?'identity':'field';
    changes.push(change(group,field,kind,left,right,base?cell(base,field):undefined,{
      manual:kind==='field'&&(scalar(left)||scalar(right))&&!['CreateBy','CreateTime'].includes(field)}));
  }
  const gx=segment(x,geometry),gy=segment(y,geometry);
  if(base&&equal(gx,gy)&&!equal(gx,segment(base,geometry)))(pair.same??=[]).push(group+' · 空间轮廓');
  if(!equal(gx,gy))changes.push(change(group,'空间轮廓','geometry',present(gx),present(gy),base?present(segment(base,geometry)):undefined,
    {note:'整项采用，保留部件、孔洞、方向、轴和高程。'}));
  if(!equal(aImages,bImages))changes.push(change(group,'绑定照片','picture',present(aImages),present(bImages),undefined,
    {note:'按该对象的完整次序择一，防止同名图片或删除标记错位。'}));
  return pair;
}
export async function compareBoards(env:Environment,a:Board,b:Board):Promise<Comparison>{
  const left=await index(env,a),right=await index(env,b);
  const pairs:Pair[]=[];
  for(const t of right){
    const same=t.oid?left.find(x=>x.oid===t.oid):undefined;
    const fallback=left.find(x=>x.id===t.id);
    pairs.push(await comparePair(same??fallback,t));
  }
  const changes=pairs.flatMap(p=>p.changes);
  ensure(new Set(changes.map(x=>x.id)).size===changes.length,'多个修改指向相同对象，请先在原端消除歧义。');
  const additions=pairs.filter(p=>p.mode==='object'&&!p.before&&p.after.layer).length;
  const deletes=pairs.filter(p=>p.after.deletion&&p.mode==='object').length;
  const held=pairs.filter(p=>p.mode==='skip').length;
  const unchanged=pairs.filter(p=>!p.changes.length).length;
  const recheck=new Set<string>();
  for(const {before:a,after:b,changes:rows} of pairs){
    if(!rows.length)continue;
    recheck.add(b.id);
    const code=String(b.layer?.record.Kind??a?.layer?.record.Kind??'').toLowerCase();
    const renamed=a?.layer?.record.Name!==b.layer?.record.Name;
    for(const key of ['up','down','pfb','plf-*'])if(invalidatedPart(key,code,'unified',renamed))recheck.add(key);
  }
  return {pairs,changes,additions,deletes,held,unchanged,updates:pairs.length-additions-deletes-held-unchanged,recheck:[...recheck]};
}

function merge(pair:Pair,selections:Selections):Target|undefined{
  const {before:a,after:b,changes,mode}=pair;
  if(mode==='identical')return a;
  if(mode==='skip'){picked(changes[0],selections);return a}
  if(mode==='object'){
    return picked(changes[0],selections)===changes[0].b?b:a;
  }
  const layer=structuredClone(a!.layer!),out=layer.record;
  let pics=a!.pics;
  for(const row of changes){
    const chosen=picked(row,selections);
    if(row.kind==='geometry'){
      ensure(chosen.present&&record(chosen.value),'未选择完整几何。');
      for(const k of geometry)delete out[k];
      Object.assign(out,chosen.value);
    }else if(row.kind==='picture'){
      if(chosen===row.b)pics=b.pics;
    }else setCell(out,row.field,chosen);
  }
  return {...a!,id:String(out.ID),pics,layer};
}
export async function resolveBoard(env:Environment,a:Board,b:Board,shown:Comparison,selections:Selections){
  const fresh=await compareBoards(env,a,b);
  ensure(equal(fresh.changes,shown.changes),'文件或比较依据已改变，请重新预览。');
  const all=await index(env,a);
  for(const pair of fresh.pairs){
    const selected=merge(pair,selections);
    if(pair.before){
      const index=all.findIndex(t=>t.id===pair.before!.id&&t.oid===pair.before!.oid);
      ensure(index>=0&&selected,'同一受体被重复替换。');
      all[index]=selected;
    }else if(selected)all.push(selected);
  }
  const result=emptyBoard();
  result.meta.meta={...a.meta.meta,updatedAt:new Date().toISOString()};
  for(const t of all){
    if(t.layer)result.layers.push(t.layer);
    if(t.deletion)result.meta.deleteMarks.push(t.deletion);
    if(t.pics.length){
      ensure(!result.meta.picturesById[t.id],'目标图片归属冲突 '+t.id);
      result.meta.picturesById[t.id]=t.pics;
    }
    if(t.oid&&t.hash)(result.meta.oidOriginals??={})[t.oid]=t.hash;
  }
  await validateBoard(env,result);
  return detached(result);
}
export async function validateBoard(env:Environment,board:Board){
  const entries=await index(env,board);
  const {config,worldId,originals}=env;
  const touched=new Set<string>();
  const changed=entries.filter(t=>t.layer);
  const moved=new Set(changed.filter(t=>t.base&&t.id!==t.base.ID).map(t=>t.oid));
  for(const item of entries){
    const {oid,id,base,layer}=item;
    if(oid){
      const parsed=parseFeatureOid(oid);
      ensure(parsed&&parsed.prefix===config.application?.worlds.find(w=>w.id===worldId)?.prefix,'OID 世界不符 '+id);
      ensure(base&&(!item.deletion||base.ID===id&&base.Class===item.classCode),'原件缺失、过期或目标不符 '+id);
      touched.add(String(base.ID));
    }else ensure(!item.deletion||!!base,'旧删除标记缺少可校验的原件 '+id);
    if(layer){
      ensure(!originals.some(r=>r.ID===id&&r.OID&&r.OID!==oid&&!moved.has(String(r.OID))&&!!oid),'目标 ID 被其他正式对象使用 '+id);
      prepared(env,layer.record);
    }
    touched.add(id);
    await pictures(item.pics);
  }
  const records=changed.map(t=>t.layer!.record);
  const prior=originals.filter(r=>!moved.has(String(r.OID)));
  assertExportStructureTargets(config,records,prior,board.meta.deleteMarks,[worldId]);
  const effective=effectiveMappingRecords(config,prior,records,board.meta.deleteMarks) as MountedFeatureRecord[];
  // Catch broken inbound references as well as defects in the edited objects.
  const problems=(data:MountedFeatureRecord[])=>[
    ...c26RelationIssues(config,data,'error'),...railModelRecordIssues(config,data)
  ].filter(i=>i.severity==='error');
  const issues=problems(effective);
  const existing=new Set(issues.length?problems([...originals]).map(i=>i.message):[]);
  const affected=issues.filter(i=>!existing.has(i.message)||i.affectedFeatures?.some(f=>touched.has(f.id)));
  ensure(!affected.length,affected.slice(0,4).map(i=>i.message).join('\n'));
  return entries;
}
export async function boardFingerprint(board:Board){
  const bindings=[];
  for(const id of Object.keys(board.meta.picturesById).sort())bindings.push([id,await pictures(board.meta.picturesById[id])]);
  return sha256(featureIdentityText({layers:board.layers.map(l=>[l.record,l.original??null,l.visible!==false]),meta:{...board.meta,picturesById:bindings}}));
}
