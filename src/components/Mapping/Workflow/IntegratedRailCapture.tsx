import {coreMessage} from '../../../i18n/web';
import {railLineEndpointSlots,stationDisplayLineParameters,prefillStationParameters,type AreaParameterState} from '@/configStudio/railCaptureFollowup';
import {normalizeCssColor} from '@/configStudio/cssColor';
import {RequiredFieldsHint} from '@/configStudio/RequiredFieldsHint';
import {useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Plus,Trash2,X} from 'lucide-react';
import AppButton from '../../ui/AppButton';
import {RailCaptureFields} from './RailCaptureFields';
import {RailCaptureDrawing,captureButton,type RailPrivateDrawing} from './RailCaptureDrawing';
import type {WorkflowBatchArgs,WorkflowBridge} from './WorkflowHost';
import type {ClassificationPath,ConfigPackageV3,ExternalRole,MountedFeatureRecord,WorkflowDefinition} from '@/configStudio/types';
import {buildRailCapture,captureFieldSlot as field,captureId,captureInitialSlots,captureInputIssues,railCaptureDefinition,railCapturePath,railCapturePaths,railParameterSlots,precheckRailCaptureBatch,projectRailCaptureSlots,capturePreview} from '@/configStudio/railCaptureDefinition';
import {resolveExternalReference} from '@/configStudio/externalBindings';
import {FeatureSearchInput} from '@/configStudio/FeatureSearchInput';
import {readMultipartGeometry, validateMultipartGeometry} from '#cairn/data';
import type {MultipartGeometry} from '#cairn/foundation';
import {categoryAllowsParts} from '@/configStudio/multipartPolicy';
import {rawFieldValue} from '@/configStudio/featureRelations';
import {railwayModel} from '@/core/project/railwayModel';

type Task='separate'|'unified'|'display'|'running';
const tasks:Record<Task,string>={separate:'展示线＋上下行分别绘制',unified:'展示线＋上下行合一绘制',display:'单独绘制展示线',running:'单独绘制运行线'};
type Draft={key:string;role:ExternalRole;path:ClassificationPath;record:MountedFeatureRecord;geometry:MultipartGeometry;color?:string};
type Slots=Record<string,unknown>;
const derived=['CAP_SUFFIX','CAP_NAME_SUFFIX'];
const choiceButton=(selected:boolean)=>selected?'border border-blue-600 bg-blue-600 px-3 py-2 text-white hover:bg-blue-700':'border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100';
type ReviewBackup={slots:Record<string,Slots>;drawings:Record<string,RailPrivateDrawing>;drafts:Draft[];parameters:Slots;commonName:string;originalDirection:0|1;paths:Partial<Record<ExternalRole,ClassificationPath>>;areaParameters:AreaParameterState};

/** c27 creation only. Ordinary editing and c26 sessions keep their existing host. */
export function IntegratedRailCapture({config,workflow,bridge,onExit}:{config:ConfigPackageV3;workflow:WorkflowDefinition;bridge:WorkflowBridge;onExit:()=>void}){
  const station=workflow.external?.componentKey==='stationWorkflow',world=bridge.getCurrentWorldId(),model=railwayModel(config)!;
  const submitting=useRef(false),areaParameters=useRef<AreaParameterState>({automatic:{},manual:[]});
  const [initialColorRevision]=useState(()=>bridge.getDrawColorRevision?.()??0);
  const manualColor=()=>((bridge.getDrawColorRevision?.()??0)>initialColorRevision?bridge.getDrawColor?.():undefined);
  const [reviewEdit,setReviewEdit]=useState<{key:string;kind:'info'|'geometry';backup:ReviewBackup}>();
  const [page,setPage]=useState(station?'station-choice':'task'),[task,setTask]=useState<Task>(),[actor,setActor]=useState(bridge.getEditorId()),[error,setError]=useState('');
  const [slots,setSlots]=useState<Record<string,Slots>>({}),[drawings,setDrawings]=useState<Record<string,RailPrivateDrawing>>({}),[drafts,setDrafts]=useState<Draft[]>([]);
  const [paths,setPaths]=useState<Partial<Record<ExternalRole,ClassificationPath>>>({});
  const [buildingMode,setBuildingMode]=useState<'STB'|'SBP'|'existing'>(),[buildingId,setBuildingId]=useState(''),[commonName,setCommonName]=useState(''),[areaGroup,setAreaGroup]=useState<boolean>();
  const [platformMode,setPlatformMode]=useState<'standard'|'manual'>(),[platforms,setPlatforms]=useState(['plf-1','plf-2']),[sequence,setSequence]=useState(2),[activePlatform,setActivePlatform]=useState('plf-1'),[parameterCache,setParameterCache]=useState<Slots>({}),[originalDirection,setOriginalDirection]=useState<0|1>(0);
  const records=(bridge.getEffectiveRecords?.()??[]) as MountedFeatureRecord[];
  const building=records.find(r=>r.ID===buildingId&&(r.Kind==='STB'||r.Kind==='SBP')),area=drafts.find(d=>d.key==='area'),dpl=drafts.find(d=>d.key==='dpl');
  const roleFor=(key:string):ExternalRole=>key==='line'?(task==='running'?'railLine':'displayLine'):key==='building'?(buildingMode==='SBP'?'stationBuildingPoint':'stationBuilding'):key==='area'?'stationArea':key==='foot'?'platformFootprint':key.startsWith('plf-')?'platform':key==='dpl'?'displayLine':'railLine';
  const definition=(key:string)=>railCaptureDefinition(config,workflow,roleFor(key));
  const pathFor=(key:string)=>railCapturePath(config,workflow,roleFor(key),paths[roleFor(key)]);
  const sourceSlots=(key:string):Slots=>{
    if(slots[key])return key.startsWith('plf-')?{...slots[key],CAP_MANUAL_MODE:platformMode==='manual'}:key==='line'&&task==='running'?{...slots[key],CAP_SUFFIX:Number(slots[key][field('direction')])===0?'D':Number(slots[key][field('direction')])===1?'U':''}:slots[key];
    const seeds:Slots={...parameterCache,[field('Name')]:commonName};
    if(key==='foot'&&area)seeds[field(model.fields.platformFootprints.stationAreaId)]=area.record.ID;
    if(key.startsWith('plf-')){seeds.CAP_MANUAL_MODE=platformMode==='manual';if(area)seeds[field(model.fields.platforms.stationAreaId)]=area.record.ID;const index=platforms.indexOf(key);seeds.CAP_PLATFORM=String(index+1);if(commonName)seeds[field('Name')]=commonName+'-'+String(index+1)+'站台';seeds.CAP_SUFFIX=platformMode==='standard'?(index===0?'D':'U'):'';}
    const initial=captureInitialSlots(definition(key),seeds);return key==='line'&&task==='running'?{...initial,CAP_SUFFIX:Number(initial[field('direction')])===0?'D':Number(initial[field('direction')])===1?'U':''}:initial;
  };
  const dirty=!!commonName.trim()||Object.keys(slots).length>0||drafts.length>0||Object.keys(drawings).length>0;
  const go=(next:string)=>{setError('');setPage(next);};
  const confirmDiscard=(message:string)=>!dirty||window.confirm(message);
  const change=(key:string,next:Slots)=>{
    if(key==='area'){
      const previous=sourceSlots(key),idSlot=field(model.fields.stationAreas.displayLineId),changed=next[idSlot]!==previous[idSlot];
      const matches=changed?records.filter(r=>String(r.ID)===next[idSlot]&&r.Class==='RIL'&&r.Kind==='DPL'&&String(r.World)===world):[];
      const incoming=changed?(matches.length===1?stationDisplayLineParameters(config,world,matches[0]):{}):undefined;
      const result=prefillStationParameters(previous,next,areaParameters.current,incoming);next=result.value;areaParameters.current=result.state;
    }
    if(key.startsWith('plf-')&&next.CAP_PLATFORM!==sourceSlots(key).CAP_PLATFORM&&next[field('Name')]===commonName+'-'+String(sourceSlots(key).CAP_PLATFORM)+'站台')next={...next,[field('Name')]:commonName+'-'+String(next.CAP_PLATFORM)+'站台'};
    setSlots(previous=>({...previous,[key]:next}));setError('');
    if(reviewEdit)return;
    setDrafts(previous=>previous.filter(d=>key==='line'?false:key==='building'?d.key!=='building':key==='area'?!['area','foot',...platforms].includes(d.key):d.key!==key));
  };
  const rememberParameters=(value:Slots)=>setParameterCache(Object.fromEntries(railParameterSlots.map(key=>[key,value[key]])));
  const validateInfo=(key:string)=>{pathFor(key);if(key==='line'&&task&&['separate','unified'].includes(task))railCapturePath(config,workflow,'railLine',paths.railLine);const issues=captureInputIssues(config,definition(key),sourceSlots(key),world);if(issues.length)throw Error(issues.join('\n'));setSlots(previous=>({...previous,[key]:structuredClone(sourceSlots(key))}));};
  const safely=(action:()=>void)=>{try{action();setError('');}catch(e){setError((e as Error).message);}};
  const make=(key:string,geometry:MultipartGeometry,values:Slots):Draft=>{
    const role=roleFor(key),path=pathFor(key),others=[...records,...drafts.filter(d=>d.key!==key).map(d=>d.record)];
    return {key,role,path,geometry,record:buildRailCapture(config,railCaptureDefinition(config,workflow,role),path,values,geometry,world,actor,others),color:manualColor()};
  };
  const lineValues=(direction:0|1,geometry?:MultipartGeometry,reference?:MultipartGeometry):Slots=>{
    const values:Slots={...projectRailCaptureSlots(definition('line'),railCaptureDefinition(config,workflow,'railLine'),sourceSlots('line')),[field('direction')]:direction,CAP_SUFFIX:direction===0?'D':'U',CAP_NAME_SUFFIX:direction===0?'-下行':'-上行'};
    Object.assign(values,railLineEndpointSlots(sourceSlots('line'),direction,geometry,reference,task==='unified'?originalDirection:0));
    return values;
  };
  const saveDrawing=(key:string,value:RailPrivateDrawing)=>{
    if(bridge.prepareDrawingTransition?.()===false)throw Error(coreMessage('core.IntegratedRailCapture.bd519de30ff7'));
    const geometry=value.geometry,invalid=validateMultipartGeometry(geometry??null);if(!geometry||invalid)throw Error(invalid??'请先完成绘制。');
    if(reviewEdit){saveReviewEdit(key,geometry,value);return;}
    setDrawings(previous=>({...previous,[key]:value}));
    if(!station){
      if(key==='dpl'){
        const display=make('dpl',geometry,sourceSlots('line'));
        if(task==='unified'){
          if(geometry.type!=='LineString')throw Error(coreMessage('core.IntegratedRailCapture.1277d1a21ee6'));
          const reversed:MultipartGeometry={type:'LineString',parts:[...geometry.parts].reverse().map(part=>[...part].reverse())};
          const down=originalDirection===0?geometry:reversed,up=originalDirection===1?geometry:reversed;
          const newDrafts=[display,make('down',down,lineValues(0,down,geometry)),make('up',up,lineValues(1,up,geometry))];setDrafts(newDrafts);go('review');return;
        }
        setDrafts(previous=>[...previous.filter(d=>d.key!=='dpl'),display]);go(task==='display'?'review':'draw-down');return;
      }
      const values=task==='running'?{...sourceSlots('line'),CAP_SUFFIX:Number(sourceSlots('line')[field('direction')])===0?'D':Number(sourceSlots('line')[field('direction')])===1?'U':'',CAP_NAME_SUFFIX:''}:lineValues(key==='down'?0:1,geometry,dpl!.geometry);
      const draft=make(key,geometry,values);setDrafts(previous=>[...previous.filter(d=>d.key!==key),draft]);go(key==='down'?'draw-up':'review');return;
    }
    const draft=make(key,geometry,sourceSlots(key));setDrafts(previous=>[...previous.filter(d=>d.key!==key),draft]);
    if(key==='building')go('area-choice');else if(key==='area')go('foot-info');else if(key==='foot')go('platform-choice');else{const index=platforms.indexOf(key);if(index<platforms.length-1){setActivePlatform(platforms[index+1]);go('platform-info');}else go('review');}
  };
  const required=station?[...(buildingMode==='existing'?[]:['building']),...(areaGroup?['area','foot']:[]),...platforms]:task==='display'?['dpl']:task==='running'?['single']:['dpl','down','up'];
  const beginReviewEdit=(key:string,kind:'info'|'geometry')=>{
    const target=!station&&kind==='info'?'line':!station&&task==='unified'&&kind==='geometry'?'dpl':key;
    setReviewEdit({key:target,kind,backup:structuredClone({slots,drawings,drafts,parameters:parameterCache,commonName,originalDirection,paths,areaParameters:areaParameters.current})});
    if(target.startsWith('plf-'))setActivePlatform(target);
    go(kind==='geometry'?'draw-'+target:target==='line'?'rail-info':target==='area'?'area-info':target==='foot'?'foot-info':target==='building'?'station-info':'platform-info');
  };
  const cancelReviewEdit=()=>{
    if(!reviewEdit)return;const backup=reviewEdit.backup;
    areaParameters.current=backup.areaParameters;setSlots(backup.slots);setDrawings(backup.drawings);setDrafts(backup.drafts);setParameterCache(backup.parameters);setCommonName(backup.commonName);setOriginalDirection(backup.originalDirection);setPaths(backup.paths);setReviewEdit(undefined);go('review');
  };
  const saveReviewEdit=(key:string,geometry?:MultipartGeometry,drawing?:RailPrivateDrawing)=>{
    const nextDrawings={...drawings,...(drawing?{[key]:drawing}:{})};
    let next=[...drafts];
    if(!station){
      const displayGeometry=key==='dpl'&&geometry?geometry:drafts.find(d=>d.key==='dpl')?.geometry;
      if(task==='unified'){
        if(!displayGeometry||displayGeometry.type!=='LineString')throw Error(coreMessage('core.IntegratedRailCapture.149ecaf3da12'));
        const reversed:MultipartGeometry={type:'LineString',parts:[...displayGeometry.parts].reverse().map(part=>[...part].reverse())};
        const down=originalDirection===0?displayGeometry:reversed,up=originalDirection===1?displayGeometry:reversed;
        next=[make('dpl',displayGeometry,sourceSlots('line')),make('down',down,lineValues(0,down,displayGeometry)),make('up',up,lineValues(1,up,displayGeometry))];
      }else next=drafts.map(d=>{
        const g=d.key===key&&geometry?geometry:d.geometry;
        if(d.key==='dpl'||d.key==='single')return make(d.key,g,sourceSlots('line'));
        if(!displayGeometry)throw Error(coreMessage('core.IntegratedRailCapture.59eb9325718e'));
        return make(d.key,g,lineValues(d.key==='down'?0:1,g,displayGeometry));
      });
    }else{
      const old=drafts.find(d=>d.key===key);if(!old)throw Error(coreMessage('core.IntegratedRailCapture.9530e83b2abd'));
      const updated=make(key,geometry??old.geometry,sourceSlots(key));next=next.map(d=>d.key===key?updated:d);
      if(key==='area'&&old.record.ID!==updated.record.ID){
        const nextSlots={...slots};
        next=next.map(d=>{
          const reference=d.key==='foot'?model.fields.platformFootprints.stationAreaId:d.key.startsWith('plf-')?model.fields.platforms.stationAreaId:undefined;
          if(!reference||rawFieldValue(d.record,reference)!==old.record.ID)return d;
          const values={...sourceSlots(d.key),[field(reference)]:updated.record.ID};nextSlots[d.key]=values;
          return make(d.key,d.geometry,values);
        });setSlots(nextSlots);
      }
    }
    setDrawings(nextDrawings);setDrafts(next);setReviewEdit(undefined);go('review');
  };
  const finishReviewInfo=()=>{
    if(!reviewEdit)return;const key=reviewEdit.key;validateInfo(key);
    if(['area','foot'].includes(key)||key.startsWith('plf-'))rememberParameters(sourceSlots(key));
    saveReviewEdit(key);
  };
  const prepareWrites=():WorkflowBatchArgs['writes']=>{
    if(required.some(key=>!drafts.some(d=>d.key===key)))throw Error(coreMessage('core.IntegratedRailCapture.92d229ce9601'));
    const writes:WorkflowBatchArgs['writes']=drafts.filter(d=>required.includes(d.key)).map(d=>({role:d.role,record:structuredClone(d.record),geometry:d.geometry,color:d.color}));
    if(station){
      const target=buildingMode==='existing'?building:drafts.find(d=>d.key==='building')?.record;if(!target)throw Error(coreMessage('core.IntegratedRailCapture.474bd4c279e1'));
      const after=structuredClone(target),fieldName=model.fields.stations.platforms,prior=rawFieldValue(after,fieldName),list=Array.isArray(prior)?structuredClone(prior):[],known=new Set(list.map(row=>String(rawFieldValue(row,model.fields.stations.platformId))));
      for(const key of platforms){const platform=drafts.find(d=>d.key===key)!;if(!known.has(String(platform.record.ID))){list.push({[model.fields.stations.platformId]:platform.record.ID});known.add(String(platform.record.ID));}}
      setPath(after,fieldName,list);
      if(buildingMode==='existing'){
        const geometry=readMultipartGeometry(target,target.Type==='Points'?'Point':'Polygon').geometry;if(!geometry)throw Error(coreMessage('core.IntegratedRailCapture.589dfafda997'));writes.push({role:target.Type==='Points'?'stationBuildingPoint':'stationBuilding',record:after,before:target,geometry});
      }else writes.find(w=>String(w.record.ID)===String(target.ID))!.record=after;
    }
    return writes;
  };
  const publish=()=>{const currentRecords=(bridge.getEffectiveRecords?.()??[]) as MountedFeatureRecord[],input=JSON.stringify(currentRecords);if(!bridge.commitBatch)throw Error(coreMessage('core.IntegratedRailCapture.18c335486f86'));if(submitting.current)return;submitting.current=true;try{const writes=prepareWrites();precheckRailCaptureBatch(config,workflow,world,writes,currentRecords);const result=bridge.commitBatch({configuration:config,workflow,world,input,writes});if(!result.ok)throw Error(result.error);bridge.suspendDrawMode();bridge.clearTempPoints();onExit();}finally{submitting.current=false;}};
  const exit=()=>{if(confirmDiscard('退出会放弃本次未输出的表单和绘图草稿，是否继续？'))onExit();};
  const nav=(back:()=>void,next:()=>void,label='下一步')=>{const returning=reviewEdit?.kind==='info';return <div className="flex flex-wrap justify-between gap-2"><AppButton className={captureButton} onClick={()=>safely(returning?cancelReviewEdit:back)}><ArrowLeft size={17}/>{returning?coreMessage('core.IntegratedRailCapture.fada4dfc38e3'):coreMessage('core.IntegratedRailCapture.da336fdc0dbd')}</AppButton><AppButton className={captureButton} onClick={()=>safely(returning?finishReviewInfo:next)}><ArrowRight size={17}/>{returning?coreMessage('core.IntegratedRailCapture.572cf45ba436'):label}</AppButton></div>;};
  const form=(key:string,omit:string[]=[])=>{
    const current=sourceSlots(key),def=definition(key),role=roleFor(key),available=railCapturePaths(config,workflow,role),path=paths[role]??(available.length===1?available[0]:undefined);
    const controls=def.steps.flatMap(step=>step.controls??[]),missingSuffix=key.startsWith('plf-')&&platformMode==='manual'&&!controls.some(c=>c.slot==='CAP_MANUAL_ID')&&controls.some(c=>c.slot==='CAP_SUFFIX'&&c.required)&&!String(current.CAP_SUFFIX??'').trim();
    return <>{available.length>1?<label className="block text-sm">{coreMessage('core.IntegratedRailCapture.550bbf8a5612')}<select className="w-full rounded border p-2" value={path?JSON.stringify(path):''} onChange={e=>{if(!confirmDiscard('更换实际分类将清除本项依赖草稿，是否继续？'))return;setPaths({...paths,[role]:JSON.parse(e.target.value)});change(key,sourceSlots(key));}}><option value="" disabled>{coreMessage('core.IntegratedRailCapture.da590a8fe3ce')}</option>{available.map(p=><option key={JSON.stringify(p)} value={JSON.stringify(p)}>{Object.values(p).join('/')}</option>)}</select></label>:null}{path?<RailCaptureFields config={config} workflow={def} path={path} slots={current} onChange={value=>change(key,value)} records={[...records,...drafts.map(d=>d.record)]} world={world} omit={omit}/>:null}<p className="break-all text-xs">{coreMessage('core.IntegratedRailCapture.c2184cc28a53')}{missingSuffix?coreMessage('core.IntegratedRailCapture.6aef642064b5'):captureId(config,def,current,world)||'（请先补齐组装信息）'}</p></>;
  };
  const preview=(key:string,direction?:0|1,geometry?:MultipartGeometry)=>{
    const role=direction===undefined?roleFor(key):'railLine';if(railCapturePaths(config,workflow,role).length>1&&!paths[role])return <p className="text-xs">{coreMessage('core.IntegratedRailCapture.90d4e76fcce4')}</p>;const def=railCaptureDefinition(config,workflow,role),path=railCapturePath(config,workflow,role,paths[role]);
    const runningKey=direction===0?'down':'up',values=direction===undefined?sourceSlots(key):lineValues(direction,geometry??drawings[runningKey]?.geometry??drafts.find(d=>d.key===runningKey)?.geometry,dpl?.geometry);
    const output=capturePreview(config,def,path,values,world);
    return <p className="break-words text-xs">{String(output.Name??'')} · {String(output.ID??'')}{output.color?' · '+String(output.color):''}{output.direction!==undefined?' · '+(output.direction===0?'下行':output.direction===1?'上行':String(output.direction)):''}{output.startplf!==undefined?' · '+String(output.startplf)+' → '+String(output.endplf??''):''}</p>;
  };
  const isDrawing=page.startsWith('draw-'),drawingKey=page.slice(5);
  let content;
  if(isDrawing){const def=definition(drawingKey);content=<RailCaptureDrawing key={drawingKey} identity={drawingKey} summary={!station?(geometry=>drawingKey==='down'?preview('line',0,geometry):drawingKey==='up'?preview('line',1,geometry):preview('line')):preview(drawingKey)} title={drawingKey==='dpl'?coreMessage('core.IntegratedRailCapture.622b442a6f42'):drawingKey==='down'?coreMessage('core.IntegratedRailCapture.18eba5e7ae44'):drawingKey==='up'?coreMessage('core.IntegratedRailCapture.d52df7973d91'):def.label.zh} path={pathFor(drawingKey)} allowParts={categoryAllowsParts(config,pathFor(drawingKey),def.outputs[0].geometry.selected)} kind={def.outputs[0].geometry.selected} bridge={bridge} initial={drawings[drawingKey]} returning={reviewEdit?.kind==='geometry'} onCancel={cancelReviewEdit} color={manualColor()??normalizeCssColor((drawingKey==='down'||drawingKey==='up'||!station)?sourceSlots('line')[field('color')]:sourceSlots(drawingKey)[field('color')])} onBack={value=>{setDrawings(previous=>({...previous,[drawingKey]:value}));go(drawingKey==='dpl'||drawingKey==='single'?'rail-info':drawingKey==='down'?'draw-dpl':drawingKey==='up'?'draw-down':drawingKey==='building'?'station-info':drawingKey==='area'?'area-info':drawingKey==='foot'?'foot-info':'platform-info');}} onConfirm={value=>safely(()=>saveDrawing(drawingKey,value))}/>;}
  else if(page==='task')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.09bd3ffd20c1')}</h3>{(Object.keys(tasks) as Task[]).map(value=><AppButton key={value} className={`${choiceButton(task===value)} block w-full justify-start text-left`} aria-pressed={task===value} onClick={()=>{if(task&&task!==value){if(!confirmDiscard('更换任务将清除本次线路私有草稿，是否继续？'))return;setSlots({});setDrafts([]);setDrawings({});}setTask(value);}}>{task===value?<Check size={17}/>:null}{tasks[value]}</AppButton>)}{nav(exit,()=>{if(!task)throw Error(coreMessage('core.IntegratedRailCapture.4b4eca86c131'));go('actor');})}</>;
  else if(page==='actor')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.e53d790776c7')}</h3><p className="text-xs">{coreMessage('core.IntegratedRailCapture.329c6907bd8d')}{config.application?.worlds.find(w=>w.id===world)?.label.zh??world} · {station?(buildingMode==='existing'?coreMessage('core.IntegratedRailCapture.b9c823f0184c'):buildingMode):tasks[task!]}</p><label className="block text-sm">{coreMessage('core.IntegratedRailCapture.14bda88b821f')}<input aria-label={coreMessage('core.IntegratedRailCapture.ed0bc1bf364a')} className="w-full rounded border p-2" value={actor} onChange={e=>{setActor(e.target.value);bridge.setEditorId(e.target.value);setDrafts([]);}}/></label>{nav(()=>go(station?'station-choice':'task'),()=>{if(!actor.trim())throw Error(coreMessage('core.IntegratedRailCapture.f6f4c4506839'));go(station?'station-info':'rail-info');})}</>;
  else if(page==='rail-info')content=<><h3 className="text-sm font-semibold">{tasks[task!]}{coreMessage('core.IntegratedRailCapture.19457bce29e3')}</h3>{form('line',[...derived,...(task==='running'?[]:[field('direction')])])}{task&&['separate','unified'].includes(task)&&railCapturePaths(config,workflow,'railLine').length>1?<label className="block text-sm">{coreMessage('core.IntegratedRailCapture.57dc8132538d')}<select className="w-full rounded border p-2" value={paths.railLine?JSON.stringify(paths.railLine):''} onChange={e=>{if(!confirmDiscard('更换运行线分类将清除本组输出草稿，是否继续？'))return;setPaths({...paths,railLine:JSON.parse(e.target.value)});if(!reviewEdit)setDrafts([]);}}><option value="" disabled>{coreMessage('core.IntegratedRailCapture.da590a8fe3ce')}</option>{railCapturePaths(config,workflow,'railLine').map(p=><option key={JSON.stringify(p)} value={JSON.stringify(p)}>{Object.values(p).join('/')}</option>)}</select></label>:null}{task&&['separate','unified'].includes(task)?<div className="space-y-1 rounded border p-2" aria-label={coreMessage('core.IntegratedRailCapture.a980115e7465')}>{preview('line')}{preview('line',0)}{preview('line',1)}</div>:null}{task==='unified'?<label className="block text-sm">{coreMessage('core.IntegratedRailCapture.121f9ac9d8f4')}<select className="w-full rounded border p-2" value={originalDirection} onChange={e=>{if(drafts.length&&!confirmDiscard('更换原点序对应方向将重新生成上下行草稿，是否继续？'))return;setOriginalDirection(Number(e.target.value) as 0|1);if(!reviewEdit)setDrafts([]);}}><option value={0}>{coreMessage('core.IntegratedRailCapture.1cc22077b864')}</option><option value={1}>{coreMessage('core.IntegratedRailCapture.9043e17f4fbe')}</option></select></label>:null}{nav(()=>go('actor'),()=>{validateInfo('line');go(task==='running'?'draw-single':'draw-dpl');},'进入绘制')}</>;
  else if(page==='station-choice'){
    const binding=resolveExternalReference(config,workflow,'stationBuilding'),profile={...binding.search,target:{class:''},scope:{rows:binding.classificationGroup.selectors.map(s=>({id:s.id,path:s.path,condition:s.condition??'include' as const}))}};
    content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.acb44865567c')}</h3><div className="flex flex-wrap gap-2">{(['STB','SBP','existing'] as const).map(value=><AppButton key={value} aria-pressed={buildingMode===value} className={choiceButton(buildingMode===value)} onClick={()=>{if(buildingMode===value)return;if(!confirmDiscard('更换站体方式会清除后续私有草稿，是否继续？'))return;setBuildingMode(value);setSlots({});setDrafts([]);setDrawings({});setAreaGroup(undefined);setParameterCache({});}}>{buildingMode===value?<Check size={17}/>:null}{value==='STB'?coreMessage('core.IntegratedRailCapture.b8aca7e5fedb'):value==='SBP'?coreMessage('core.IntegratedRailCapture.fb3325ee77b1'):coreMessage('core.IntegratedRailCapture.d58ee96c3150')}</AppButton>)}</div>{buildingMode==='existing'?<FeatureSearchInput config={config} profile={profile} records={records} world={world} value={buildingId} onChange={value=>{const next=String(value??'');if(next===buildingId)return;if(!confirmDiscard('更换既有站体将清除后续私有草稿，是否继续？'))return;setBuildingId(next);setSlots({});setDrafts([]);setDrawings({});setAreaGroup(undefined);setPlatformMode(undefined);setParameterCache({});}}/>:null}{nav(exit,()=>{if(!buildingMode||buildingMode==='existing'&&!building)throw Error(coreMessage('core.IntegratedRailCapture.c4e8c425c0a2'));if(buildingMode==='existing')setCommonName(String(building?.Name??''));go('actor');})}</>;
  }
  else if(page==='station-info')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.f36444ed8be2')}</h3><label className="block text-sm">{coreMessage('core.IntegratedRailCapture.a0b730da2dc6')}<input aria-label={coreMessage('core.IntegratedRailCapture.18fb5f9d8bdc')} className="w-full rounded border p-2" value={commonName} onChange={e=>{setCommonName(e.target.value);}}/></label>{buildingMode!=='existing'?form('building'):null}{nav(()=>go('actor'),()=>{if(!commonName.trim())throw Error(coreMessage('core.IntegratedRailCapture.1056bfa0b44e'));if(buildingMode!=='existing')validateInfo('building');go(buildingMode==='existing'?'area-choice':'draw-building');})}</>;
  else if(page==='area-choice')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.995ee26940f3')}</h3><p className="text-sm">{coreMessage('core.IntegratedRailCapture.a9c91f75fa1c')}</p>{[true,false].map(value=><AppButton key={String(value)} aria-pressed={areaGroup===value} className={choiceButton(areaGroup===value)} onClick={()=>{if(areaGroup!==undefined&&areaGroup!==value&&!confirmDiscard('更改此分支会清除STA/PFB及其后站台草稿，是否继续？'))return;if(areaGroup!==value){setDrafts(previous=>previous.filter(d=>d.key==='building'));setSlots(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>key==='building')));setParameterCache({});setDrawings(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>key==='building')));setPlatformMode(undefined);}setAreaGroup(value);}}>{areaGroup===value?<Check size={17}/>:null}{value?coreMessage('core.IntegratedRailCapture.4d2dd09419c0'):coreMessage('core.IntegratedRailCapture.fb23865131cb')}</AppButton>)}{nav(()=>go(buildingMode==='existing'?'station-info':'draw-building'),()=>{if(areaGroup===undefined)throw Error(coreMessage('core.IntegratedRailCapture.c34b024f8df3'));go(areaGroup?'area-info':'platform-choice');})}</>;
  else if(page==='area-info')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.3e29f3c414b2')}</h3>{form('area')}{nav(()=>go('area-choice'),()=>{validateInfo('area');rememberParameters(sourceSlots('area'));go('draw-area');},'进入绘制')}</>;
  else if(page==='foot-info')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.acc5c176eab5')}</h3>{form('foot',railParameterSlots as unknown as string[])}{nav(()=>go('draw-area'),()=>{validateInfo('foot');go('draw-foot');},'进入绘制')}</>;
  else if(page==='platform-choice')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.06237599031c')}</h3>{(['standard','manual'] as const).map(value=><AppButton key={value} aria-pressed={platformMode===value} className={choiceButton(platformMode===value)} onClick={()=>{if(platformMode&&platformMode!==value&&!confirmDiscard('切换模式会清除本次PLF草稿，STA/PFB保留，是否继续？'))return;if(platformMode!==value){setDrafts(previous=>previous.filter(d=>!d.key.startsWith('plf-')));setSlots(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>!key.startsWith('plf-'))));setPlatforms(value==='standard'?['plf-1','plf-2']:['plf-1']);setSequence(value==='standard'?2:1);setDrawings(previous=>Object.fromEntries(Object.entries(previous).filter(([key])=>!key.startsWith('plf-'))));}setPlatformMode(value);}}>{platformMode===value?<Check size={17}/>:null}{value==='standard'?coreMessage('core.IntegratedRailCapture.6986d6b37421'):coreMessage('core.IntegratedRailCapture.63520faa1d2f')}</AppButton>)}{platforms.map(key=><div key={key} className="flex items-center justify-between gap-2"><span>{key===platforms[0]&&platformMode==='standard'?coreMessage('core.IntegratedRailCapture.d781a21dc9f9'):platformMode==='standard'?coreMessage('core.IntegratedRailCapture.9ac105e5bfe3'):'站台 '+(platforms.indexOf(key)+1)}</span>{platformMode==='manual'?<AppButton className={captureButton} disabled={platforms.length<=1} onClick={()=>{if((slots[key]||drawings[key])&&!window.confirm(coreMessage('core.IntegratedRailCapture.5d9e29a8852c')))return;setPlatforms(platforms.filter(k=>k!==key));setDrafts(drafts.filter(d=>d.key!==key));setSlots(previous=>Object.fromEntries(Object.entries(previous).filter(([k])=>k!==key)));}}><Trash2 size={17}/>{coreMessage('core.IntegratedRailCapture.6135d4159e89')}</AppButton>:null}</div>)}{platformMode==='manual'?<AppButton className={captureButton} onClick={()=>{setSequence(sequence+1);setPlatforms([...platforms,'plf-'+(sequence+1)]);}}><Plus size={17}/>{coreMessage('core.IntegratedRailCapture.dfc64cad2739')}</AppButton>:null}{nav(()=>go(areaGroup?'draw-foot':'area-choice'),()=>{if(!platformMode)throw Error(coreMessage('core.IntegratedRailCapture.71fb9e61ff3c'));setActivePlatform(platforms[0]);go('platform-info');})}</>;
  else if(page==='platform-info')content=<><h3 className="text-sm font-semibold">{platformMode==='standard'?(platforms.indexOf(activePlatform)===0?coreMessage('core.IntegratedRailCapture.1cc22077b864'):coreMessage('core.IntegratedRailCapture.9043e17f4fbe')):'第'+(platforms.indexOf(activePlatform)+1)+'个'}{coreMessage('core.IntegratedRailCapture.1fa98f1fe6b7')}</h3>{form(activePlatform,['CAP_MANUAL_MODE',...(definition(activePlatform).steps.some(s=>s.controls?.some(c=>c.slot==='CAP_MANUAL_ID'))?['CAP_SUFFIX']:[])])}{nav(()=>{const index=platforms.indexOf(activePlatform);go(index>0?'draw-'+platforms[index-1]:'platform-choice');},()=>{validateInfo(activePlatform);rememberParameters(sourceSlots(activePlatform));go('draw-'+activePlatform);},'进入绘制')}</>;
  else if(page==='review')content=<><h3 className="text-sm font-semibold">{coreMessage('core.IntegratedRailCapture.993193753951')}</h3><ul className="space-y-2">{required.map(key=><li key={key} className="break-words rounded border p-2"><p>{drafts.find(d=>d.key===key)?.record.Name??key} · {drafts.find(d=>d.key===key)?.record.ID??'未完成'}</p><p className="text-xs opacity-70">{drafts.find(d=>d.key===key)?.path.class}/{drafts.find(d=>d.key===key)?.path.kind} · {drafts.find(d=>d.key===key)?.geometry.type}{drafts.some(d=>d.key===key)?coreMessage('core.IntegratedRailCapture.f28461bb49c8'):coreMessage('core.IntegratedRailCapture.6707de42c29d')}{drafts.find(d=>d.key===key)?.record.direction!==undefined?' · 方向 '+String(drafts.find(d=>d.key===key)?.record.direction):''}</p><div className="mt-2 flex flex-wrap gap-2"><AppButton className={captureButton} onClick={()=>beginReviewEdit(key,'info')}><ArrowLeft size={17}/>{coreMessage('core.IntegratedRailCapture.a6032fe19b5f')}</AppButton><AppButton className={captureButton} onClick={()=>beginReviewEdit(key,'geometry')}><ArrowLeft size={17}/>{coreMessage('core.IntegratedRailCapture.e1975805caee')}</AppButton></div></li>)}</ul>{station&&buildingMode==='existing'?<p>{coreMessage('core.IntegratedRailCapture.b1cb2c2e35e3')}{building?.Name}（{buildingId}{coreMessage('core.IntegratedRailCapture.b188fc6c60e1')}</p>:null}<div className="flex flex-wrap gap-2"><AppButton className="bg-blue-600 px-3 py-2 text-white hover:bg-blue-700" disabled={submitting.current} onClick={()=>safely(publish)}><Check size={17}/>{coreMessage('core.IntegratedRailCapture.2ea6ef4a9478')}</AppButton></div></>;
  return <section aria-label={station?coreMessage('core.IntegratedRailCapture.89143ae01ae8'):coreMessage('core.IntegratedRailCapture.4a6e02251463')} className="config-editor space-y-4 p-3"><RequiredFieldsHint/>{error?<p role="alert" className="whitespace-pre-wrap break-words text-red-600">{error}</p>:null}{content}<div className="flex justify-end border-t pt-3"><AppButton className={captureButton} onClick={exit}><X size={17}/>{coreMessage('core.IntegratedRailCapture.498e1d59b4d7')}</AppButton></div></section>;
}
function setPath(record:Record<string,unknown>,path:string,value:unknown){const keys=path.split('.');if(keys.some(key=>!key||['__proto__','constructor','prototype'].includes(key)))throw Error(coreMessage('core.IntegratedRailCapture.397d219c1450'));let node=record;for(const key of keys.slice(0,-1)){if(['__proto__','constructor','prototype'].includes(key))throw Error(coreMessage('core.IntegratedRailCapture.397d219c1450'));if(!node[key]||typeof node[key]!=='object')node[key]={};node=node[key] as Record<string,unknown>;}node[keys[keys.length-1]]=value;}
