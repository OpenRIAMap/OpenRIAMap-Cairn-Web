import type {JSZipObject,JSZipStreamHelper} from 'jszip';
import {record,digest} from '@/core/configuration/material';
import {isPart,isSession,type Part,type Session} from '@/core/workflow/index';
import {inspectConfigZip} from '@/configStudio/archivePolicy';
import {REVIEW_PACKAGE_CONTRACT_VERSION} from '@/components/Review/package/contracts';
import {materializeRiaReviewPackageForWorkspace} from '../relayPackageParser';
import {isCandidate,evaluate,type Environment,type Candidate} from './candidate';
import {externalOrder,isOrder,validateIssued,type Sheet} from './localSession';
import {emptyBoard,detached,prepared,type Board} from './relay';
import {asText,utf8,identify,json,ensure,errorText,maxText,type Evidence} from './evidence';

type Item=Record<string,unknown>;
export type Payload=
  |{kind:'中继包'|'旧版 ZIP'|'要素';board:Board}
  |{kind:'普通候选';candidate:Candidate}
  |{kind:'主持会话';session:Session;raw:string}
  |{kind:'采集回传';part:Part;raw:string}
  |{kind:'分派单';sheet:Sheet}
  |{kind:'只读材料';description:string};
export type Opened={source:Evidence;notes:string[];payload:Payload};
const reserved=/(^|\/)(INDEX\.json|Delete\.json|Review\.json|Data_Spilt\/|Picture\/|Tool_Refresh\/)/i;
const forbidden=/(^|\/)(configuration\/|(?:config|manifest|workflows|configuration|session|order|candidate)\.json$)/i;

function assertFeature(value:unknown):asserts value is Item{
  ensure(record(value)&&!['schemaVersion','format','config','workflows','projectId','nodes','localDraft','session','task','order','parts','captures'].some(k=>k in value)&&
    typeof value.ID==='string'&&(typeof value.World==='string'||Number.isSafeInteger(value.World))&&typeof value.Type==='string','含专用格式或非要素内容，请回原应用导出标准包。');
}
function textRows(value:unknown):Item[]{
  if(record(value)){
    ensure(!('format' in value||'schemaVersion' in value||'workflows' in value||'task' in value||'nodes' in value),'专用文件不能作普通要素导入。');
    const wrappers=['items','features'].filter(k=>Array.isArray(value[k]));
    if(wrappers.length){
      ensure(wrappers.length===1&&Object.keys(value).every(k=>[wrappers[0],'type','name'].includes(k)),'批量文件含非要素内容。');
      return textRows(value[wrappers[0]]);
    }
  }
  const rows=Array.isArray(value)?value:[value];
  ensure(rows.length&&rows.length<=10000,'请提供 1 至 10000 条要素。');
  rows.forEach(assertFeature);
  return rows;
}
function flexible(raw:string){
  const trimmed=raw.trim();
  try{return json(trimmed)}
  catch(error){
    if(!(error instanceof SyntaxError)||!trimmed.startsWith('{'))throw error;
    // Only separate complete top-level records. Never repair malformed fields or duplicate keys.
    const list=json('['+trimmed.replace(/,\s*$/,'').replace(/}\s*[\r\n]+\s*{/g,'},{')+']');
    return textRows(list);
  }
}
function batch(env:Environment,rows:Item[]){
  const board=emptyBoard();
  board.layers=rows.map(row=>{prepared(env,row);return {record:row}});
  return board;
}
// Do not trust the advertised uncompressed length. Stop before retaining an over-limit entry.
async function checkedEntry(entry:JSZipObject,size:number,keep:boolean){
  return new Promise<Uint8Array>((resolve,reject)=>{
    const out=new Uint8Array(keep?size:0);
    let length=0;
    // Installed JSZip exposes the streaming entry reader, but declares only the archive writer.
    const stream=(entry as JSZipObject&{internalStream(t:'uint8array'):JSZipStreamHelper<Uint8Array>}).internalStream('uint8array');
    stream.on('data',bytes=>{
      if(length+bytes.length>size){stream.pause();reject(Error('ZIP 实际展开量与目录不符。'));return}
      if(keep)out.set(bytes,length);length+=bytes.length;
    }).on('error',reject).on('end',()=>{
      if(length===size)resolve(out);
      else reject(Error('ZIP 正文长度不符。'));
    }).resume();
  });
}
async function openArchive(env:Environment,file:File,notes:string[]):Promise<Payload>{
  const bytes=new Uint8Array(await file.arrayBuffer());
  const catalogue=inspectConfigZip(bytes);
  const names=[...catalogue.keys()];
  ensure(!names.some(k=>forbidden.test(k)),'压缩包含配置或任务材料，请分别选择正确的入口。');
  ensure(new Set(names.map(p=>p.normalize('NFC').toLowerCase())).size===names.length,'ZIP 中存在同名路径。');
  const relay=names.some(k=>reserved.test(k));
  const {default:JSZip}=await import('jszip');
  const zip=await JSZip.loadAsync(bytes);
  const rows:Item[]=[];
  const manifests=new Map<string,Item>();
  for(const [path,size] of catalogue){
    const entry=zip.files[path];
    ensure(entry&&entry.name===path,'ZIP 路径解码不一致。');
    if(entry.dir){ensure(size===0,'目录包含正文。');continue}
    const text=/\.json$/i.test(path);
    ensure(!text||size<=maxText,'文本过大 '+path);
    const data=await checkedEntry(entry,size,text);
    if(!text){
      ensure(relay&&/(^|\/)(Picture|Tool_Refresh)\//.test(path)||/(^|\/)\.DS_Store$/i.test(path),'无法确认文件用途 '+path);
      continue;
    }
    try{
      const value=json(utf8(data));
      if(!relay)rows.push(...textRows(value));
      else{
        ensure(record(value)&&!value.format&&!value.workflows&&!value.nodes,'含未知或混合格式。');
        if(/(^|\/)Data_Spilt\//.test(path))assertFeature(value);
        else if(!/(^|\/)(Picture|Tool_Refresh)\//.test(path)){
          ensure(/(^|\/)(INDEX|Delete|Review)\.json$/.test(path),'未声明的附加材料。');
          manifests.set(path,value);
        }
      }
    }catch(e){throw Error(path+' · '+errorText(e))}
  }
  if(!relay){
    ensure(rows.length>0&&rows.length<=10000,'旧式 ZIP 内没有可用要素或超量。');
    return {kind:'旧版 ZIP',board:batch(env,rows)};
  }
  const pkg=await materializeRiaReviewPackageForWorkspace(file);
  try{
    const manifest=manifests.get(pkg.rootPrefix+'INDEX.json');
    ensure(pkg.isRelayPackageLike&&manifest&&manifest.schemaVersion==='1.0.0','标准包缺少可识别的 INDEX.json。');
    const declared=manifest.relayPackageContractVersion;
    ensure(declared===undefined||declared===REVIEW_PACKAGE_CONTRACT_VERSION,'不支持该中继包契约。');
    if(declared){
      for(const field of ['featureCount','pictureCount','deleteCount'])ensure(Number.isSafeInteger(manifest[field]),'清单缺少 '+field);
    }
    if(manifest.originals!==undefined){
      ensure(manifest.identityProtocol==='cairnmap.oid.v1'&&record(manifest.originals)&&
        Object.entries(manifest.originals).every(([k,v])=>/^[A-Z]+[1-9]\d*$/.test(k)&&digest(v)),'原件摘要表无效。');
    }
    const fatal=[...pkg.validation.errors,...pkg.validation.warnings.filter(w=>
      !['PACKAGE_LEGACY_COMPATIBILITY'].includes(w.code)&&!(w.code==='PACKAGE_REQUIRED_FILE_MISSING'&&!declared&&w.path==='Review.json'))];
    ensure(pkg.validation.valid&&!fatal.length,fatal.slice(0,3).map(i=>(i.path??'')+' '+i.message).join('\n')||'中继包校验失败。');
    notes.push(...pkg.validation.warnings.map(w=>w.message));
    ensure(pkg.parsedFeatureCount||pkg.parsedDeleteCount,'标准包不含有效的写入或删除项。');
    const board=batch(env,pkg.jsonItems);
    if(!env.originals.some(r=>r.OID)){
      for(const del of pkg.draft.deleteMarks){
        if(del.OID||del.worldId!==env.worldId||!del.classCode)continue;
        const selected=env.originals.filter(r=>r.World===del.worldId&&r.ID===del.ID&&r.Class===del.classCode);
        if(selected.length===1&&selected[0].Name===del.Name){
          del.originalRecord=structuredClone(selected[0]);
          if(!notes.some(s=>s.startsWith('旧版删除意图')))notes.push('旧版删除意图缺少 OID。仅在本页按当前同世界、分类、标识和名称定位。请核对删除清单，不能据此证明历史原文。');
        }
      }
    }
    return {kind:'中继包',board:detached({...board,meta:pkg.draft})};
  }finally{
    for(const items of Object.values(pkg.draft.picturesById))for(const pic of items)
      if(pic.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(pic.previewUrl);
  }
}

export async function openFile(env:Environment,file:File):Promise<Opened>{
  const source=await identify(file),notes:string[]=[];
  const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
  const wrap=(payload:Payload)=>({source,notes,payload});
  if(head[0]===80&&head[1]===75)return wrap(await openArchive(env,file,notes));
  const raw=await asText(file);
  const data=flexible(raw);
  if(isCandidate(data)){
    const info=evaluate(env,data.task,data.input);
    notes.push(...info.pending,'接收为独立本地稿，保留来源。继续填写前不会启动工作流。');
    return wrap({kind:'普通候选',candidate:data});
  }
  if(isPart(data))return wrap({kind:'采集回传',part:data,raw});
  if(isSession(data))return wrap({kind:'主持会话',session:data,raw});
  const external=externalOrder(env,data);
  if(external)return wrap({kind:'只读材料',description:external});
  if(isOrder(data)){
    validateIssued(env,data);
    return wrap({kind:'分派单',sheet:data});
  }
  if(record(data)&&'format' in data){
    const format=String(data.format);
    if(format==='data.slice/1')return wrap({kind:'只读材料',description:'数据切片仅供本机参考，不能合入或发布。'});
    if(format==='rail.observed/1'||/^(rail|xaero|trp|map)\./.test(format))
      return wrap({kind:'只读材料',description:'请在原应用保留专用保存点，按原分派分别导出上／下行或单点。'});
    throw Error('专用文件不完整或版本不支持 '+format.slice(0,65)+'。请回原应用重新导出。');
  }
  return wrap({kind:'要素',board:batch(env,textRows(data))});
}
