import {coreMessage} from '../../../i18n/web';
import {TurnoutCaptureHost} from './TurnoutCaptureHost';
import {matchesClassificationRange} from '@/configStudio/classificationScope';
import {IntegratedRailWorkflowV2} from './IntegratedRailWorkflowV2';
import {IntegratedRailCapture} from './IntegratedRailCapture';
import {railwayModel} from '@/core/project/railwayModel';
import {prefillUser} from '@/store/userPrefill';
import {externalRoleLabel} from '@/configStudio/workflowOutputLabel';
import {availableQuickWorkflows} from '@/configStudio/WorkflowAvailabilityEditor';
import {DatasetInput} from '@/configStudio/DatasetInput';
import {NativeDrawingPreviews} from './nativeDrawingPreviews';
import {externalRolePaths} from '@/configStudio/externalBindings';
import {externalComponentRoles,EXTERNAL_ROLES} from '@/configStudio/externalCapabilities';
import {workflowCategoryOptions} from '@/configStudio/workflowCategoryOptions';
import type {ClassificationPath} from '@/configStudio/types';
import type {RailCaptureRole} from '@/configStudio/externalCapturePaths';
import { NativeDrawingSession } from './nativeDrawingSession';
import {bindExternalCaptureBridge} from './externalCaptureBridge';
import {assertStructureTargets} from '@/configStudio/structureCommit';
import {isQuickMappingWorkflow} from '@/configStudio/workflowEditing';
import { drawingKey, enabledDrawing, type WorkflowDrawingTarget } from '@/configStudio/workflowDrawing';
import {flattenMultipartCoordinates, firstMultipartCoordinate} from '#cairn/foundation';
import {multipartGeometryFromSinglePath} from '#cairn/data';
import { migrateWorkflowDrawings } from '@/configStudio/workflowDrawingMigration';
import { useCallback, useEffect, useRef, useState } from 'react';
import { V3WorkflowRunner, normalizeV3WorldId, type V3WorkflowRunResult,type WorkflowContinuation } from '@/configStudio/V3WorkflowRunner';
import type { ConfigPackageV3, MountedFeatureRecord, WorkflowDefinition, WorkflowStep } from '@/configStudio/types';
import WorkflowHost, { type WorkflowBridge, type WorkflowKey, type WorkflowRegistry } from './WorkflowHost';

export function NativeWorkflowHost({ config, continuation, workflow, bridge, getRecords, registry, onCommit, onExit, readOnly=false }: {
  config: ConfigPackageV3; workflow: WorkflowDefinition; bridge: WorkflowBridge; registry: WorkflowRegistry;
  getRecords: () => MountedFeatureRecord[];
  onCommit: (config: ConfigPackageV3, workflow: WorkflowDefinition, outputs: V3WorkflowRunResult) => void;
  onExit: () => void;readOnly?:boolean;continuation?:WorkflowContinuation;
}) {
  // A running workflow cannot change underneath an author saving a new package.
  const [snapshot] = useState(() => ({ config: structuredClone(config), workflow: migrateWorkflowDrawings(workflow), world: normalizeV3WorldId(bridge.getCurrentWorldId(), config) }));
  const [initialActor]=useState(()=>prefillUser('',bridge.getEditorId()));
  const actorRef=useRef(initialActor);
  useEffect(()=>{bridge.setEditorId(initialActor);},[initialActor]);
  const [roleSelection]=useState<{paths:Map<string,ClassificationPath>;datasets:Map<string,string|undefined>;active?:RailCaptureRole}>(()=>({paths:new Map(),datasets:new Map()}));
  const worldMismatch = normalizeV3WorldId(bridge.getCurrentWorldId(), snapshot.config) !== snapshot.world;
  const bridgeRef = useRef(bridge); bridgeRef.current = bridge;
  const [session] = useState(()=>{
    const instance=new NativeDrawingSession(()=>bridgeRef.current,snapshot.workflow);
    if(continuation)for(const step of snapshot.workflow.steps){
      if(step.kind!=='geometry'||!step.geometry?.[0])continue;
      const key=drawingKey(step),raw=continuation.initial.captures[key];
      if(!raw)continue;
      const geometry=raw.geometry??multipartGeometryFromSinglePath(step.geometry[0],raw.coordinates);
      const coordinates=geometry.type==='Point'?geometry.parts:geometry.type==='LineString'?geometry.parts[0]:geometry.parts[0][0];
      const multipart=geometry.parts.length>1||geometry.type==='Polygon'&&geometry.parts.some(part=>part.length>1);
      instance.drafts.set(key,structuredClone({geometry,coordinates,point:raw.point,redo:[],
        representatives:raw.point?[[0,raw.point]]:[],
        editor:{multipart,part:0,innerSpace:geometry.type==='Polygon'&&multipart,editingHole:false,hole:0,panelOpen:multipart,showingPartNumbers:false}}));
    }
    return instance;
  });
  const [previews]=useState(()=>new NativeDrawingPreviews(()=>bridgeRef.current));
  const syncPreviews=()=>previews.setContext(session.active,worldMismatch||session.paused,new Set([...session.drafts.keys(),...(session.active?[session.active]:[])]));
  const [drawingRevision,setDrawingRevision]=useState(0);
  useEffect(()=>bridge.subscribeDrawingChanges?.(()=>setDrawingRevision(value=>value+1)),[bridge.subscribeDrawingChanges]);
  useEffect(()=>{session.setWorldMismatch(worldMismatch);syncPreviews();},[session,previews,worldMismatch]);
  useEffect(()=>()=>{session.stop();previews.clearAll();},[session,previews]);
  const exit=()=>{if(readOnly)return;session.stop();previews.clearAll();onExit();};
  const records = getRecords();
  const switchStep=useCallback((step:WorkflowStep|undefined,targets:Record<string,WorkflowDrawingTarget>)=>{try{session.setTargets(targets);session.switchPage(step);}finally{syncPreviews();}},[session,previews,worldMismatch]);
  const previewSlots = useCallback((slots: Record<string, unknown>) => {
    for(const step of snapshot.workflow.steps.filter(step=>step.kind==='geometry'))if(!enabledDrawing(step,snapshot.workflow,slots)){const key=drawingKey(step);session.invalidate(key);previews.clear(key);}
    const actor = String(slots.actor ?? '');
    if (bridgeRef.current.getEditorId() !== actor) bridgeRef.current.setEditorId(actor);
  }, []);
  if(!isQuickMappingWorkflow(snapshot.workflow)||!availableQuickWorkflows(snapshot.config,snapshot.world).some(item=>item.id===snapshot.workflow.id))return <p role="alert">{coreMessage('core.NativeWorkflowHost.d99294281cb8')}</p>;
  if (snapshot.workflow.mode === 'external') {
    const key = { railwayWorkflow: 'railway', stationWorkflow: 'station', tradePointWorkflow: 'trp_point' }[snapshot.workflow.external?.componentKey ?? ''] as WorkflowKey | undefined;
    let captureBridge:WorkflowBridge;
    try{captureBridge=bindExternalCaptureBridge({...bridge,getEditorId:()=>actorRef.current,setEditorId:value=>{actorRef.current=value;bridge.setEditorId(value);}},snapshot.config,snapshot.workflow,roleSelection);}catch(error){return <p role="alert">{coreMessage('core.NativeWorkflowHost.caccc80f0efd')}{error instanceof Error?error.message:String(error)}<button type="button" onClick={exit} disabled={readOnly}>{coreMessage('core.NativeWorkflowHost.17c365959570')}</button></p>;}
    if(railwayModel(snapshot.config)&&['railwayWorkflow','stationWorkflow'].includes(snapshot.workflow.external?.componentKey??'')){
      const Capture=snapshot.config.contractRevision>=27&&snapshot.workflow.external?.roleBindings?.some(b=>b.captureWorkflowId)?IntegratedRailCapture:IntegratedRailWorkflowV2;
      return <div>{worldMismatch?<p role="alert">{coreMessage('core.NativeWorkflowHost.0a7b62bed782')}{snapshot.world}{coreMessage('core.NativeWorkflowHost.68dc65c17777')}</p>:null}<fieldset disabled={worldMismatch||readOnly}><Capture config={snapshot.config} workflow={snapshot.workflow} bridge={captureBridge} onExit={exit}/></fieldset></div>;
    }
    return key ? <div>{worldMismatch ? <p role="alert">{coreMessage('core.NativeWorkflowHost.0a7b62bed782')}{snapshot.world}{coreMessage('core.NativeWorkflowHost.1f35e64d0582')}<button type="button" onClick={exit} disabled={readOnly}>{coreMessage('core.NativeWorkflowHost.17c365959570')}</button></p> : null}<fieldset disabled={worldMismatch||readOnly}>{externalComponentRoles(snapshot.config,snapshot.workflow.external?.componentKey??'').filter(role=>role!=='tradePoint').map(role=>{const paths=externalRolePaths(snapshot.config,snapshot.workflow,role);if(paths.length<2)return null;return <label className="mb-2 block text-xs" key={role}>{externalRoleLabel(snapshot.workflow.external?.roleBindings?.find(binding=>binding.role===role),EXTERNAL_ROLES[role].label,snapshot.config.application?.preferences.language)}{coreMessage('core.NativeWorkflowHost.9f80a570c78b')}<select aria-label={externalRoleLabel(snapshot.workflow.external?.roleBindings?.find(binding=>binding.role===role),EXTERNAL_ROLES[role].label,snapshot.config.application?.preferences.language)+'目标分类'} className="mt-1 w-full rounded border px-2 py-1" value={roleSelection.paths.has(role)?JSON.stringify(roleSelection.paths.get(role)):''} onChange={event=>{if(event.target.value)roleSelection.paths.set(role,JSON.parse(event.target.value));else roleSelection.paths.delete(role);captureBridge.setCaptureRole?.(roleSelection.active);setDrawingRevision(value=>value+1);}}><option value="">{coreMessage('core.NativeWorkflowHost.9d0aaadb7ae5')}</option>{workflowCategoryOptions(snapshot.config,paths).map(option=><option key={option.key} value={JSON.stringify(option.path)}>{option.label}</option>)}</select></label>;})}{snapshot.config.contractRevision>=21?externalComponentRoles(snapshot.config,snapshot.workflow.external?.componentKey??'').filter(role=>role!=='tradePoint').map(role=>{const paths=externalRolePaths(snapshot.config,snapshot.workflow,role),path=roleSelection.paths.get(role)??(paths.length===1?paths[0]:undefined);return <label key={'dataset-'+role} className="mb-2 block text-xs">{externalRoleLabel(snapshot.workflow.external?.roleBindings?.find(binding=>binding.role===role),EXTERNAL_ROLES[role].label,snapshot.config.application?.preferences.language)}{coreMessage('core.NativeWorkflowHost.88977c61a9fb')}<DatasetInput config={snapshot.config} world={snapshot.world} path={path} value={roleSelection.datasets.get(role)} onChange={value=>{roleSelection.datasets.set(role,value);setDrawingRevision(n=>n+1);}}/></label>;}):null}<WorkflowHost workflowKey={key} bridge={captureBridge} registry={registry} onExit={exit} /></fieldset></div> : <p role="alert">{coreMessage('core.NativeWorkflowHost.9c9bc273da93')}</p>;
  }
  if(railwayModel(snapshot.config)&&snapshot.workflow.outputs.length===1&&matchesClassificationRange(snapshot.config.application!.preferences.railwayRoles!.selectors.turnouts??[],snapshot.workflow.outputs[0].classification??snapshot.workflow.outputs[0].classificationGroup?.selectors[0]?.path??{class:''}))return <fieldset disabled={worldMismatch||readOnly}><TurnoutCaptureHost config={snapshot.config} workflow={snapshot.workflow} bridge={bridge} records={records} onSubmit={outputs=>onCommit(snapshot.config,snapshot.workflow,outputs)} onExit={exit}/></fieldset>;
  return <div>{worldMismatch ? <p role="alert" className="mb-2 rounded border border-amber-300 bg-amber-50 p-2 text-sm">{coreMessage('core.NativeWorkflowHost.689959f8f7a0')}{snapshot.world}{coreMessage('core.NativeWorkflowHost.26870f5ca489')}</p> : null}<button type="button" className="mb-2 rounded border px-2 py-1 text-xs" onClick={exit} disabled={readOnly}>{coreMessage('core.NativeWorkflowHost.17c365959570')}</button><fieldset disabled={worldMismatch||readOnly}><V3WorkflowRunner continuation={continuation&&{...continuation,checkpoint:async input=>{
      if(readOnly||worldMismatch||bridgeRef.current.prepareDrawingTransition?.()===false)throw Error('请完成当前操作再保存。');
      await continuation.checkpoint(input);exit();
    }}} config={snapshot.config} workflow={snapshot.workflow} records={records} worldId={snapshot.world} initialActor={initialActor} activeDrawingKey={session.active} drawingRevision={drawingRevision} drawingPaused={session.paused}
    onInvalidateGeometry={id=>previews.clear(id)}
    onPreviewGeometry={(id,geometry)=>{syncPreviews();previews.update(id,geometry);}}
    onStepChange={switchStep} onPreviewSlotsChange={previewSlots}
    onRequestGeometry={(outputId, geometry) => {
      if(readOnly)throw Error(coreMessage('core.NativeWorkflowHost.37bb28a32924'));session.activate(outputId,geometry);syncPreviews();
    }}
    onCaptureGeometry={(outputId, geometry) => {
      if(normalizeV3WorldId(bridgeRef.current.getCurrentWorldId(), snapshot.config)!==snapshot.world)throw new Error(coreMessage('core.NativeWorkflowHost.a199bb57233b'));
      const draft=session.capture(outputId);
      if(draft.geometry.type!==geometry)throw new Error(coreMessage('core.NativeWorkflowHost.4c5a9a223031'));
      const point=draft.point??firstMultipartCoordinate(draft.geometry)??undefined;
      return {geometry:draft.geometry,coordinates:flattenMultipartCoordinates(draft.geometry),point};
    }}
    onSubmit={async (outputs,input) => {
      if(normalizeV3WorldId(bridgeRef.current.getCurrentWorldId(), snapshot.config)!==snapshot.world)throw Error(coreMessage('core.NativeWorkflowHost.807d9f301386'));
      if(bridgeRef.current.prepareDrawingTransition?.()===false)throw Error(coreMessage('core.NativeWorkflowHost.ef2830c47878'));
      assertStructureTargets(snapshot.config,outputs.map(output=>output.record),getRecords());
      if(readOnly)throw Error(coreMessage('core.NativeWorkflowHost.37bb28a32924'));
      if(continuation&&input)await continuation.finish(input);
      else onCommit(snapshot.config,snapshot.workflow,outputs);
      exit();
    }}
  /></fieldset></div>;
}
