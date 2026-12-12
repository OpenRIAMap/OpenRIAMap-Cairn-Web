import type {ConfigPackageV3,MountedFeatureRecord} from '../../configStudio/types';
import type {RailwayModelV2} from './navigationTypes';
import {rawFieldValue,normalizedRecordWorld} from '../../configStudio/featureRelations';
import {matchesClassificationRange} from '../../configStudio/classificationScope';
import {rawClassification} from './navigationDefinition';
import {navigationLine,navigationPoint} from './navigationGeometry';
import type {MultipartCoord} from '../geometry/multipartGeometry';

export type TurnoutPort={lineId:string;mode:0|1|2;measure:number;point:MultipartCoord;distance:number;enter:boolean;leave:boolean;available?:boolean};
export type TurnoutDiagnostic={code:string;path:string;message:string};
export type ParsedTurnout={id:string;name:string;coordinate:MultipartCoord;enabled:boolean;automatic:boolean;defaultLine:string;multiDirection:boolean;control:string;ports:TurnoutPort[];diagnostics:TurnoutDiagnostic[]};
export type TurnoutOperation={id:string;name:string;control:string;incomingLineId:string;outgoingLineId:string};
export const turnoutMetrics={geometryLocations:0,geometryCacheHits:0};
const lineGeometries=new WeakMap<object,{refs:unknown[];points:MultipartCoord[]}>();
function turnoutLineGeometry(record:MountedFeatureRecord){const refs=['CoordL','PLpoints','Linepoints','plpoints','points'].map(key=>record[key]),key=refs.find(value=>value&&typeof value==='object') as object|undefined;const old=key?lineGeometries.get(key):undefined;if(old&&refs.every((value,index)=>Object.is(value,old.refs[index])))return old.points;const points=navigationLine(record);if(key)lineGeometries.set(key,{refs,points});return points;}
const locations=new WeakMap<MultipartCoord[],Map<string,TurnoutPort>>();
const distance=(a:MultipartCoord,b:MultipartCoord)=>Math.hypot(a.x-b.x,a.z-b.z);
export function locateTurnoutPort(point:MultipartCoord,lineId:string,points:MultipartCoord[],mode:0|1|2):TurnoutPort {
  const key=JSON.stringify([point.x,point.z,mode]),cache=locations.get(points)??new Map<string,TurnoutPort>();
  locations.set(points,cache);
  const old=cache.get(key);if(old){turnoutMetrics.geometryCacheHits++;return {...old,lineId};}
  turnoutMetrics.geometryLocations++;
  if(points.length<2)throw Error('线路至少需要两个控制点。');
  const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+distance(points[i-1],points[i]));
  const total=lengths[lengths.length-1];if(total<=1e-9)throw Error('线路没有有效长度。');
  let measure=0,nearest=points[0],best=Infinity;
  if(mode===1){measure=total;nearest=points[points.length-1];best=distance(point,nearest);}
  else if(mode===2){nearest=points[0];best=distance(point,nearest);}
  else {
    const candidates:Array<{distance:number;measure:number;point:MultipartCoord}>=[];
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=lengths[i]-lengths[i-1];if(len<=1e-9)continue;
      const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/(len*len)));
      const near={x:a.x+t*dx,z:a.z+t*dz,y:(a.y??-64)+t*((b.y??-64)-(a.y??-64))};
      candidates.push({distance:distance(point,near),measure:lengths[i-1]+t*len,point:near});
    }
    candidates.sort((a,b)=>a.distance-b.distance);const first=candidates[0];
    if(!first)throw Error('线路无法定位。');
    if(candidates.some(c=>Math.abs(c.distance-first.distance)<=1e-7&&Math.abs(c.measure-first.measure)>1e-6))throw Error('最近点有多个不同里程，不能猜测接入口。');
    best=first.distance;measure=first.measure;nearest=first.point;
  }
  if(best>3+1e-9)throw Error(`接入口距离 ${best.toFixed(3)} 格，超过 3 格。`);
  const result:TurnoutPort={lineId,mode,measure,point:nearest,distance:best,enter:mode!==2&&measure>1e-9,leave:mode!==1&&measure<total-1e-9};
  cache.set(key,result);if(cache.size>256)cache.delete(cache.keys().next().value!);
  return result;
}

export function parseTurnout(record:MountedFeatureRecord,config:ConfigPackageV3,model:RailwayModelV2,records:readonly MountedFeatureRecord[]):ParsedTurnout {
  const f=model.fields.turnouts,read=(path:string)=>rawFieldValue(record,path),diagnostics:TurnoutDiagnostic[]=[];
  const add=(path:string,code:string,message:string)=>diagnostics.push({path,code,message});
  const id=String(read(f.id)??''),name=String(read(f.name)??id),enabled=read(f.enabled)!==false;
  const automatic=read(f.automatic),defaultLine=read(f.defaultLine),multi=read(f.multiDirection),control=read(f.control);
  if(typeof automatic!=='boolean')add(f.automatic,'auto-required','Auto 必须为布尔值，false 是有效值。');
  if(typeof defaultLine!=='string'||!defaultLine.trim())add(f.defaultLine,'default-required','Default 必须指向已声明的有效出口。');
  if(read(f.enabled)!==undefined&&typeof read(f.enabled)!=='boolean')add(f.enabled,'enabled-invalid','启用状态必须为布尔值。');
  if(multi!==undefined&&typeof multi!=='boolean')add(f.multiDirection,'multidir-invalid','MultiDir 必须为布尔值。');
  if(control!==undefined&&typeof control!=='string')add(f.control,'control-invalid','Control 必须是多行文字。');
  let coordinate:MultipartCoord={x:0,y:-64,z:0};
  try{coordinate=navigationPoint(record);}catch(error){add('CoordP','geometry-invalid',(error as Error).message);}
  const ports:TurnoutPort[]=[],rows=read(f.lines),ids=new Set<string>();
  if(!Array.isArray(rows)||!rows.length)add(f.lines,'lines-required','道岔至少需要一个声明的运行线。');
  const world=normalizedRecordWorld(config,record);
  for(const [index,row] of (Array.isArray(rows)?rows:[]).entries()) {
    const prefix=f.lines+'['+index+']',lineId=rawFieldValue(row,f.lineId),rawMode=rawFieldValue(row,f.ioMode),mode=rawMode===undefined?0:rawMode;
    if(typeof lineId!=='string'||!lineId.trim()){add(prefix+'.'+f.lineId,'line-id-invalid','经行线 ID 必须为非空字符串。');continue;}
    if(ids.has(lineId)){add(prefix+'.'+f.lineId,'line-id-duplicate','同一 RLE 不能重复声明。');continue;}ids.add(lineId);
    if(typeof mode!=='number'||!Number.isInteger(mode)||![0,1,2].includes(mode)){add(prefix+'.'+f.ioMode,'iomode-invalid','IOMode 必须为整数 0、1 或 2。');continue;}
    const candidates=records.filter(r=>normalizedRecordWorld(config,r)===world&&String(rawFieldValue(r,model.fields.lines.id))===lineId&&matchesClassificationRange(config.application!.preferences.railwayRoles!.selectors.lines,rawClassification(r)));
    if(candidates.length!==1){add(prefix+'.'+f.lineId,'line-unresolved','运行线缺失、重复或角色不符；不能引用展示线。');continue;}
    let port:TurnoutPort;
    try{port=locateTurnoutPort(coordinate,lineId,turnoutLineGeometry(candidates[0]),mode as 0|1|2);}catch(error){add(prefix,'port-invalid',(error as Error).message);continue;}
    const available=rawFieldValue(row,f.lineEnabled);
    if(available!==undefined&&typeof available!=='boolean'){add(prefix+'.'+f.lineEnabled,'available-invalid','线路启用必须为布尔值。');continue;}
    ports.push({...port,available:available!==false});
  }
  if(typeof defaultLine==='string'&&!ports.some(p=>p.available!==false&&p.leave&&p.lineId===defaultLine))add(f.defaultLine,'default-no-exit','Default 不在已声明、启用且具有离开端口的线路中。');
  return {id,name,coordinate,enabled,automatic:automatic===true,defaultLine:typeof defaultLine==='string'?defaultLine:'',multiDirection:multi===true,control:typeof control==='string'?control:'',ports,diagnostics};
}
export function defaultTurnoutLine(ports:readonly TurnoutPort[]):string|undefined {
  const incoming=new Set(ports.filter(p=>p.available!==false&&p.enter).map(p=>p.lineId)),both=[...new Set(ports.filter(p=>p.available!==false&&p.leave&&incoming.has(p.lineId)).map(p=>p.lineId))];
  return both.length===1?both[0]:undefined;
}
export function turnoutTransitions(turnout:ParsedTurnout,allowManual:boolean):Array<{incoming:TurnoutPort;outgoing:TurnoutPort;operation?:TurnoutOperation}> {
  if(!turnout.enabled||turnout.diagnostics.length)return [];
  const incoming=turnout.ports.filter(p=>p.available!==false&&p.enter),outgoing=turnout.ports.filter(p=>p.available!==false&&p.leave);
  const result:Array<{incoming:TurnoutPort;outgoing:TurnoutPort;operation?:TurnoutOperation}>=[];
  for(const from of incoming) {
    const same=outgoing.filter(p=>p.lineId===from.lineId);
    const allowed=outgoing.length===1||turnout.automatic||allowManual?outgoing:turnout.multiDirection&&incoming.length>1&&outgoing.length>1&&same.length?same:outgoing.filter(p=>p.lineId===turnout.defaultLine);
    for(const to of allowed)result.push({incoming:from,outgoing:to,...(!turnout.automatic&&allowManual&&outgoing.length>1?{operation:{id:turnout.id,name:turnout.name,control:turnout.control,incomingLineId:from.lineId,outgoingLineId:to.lineId}}:{})});
  }
  return result;
}
