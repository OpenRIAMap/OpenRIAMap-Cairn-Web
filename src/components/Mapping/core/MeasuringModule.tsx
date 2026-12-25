import {webMessage} from '../../../i18n/web';
import {rawRuntimeDataset} from '@/configRuntime/runtimeDataView';
import {deleteDraftIdentity,deleteIdentityKey} from './relayDeleteIdentity';
import {fixedDrawingColor,workflowOutputColor} from './drawingColor';
import {projectedFeatureCenter} from '@/core/geometry/featureFocus';
import {railModelRecordIssues} from '@/configStudio/railModelValidation';
import {c26RelationIssues} from '@/configStudio/c26Validation';
import {IdBatchPanel} from '../Editor/IdBatchPanel';
import {assertIdBatchCurrent,type IdBatchPlan} from '@/configStudio/idBatchTransaction';
import type {MountedFeatureRecord} from '@/configStudio/types';
import { relayPackageFilename } from './relayPackageFilename';
import {FeatureEditActions} from '../Editor/FeatureEditActions';
import {prefillUser,rememberSessionUser,subscribeUserPrefill} from '@/store/userPrefill';
import {availableQuickWorkflows} from '@/configStudio/WorkflowAvailabilityEditor';
import CompleteArrayEditor from '../tools/CompleteArrayEditor';
import {resolveCreateForm,projectCreateDraft,transferCreateDraft,type CreateForm} from './fullCreateForms';
import {convertEditingGeometry,validateEditingGeometry,replaceDraftGeometry,parseCompleteArray,completeArrayText} from './editingGeometry';
import {layerClassificationCaption} from './layerPresentation';
import {diagnoseEditorClassification} from './editorClassificationDiagnostics';
import {effectiveMappingRecords,assertExportStructureTargets} from '../Workflow/effectiveMappingRecords';
import {prepareSpecializedCapture} from '@/configStudio/nativeRecordSubmission';
import {categoryAllowsParts,recordCategory} from '@/configStudio/multipartPolicy';
import {ExternalFeatureEditHost} from '../Workflow/ExternalFeatureEditHost';
import {createTrpExternalEditSession,prepareTrpExternalEdit,type TrpExternalEditSession} from '@/configStudio/trpExternalEditing';
import {prepareDownstreamNativeImport} from '../Workflow/downstreamNativeImport';
import {NativeWorkflowEditPanel} from '../Workflow/NativeWorkflowEditPanel';
import {compileWorkflowEditPlan,reverseWorkflowEditEndpoints,hydrateWorkflowEdit,findEditingWorkflow,isQuickMappingWorkflow,type WorkflowEditPlan,type WorkflowEditDraft} from '@/configStudio/workflowEditing';
import {prepareNativeWorkflowEdit} from '@/configStudio/workflowEditCommit';
import {normalizeV3WorldId} from '@/configStudio/V3WorkflowRunner';
import {useRuleDataStore} from '@/store/ruleDataStore';
import { NativeWorkflowHost } from '../Workflow/NativeWorkflowHost';
import { prepareNativeWorkflowCommit } from '@/configStudio/nativeWorkflowCommit';
import { validateConfigPackage,resolveGeometryProfile } from '@/configStudio/runtime';
import type { ClassificationPath,ConfigPackageV3, WorkflowDefinition } from '@/configStudio/types';
import type { V3WorkflowRunResult } from '@/configStudio/V3WorkflowRunner';
import { forwardRef, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ChangeEvent, type RefObject, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';


import {layerToJsonText,type FeatureKey,type DrawMode} from '@/components/Common/featurePrimitives';
import {validateBusinessJsonRecords} from '@/configStudio/businessJsonValidation';
import {mergeEditorDraftIntoFeatureInfo,type WorkflowEditorDraftValues,type WorkflowEditorUnparsedEntry} from '@/components/Common/workflowEditorParser';
import type {ProjectedRegistryScene} from '@/components/Common/formProjection';
import {CategoryPathPicker} from '@/configStudio/CategoryPathPicker';
import {classificationPathKey,workflowPathLabel,resolveEffectiveFields} from '@/configStudio/runtime';
import {fullEditorWorkflow,initializeFullEditor,prepareFullEditorCreate} from '@/configStudio/fullEditor';
import {specializedFormView} from '../Workflow/specialized/registration';
import {externalRolePaths} from '@/configStudio/externalBindings';
import {externalComponentRoles} from '@/configStudio/externalCapabilities';
import type {ExternalRole} from '@/configStudio/types';
import {prepareNativeRecordCreate} from '@/configStudio/nativeRecordSubmission';
import {prepareMergeDraft,type DraftBundle} from '../Special/NativeMergeForm';

import WorkflowStyleEditPanel from '@/components/Mapping/Editor/WorkflowStyleEditPanel';


import type { DynmapProjection } from '@/lib/DynmapProjection';
import { DraggablePanel } from '@/components/DraggablePanel/DraggablePanel';
import { WorkspaceSidebarContext } from '@/components/DraggablePanel/WorkspaceSidebarContext';
import { useDesktopWindowStackLayer } from '@/components/DraggablePanel/desktopWindowStack';
import BlockingFullscreenModal from '@/components/Common/BlockingFullscreenModal';
import { EyeOff, MousePointerClick, Pencil, Upload, Trash2, X, LocateFixed } from 'lucide-react';
import ToolIconButton from '@/components/Toolbar/ToolIconButton';

import { buildZipStore } from '@/lib/zipStore';
import { stringifyFeatureJson, stringifyFeatureJsonArray } from '@/components/Common/featureJsonSerializer';
import {
  countActiveRelayPictures,
  createEmptyRelayPackageDraft,
  relayDraftShowsMeta,
  relayDraftStatusLabel,
  type RelayPackageDraft,
  type RelayPackageDraftStatus,
} from '@/components/Mapping/core/relayPackageDraft';
import { buildRelayPackageZip, resolveRelayPackageWorldId } from '@/components/Mapping/core/relayPackageSerializer';
import { materializeRiaReviewPackageForWorkspace } from '@/components/Mapping/core/relayPackageParser';
import type { MinimalFeatureEditPackage } from '@/components/Mapping/core/minimalFeatureEditPackage';
import RelayPackageExportPanel from '@/components/Mapping/panels/RelayPackageExportPanel';
import DeleteFeatureSelectionPanel, { type DeletePanelItem } from '@/components/Mapping/panels/DeleteFeatureSelectionPanel';
import DeleteFeaturePickPanel from '@/components/Mapping/panels/DeleteFeaturePickPanel';
import FeaturePictureBindingPanel from '@/components/Mapping/panels/FeaturePictureBindingPanel';
import { pickIdFieldValue, type FeatureRecord } from '@/components/Rules/rendering/renderPrimitives';
import {
  geometryTypeFromFeatureType,
  multipartGeometryFromSinglePath,
  firstMultipartCoordinate,
  flattenMultipartCoordinates,
  readMultipartGeometry,
  validateMultipartHoleDraft,
  validateMultipartGeometry,
  type MultipartGeometry,
  type MultipartGeometryKind,
} from '@/core/geometry/multipartGeometry';
import { removeMultipartInnerSpaceAt, removeMultipartPartAt } from '@/core/geometry/multipartEditorState';
import { makeLabelDivIcon } from '@/components/Rules/rendering/labelStyles';
import { rebuildRoadGraphCacheForWorld } from '@/components/Navigation/Navigation_Road';
import { rebuildRailNewIndexCacheForWorld } from '@/components/Navigation/railNewIndex';
import { rebuildRailNewNavigationCacheForWorld } from '@/components/Navigation/Navigation_RailNewIntegrated';
import { rebuildTeleportNewCacheForWorld } from '@/components/Navigation/Navigation_TeleportNewIntegrated';
import {
  clearTemporaryRuleSession,
  readTemporaryRuleDeleteIds,
  readTemporaryRuleOverrideIds,
  readTemporaryRuleSources,
  writeTemporaryRuleDeleteIds,
  writeTemporaryRuleOverrideIds,
  writeTemporaryRuleSources,
} from '@/components/Rules/data/temporaryRuleSession';

import ControlPointsT, { type ControlPointsTHandle } from '@/components/Mapping/tools/ControlPointsT';


import AssistLineTools, {
  type AssistLineToolsHandle,
} from '@/components/Mapping/tools/AssistLineTools';

import GridSnapModeSwitch, {
  formatGridNumber,
  snapWorldPointByMode,
} from '@/components/Mapping/tools/GridSnapModeSwitch';

import ManualPointInput from '@/components/Mapping/tools/ManualPointInput';
import PointInsertionTool from '@/components/Mapping/tools/PointInsertionTool';
import ShapeInputT, { type ShapeInputHandle } from '@/components/Mapping/tools/ShapeInputT';
import { PointSequence, equalPoints, type SequenceSnapshot } from '@/components/Mapping/tools/pointSequence';

import CurveInputT, { type CurveInputTHandle } from '@/components/Mapping/tools/CurveInputT';

import MergePointPlatformStation, {
  type MergePointPlatformStationDraft,
} from '@/components/Mapping/Special/MergePointPlatformStation';

import MergePolygonOutlineBuilding, {
  type MergePolygonOutlineBuildingDraft,
} from '@/components/Mapping/Special/MergePolygonOutlineBuilding';

import RailwayDirectionReverseButton from '@/components/Mapping/Special/RailwayDirectionReverseButton';

import WorkflowHost, {
  type WorkflowBridge,
  type WorkflowDrawingDraft,
  type WorkflowCommitArgs,
  type WorkflowBatchArgs,
  type WorkflowBatchResult,
  type WorkflowKey,
  type WorkflowPreviewKind,
  type WorkflowPreviewStyle,
  type WorkflowRegistry,
  type WorldPoint,
} from '@/components/Mapping/Workflow/WorkflowHost';
import RailwayWorkflow from '@/components/Mapping/Workflow/RailwayWorkflow';
import StationWorkflow from '@/components/Mapping/Workflow/StationWorkflow';
import TradePointWorkflow from '@/components/Mapping/Workflow/TradePointWorkflow';
import AppButton from '@/components/ui/AppButton';
import AppCard from '@/components/ui/AppCard';
import type { ReviewInboxItem } from '@/components/Review/reviewStatusTypes';
import type { ReviewPackageSession } from '@/components/Review/reviewPackageSession';
import type { ReviewPackageUploadPort } from '@/components/Review/contracts';

import {
  checkTempMountIdConflictsDetailed,
  type TempLayerIdCandidate,
} from '@/components/Rules/data/globalIdIndex';



/**
 * 关键：把 MapContainer 里的引用对象（ref）当 props 传进来
 * 这属于 React 组件间通过 props 传值的常规做法。:contentReference[oaicite:1]{index=1}
 */
export type MeasuringModuleProps = {
  configRuntime?: ConfigPackageV3;
  /** Lab allows local package export while suppressing remote upload. */
  disablePackageUpload?: boolean;
  mapReady: boolean;
  leafletMapRef: React.MutableRefObject<L.Map | null>;
  projectionRef: React.MutableRefObject<DynmapProjection | null>;

  // 当前世界（来自 MapContainer 的 currentWorld），用于自动写入 featureInfo.World
  currentWorldId: string;

  // 新增：外部强制关闭信号（MapContainer 递增）
  closeSignal?: number;

  /**
   * 外部请求打开入口下拉（用于分包首次加载后自动继续原操作）
   */
  openSignal?: number;

  // 新增：当本模块打开时通知 MapContainer 关闭别的面板
  onBecameActive?: () => void;

  // 可选：将启动按钮插入到外部工具栏
  launcherSlot?: (launcher: React.ReactNode) => React.ReactNode;

  /** The Map host owns cross-workspace admission before a mapping menu opens. */
  onRequestOpen?: () => void;

  /**
   * The fixed desktop mapping button is the public launcher after the old
   * standalone launcher was intentionally hidden. Its element still anchors
   * the mapping menu portal.
   */
  launcherAnchorRef?: RefObject<HTMLElement | null>;

  /** ReviewEditor supplies this constant only at mount time. */
  reviewWorkspace?: true;
  reviewLoadRequest?: {requestId:string;item:ReviewInboxItem};
  onReviewLoadResult?: (requestId:string,error?:string)=>void;
  // ReviewWorkspace passes an immutable package session into its own mounted
  // editor instance. MappingWorkspace never supplies these Review bindings.
  reviewSession?: ReviewPackageSession | null;
  onReviewDirtyChange?: (dirty: boolean) => void;
  /** Host-owned transport for an immutable ZIP revision built from this workspace. */
  onReviewSave?: (artifact: ReviewWorkspaceSaveArtifact) => Promise<unknown>;
  /** The host clears only the active workspace; the review sequence stays open. */
  onReviewExitRequested?: () => void;
  /** App-provided transport binding for a prepared standard package. */
  onReviewPackageUpload?: ReviewPackageUploadPort['uploadPackage'];
};

export type ReviewWorkspaceSaveArtifact = {
  packageName: string;
  blob: Blob;
  summary: string;
};




export type MeasuringModuleHandle = {
  /** Read-only integration surface, preserving complete native records. */
  getCommittedFeatures: () => Record<string, unknown>[];
  /**
   * 在切换世界等场景下使用：若用户取消确认，则返回 false 并阻止上层继续执行。
   * 内部会负责：先关闭“临时挂载”，再清除测绘图层并退出测绘。
   */
  requestCloseAndClear: (actionLabel?: string) => Promise<boolean>;
  /** Toggle only the fixed-entry launcher; it never resets mapping state. */
  toggleLauncherMenu: () => void;
  /**
   * Replacing an already loaded audit package never exits the audit sequence.
   * It only confirms whether the current package may be replaced; the next
   * package injection owns the actual layer reset.
   */
  confirmReviewPackageReplacement: (actionLabel?: string) => Promise<boolean>;
};

const MappingEditorCore = forwardRef<MeasuringModuleHandle, MeasuringModuleProps>((props, ref) => {
  const {
    configRuntime,
    disablePackageUpload = false,
    mapReady,
    leafletMapRef,
    projectionRef,
    currentWorldId,
    closeSignal,
    openSignal,
    onBecameActive,
    launcherSlot,
    onRequestOpen,
    launcherAnchorRef,
    reviewWorkspace,
    reviewLoadRequest,
    onReviewLoadResult,
    reviewSession = null,
    onReviewDirtyChange,
    onReviewSave,
    onReviewExitRequested,
    onReviewPackageUpload,
  } = props;
  // A core instance is created by either MappingWorkspace or ReviewEditor and
  // is keyed/remounted by the host on every boundary transition. This is a
  // construction-time capability, never a mutable runtime mode switch.
  const isReviewWorkspace = reviewWorkspace === true;
  const reviewPackageLabel = reviewSession?.packageId ?? '';
  const [reviewStatusDraft, setReviewStatusDraft] = useState<'pending' | 'approved' | 'rejected' | 'archived'>('pending');

  useEffect(() => {
    if (!isReviewWorkspace) return;
    setReviewStatusDraft('pending');
    const receive = (event: Event) => {
      const detail = (event as CustomEvent<{ submissionId?: string; state?: 'pending' | 'approved' | 'rejected' | 'archived' }>).detail;
      const submissionId = reviewSession?.submissionContext?.submissionId ?? reviewPackageLabel;
      if (!submissionId || detail?.submissionId !== submissionId || !detail.state) return;
      setReviewStatusDraft(detail.state);
    };
    window.addEventListener('cairn-review-status-draft-applied', receive);
    return () => window.removeEventListener('cairn-review-status-draft-applied', receive);
  }, [isReviewWorkspace, reviewPackageLabel, reviewSession?.submissionContext?.submissionId]);

  // Mapping previews are strictly process-local. A workspace remount (which
  // also occurs when switching to review) must not resurrect any old layer,
  // delete marker or image binding from browser storage.
  useEffect(() => () => {
    clearTemporaryRuleSession();
    window.dispatchEvent(new CustomEvent('ria-temp-rule-sources-changed'));
    window.dispatchEvent(new CustomEvent('ria-temp-rule-overrides-changed'));
    window.dispatchEvent(new CustomEvent('ria-temp-rule-deletes-changed'));
  }, []);


// ---------- 测绘 & 图层管理状态 ------------
// ---------- 测绘 & 图层管理状态 ------------
const [measuringActive, setMeasuringActive] = useState(false); // 是否开启测绘控制UI
const drawingEpochRef=useRef(0);
const renderedDrawingEpoch=drawingEpochRef.current;
const fullFrozenRef=useRef(false),completeArrayOpenRef=useRef(false),internalWriteRef=useRef(false),worldReadOnlyRef=useRef(false);
const writeBlocked=()=>!internalWriteRef.current&&(fullFrozenRef.current||completeArrayOpenRef.current||worldReadOnlyRef.current);
const toolWriteBlocked=()=>writeBlocked()||(!internalWriteRef.current&&renderedDrawingEpoch!==drawingEpochRef.current);
const writeInternally=<T,>(action:()=>T):T=>{const previous=internalWriteRef.current;internalWriteRef.current=true;try{return action();}finally{internalWriteRef.current=previous;}};
const [completeArray,setCompleteArray]=useState<{geometry:MultipartGeometry;id:number;world:string;allowParts:boolean}|null>(null);
const completeArrayEpoch=useRef(0);
const completeHistory=useRef<{undo:Array<{before:WorkflowDrawingDraft;after:WorkflowDrawingDraft;sequenceBefore?:SequenceSnapshot;sequenceAfter?:SequenceSnapshot}>;redo:Array<{before:WorkflowDrawingDraft;after:WorkflowDrawingDraft;sequenceBefore?:SequenceSnapshot;sequenceAfter?:SequenceSnapshot}>}>({undo:[],redo:[]});
const [historyRevision,setHistoryRevision]=useState(0);
const [drawMode, setDrawMode] = useState<'none'|'point'|'polyline'|'polygon'>('none');
const drawModeRef = useRef<'none'|'point'|'polyline'|'polygon'>('none');
useEffect(() => { drawModeRef.current = drawMode; }, [drawMode]);

const [drawColor, setDrawColor] = useState('#ff0000');         // 当前颜色
const drawColorRef = useRef('#ff0000');
const [drawingColorHint,setDrawingColorHint]=useState<string>();
const drawingColorHintRef=useRef<string>();drawingColorHintRef.current=drawingColorHint;
const drawColorRevision=useRef(0);
const chooseDrawColor=(value:string)=>{drawColorRevision.current++;setDrawingColorHint(undefined);setDrawColor(value);};
useEffect(() => { drawColorRef.current = drawColor; }, [drawColor]);

const [drawing, setDrawing] = useState(false);                  // 是否正在绘制中

// 测绘交互抑制：开关开启时，仅在实际绘图添点状态下抑制规则要素普通点击。
const [featureInteractionSuppressionEnabled, setFeatureInteractionSuppressionEnabled] = useState(true);
// 工具栏显示抑制：开关开启时，未进入绘图添点状态则仅隐藏辅助工具区，不清空工具状态。
const [toolPanelDisplaySuppressionEnabled, setToolPanelDisplaySuppressionEnabled] = useState(true);

const mapDraftInputActive = measuringActive && drawing && drawMode !== 'none';
// Leaflet's listener is stable by design.  This render-synchronous reference
// is its write permit: an inactive workflow/panel can never reuse a stale
// drawing closure to create a point.
const mapDraftInputActiveRef = useRef(false);
mapDraftInputActiveRef.current = mapDraftInputActive;
const featureInteractionSuppressed = featureInteractionSuppressionEnabled && mapDraftInputActive;
const shouldShowDrawingToolPanel = !toolPanelDisplaySuppressionEnabled || mapDraftInputActive;

// 测绘入口模式：完整 / 快捷（工作流）
const [measuringVariant, setMeasuringVariant] = useState<'full'|'workflow'>('full');

// 工作流选择与运行态（快捷模式使用）
const [workflowKey, setWorkflowKey] = useState<WorkflowKey>('railway');
const [workflowRunning, setWorkflowRunning] = useState(false);
const [nativeWorkflowSnapshot, setNativeWorkflowSnapshot] = useState<{config: ConfigPackageV3; workflow: WorkflowDefinition} | null>(null);
const [nativeHostElement] = useState(() => document.createElement('div'));
useEffect(() => { if (configRuntime && !workflowRunning && !availableQuickWorkflows(configRuntime,currentWorldId).some(workflow => workflow.id === workflowKey)) setWorkflowKey((availableQuickWorkflows(configRuntime,currentWorldId)[0]?.id ?? '') as WorkflowKey); }, [configRuntime, workflowRunning, workflowKey, currentWorldId]);


// 当前临时点集合（临时绘制的坐标）
// 说明：y 为可选（仅在部分 JSON 子类型需要输出 [x,y,z] 时使用；地图渲染仍使用固定 y=64）
const [tempPoints, setTempPointState] = useState<Array<{ x: number; z: number; y?: number }>>([]);
const tempPointsRef=useRef(tempPoints);
const pointSequenceRef=useRef(new PointSequence());
const [insertionOpen,setInsertionOpen]=useState(false);
const [insertionPicking,setInsertionPickingState]=useState(false);
const insertionPickingRef=useRef(false);
const setInsertionPicking=(value:boolean)=>{insertionPickingRef.current=value;setInsertionPickingState(value);};
const [shapeInputOpen,setShapeInputOpen]=useState(false);
// Each coordinate tool owns its lock. A closed curve editor must not release
// the shape editor's map-input lock through its own suppression callback.
const shapeInputOpenRef=useRef(false);
const shapeInputRef=useRef<ShapeInputHandle|null>(null);
const drawingListeners=useRef(new Set<()=>void>());
const [drawingTargetRevision,setDrawingTargetRevision]=useState(0);
const setTempPoints=useCallback((value:typeof tempPoints|((previous:typeof tempPoints)=>typeof tempPoints))=>{
  if(writeBlocked())return;
  const next=typeof value==='function'?value(tempPointsRef.current):value;
  if(!internalWriteRef.current)completeHistory.current.redo=[];
  if(!internalWriteRef.current){const active=pointSequenceRef.current.active;pointSequenceRef.current.sync(next);if(active&&!pointSequenceRef.current.active)setMultipartInputError(webMessage('web.MeasuringModule.b0840b1f540f'));}
  tempPointsRef.current=next;setTempPointState(next);
},[]);
useEffect(()=>{for(const listener of drawingListeners.current)listener();},[tempPoints,drawingTargetRevision]);

// 对外广播测绘激活态（用于禁用导航“图上选点”等交互）
useEffect(() => {
  if (typeof window !== 'undefined') {
    (window as any).__riaMeasuringActive = measuringActive;
    window.dispatchEvent(new CustomEvent('ria:measuringActiveChanged', {
      detail: { active: measuringActive, source: isReviewWorkspace ? 'ReviewWorkspace' : 'MeasuringModule' },
    }));
  }
}, [isReviewWorkspace, measuringActive]);

// 对外广播“要素交互抑制”状态。抑制只在实际绘图添点状态下生效；已有信息卡不会被强制关闭。
useEffect(() => {
  if (typeof window === 'undefined') return;

  const detail = {
    active: featureInteractionSuppressed,
    enabled: featureInteractionSuppressionEnabled,
    drawing: mapDraftInputActive,
    source: 'MeasuringModule',
  };
  (window as any).__riaFeatureInteractionSuppressed = featureInteractionSuppressed;
  window.dispatchEvent(new CustomEvent('ria:feature-interaction-suppression', { detail }));

  return () => {
    (window as any).__riaFeatureInteractionSuppressed = false;
    window.dispatchEvent(new CustomEvent('ria:feature-interaction-suppression', {
      detail: { active: false, enabled: featureInteractionSuppressionEnabled, drawing: false, source: 'MeasuringModule' },
    }));
  };
}, [featureInteractionSuppressed, featureInteractionSuppressionEnabled, mapDraftInputActive]);




// editingBackupCoordsRef 同样加 y?
const editingBackupCoordsRef = useRef<{ x: number; z: number; y?: number }[] | null>(null);
type EditorCoord = { x: number; z: number; y?: number };

/**
 * The legacy drawing tools still operate on one mutable coordinate list.  This
 * ref owns the complete multipart value; `tempPoints` is only the currently
 * selected component/ring projection of it. This keeps manual input, curves,
 * control points and undo/redo scoped to the visible selected part.
 */
const multipartDraftRef = useRef<MultipartGeometry | null>(null);
const rawPartPointsRef=useRef(new Map<number,WorldPoint>());
const workflowDrawingTargetRef=useRef<{path:ClassificationPath;allowParts?:boolean}|null>(null);
const [multipartEnabled, setMultipartEnabled] = useState(false);
const [multipartPanelOpen,setMultipartPanelOpen]=useState(true);
// Leaflet listeners do not participate in React's render cycle. Keep the
// mode decision in a synchronously updated ref so a click immediately after a
// UI toggle can never be interpreted as the old single-part editor.
const multipartEnabledRef = useRef(false);
const [activeMultipartPart, setActiveMultipartPart] = useState(0);
const [innerSpaceEnabled, setInnerSpaceEnabled] = useState(false);
const [editSelectedInnerSpace, setEditSelectedInnerSpace] = useState(false);
const [activeInnerSpace, setActiveInnerSpace] = useState(0);
const [showMultipartPartLabels, setShowMultipartPartLabels] = useState(false);
const [controlPointSessionBusy, setControlPointSessionBusy] = useState(false);
const [manualPointInputOpen, setManualPointInputOpen] = useState(false);
const [curveInputOpen, setCurveInputOpen] = useState(false);
const [multipartInputError, setMultipartInputError] = useState('');
const activeMultipartPartRef = useRef(0);
const innerSpaceEnabledRef = useRef(false);
const editSelectedInnerSpaceRef = useRef(false);
const activeInnerSpaceRef = useRef(0);
const showMultipartPartLabelsRef = useRef(false);
useEffect(() => { activeMultipartPartRef.current = activeMultipartPart; }, [activeMultipartPart]);
useEffect(() => { innerSpaceEnabledRef.current = innerSpaceEnabled; }, [innerSpaceEnabled]);
useEffect(() => { editSelectedInnerSpaceRef.current = editSelectedInnerSpace; }, [editSelectedInnerSpace]);
useEffect(() => { activeInnerSpaceRef.current = activeInnerSpace; }, [activeInnerSpace]);
useEffect(() => { showMultipartPartLabelsRef.current = showMultipartPartLabels; }, [showMultipartPartLabels]);

const multipartStructureLocked = showMultipartPartLabels || controlPointSessionBusy || insertionPicking || pointSequenceRef.current.active || shapeInputOpen || manualPointInputOpen || curveInputOpen || completeArray!==null || fullFrozenRef.current;




// 扩展 LayerType 定义（包含 jsonInfo）
// 扩展 LayerType 定义（包含 jsonInfo）
type LayerType = {
  id: number;
  mode: 'point' | 'polyline' | 'polygon';
  color: string;
  coords: { x: number; z: number; y?: number }[];
  visible: boolean;
  leafletGroup: L.LayerGroup;
  originalIdentityRecord?:Record<string,unknown>;
  jsonInfo?: {
    subType: FeatureKey;
    featureInfo: any;
  };
};

const geometryKindForDrawMode = (mode: DrawMode): MultipartGeometryKind =>
  mode === 'point' ? 'Point' : mode === 'polyline' ? 'LineString' : 'Polygon';

const asMultipartCoords = (coords: EditorCoord[]) => coords.map((coord) => ({
  x: Number(coord.x),
  y: Number.isFinite(Number(coord.y)) ? Number(coord.y) : -64,
  z: Number(coord.z),
}));

const asEditorCoords = (coords: Array<{ x: number; y: number; z: number }>): EditorCoord[] =>
  coords
    .filter((coord) => Number.isFinite(coord.x) && Number.isFinite(coord.y) && Number.isFinite(coord.z))
    .map((coord) => ({ x: coord.x, y: coord.y, z: coord.z }));

const resetMultipartEditor = () => {
  if(writeBlocked())return;
  multipartDraftRef.current = null;
  rawPartPointsRef.current.clear();
  multipartEnabledRef.current = false;
  activeMultipartPartRef.current = 0;
  innerSpaceEnabledRef.current = false;
  editSelectedInnerSpaceRef.current = false;
  activeInnerSpaceRef.current = 0;
  showMultipartPartLabelsRef.current = false;
  setMultipartEnabled(false);
  setActiveMultipartPart(0);
  setInnerSpaceEnabled(false);
  setEditSelectedInnerSpace(false);
  setActiveInnerSpace(0);
  setShowMultipartPartLabels(false);
  setMultipartInputError('');
};

const activeEditorCoordsFromMultipart = (geometry: MultipartGeometry | null): EditorCoord[] => {
  if (!geometry) return [];
  const partIndex = Math.max(0, Math.min(activeMultipartPartRef.current, geometry.parts.length - 1));
  let selected:EditorCoord[];
  if(geometry.type==='Point')selected=asEditorCoords(geometry.parts.slice(partIndex,partIndex+1));
  else if(geometry.type==='LineString')selected=asEditorCoords(geometry.parts[partIndex]??[]);
  else {
    const component=geometry.parts[partIndex]??[];
    selected=asEditorCoords(editSelectedInnerSpaceRef.current?component[Math.max(1,activeInnerSpaceRef.current+1)]??[]:component[0]??[]);
  }
  const raw=rawPartPointsRef.current.get(partIndex);
  if(!editSelectedInnerSpaceRef.current&&selected[0]&&raw&&selected[0].x===raw.x&&selected[0].z===raw.z)selected[0]={...selected[0],y:raw.y};
  return selected;
};

const persistActiveEditorCoords = (coords: EditorCoord[]) => {
  if(writeBlocked())return;
  const geometry = multipartDraftRef.current;
  if (!geometry) return;
  const partIndex = Math.max(0, Math.min(activeMultipartPartRef.current, geometry.parts.length - 1));
  if(!editSelectedInnerSpaceRef.current){if(coords[0])rawPartPointsRef.current.set(partIndex,{...coords[0]});else rawPartPointsRef.current.delete(partIndex);}
  const next = asMultipartCoords(coords);
  if (geometry.type === 'Point') {
    // A point component is one coordinate. The current point controls may
    // receive more than one click, so retain the most recently supplied one.
    if (next[0]) geometry.parts[partIndex] = next[0];
    return;
  }
  if (geometry.type === 'LineString') {
    geometry.parts[partIndex] = next;
    return;
  }
  const component = geometry.parts[partIndex] ?? (geometry.parts[partIndex] = [[]]);
  if (editSelectedInnerSpaceRef.current) {
    const ringIndex = Math.max(1, activeInnerSpaceRef.current + 1);
    component[ringIndex] = next;
  } else {
    component[0] = next;
  }
};

/** Keep invalid hole points out of every editing entrance, not only Save. */
const validateActiveMultipartCoords = (coords: EditorCoord[]): string | undefined => {
  if(toolWriteBlocked())return webMessage('web.MeasuringModule.74fc4dfd354a');
  if(showMultipartPartLabelsRef.current)return webMessage('web.MeasuringModule.22cb9e7314e4');
  if(drawModeRef.current==='point'&&coords.length>1)return webMessage('web.MeasuringModule.05395a34f4c8');
  const geometry = multipartDraftRef.current;
  if (!multipartEnabledRef.current || !geometry || geometry.type !== 'Polygon' || !editSelectedInnerSpaceRef.current) return undefined;
  return validateMultipartHoleDraft(
    geometry,
    activeMultipartPartRef.current,
    activeInnerSpaceRef.current,
    asMultipartCoords(coords),
  );
};

const acceptActiveMultipartCoords = (coords: EditorCoord[]): boolean => {
  const error = validateActiveMultipartCoords(coords);
  setMultipartInputError(error ?? '');
  return !error;
};

const buildCurrentMultipartGeometry = (mode: DrawMode, activeCoords: EditorCoord[]): MultipartGeometry => {
  if (!multipartEnabledRef.current || !multipartDraftRef.current) {
    rawPartPointsRef.current.clear();if(activeCoords[0])rawPartPointsRef.current.set(0,{...activeCoords[0]});
    return multipartGeometryFromSinglePath(geometryKindForDrawMode(mode), activeCoords);
  }
  persistActiveEditorCoords(activeCoords);
  return multipartDraftRef.current;
};

const renderSelectedMultipartCoords = (geometry: MultipartGeometry | null, color: string) => {
  const selected = activeEditorCoordsFromMultipart(geometry);
  setTempPoints(selected);
  setRedoStack([]);
  draftEndpointRef.current?.clearLayers();
  drawDraftGeometry(selected, drawModeRef.current, color);
  return selected;
};

const partsPermission = () => {
  if(workflowDrawingTargetRef.current)return workflowDrawingTargetRef.current.allowParts===true;
  if(specialDraftMode==='merge-point-platform-station')return false;
  if (!configRuntime) return true;
  const path=nativeEdit?.draft.classification??(externalEdit?externalEditingPath(externalEdit.session):fullExternalCreate?.path??fullCategory);
  const config=nativeEdit?.config??externalEdit?.config??fullExternalCreate?.config??configRuntime;
  return !path.class||drawMode!=='none'&&categoryAllowsParts(config,path,geometryKindForDrawMode(drawMode));
};
const partsLocked = () => showMultipartPartLabelsRef.current || multipartStructureLocked || !partsPermission();

const selectMultipartPart = (nextIndex: number, persistCurrent = true) => {
  if (partsLocked()) return;
  const geometry = multipartDraftRef.current;
  if (!geometry) return;
  if (persistCurrent) persistActiveEditorCoords(tempPoints);
  const index = Math.max(0, Math.min(nextIndex, geometry.parts.length - 1));
  activeMultipartPartRef.current = index;
  setActiveMultipartPart(index);
  if (geometry.type === 'Polygon') {
    const hasHoles = (geometry.parts[index]?.length ?? 0) > 1;
    innerSpaceEnabledRef.current = hasHoles;
    setInnerSpaceEnabled(hasHoles);
    editSelectedInnerSpaceRef.current = false;
    setEditSelectedInnerSpace(false);
    activeInnerSpaceRef.current = 0;
    setActiveInnerSpace(0);
  }
  renderSelectedMultipartCoords(geometry, drawColorRef.current);
};

const addMultipartPart = () => {
  if (partsLocked()) return;
  const geometry = multipartDraftRef.current;
  if (!geometry) return;
  persistActiveEditorCoords(tempPoints);
  // An empty Point component must never silently become a real point at an
  // arbitrary origin. The validator blocks it until the user clicks or enters
  // one concrete coordinate for this selected component.
  if (geometry.type === 'Point') geometry.parts.push({ x: Number.NaN, y: Number.NaN, z: Number.NaN });
  else if (geometry.type === 'LineString') geometry.parts.push([]);
  else geometry.parts.push([[]]);
  selectMultipartPart(geometry.parts.length - 1, false);
};

const removeMultipartPart = () => {
  if (partsLocked()) return;
  const geometry = multipartDraftRef.current;
  if (!geometry || geometry.parts.length <= 1) return;
  persistActiveEditorCoords(tempPoints);
  const removal = removeMultipartPartAt(geometry, activeMultipartPartRef.current);
  if (!removal) return;
  const removedIndex=activeMultipartPartRef.current;
  rawPartPointsRef.current=new Map<number,WorldPoint>([...rawPartPointsRef.current].filter(([index])=>index!==removedIndex).map(([index,point])=>[index>removedIndex?index-1:index,point]));
  selectMultipartPart(removal.nextPartIndex, false);
};

const selectInnerSpace = (nextIndex: number, persistCurrent = true) => {
  if (showMultipartPartLabelsRef.current || multipartStructureLocked) return;
  const geometry = multipartDraftRef.current;
  if (!geometry || geometry.type !== 'Polygon') return;
  if (persistCurrent) persistActiveEditorCoords(tempPoints);
  const holes = (geometry.parts[activeMultipartPartRef.current]?.length ?? 1) - 1;
  const index = Math.max(0, Math.min(nextIndex, Math.max(0, holes - 1)));
  activeInnerSpaceRef.current = index;
  setActiveInnerSpace(index);
  editSelectedInnerSpaceRef.current = true;
  setEditSelectedInnerSpace(true);
  renderSelectedMultipartCoords(geometry, drawColorRef.current);
};

const addInnerSpace = () => {
  if (showMultipartPartLabelsRef.current || multipartStructureLocked) return;
  const geometry = multipartDraftRef.current;
  if (!geometry || geometry.type !== 'Polygon') return;
  persistActiveEditorCoords(tempPoints);
  const component = geometry.parts[activeMultipartPartRef.current] ?? (geometry.parts[activeMultipartPartRef.current] = [[]]);
  component.push([]);
  innerSpaceEnabledRef.current = true;
  setInnerSpaceEnabled(true);
  selectInnerSpace(component.length - 2, false);
};

const removeInnerSpace = () => {
  if (showMultipartPartLabelsRef.current || multipartStructureLocked) return;
  const geometry = multipartDraftRef.current;
  if (!geometry || geometry.type !== 'Polygon') return;
  const component = geometry.parts[activeMultipartPartRef.current] ?? [];
  if (component.length <= 1) return;
  persistActiveEditorCoords(tempPoints);
  const removal = removeMultipartInnerSpaceAt(geometry, activeMultipartPartRef.current, activeInnerSpaceRef.current);
  if (!removal) return;
  innerSpaceEnabledRef.current = removal.hasInnerSpaces;
  setInnerSpaceEnabled(removal.hasInnerSpaces);
  editSelectedInnerSpaceRef.current = removal.hasInnerSpaces;
  setEditSelectedInnerSpace(removal.hasInnerSpaces);
  if (removal.hasInnerSpaces) {
    selectInnerSpace(removal.nextInnerSpaceIndex, false);
    return;
  }
  activeInnerSpaceRef.current = 0;
  setActiveInnerSpace(0);
  renderSelectedMultipartCoords(geometry, drawColorRef.current);
};

const toggleMultipartPartLabels = () => {
  if (!multipartEnabled || !multipartDraftRef.current) return;
  if (showMultipartPartLabelsRef.current) {
    showMultipartPartLabelsRef.current=false;
    setShowMultipartPartLabels(false);
    return;
  }
  if (!closeControlPointSessions()) return;
  curveInputTRef.current?.requestCloseAndClear?.();
  shapeInputRef.current?.requestCloseAndClear();
  pointSequenceRef.current.stop();setInsertionPicking(false);setInsertionOpen(false);
  persistActiveEditorCoords(tempPoints);
  setMultipartInputError('');
  showMultipartPartLabelsRef.current=true;
  setShowMultipartPartLabels(true);
};

/**
 * Both desktop and compact mapping panels share one multipart editor.  Keeping
 * this as a single renderer is intentional: selected parts/rings are a single
 * editor state and either panel must offer exactly the same operations.
 */
const renderMultipartEditor = () => (
  drawMode !== 'none' && drawing ? (
    <div className="mt-5 mb-2 rounded border border-slate-200 bg-slate-50 p-2">
      <div className="flex gap-2">
        <AppButton
          type="button"
          className={`flex-1 px-2 py-1 rounded text-sm border ${
            multipartEnabled ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
          } ${showMultipartPartLabels ? 'opacity-60 cursor-not-allowed' : ''}`}
          disabled={showMultipartPartLabels}
          onClick={() => {
            if (multipartEnabled) { setMultipartPanelOpen(value=>!value); return; }
            setMultipartPanelOpen(true);
            multipartDraftRef.current = multipartGeometryFromSinglePath(
              geometryKindForDrawMode(drawMode as DrawMode),
              tempPoints,
            );
            rawPartPointsRef.current.clear();if(tempPoints[0])rawPartPointsRef.current.set(0,{...tempPoints[0]});
            activeMultipartPartRef.current = 0;
            setActiveMultipartPart(0);
            multipartEnabledRef.current = true;
            setMultipartEnabled(true);
          }}
          title={webMessage('web.MeasuringModule.389dd2976f3d')}
        >{webMessage('web.MeasuringModule.426bc8c69932')}</AppButton>
        {multipartEnabled && (
          <AppButton
            type="button"
            className={`flex-1 px-2 py-1 rounded text-sm border ${
              showMultipartPartLabels ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
            }`}
            onClick={toggleMultipartPartLabels}
            title={webMessage('web.MeasuringModule.def277046076')}
          >{webMessage('web.MeasuringModule.26d588c944cb')}</AppButton>
        )}
      </div>

      {multipartEnabled && multipartPanelOpen && multipartDraftRef.current && (
        <>
          {showMultipartPartLabels && <div className="mt-2 text-xs text-blue-700">{webMessage('web.MeasuringModule.b34148845cb2')}</div>}
          {multipartInputError && <div className="mt-2 text-xs text-rose-700">{multipartInputError}</div>}
          <div className="mt-2 flex items-center gap-2">
            <select
              aria-label={webMessage('web.MeasuringModule.bcd1d8d56972')}
              className="min-w-0 flex-1 rounded border p-1 text-sm"
              value={activeMultipartPart}
              onChange={(event) => selectMultipartPart(Number(event.target.value))}
              disabled={partsLocked()}
            >
              {multipartDraftRef.current.parts.map((_, index) => (
                <option key={index} value={index}>{webMessage('web.MeasuringModule.3195fcf4eb44')}{index + 1}</option>
              ))}
            </select>
            <AppButton type="button" className="px-3 py-1 rounded border bg-white disabled:opacity-40" onClick={addMultipartPart} disabled={partsLocked()} title={webMessage('web.MeasuringModule.515a8a81a377')}>+</AppButton>
            <AppButton
              type="button"
              className="px-3 py-1 rounded border bg-white disabled:opacity-40"
              onClick={removeMultipartPart}
              disabled={partsLocked() || multipartDraftRef.current.parts.length <= 1}
              title={webMessage('web.MeasuringModule.1293ba7356dc')}
            >
              −
            </AppButton>
          </div>

          {drawMode === 'polygon' && multipartDraftRef.current.type === 'Polygon' && (
            <div className="mt-2 border-t border-slate-200 pt-2">
              <div className="flex gap-2">
                <AppButton
                  type="button"
                  className={`flex-1 px-2 py-1 rounded text-sm border ${
                    innerSpaceEnabled ? 'bg-violet-600 text-white border-violet-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
                  } ${multipartStructureLocked ? 'opacity-60 cursor-not-allowed' : ''}`}
                  disabled={multipartStructureLocked}
                  onClick={() => {
                    const currentPart = multipartDraftRef.current?.type === 'Polygon'
                      ? multipartDraftRef.current.parts[activeMultipartPartRef.current] ?? []
                      : [];
                    const hasHoles = currentPart.length > 1;
                    const next = hasHoles ? true : !innerSpaceEnabled;
                    innerSpaceEnabledRef.current = next;
                    setInnerSpaceEnabled(next);
                    if (!next) {
                      editSelectedInnerSpaceRef.current = false;
                      setEditSelectedInnerSpace(false);
                      renderSelectedMultipartCoords(multipartDraftRef.current, drawColorRef.current);
                    }
                  }}
                  title={webMessage('web.MeasuringModule.9e3fc89b7b74')}
                >{webMessage('web.MeasuringModule.9925bc98e8f0')}</AppButton>
                <AppButton
                  type="button"
                  className={`flex-1 px-2 py-1 rounded text-sm border ${
                    editSelectedInnerSpace ? 'bg-violet-600 text-white border-violet-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
                  } disabled:opacity-40`}
                  disabled={multipartStructureLocked || !innerSpaceEnabled || ((multipartDraftRef.current.parts[activeMultipartPart]?.length ?? 1) <= 1)}
                  onClick={() => {
                    if (editSelectedInnerSpaceRef.current) {
                      persistActiveEditorCoords(tempPoints);
                      editSelectedInnerSpaceRef.current = false;
                      setEditSelectedInnerSpace(false);
                      renderSelectedMultipartCoords(multipartDraftRef.current, drawColorRef.current);
                      return;
                    }
                    selectInnerSpace(activeInnerSpace);
                  }}
                  title={webMessage('web.MeasuringModule.377dd66de8d9')}
                >{webMessage('web.MeasuringModule.15c815ded016')}</AppButton>
              </div>

              {innerSpaceEnabled && (
                <div className="mt-2 flex items-center gap-2">
                  <select
                    aria-label={webMessage('web.MeasuringModule.51bfb4983039')}
                    className="min-w-0 flex-1 rounded border p-1 text-sm"
                    value={activeInnerSpace}
                    onChange={(event) => selectInnerSpace(Number(event.target.value))}
                    disabled={multipartStructureLocked || (multipartDraftRef.current.parts[activeMultipartPart]?.length ?? 1) <= 1}
                  >
                    {multipartDraftRef.current.parts[activeMultipartPart]?.slice(1).map((_, index) => (
                      <option key={index} value={index}>{webMessage('web.MeasuringModule.ae9e701111d3')}{index + 1}</option>
                    ))}
                    {(multipartDraftRef.current.parts[activeMultipartPart]?.length ?? 1) <= 1 && <option value={0}>{webMessage('web.MeasuringModule.06e2270a16c7')}</option>}
                  </select>
                  <AppButton type="button" className="px-3 py-1 rounded border bg-white disabled:opacity-40" onClick={addInnerSpace} disabled={multipartStructureLocked} title={webMessage('web.MeasuringModule.494fad887bea')}>+</AppButton>
                  <AppButton
                    type="button"
                    className="px-3 py-1 rounded border bg-white disabled:opacity-40"
                    onClick={removeInnerSpace}
                    disabled={multipartStructureLocked || (multipartDraftRef.current.parts[activeMultipartPart]?.length ?? 1) <= 1}
                    title={webMessage('web.MeasuringModule.edb2789fefd1')}
                  >
                    −
                  </AppButton>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  ) : null
);


// 所有固定图层
const [layers, setLayers] = useState<LayerType[]>([]);
const nextLayerId = useRef(1);

// 编辑模式下被编辑的图层ID
const [editingLayerId, setEditingLayerId] = useState<number|null>(null);

// 子类型选择
const [subType, setSubType] = useState<FeatureKey>('默认');

// 撤销/重做栈
const [redoStack, setRedoStack] = useState<Array<{ x: number; z: number; y?: number }>>([]);

// 当前 JSON 特征信息
const [featureInfo, setFeatureInfo] = useState<any>({});

// Raw draft annotations; native forms own their typed slot state.
const [groupInfo, setGroupInfo] = useState<Record<string, any[]>>({});

// Full creation and editing share the native editing plan.
const [editUiMode, setEditUiMode] = useState<'full-fallback' | 'native-workflow' | 'external-workflow'>('full-fallback');

const [idBatchAction,setIdBatchAction]=useState<'inspect'|'batch'|null>(null);
const [nativeEdit,setNativeEdit]=useState<{config:ConfigPackageV3;plan:WorkflowEditPlan;draft:WorkflowEditDraft;original?:Record<string,unknown>;world:string}|null>(null);
const [externalEdit,setExternalEdit]=useState<{config:ConfigPackageV3;workflow:WorkflowDefinition;session:TrpExternalEditSession;world:string}|null>(null);
const externalEditingPath=(session:TrpExternalEditSession):ClassificationPath=>{const original=recordCategory(session.original),value=session.values.__workflowEditorClassification;if(value===undefined)return original;const [kind,skind,skind2]=String(value).split('||');return {class:original.class,...(kind?{kind}:{}),...(skind?{skind}:{}),...(skind2?{skind2}:{})};};
const [fullCategory,setFullCategory]=useState<ClassificationPath>({class:''});
const [fullCategoryError,setFullCategoryError]=useState('');
const [fullSubmissionError,setFullSubmissionError]=useState('');
const [fullSelectionState,setFullSelectionState]=useState<'unloaded'|'loaded'|'switching'>('unloaded');
const [candidateCategory,setCandidateCategory]=useState<ClassificationPath>({class:''});
const fullSwitchSnapshot=useRef<{config:ConfigPackageV3;path:ClassificationPath;form:CreateForm;geometry:WorkflowDrawingDraft;world:string;color:string;actor:string;history:typeof completeHistory.current}|null>(null);

const [fullExternalCreate,setFullExternalCreate]=useState<{config:ConfigPackageV3;workflow:WorkflowDefinition;path:ClassificationPath;view:ProjectedRegistryScene;values:WorkflowEditorDraftValues;unparsed:WorkflowEditorUnparsedEntry[];world:string}|null>(null);
useEffect(()=>{setFullSubmissionError('');},[nativeEdit?.draft,externalEdit?.session,fullExternalCreate?.values,tempPoints,fullCategory]);
const [relayPackageDraft, setRelayPackageDraft] = useState<RelayPackageDraft>(() => createEmptyRelayPackageDraft());
const nativeEditDatasets=useRuleDataStore(state=>state.datasets);
const nativeEditRecords=useMemo(()=>Object.values(nativeEditDatasets).flatMap(dataset=>dataset.features).map(raw=>(raw.featureInfo&&typeof raw.featureInfo==='object'?raw.featureInfo:raw) as Record<string,unknown>),[nativeEditDatasets]);
const nativeEditSearchRecords=useMemo(()=>configRuntime?effectiveMappingRecords(configRuntime,nativeEditRecords,layers.flatMap(layer=>layer.jsonInfo?.featureInfo?[layer.jsonInfo.featureInfo]:[]),relayPackageDraft.deleteMarks):[],[configRuntime,nativeEditRecords,layers,relayPackageDraft.deleteMarks]);
const getEffectiveRecords=(excludeLayerId:number|null=null)=>configRuntime?effectiveMappingRecords(configRuntime,Object.values(useRuleDataStore.getState().datasets).flatMap(dataset=>dataset.features),layersRef.current.filter(layer=>layer.id!==excludeLayerId).flatMap(layer=>layer.jsonInfo?.featureInfo?[layer.jsonInfo.featureInfo]:[]),relayPackageDraft.deleteMarks):[];
const nativeEditWorldMismatch=Boolean(nativeEdit&&nativeEdit.world!==normalizeV3WorldId(currentWorldId));
const activeEditWorld=nativeEdit?.world??externalEdit?.world??fullExternalCreate?.world;
worldReadOnlyRef.current=Boolean(activeEditWorld&&activeEditWorld!==normalizeV3WorldId(currentWorldId));
const externalEditWorldMismatch=Boolean(externalEdit&&externalEdit.world!==normalizeV3WorldId(currentWorldId));
const fullExternalWorldMismatch=Boolean(fullExternalCreate&&fullExternalCreate.world!==normalizeV3WorldId(currentWorldId));
useEffect(()=>{if(!activeEditWorld)return;if(activeEditWorld!==normalizeV3WorldId(currentWorldId)){setDrawing(false);clearDraftOverlays();}else {setDrawing(true);drawDraftGeometry(tempPoints,drawMode,drawColor);}},[currentWorldId,activeEditWorld]);
const resetWorkflowStyleEditorState = () => {
  drawingEpochRef.current++;fullFrozenRef.current=false;worldReadOnlyRef.current=false;fullSwitchSnapshot.current=null;completeArrayOpenRef.current=false;completeArrayEpoch.current++;setCompleteArray(null);setFullSelectionState('unloaded');setCandidateCategory({class:''});completeHistory.current={undo:[],redo:[]};
  setNativeEdit(null);
  setExternalEdit(null);
  setEditUiMode('full-fallback');
  setFullExternalCreate(null);
  setFullCategory({class:''});
  setFullCategoryError('');
};

// extensions Step A：按组分区编辑时用于新增 extGroup

// 编辑者ID：用于自动写入 CreateBy / ModifityBy（不直接作为附加字段输出）
const [editorIdInput, setEditorIdInput] = useState(()=>prefillUser());
useEffect(()=>{rememberSessionUser(editorIdInput);},[editorIdInput]);
useEffect(()=>subscribeUserPrefill(()=>setEditorIdInput(value=>prefillUser(value))),[]);

// ======== 切换确认：附加信息不为空时提示可能丢失 ========
const [switchWarnOpen, setSwitchWarnOpen] = useState(false);
const pendingSwitchActionRef = useRef<null | (() => void)>(null);


// ======== 测绘进入/退出：要素类型选择状态复位（解决“附加信息面板残留”） ========
const resetFeatureSelectionState = () => {
  // 要素类型回到默认，附加信息回到空（避免下次进入测绘仍残留上次编辑的字段面板）
  setSubType('默认');
  setFeatureInfo({});
  setGroupInfo({});
  resetWorkflowStyleEditorState();
};

const isExtraInfoNonEmpty = () => {
  if(nativeEdit&&JSON.stringify(nativeEdit.draft.slots)!==JSON.stringify(nativeEdit.draft.initialSlots))return true;
  if(fullExternalCreate&&Object.values(fullExternalCreate.values).some(value=>value!==''&&value!==undefined))return true;
  if (subType === '默认') return false;

  const hasNonEmptyValue = (obj: any) => {
    if (!obj || typeof obj !== 'object') return false;
    return Object.values(obj).some((v) => {
      if (v === null || v === undefined) return false;
      if (typeof v === 'string') return v.trim().length > 0;
      if (typeof v === 'number') return true;
      if (typeof v === 'boolean') return v;
      if (Array.isArray(v)) return v.length > 0;
      if (typeof v === 'object') return Object.keys(v).length > 0;
      return Boolean(v);
    });
  };

  const hasGroups = (() => {
    if (!groupInfo || typeof groupInfo !== 'object') return false;
    return Object.values(groupInfo).some((v) => {
      if (v === null || v === undefined) return false;
      if (Array.isArray(v)) return v.length > 0;
      if (typeof v === 'object') return Object.keys(v).length > 0;
      return Boolean(v);
    });
  })();

  return hasNonEmptyValue(featureInfo) || hasGroups;
};

const requestSwitchWithExtraWarn = (action: () => void) => {
  const hasActive = drawing || editingLayerId !== null;
  if (hasActive && isExtraInfoNonEmpty()) {
    pendingSwitchActionRef.current = action;
    setSwitchWarnOpen(true);
    return;
  }
  action();
};

const confirmExtraSwitch = () => {
  const act = pendingSwitchActionRef.current;
  pendingSwitchActionRef.current = null;
  setSwitchWarnOpen(false);
  act?.();
};

const cancelExtraSwitch = () => {
  pendingSwitchActionRef.current = null;
  setSwitchWarnOpen(false);
};


// ======== 结束测绘确认：任何触发“清空测绘图层 + 关闭测绘”的操作都必须二次确认 ========
const [endMeasuringWarnOpen, setEndMeasuringWarnOpen] = useState(false);
// Requests initiated by MapContainer must be awaitable: a native confirm would
// synchronously tear down an unrelated workspace and could sit below a panel.
// This portal-backed confirmation owns the highest interaction layer.
type ExternalClearConfirmation = {
  label: string;
  mode: 'simple' | 'review-dirty';
};
const [externalClearConfirmation, setExternalClearConfirmation] = useState<ExternalClearConfirmation | null>(null);
const externalClearConfirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);

const requestExternalClearConfirmation = (label: string, mode: ExternalClearConfirmation['mode'] = 'simple') => new Promise<boolean>((resolve) => {
  if (externalClearConfirmResolverRef.current) {
    resolve(false);
    return;
  }
  externalClearConfirmResolverRef.current = resolve;
  setExternalClearConfirmation({ label, mode });
});

const resolveExternalClearConfirmation = (confirmed: boolean) => {
  const resolve = externalClearConfirmResolverRef.current;
  externalClearConfirmResolverRef.current = null;
  setExternalClearConfirmation(null);
  resolve?.(confirmed);
};

useEffect(() => () => {
  const resolve = externalClearConfirmResolverRef.current;
  externalClearConfirmResolverRef.current = null;
  resolve?.(false);
}, []);

const endMeasuringNow = () => {
  // 1) 关闭 UI
  setMeasuringActive(false);

  // 复位要素类型/附加信息选择状态（避免下次进入测绘残留）
  resetFeatureSelectionState();

  // 2) 清空测绘图层（fixedRoot + 状态）
  clearAllLayers();

  // 3) 收起导入面板（可选）
  setImportPanelOpen(false);

  // 4) 退出绘制态
  setDrawing(false);
  setDrawMode('none');
  setTempPoints([]);
  setRedoStack([]);
  setEditingLayerId(null);

  // 5) 额外锁定/抑制归零
  clearControlPointSessionState();
  setShowDraftControlPointsLocked(false);

  // 6) 关闭确认框
  setEndMeasuringWarnOpen(false);
};


const confirmEndMeasuring = () => {
  endMeasuringNow();
};

const cancelEndMeasuring = () => {
  setEndMeasuringWarnOpen(false);
};



// ---- 导入矢量数据相关状态 ----
const [importPanelOpen, setImportPanelOpen] = useState(false);
const [importText, setImportText] = useState('');
const importFileInputRef = useRef<HTMLInputElement | null>(null);
const [importFileBusy, setImportFileBusy] = useState(false);

// RelayPackage 草稿状态（导入/导出、删除标记、图片绑定均在此维护）
const [relayPackageExportOpen, setRelayPackageExportOpen] = useState(false);
const [deletePanelOpen, setDeletePanelOpen] = useState(false);
const [deleteMapPickEnabled, setDeleteMapPickEnabled] = useState(false);
const [deletePickPanelOpen, setDeletePickPanelOpen] = useState(false);
const [deletePickCandidate, setDeletePickCandidate] = useState<DeletePanelItem | null>(null);
const [deletePickedCandidate, setDeletePickedCandidate] = useState<DeletePanelItem | null>(null);
const deletePickModeOwnedRef = useRef(false);
const [picturePanelOpen, setPicturePanelOpen] = useState(false);
const [picturePanelLayerId, setPicturePanelLayerId] = useState<number | null>(null);
const [expandedLayerToolbars, setExpandedLayerToolbars] = useState<Record<number, boolean>>({});


const randomColor = () => {
  const r = Math.floor(Math.random()*255);
  const g = Math.floor(Math.random()*255);
  const b = Math.floor(Math.random()*255);
  return `rgb(${r},${g},${b})`;
};

// 两个顶层容器：固定图层容器(2) + 编辑/绘制容器(1)
const fixedRootRef = useRef<L.LayerGroup | null>(null);
const draftRootRef = useRef<L.LayerGroup | null>(null);

// 工作流临时容器：用于快捷工作流过程中持久显示阶段性几何（中心线/上下行等）
const workflowRootRef = useRef<L.LayerGroup | null>(null);
// workflow 预览 key -> Leaflet layer（便于 upsert/clear）
const workflowPreviewMapRef = useRef<Map<string, L.Layer>>(new Map());


// ======== ControlPointsT：控制点修改/添加（替代旧 ControlPointTools） ========
// The desktop and compact shells are rendered concurrently.  They must not
// share a ref: an inactive shell can otherwise overwrite the active session's
// handle and let its map-click suppression leak.
type ControlPointShell = 'desktop' | 'compact';
const controlPointsTDesktopRef = useRef<ControlPointsTHandle | null>(null);
const controlPointsTCompactRef = useRef<ControlPointsTHandle | null>(null);
const controlPointBusyShellsRef = useRef(new Set<ControlPointShell>());
const controlPointSuppressionShellsRef = useRef(new Set<ControlPointShell>());
const controlPointSessionBusyRef = useRef(false);

// ======== CurveInputT：曲线输入（独立临时容器） ========
const curveInputTRef = useRef<CurveInputTHandle | null>(null);

// CurveInputT 面板开启期间：完全冻结主绘制/编辑区交互（独立于 ControlPointsT 的抑制状态）
const [curveInputFrozen, setCurveInputFrozen] = useState(false);
const curveInputFrozenRef = useRef(false);
// 重要：冻结需要“立即生效”，避免刚打开面板就点击地图时主绘制抢先加点。
const setCurveInputFrozenImmediate = (v: boolean) => {
  curveInputFrozenRef.current = v;
  setCurveInputFrozen(v);
};

// ControlPointsT 开启修改/添加时：禁止绘制区 click 加点（避免与“控制点移动/插入”冲突）
const [drawClickSuppressed, setDrawClickSuppressed] = useState(false);

// ref 兜底：避免 Leaflet/React 严格模式下偶发的旧闭包导致 click 仍落入绘制逻辑
const drawClickSuppressedRef = useRef(false);
const setDrawClickSuppressedImmediate = (value: boolean) => {
  drawClickSuppressedRef.current = value;
  setDrawClickSuppressed(value);
};

const updateControlPointSessionState = (shell: ControlPointShell, busy: boolean) => {
  if (busy) controlPointBusyShellsRef.current.add(shell);
  else controlPointBusyShellsRef.current.delete(shell);
  const active = controlPointBusyShellsRef.current.size > 0;
  controlPointSessionBusyRef.current = active;
  setControlPointSessionBusy(active);
};

const updateControlPointDrawSuppression = (shell: ControlPointShell, suppressed: boolean) => {
  if (suppressed) controlPointSuppressionShellsRef.current.add(shell);
  else controlPointSuppressionShellsRef.current.delete(shell);
  setDrawClickSuppressedImmediate(controlPointSuppressionShellsRef.current.size > 0);
};

const clearControlPointSessionState = () => {
  controlPointBusyShellsRef.current.clear();
  controlPointSuppressionShellsRef.current.clear();
  controlPointSessionBusyRef.current = false;
  setControlPointSessionBusy(false);
  setDrawClickSuppressedImmediate(false);
};

const closeControlPointSessions = () => {
  const handles = [controlPointsTDesktopRef.current, controlPointsTCompactRef.current];
  if (handles.some((handle) => handle && !handle.requestCloseAndClear?.())) return false;
  clearControlPointSessionState();
  return true;
};

// The stable Leaflet listener delegates to this ref. The function is replaced
// every render, eliminating stale multipart/hole state from map clicks.
const onMapDrawClickRef = useRef<(event: L.LeafletMouseEvent) => void>(() => undefined);


// ControlPointsT 开启时强制锁定“显示控制点”=true，且不可关闭
const [showDraftControlPointsLocked, setShowDraftControlPointsLocked] = useState(false);



// draft 内真正承载“当前正在编辑/绘制”的那一层（保证容器1永远只有一份图形）
const draftGeomRef = useRef<L.LayerGroup | null>(null);

// ======== 辅助线工具（通用高优先级贴线） ========
const assistLineToolsRef = useRef<AssistLineToolsHandle | null>(null);

// =====featureInfo=== draft 内额外覆盖层：最新点击端点 + 控制点预览 ========
const draftEndpointRef = useRef<L.LayerGroup | null>(null);
const draftVertexOverlayRef = useRef<L.LayerGroup | null>(null);
// Independent of rule-driven layers: multipart labels are an editor-only,
// non-interactive overlay with the shared BUD-like visual preset.
const multipartLabelOverlayRef = useRef<L.LayerGroup | null>(null);

// ======== 绘制态光标：只在“本模块设置过”时才负责清理，避免干扰其它工具 ========
const drawCursorOwnedRef = useRef(false);

// ======== “显示控制点 / 显示控制点坐标”开关 ========
const [showDraftControlPoints, setShowDraftControlPoints] = useState(false);
const [showDraftControlPointCoords, setShowDraftControlPointCoords] = useState(false);

// 临时输出：默认关闭；仅 drawMode!=none 且 subType=默认 时允许展开
const [tempOutputOpen, setTempOutputOpen] = useState(false);

useEffect(() => {
  if (drawMode === 'none' || subType !== '默认') {
    setTempOutputOpen(false);
  }
}, [drawMode, subType]);


// ======== JSON 导出窗口（替代 alert/print） ========
const [jsonPanelOpen, setJsonPanelOpen] = useState(false);
const [jsonPanelText, setJsonPanelText] = useState('');
const [jsonExportSubType, setJsonExportSubType] = useState<string>('__ALL__');

type TempRuleSource = {
  uid: string;
  worldId: string;
  label?: string;
  enabled: boolean;
  items: any[];
  picturesById?: Record<string, Array<{ source?: 'pub' | 'dat' | 'formal' | 'external'; url?: string; filename?: string; relativePath?: string }>>;
};

// ======== “临时挂载(全局)”只读模式（模块化开关，便于后续移除） ========
const [tempMountAllActive, setTempMountAllActive] = useState(false);
const TEMP_MOUNT_READONLY_REASON = '临时挂载模式下仅可查看，无法编辑或保存。';
const isTempMountReadonly = tempMountAllActive;
const guardTempMountReadonly = () => {
  if(writeBlocked()){window.alert(webMessage('web.MeasuringModule.dff2e1433421'));return true;}
  if (!isTempMountReadonly) return false;
  window.alert(TEMP_MOUNT_READONLY_REASON);
  return true;
};

// ======== 临时挂载：全局ID冲突检查遮罩（<1s 不显示） ========
const [tempMountIdCheckOpen, setTempMountIdCheckOpen] = useState(false);
const [tempMountIdCheckText, setTempMountIdCheckText] = useState('正在对比要素ID...');

// ======== 临时挂载：ID 冲突确认弹窗（替代 window.confirm，保证可用性与可控性） ========
const [tempMountConflictOpen, setTempMountConflictOpen] = useState(false);
const [tempMountConflictText, setTempMountConflictText] = useState<string>('');
const [tempMountConflictAllowOverride, setTempMountConflictAllowOverride] = useState(false);
const [tempMountFormatBlocked, setTempMountFormatBlocked] = useState(false);
const [tempMountPendingLayers, setTempMountPendingLayers] = useState<LayerType[] | null>(null);
const [tempMountPendingOverrideIds, setTempMountPendingOverrideIds] = useState<string[]>([]);


type SpecialDraftMode =
  | 'none'
  | 'merge-point-platform-station'
  | 'merge-polygon-outline-building';

const [specialDraftMode, setSpecialDraftMode] = useState<SpecialDraftMode>('none');

const [mergePointPSDraft, setMergePointPSDraft] = useState<MergePointPlatformStationDraft>({
  platforms: [],
  station: null,
});

const [mergePolygonOBDraft, setMergePolygonOBDraft] = useState<MergePolygonOutlineBuildingDraft>({
  outline: null,
  building: null,
});

const resetSpecialDrafts = () => {
  setSpecialDraftMode('none');
  setMergePointPSDraft({ platforms: [], station: null });
  setMergePolygonOBDraft({ outline: null, building: null });
};

const hasSpecialDraftData = () => {
  const hasBundleData = (b: any) => {
    if (!b) return false;
    const values = b.values ?? {};
    const groups = b.groups ?? {};
    const hasValues = Object.values(values).some((v: any) => {
      if (v === null || v === undefined) return false;
      if (typeof v === 'string') return v.trim().length > 0;
      if (typeof v === 'number') return true;
      if (typeof v === 'boolean') return v;
      return Boolean(v);
    });
    const hasGroups = Object.values(groups).some((v: any) => Array.isArray(v) ? v.length > 0 : Boolean(v));
    return hasValues || hasGroups;
  };

  if (specialDraftMode === 'merge-point-platform-station') {
    if ((mergePointPSDraft.platforms ?? []).some(hasBundleData)) return true;
    if (hasBundleData(mergePointPSDraft.station)) return true;
  }
  if (specialDraftMode === 'merge-polygon-outline-building') {
    if (hasBundleData(mergePolygonOBDraft.outline)) return true;
    if (hasBundleData(mergePolygonOBDraft.building)) return true;
  }
  return false;
};

const requestExitSpecialDraftIfNeeded = (next: () => void) => {
  if (specialDraftMode !== 'none' && hasSpecialDraftData()) {
    if (!confirm(webMessage('web.MeasuringModule.c80bdc327ff7'))) return;
  }
  next();
};




// ===== 外部 closeSignal：视同“结束测绘” =====
// 关键点：
// 1) 忽略首次挂载（避免刷新时误触发）
// 2) 只有在“测绘已开启 或 当前存在测绘内容/编辑/绘制”时才确认
const closeSignalInitRef = useRef(false);
const lastCloseSignalRef = useRef<any>(undefined);

useEffect(() => {
  if (closeSignal === undefined) return;

  // 忽略首次挂载拿到的初始值（解决：刷新就弹）
  if (!closeSignalInitRef.current) {
    closeSignalInitRef.current = true;
    lastCloseSignalRef.current = closeSignal;
    return;
  }

  // 防重复：同一个 closeSignal 值不重复处理
  if (closeSignal === lastCloseSignalRef.current) return;
  lastCloseSignalRef.current = closeSignal;

  // 只有在“测绘开启/有内容”时才需要确认
  const hasMeasuringContent =
    measuringActive ||
    (layersRef.current?.length ?? 0) > 0 ||
    drawing ||
    editingLayerId !== null ||
    tempPoints.length > 0;

  if (!hasMeasuringContent) return;

  // 统一走同一个确认入口（避免你现在两套 confirm 文案/逻辑）
  confirmExitAndClear('结束测绘');
}, [closeSignal, measuringActive, drawing, editingLayerId, tempPoints.length]);



// 下拉菜单开关（仅再次点击“测绘”主按钮才收回）
const workspaceSidebar = useContext(WorkspaceSidebarContext);
const layersInSidebar = Boolean(workspaceSidebar?.enabled);
const workspaceMapRight = workspaceSidebar?.mapRight;
const [measureDropdownOpen, setMeasureDropdownOpen] = useState(false);
const [measureDropdownDesktop, setMeasureDropdownDesktop] = useState(false);
const [measureDropdownRect, setMeasureDropdownRect] = useState<{ top: number; right: number } | null>(null);
const measureLauncherRef = useRef<HTMLDivElement | null>(null);
const lastOpenSignalRef = useRef(0);
const {
  portalRoot: measureDropdownPortalRoot,
  effectiveZIndex: measureDropdownZIndex,
  emitFocused: focusMeasureDropdown,
} = useDesktopWindowStackLayer({
  id: 'measuring-launcher-dropdown',
  enabled: measureDropdownDesktop && measureDropdownOpen,
  autoFocusOnEnable: false,
});

useEffect(() => {
  const checkDesktop = () => setMeasureDropdownDesktop(window.innerWidth >= 640);
  checkDesktop();
  window.addEventListener('resize', checkDesktop);
  return () => window.removeEventListener('resize', checkDesktop);
}, []);

const updateMeasureDropdownRect = () => {
  const rect = launcherAnchorRef?.current?.getBoundingClientRect()
    ?? measureLauncherRef.current?.getBoundingClientRect();
  if (!rect) return;
  const width = 176;
  const margin = 8;
  const right = Math.max(8, window.innerWidth - rect.right);
  const top = Math.min(
    Math.max(8, rect.bottom + margin),
    Math.max(8, window.innerHeight - 8)
  );
  const maxRight = Math.max(8, window.innerWidth - width - 8);
  setMeasureDropdownRect({ top, right: Math.min(right, maxRight) });
};

useEffect(() => {
  if (!measureDropdownOpen || !measureDropdownDesktop) return;
  updateMeasureDropdownRect();
  focusMeasureDropdown();

  const handleViewportChange = () => updateMeasureDropdownRect();
  const anchor = launcherAnchorRef?.current;
  const observer = anchor ? new ResizeObserver(handleViewportChange) : null;
  if (anchor) observer?.observe(anchor);
  window.addEventListener('resize', handleViewportChange);
  window.addEventListener('scroll', handleViewportChange, true);
  return () => {
    observer?.disconnect();
    window.removeEventListener('resize', handleViewportChange);
    window.removeEventListener('scroll', handleViewportChange, true);
  };
}, [focusMeasureDropdown, measureDropdownDesktop, measureDropdownOpen, workspaceMapRight]);

useEffect(() => {
  const next = openSignal ?? 0;
  if (next === lastOpenSignalRef.current) return;
  lastOpenSignalRef.current = next;
  setMeasureDropdownOpen(true);
}, [openSignal]);

const toggleMeasureDropdownUi = () => {
  setMeasureDropdownOpen((v) => {
    const next = !v;
    if (next) {
      window.setTimeout(() => {
        updateMeasureDropdownRect();
        focusMeasureDropdown();
      }, 0);
    }
    return next;
  });
};

const toggleMeasureDropdown = () => {
  // A dormant mapping editor must never open its menu directly while another
  // workspace is active; the host coordinates admission first.
  if (!measuringActive && !isReviewWorkspace && onRequestOpen) {
    onRequestOpen();
    return;
  }
  toggleMeasureDropdownUi();
};

const clearCurrentWorkspace = () => {
  // 退出测绘时：若仍处于“临时挂载”模式，必须先关闭挂载（并触发规则图层重载）
  // 目标：避免退出测绘后仍残留挂载源，导致后续世界/数据处理混乱。
  const previewSources = readTemporaryRuleSources();
  const previousEntries = Array.isArray(previewSources[currentWorldId]) ? previewSources[currentWorldId] : [];
  const previewPrefix = `${currentWorldId}::layer-`;
  writeTemporaryRuleSources({
    ...previewSources,
    [currentWorldId]: previousEntries.filter((entry) => !String(entry?.uid ?? '').startsWith(previewPrefix)),
  });
  clearTempRuleOverrideIdsForWorld();
  clearTempRuleDeleteIdsForWorld();
  setTempMountAllActive(false);

  // 退出测绘：强制关闭并清空“曲线输入”临时容器（避免残留与抑制状态遗留）
  curveInputTRef.current?.requestCloseAndClear?.();
  shapeInputRef.current?.requestCloseAndClear();
  pointSequenceRef.current.stop();setInsertionPicking(false);setInsertionOpen(false);

  // 关闭测绘与面板
  setMeasuringActive(false);
  setMeasureDropdownOpen(false);
  setImportPanelOpen(false);

  // 退出测绘时：模式与工作流一并复位
  setMeasuringVariant('full');
  setWorkflowRunning(false);

  // 复位要素类型/附加信息选择状态（避免残留）
  resetFeatureSelectionState();

  // 清空测绘图层（fixed + draft）及状态
  clearAllLayers();

  // 额外确保草稿容器也清掉（避免残留）
  draftGeomRef.current?.clearLayers();

  // 退出绘制/编辑态（双保险）
  setDrawing(false);
  setDrawMode('none');
  setTempPoints([]);
  setRedoStack([]);
  setEditingLayerId(null);

  // Review and mapping never share a draft lifetime.  A confirmed transition
  // must also discard the package-only state which has no Leaflet layer.
  setRelayPackageDraft(createEmptyRelayPackageDraft());
  setRelayPackageExportOpen(false);
  setDeletePanelOpen(false);
  setDeleteMapPickEnabled(false);
  setDeletePickPanelOpen(false);
  setDeletePickCandidate(null);
  setDeletePickedCandidate(null);
  setPicturePanelOpen(false);
  setPicturePanelLayerId(null);
  reviewBaselineSignatureRef.current = null;
  reviewJustLoadedRef.current = false;
  reviewDirtyRef.current = false;
  setReviewActionDirty(false);
  onReviewDirtyChange?.(false);

  return true;
};

const confirmExitAndClear = async (actionLabel: string) => {
  // 统一二次确认：任何“退出测绘并清理图层”的入口都走这里。
  // A portal is used so that every active floating panel is covered.
  const ok = await requestExternalClearConfirmation(actionLabel);
  return ok ? clearCurrentWorkspace() : false;
};

useImperativeHandle(ref, () => ({
  getCommittedFeatures: () => layersRef.current.flatMap(layer => layer.jsonInfo?.featureInfo ? [structuredClone(layer.jsonInfo.featureInfo)] : []),
  requestCloseAndClear: async (actionLabel?: string) => {
    const label = (actionLabel ?? '关闭测绘').trim() || '关闭测绘';

    const hasMeasuringContent =
      measuringActive ||
      (layersRef.current?.length ?? 0) > 0 ||
      drawing ||
      editingLayerId !== null ||
      tempPoints.length > 0 ||
      tempMountAllActive;

    if (isReviewWorkspace) {
      if (!hasMeasuringContent && !reviewSession?.packageId && !reviewDirtyRef.current) return true;
      const confirmed = await requestExternalClearConfirmation(label, reviewDirtyRef.current ? 'review-dirty' : 'simple');
      return confirmed ? clearCurrentWorkspace() : false;
    }
    if (!hasMeasuringContent) {
      setMeasureDropdownOpen(false);
      return true;
    }
    return confirmExitAndClear(label);
  },
  toggleLauncherMenu: () => {
    if (!isReviewWorkspace) toggleMeasureDropdownUi();
  },
  confirmReviewPackageReplacement: async (actionLabel?: string) => {
    if (!isReviewWorkspace || !reviewSession?.packageId) return true;
    const label = (actionLabel ?? '切换审核包').trim() || '切换审核包';
    return requestExternalClearConfirmation(label, reviewDirtyRef.current ? 'review-dirty' : 'simple');
  },
}));

// ===== 模式切换（完整 <-> 快捷） =====
// 目标：
// 1) 测绘已开启时，允许在下拉菜单内切换另一种模式
// 2) 若存在“未完成编辑/未完成工作流/合一草稿”等临时内容，则提示确认
// 3) 模式切换仅清理临时容器（workflow + draft + 编辑/绘制态），不删除 fixed 图层与图层管理区内容

const hasUnsavedWorkForVariantSwitch = () => {
  // ① 编辑/绘制中的临时几何
  const hasFullTemp = drawing || editingLayerId !== null || tempPoints.length > 0;

  // ② 快捷工作流的运行态
  const hasWorkflowTemp = workflowRunning;

  // ③ “合一”草稿（内部有附加信息/未提交）
  const hasSpecial = specialDraftMode !== 'none' && hasSpecialDraftData();

  // ④ 兜底：若草稿容器仍有内容，也视为未完成（避免边界残留）
  const hasDraftLayers =
    (draftGeomRef.current?.getLayers?.().length ?? 0) > 0 ||
    (draftEndpointRef.current?.getLayers?.().length ?? 0) > 0 ||
    (draftVertexOverlayRef.current?.getLayers?.().length ?? 0) > 0;

  // ⑤ 兜底：快捷工作流预览容器仍有内容
  const hasWorkflowPreview = workflowPreviewMapRef.current.size > 0;

  return hasFullTemp || hasWorkflowTemp || hasSpecial || hasDraftLayers || hasWorkflowPreview;
};

const clearTemporaryForVariantSwitch = () => {
  fullFrozenRef.current=false;worldReadOnlyRef.current=false;completeArrayOpenRef.current=false;completeArrayEpoch.current++;setCompleteArray(null);
  // 仅清理临时容器：workflow + draft + 编辑/绘制态；不清 fixedRoot 与 layers
  workflowRootRef.current?.clearLayers();
  workflowPreviewMapRef.current.clear();
  clearDraftOverlays();

  // 曲线输入也属于临时容器
  curveInputTRef.current?.requestCloseAndClear?.();
  shapeInputRef.current?.requestCloseAndClear();
  pointSequenceRef.current.stop();setInsertionPicking(false);setInsertionOpen(false);

  // 编辑/绘制态复位
  setTempPoints([]);
  setRedoStack([]);
  if(editingLayerId!==null)syncFixedRoot(layersRef.current,null);
  setEditingLayerId(null);
  setDrawing(false);
  setDrawMode('none');
  resetWorkflowStyleEditorState();

  // 工作流态复位
  setWorkflowRunning(false);

  // 控制点显示复位（避免切换后意外常显）
  setShowDraftControlPoints(false);
  setShowDraftControlPointCoords(false);
  clearControlPointSessionState();
  setShowDraftControlPointsLocked(false);

  // 合一草稿复位
  if (specialDraftMode !== 'none') setSpecialDraftMode('none');
};

const switchMeasuringVariantFromMenu = (target: 'full' | 'workflow') => {
  if (!measuringActive) return;
  if (target === measuringVariant) {
    // 仍收起菜单，避免用户误以为没有响应
    setMeasureDropdownOpen(false);
    return;
  }

  const label = target === 'full' ? webMessage('web.MeasuringModule.413088d3b1a0') : webMessage('web.MeasuringModule.844b89105482');

  const doSwitch = () => {
    // 切换时建议关闭导入面板，避免 UI 残留
    setImportPanelOpen(false);
    clearTemporaryForVariantSwitch();
    setMeasuringVariant(target);
    setMeasureDropdownOpen(false);
  };

  // 若存在未完成内容：提示确认（文案与“关闭时”保持同类语义，但仅清理临时/切断工作流）
  if (hasUnsavedWorkForVariantSwitch()) {
    const ok = window.confirm(webMessage('web.MeasuringModule.d438b202d574',{value0:String(label)}));
    if (!ok) return;
  }

  // “合一”模式需额外确认（其内部附加信息不应静默丢弃）
  requestExitSpecialDraftIfNeeded(doSwitch);
};

const startMeasuringFromMenu = (variant: 'full' | 'workflow') => {
  if (measuringActive) return;

  // 打开测绘时：通知外部关闭“测量工具”
  onBecameActive?.();

  // 进入测绘前清空
  clearAllLayers();

  // 复位要素类型/附加信息选择状态（避免上一次编辑残留）
  resetFeatureSelectionState();

  setMeasuringVariant(variant);
  setWorkflowRunning(false);
  setMeasuringActive(true);
};

const endMeasuringFromMenu = () => {
  // 结束测绘：必须二次确认 + 清理
  confirmExitAndClear('结束测绘');
};


  const closeMeasuringUI = () => {
    if (isReviewWorkspace) {
      // The detail panel owns the loaded package. Closing its bound layer
      // manager must always be explicit: a dirty package offers save/discard;
      // a clean package asks for a simple close confirmation.
      void (async () => {
        const confirmed = await requestExternalClearConfirmation('关闭审核图层管理', reviewDirtyRef.current ? 'review-dirty' : 'simple');
        if (confirmed && clearCurrentWorkspace()) onReviewExitRequested?.();
      })();
      return;
    }
  // 右上角 X：也视同“退出测绘并清理”，必须二次确认
  confirmExitAndClear('退出测绘');
};






useEffect(() => {
  if (!leafletMapRef.current) return;
  const map = leafletMapRef.current;

  if (!fixedRootRef.current) {
    fixedRootRef.current = L.layerGroup().addTo(map);
  }
  if (!workflowRootRef.current) {
    // 置于 fixed 之上、draft 之下
    workflowRootRef.current = L.layerGroup().addTo(map);
  }
  if (!draftRootRef.current) {
    // 草稿层置于最上层
    draftRootRef.current = L.layerGroup().addTo(map);
  }


  // 1) 草稿几何（线/面/点）
  if (!draftGeomRef.current) {
    draftGeomRef.current = L.layerGroup();
    draftRootRef.current.addLayer(draftGeomRef.current);
  }

  // 2) 最新点击端点指示（只保留一个）
  if (!draftEndpointRef.current) {
    draftEndpointRef.current = L.layerGroup();
    draftRootRef.current.addLayer(draftEndpointRef.current);
  }

  // 3) 控制点预览（显示控制点/坐标）
  if (!draftVertexOverlayRef.current) {
    draftVertexOverlayRef.current = L.layerGroup();
    draftRootRef.current.addLayer(draftVertexOverlayRef.current);
  }
  if (!multipartLabelOverlayRef.current) {
    multipartLabelOverlayRef.current = L.layerGroup();
    draftRootRef.current.addLayer(multipartLabelOverlayRef.current);
  }
}, [mapReady]);



// ========= 地图点击监听（绘制模式） =========

// ========= 删除要素选择模式（Rules 专用命中链路） =========
const buildDeleteCandidateFromRuleFeature = (feature: FeatureRecord | null | undefined) => {
  const fi = feature?.featureInfo as any;
  const cls = String(fi?.Class ?? '').trim();
  const { idValue } = pickIdFieldValue(fi, cls);
  const id = String(idValue ?? '').trim();
  if (!id) return null;
  const name = String(fi?.Name ?? fi?.Label ?? '').trim() || id;
  return { ID: id, Name: name, className: cls, worldId: resolveRelayPackageWorldId(fi?.World, currentWorldId) };
};

useEffect(() => {
  const active = Boolean(deletePanelOpen && deletePickPanelOpen && deleteMapPickEnabled);
  if (typeof window === 'undefined') return;
  if (deletePickModeOwnedRef.current === active) return;
  deletePickModeOwnedRef.current = active;
  window.dispatchEvent(new CustomEvent('ria:delete-pick-mode', { detail: { active } }));
}, [deletePanelOpen, deletePickPanelOpen, deleteMapPickEnabled]);

useEffect(() => {
  return () => {
    if (typeof window === 'undefined') return;
    if (!deletePickModeOwnedRef.current) return;
    deletePickModeOwnedRef.current = false;
    window.dispatchEvent(new CustomEvent('ria:delete-pick-mode', { detail: { active: false } }));
  };
}, []);

useEffect(() => {
  if (typeof window === 'undefined') return;
  const active = Boolean(deletePanelOpen && deletePickPanelOpen && deleteMapPickEnabled);
  if (!active) return;

  const handler = (ev: Event) => {
    const feature = (ev as CustomEvent<any>)?.detail?.feature as FeatureRecord | undefined;
    const picked = buildDeleteCandidateFromRuleFeature(feature);
    if (!picked) return;
    const currentDeleteIds = new Set(relayPackageDraft.deleteMarks.map((x) => x.ID));
    if (currentDeleteIds.has(picked.ID)) return;
    setDeletePickCandidate({ ...picked });
  };

  window.addEventListener('ria:delete-pick-feature', handler as EventListener);
  return () => window.removeEventListener('ria:delete-pick-feature', handler as EventListener);
}, [deletePanelOpen, deletePickPanelOpen, deleteMapPickEnabled, relayPackageDraft.deleteMarks]);

useEffect(() => {
  const map = leafletMapRef.current;
  if (!map) return;

  const handleClick = (e: L.LeafletMouseEvent) => {
    if (!mapDraftInputActiveRef.current || writeBlocked()) return;
    // 坐标预览或插入选择器占用地图时，禁止主绘制加点
    if (curveInputFrozenRef.current || shapeInputOpenRef.current || insertionPickingRef.current) return;

    // ControlPointsT can exist in desktop and compact shells concurrently.
    // The aggregate ref is updated synchronously by either shell.
    if (controlPointSessionBusyRef.current) return;
    if (drawClickSuppressedRef.current) return;

    onMapDrawClickRef.current(e);
  };

  map.on('click', handleClick);
  return () => {
    map.off('click', handleClick);
  };
}, [mapReady]);


 
 
useEffect(() => {
  const map = leafletMapRef.current;
  if (!map) return;

  const el = map.getContainer();
  const shouldShow = measuringActive && drawing && drawMode !== 'none';

  if (shouldShow) {
    // 只有在当前没有其它工具占用 cursor 时，才设置
    if (!el.style.cursor) {
      el.style.cursor = 'crosshair';
      drawCursorOwnedRef.current = true;
    }
    return;
  }

  // 仅当“本模块设置过”才清理，避免把其它模式的 cursor 清掉
  if (drawCursorOwnedRef.current) {
    el.style.cursor = '';
    drawCursorOwnedRef.current = false;
  }
}, [measuringActive, drawing, drawMode]);

 
const clearDraftOverlays = () => {
  draftGeomRef.current?.clearLayers();
  draftEndpointRef.current?.clearLayers();
  draftVertexOverlayRef.current?.clearLayers();
  multipartLabelOverlayRef.current?.clearLayers();
};

const updateLatestEndpointMarker = (p: { x: number; z: number }, color: string) => {
  const proj = projectionRef.current;
  const g = draftEndpointRef.current;
  if (!proj || !g) return;

  g.clearLayers();

  const ll = proj.locationToLatLng(p.x, 64, p.z);
  L.circleMarker(ll, {
    radius: 6,
    color: '#ffffff',
    weight: 2,
    fillColor: color,
    fillOpacity: 1,
  }).addTo(g);
};



const validateCompletedCoordinates = (coords: WorldPoint[]) => drawModeRef.current==='none'?'当前没有可写几何':validateActiveMultipartCoords(coords)??validateMultipartGeometry(buildCurrentMultipartGeometry(drawModeRef.current,coords));

const getManualInputToken = () => JSON.stringify([coordinateContextKey,pointSequenceRef.current.anchor]);

const getCoordinateInputToken = () => JSON.stringify([drawingEpochRef.current, drawModeRef.current, currentWorldId, editingLayerId, activeMultipartPartRef.current, editSelectedInnerSpaceRef.current, activeInnerSpaceRef.current, pointSequenceRef.current.ids, pointSequenceRef.current.anchor, pointSequenceRef.current.cursor]);

const validateCoordinateInput = (points: WorldPoint[], token?: string): string | undefined => {
  if (writeBlocked() || isTempMountReadonly || !mapDraftInputActiveRef.current || showMultipartPartLabelsRef.current || controlPointSessionBusyRef.current) return webMessage('web.MeasuringModule.35faef689ce9');
  if (token !== undefined && token !== getCoordinateInputToken()) return webMessage('web.MeasuringModule.3b47b6a89706');
  if (!points.length || points.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.z) || (point.y !== undefined && !Number.isFinite(point.y)))) return '输入序列包含无效坐标。';
  const candidate = drawModeRef.current === 'point' ? points.slice(0, 1) : pointSequenceRef.current.candidate(points, drawModeRef.current === 'polygon').points;
  const error = validateActiveMultipartCoords(candidate); if (error) return error;
  // A generated outline is a completed shape, unlike the first clicks of an
  // unfinished draft. Validate its entire combination, including retained holes.
  if (token !== undefined) return validateCompletedCoordinates(candidate);
};

const commitCoordinatePoints = (points: WorldPoint[], grouped = false, token?: string): boolean => {
  const error = validateCoordinateInput(points, token);
  if (error) { setMultipartInputError(error); return false; }
  const sequence = pointSequenceRef.current;
  const batches = grouped || drawModeRef.current === 'point' ? [points] : points.map(point => [point]);
  for (const batch of batches) {
    const before = workflowBridge.getDrawingDraft?.(); if (!before) return false;
    const sequenceBefore = sequence.snapshot();
    let next: WorldPoint[];
    if (drawModeRef.current === 'point') { next = batch.slice(0, 1); sequence.sync(next); }
    else next = sequence.append(batch, drawModeRef.current === 'polygon');
    if (multipartEnabledRef.current) persistActiveEditorCoords(next);
    writeInternally(() => setTempPoints(next));
    const after = workflowBridge.getDrawingDraft?.(); if (!after) return false;
    completeHistory.current.undo.push({ before, after, sequenceBefore, sequenceAfter: sequence.snapshot() });
  }
  completeHistory.current.redo = []; setRedoStack([]); setHistoryRevision(value => value + 1); setMultipartInputError('');
  drawDraftGeometry(tempPointsRef.current, drawModeRef.current, drawColorRef.current);
  const last = points[points.length - 1]; if (last) updateLatestEndpointMarker(last, drawColorRef.current);
  return true;
};

const commitWholeCoordinates = (coords: WorldPoint[]): boolean => {
  if (writeBlocked() || isTempMountReadonly || !acceptActiveMultipartCoords(coords)) return false;
  const error = validateCompletedCoordinates(coords);
  if (error) { setMultipartInputError(error); return false; }
  if(equalPoints(tempPointsRef.current,coords))return true;
  const before = workflowBridge.getDrawingDraft?.(); if (!before) return false;
  const sequenceBefore = pointSequenceRef.current.snapshot();
  if (multipartEnabledRef.current) persistActiveEditorCoords(coords);
  setTempPoints(coords);
  const after = workflowBridge.getDrawingDraft?.();
  if (after) completeHistory.current.undo.push({ before, after, sequenceBefore, sequenceAfter: pointSequenceRef.current.snapshot() });
  completeHistory.current.redo = []; setRedoStack([]); setHistoryRevision(value => value + 1);
  drawDraftGeometry(coords, drawModeRef.current, drawColorRef.current); draftEndpointRef.current?.clearLayers(); return true;
};

const onMapDrawClick = (e: L.LeafletMouseEvent) => {
  // This remains the final guard for direct calls and for a listener that
  // survives React transitions.  Idle map clicks must never mutate drafts.
  if (!mapDraftInputActiveRef.current) return;
  if (showMultipartPartLabelsRef.current) return;
  // 坐标预览或插入选择器占用地图时，禁止主绘制加点
  if (curveInputFrozenRef.current || shapeInputOpenRef.current || insertionPickingRef.current) return;

  // Double protection for direct calls as well as Leaflet's stable listener.
  if (controlPointSessionBusyRef.current) return;
  if (drawClickSuppressedRef.current) return;

  const proj = projectionRef.current;
  if (!proj) return;

  const loc = proj.latLngToLocation(e.latlng, 64);
  let newPoint = { x: loc.x, z: loc.z };

  // ① 辅助线：高优先级贴线
  const assist = assistLineToolsRef.current;
  if (assist?.isEnabled?.()) {
    const r = assist.transformWorldPoint?.(newPoint);
    if (r?.point) newPoint = r.point;
  }

  // ② 网格化（整数 / 0.5 / 强制中心）：在“辅助线修正”之后立刻对点击坐标做修正
  newPoint = snapWorldPointByMode(newPoint);

  commitCoordinatePoints([newPoint]);
};

onMapDrawClickRef.current = onMapDrawClick;

const onManualPointSubmit = (v: { x: number; y: number; z: number }, token?:string) => {
  if(token!==undefined&&token!==getManualInputToken()){setMultipartInputError(webMessage('web.MeasuringModule.5f230c52620e'));return false;}
  if(writeBlocked())return false;
  if (showMultipartPartLabelsRef.current) return false;
  if (!measuringActive || !drawing || drawMode === 'none') return false;
  if (curveInputFrozenRef.current || shapeInputOpenRef.current || insertionPickingRef.current) return false;
  if (controlPointSessionBusyRef.current) return false;
  if (drawClickSuppressedRef.current) return false;

  const success=commitCoordinatePoints([{x:v.x,z:v.z,y:v.y}]);
  if(success&&drawMode==='point')setFeatureInfo((prev:any)=>({...prev,elevation:v.y}));
  return success;
};



 // ========= 容器1：绘制/编辑专用 =========
 const drawDraftGeometry = (
   coords: { x: number; z: number }[],
   mode: 'none' | 'point' | 'polyline' | 'polygon',
   color: string
 ) => {
   const proj = projectionRef.current;
   const draft = draftGeomRef.current;
   if (!proj || !draft) return;
 
   draft.clearLayers();
   color = fixedDrawingColor(drawingColorHintRef.current ?? color);
 
  if (mode === 'none') return;

  // Keep every non-selected multipart component visible while the legacy
  // tools edit only `coords`. The active component/ring is drawn below with
  // the normal solid style; retained components are a non-interactive dashed
  // reference and can never receive accidental control-point edits.
  const draftMultipart = multipartEnabledRef.current ? multipartDraftRef.current : null;
  const activePart = activeMultipartPartRef.current;
  const editingHole = editSelectedInnerSpaceRef.current;
  const referenceStyle = { color, weight: 2.25, opacity: 0.72, fillOpacity: 0.08, dashArray: '8 6', interactive: false } as L.PathOptions;
  const referenceHaloStyle = { color, weight: 4.75, opacity: 0.12, interactive: false } as L.PathOptions;
  const projectReference = (point: { x: number; y: number; z: number }) => proj.locationToLatLng(point.x, 64, point.z);
  if (draftMultipart?.type === 'Point' && mode === 'point') {
    draftMultipart.parts.forEach((point, index) => {
      if (index === activePart || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return;
      L.circleMarker(projectReference(point), { color, fillColor: color, radius: 5, opacity: 0.45, fillOpacity: 0.2, dashArray: '5 7', interactive: false }).addTo(draft);
    });
  } else if (draftMultipart?.type === 'LineString' && mode === 'polyline') {
    draftMultipart.parts.forEach((part, index) => {
      if (index === activePart || part.length < 2) return;
      const latLngs = part.map(projectReference);
      L.polyline(latLngs, referenceHaloStyle).addTo(draft);
      L.polyline(latLngs, referenceStyle).addTo(draft);
    });
  } else if (draftMultipart?.type === 'Polygon' && mode === 'polygon') {
    draftMultipart.parts.forEach((component, partIndex) => {
      const [outer, ...holes] = component;
      if (outer?.length >= 3) {
        const polygon = [outer, ...holes.filter((hole) => hole.length >= 3)].map((ring) => ring.map(projectReference));
        L.polygon(polygon, {
          color: 'transparent',
          weight: 0,
          fillColor: color,
          fillOpacity: partIndex === activePart ? 0.13 : 0.065,
          fillRule: 'evenodd',
          interactive: false,
        }).addTo(draft);
      }
      component.forEach((ring, ringIndex) => {
        if (ring.length < 2) return;
        const closed = [...ring, ring[0]].map(projectReference);
        const editingCurrentRing = partIndex === activePart && (
          (editingHole && ringIndex === activeInnerSpaceRef.current + 1)
          || (!editingHole && ringIndex === 0)
        );
        // The live ring is painted once below with a solid editing style. Do
        // not paint its stale dashed counterpart beneath it.
        if (editingCurrentRing) return;
        const activeOuterForHole = partIndex === activePart && editingHole && ringIndex === 0;
        // Holes belong to the selected feature, so they inherit its chosen
        // drawing colour; styling (dash/opacity) distinguishes their role.
        const ringColor = color;
        const halo = activeOuterForHole
          ? { color: ringColor, weight: 6.5, opacity: 0.3, interactive: false }
          : { color: ringColor, weight: 4, opacity: partIndex === activePart ? 0.17 : 0.08, interactive: false };
        L.polyline(closed, halo).addTo(draft);
        L.polyline(closed, {
          color: ringColor,
          weight: activeOuterForHole ? 3.4 : 2.25,
          opacity: partIndex === activePart ? 0.84 : 0.62,
          dashArray: activeOuterForHole ? undefined : '8 6',
          interactive: false,
        }).addTo(draft);
      });
    });
  }
  if (coords.length === 0) return;
 
   const latlngs = coords.map(p => proj.locationToLatLng(p.x, 64, p.z));
 
   if (mode === 'point') {
     latlngs.forEach(ll => {
       L.circleMarker(ll, { color, fillColor: color, radius: 6 }).addTo(draft);
     });
   } else if (mode === 'polyline') {
     L.polyline(latlngs, { color, weight: 4, opacity: 0.96 }).addTo(draft);
   } else if (mode === 'polygon') {
    if (latlngs.length > 2 && !editingHole) L.polygon(latlngs, { color, weight: 3.25, fillColor: color, fillOpacity: 0.16 }).addTo(draft);
    else L.polyline([...latlngs, ...(latlngs.length > 2 ? [latlngs[0]] : [])], { color, weight: 3.25, dashArray: undefined }).addTo(draft);
   }
 };
 
// Editor labels deliberately use the shared label-style factory but live in a
// separate non-interactive layer. They are therefore a CairnMap capability,
// not a RIA/BUD rule-rendering side effect.
useEffect(() => {
  const projection = projectionRef.current;
  const overlay = multipartLabelOverlayRef.current;
  if (!projection || !overlay) return;
  overlay.clearLayers();
  if (!showMultipartPartLabels || !multipartEnabled || !multipartDraftRef.current) return;

  const labelAt = (coords: Array<{ x: number; y: number; z: number }>, text: string) => {
    if (!coords.length) return;
    const finite = coords.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.z));
    if (!finite.length) return;
    const anchor = finite.reduce((sum, point) => ({ x: sum.x + point.x, z: sum.z + point.z }), { x: 0, z: 0 });
    const latLng = projection.locationToLatLng(anchor.x / finite.length, 64, anchor.z / finite.length);
    L.marker(latLng, {
      interactive: false,
      keyboard: false,
      icon: makeLabelDivIcon('gm-outline-bold', text, { placement: 'center', withDot: false, interactive: false }),
    }).addTo(overlay);
  };

  const geometry = multipartDraftRef.current;
  if (geometry.type === 'Point') {
    geometry.parts.forEach((part, index) => labelAt([part], `部件 ${index + 1}`));
    return;
  }
  if (geometry.type === 'LineString') {
    geometry.parts.forEach((part, index) => labelAt(part, `部件 ${index + 1}`));
    return;
  }
  geometry.parts.forEach((part, index) => {
    labelAt(part[0] ?? [], `部件 ${index + 1}`);
    if (index === activeMultipartPartRef.current) {
      part.slice(1).forEach((hole, holeIndex) => labelAt(hole, `内洞 ${holeIndex + 1}`));
    }
  });
}, [showMultipartPartLabels, multipartEnabled, activeMultipartPart, activeInnerSpace, tempPoints, drawMode, drawing, mapReady]);

// 颜色变化时：立即刷新草稿图形（避免“必须保存后颜色才变化”）
useEffect(() => {
  if (!measuringActive) return;
  if (!drawing || drawMode === 'none') return;

  drawDraftGeometry(tempPoints, drawMode, drawColor);

  // 端点临时点：仅在本来就存在时更新颜色（避免把“已清除的端点点”又画回来）
  const ep = draftEndpointRef.current;
  if (ep && ep.getLayers().length > 0 && tempPoints.length > 0) {
    updateLatestEndpointMarker(tempPoints[tempPoints.length - 1], fixedDrawingColor(drawingColorHint ?? drawColor));
  }
}, [drawColor, drawingColorHint, measuringActive, drawing, drawMode, tempPoints, multipartEnabled, activeMultipartPart, editSelectedInnerSpace, activeInnerSpace]);


useEffect(() => {
  const proj = projectionRef.current;
  const g = draftVertexOverlayRef.current;
  if (!proj || !g) return;

  g.clearLayers();

  // 仅限测绘栏绘制区（draft），且开关开启
  if (!measuringActive) return;
  if (!showDraftControlPoints && !insertionOpen && !pointSequenceRef.current.active) return;
  if (drawMode === 'none') return;
  if (!Array.isArray(tempPoints) || tempPoints.length === 0) return;

  const controlPointsTActive = drawClickSuppressed;

  // ControlPointsT 开启时：若不需要“坐标常显”，这里完全不画，避免挡点击
  if (controlPointsTActive && !showDraftControlPointCoords) return;

  for (const p of tempPoints) {
    const ll = proj.locationToLatLng(p.x, 64, p.z);
    const label = `${formatGridNumber(p.x)}, ${formatGridNumber(p.z)}`;

    const isInvisibleForLabelOnly = controlPointsTActive && showDraftControlPointCoords;

    const m = L.circleMarker(
      ll,
      isInvisibleForLabelOnly
        ? {
            radius: 0,
            color: 'transparent',
            weight: 0,
            opacity: 0,
            fillColor: 'transparent',
            fillOpacity: 0,
            // 关键：不参与交互，避免挡住 ControlPointsT 的控制点 marker
            interactive: false,
          }
        : {
            radius: 4,
            color: '#ffffff',
            weight: 2,
            fillColor: drawColor,
            fillOpacity: 1,
            interactive: false, // 仅展示用途
          }
    );

    m.bindTooltip(label, {
      direction: 'right',
      offset: [10, 0],
      opacity: 0.9,
      permanent: showDraftControlPointCoords,
      sticky: !showDraftControlPointCoords,
    });

    if (showDraftControlPointCoords) m.openTooltip();

    m.addTo(g);
  }
}, [
  mapReady,
  measuringActive,
  showDraftControlPoints,
  insertionOpen, insertionPicking, historyRevision,
  showDraftControlPointCoords,
  tempPoints,
  drawMode,
  drawColor,
  drawClickSuppressed,
]);



 
 // 让异步回调始终拿到最新 layers（避免 setTimeout / 事件回调拿旧闭包）
 const layersRef = useRef<LayerType[]>([]);
 useEffect(() => {
   layersRef.current = layers;
 }, [layers]);
 
 
 
 // 固定容器2：只由 fixedRootRef 统一管理显示，禁止再对 layer.leafletGroup.addTo(map) 做“绕过式挂载”
 const syncFixedRoot = (nextLayers: LayerType[], editingId: number | null) => {
   const root = fixedRootRef.current;
   if (!root) return;
 
   root.clearLayers();
 
   for (const l of nextLayers) {
     if (!l.visible) continue;
     if (editingId !== null && l.id === editingId) continue; // 编辑中的层交给 draftGeomRef
     root.addLayer(l.leafletGroup);
   }
 };
 
 



const finishLayer = () => {
  if(controlPointSessionBusyRef.current||curveInputFrozenRef.current||shapeInputOpenRef.current||insertionPickingRef.current){setMultipartInputError(webMessage('web.MeasuringModule.210721140ff4'));return;}
  if (guardTempMountReadonly()) return;
  const map = leafletMapRef.current;
  const proj = projectionRef.current;
  if (!map || !proj || writeBlocked()) return;

  if (drawMode === 'none') return;
  if(activeEditWorld&&activeEditWorld!==normalizeV3WorldId(currentWorldId)){alert(webMessage('web.MeasuringModule.2e2826d7d2ff'));return;}

  // —— 关键：编辑态允许“未改坐标直接保存”，此时用备份 coords 兜底
  const backup = editingBackupCoordsRef.current ?? [];
  const finalCoords =
    tempPoints.length > 0 ? [...tempPoints] :
    (editingLayerId !== null ? [...backup] : []);

  if (editingLayerId === null && finalCoords.length === 0) return;
  if (editingLayerId !== null && finalCoords.length === 0) return;

  const makeLeafletGroup = (
    mode: DrawMode,
    coords: { x: number; z: number; y?: number }[],
    color: string,
    multipart?: MultipartGeometry,
  ) => {
    const g = L.layerGroup();
    const latlngs = coords.map(p => proj.locationToLatLng(p.x, 64, p.z));

    if (mode === 'point') {
      const points = multipart?.type === 'Point'
        ? multipart.parts.map((point) => proj.locationToLatLng(point.x, point.y, point.z))
        : latlngs;
      points.forEach(ll => {
        L.circleMarker(ll, { color, fillColor: color, radius: 6 }).addTo(g);
      });
    } else if (mode === 'polyline') {
      const parts = multipart?.type === 'LineString'
        ? multipart.parts.map((part) => part.map((point) => proj.locationToLatLng(point.x, point.y, point.z)))
        : latlngs;
      L.polyline(parts as any, { color }).addTo(g);
    } else if (mode === 'polygon') {
      const parts = multipart?.type === 'Polygon'
        ? multipart.parts.map((part) => part.map((ring) => ring.map((point) => proj.locationToLatLng(point.x, point.y, point.z))))
        : latlngs;
      if (latlngs.length > 2) L.polygon(parts as any, { color }).addTo(g);
      else L.polyline(latlngs, { color }).addTo(g);
    }

    return g;
  };

  const cleanupAfterFinish = () => {
    draftGeomRef.current?.clearLayers();
    draftEndpointRef.current?.clearLayers();

    setTempPoints([]);
    setRedoStack([]);
    setEditingLayerId(null);
    editingBackupCoordsRef.current = null;

    setDrawing(false);
    setDrawMode('none');

    resetSpecialDrafts();

    setSubType('默认');
  setFeatureInfo({});
  setGroupInfo({});
    resetWorkflowStyleEditorState();
    resetMultipartEditor();
  };

  if(specialDraftMode!=='none'){
    if(editingLayerId!==null){alert(webMessage('web.MeasuringModule.be2de94b34a9'));return;}
    const geometry=buildCurrentMultipartGeometry(drawMode as DrawMode,finalCoords);
    const bundles:DraftBundle[]=specialDraftMode==='merge-point-platform-station'?[...mergePointPSDraft.platforms,...(mergePointPSDraft.station?[mergePointPSDraft.station]:[])]:[...(mergePolygonOBDraft.outline?[mergePolygonOBDraft.outline]:[]),...(mergePolygonOBDraft.building?[mergePolygonOBDraft.building]:[])];
    if(!bundles.length){alert(webMessage('web.MeasuringModule.01e68969526d'));return;}
    if(specialDraftMode==='merge-point-platform-station'&&geometry.parts.length!==1){alert(webMessage('web.MeasuringModule.6632410c2177'));return;}
    const outputs:LayerType[]=[],records=getEffectiveRecords();
    try{for(const bundle of bundles){const record=prepareMergeDraft(bundle,geometry,currentWorldId,editorIdInput,[...records,...outputs.flatMap(layer=>layer.jsonInfo?.featureInfo?[layer.jsonInfo.featureInfo]:[])]);outputs.push({id:nextLayerId.current++,mode:drawMode as DrawMode,color:drawColor,coords:finalCoords,visible:true,leafletGroup:makeLeafletGroup(drawMode as DrawMode,finalCoords,drawColor,geometry),jsonInfo:{subType:classificationPathKey(recordCategory(record)),featureInfo:record}});}}catch(error){alert(error instanceof Error?error.message:String(error));return;}
    setLayers(previous=>{const next=[...previous,...outputs];syncFixedRoot(next,null);return next;});cleanupAfterFinish();return;
  }

  const finalGeometry = buildCurrentMultipartGeometry(drawMode as DrawMode, finalCoords);
  const geometryError = validateMultipartGeometry(finalGeometry);
  if (geometryError) {
    alert(webMessage('web.MeasuringModule.7e2752610255',{value0:String(geometryError)}));
    return;
  }
  let finalFeatureInfo:Record<string,unknown>|undefined;
  const others=getEffectiveRecords(editingLayerId);
  try{
    if(fullCategoryError)throw Error(fullCategoryError);
    if(externalEdit&&editUiMode==='external-workflow')finalFeatureInfo=prepareTrpExternalEdit(externalEdit.config,externalEdit.workflow,externalEdit.session,finalGeometry,currentWorldId,editorIdInput,others);
    else if(nativeEdit&&editUiMode==='native-workflow')finalFeatureInfo=nativeEdit.original?prepareNativeWorkflowEdit(nativeEdit.config,nativeEdit.plan.workflow,nativeEdit.original,nativeEdit.draft,finalGeometry,currentWorldId,editorIdInput,others):prepareFullEditorCreate(nativeEdit.config,nativeEdit.plan.workflow,nativeEdit.draft,finalGeometry,currentWorldId,editorIdInput,others);
    else if(fullExternalCreate){const raw=mergeEditorDraftIntoFeatureInfo({originalFeatureInfo:{},view:fullExternalCreate.view,draftValues:fullExternalCreate.values});finalFeatureInfo=prepareNativeRecordCreate(fullExternalCreate.config,fullExternalCreate.path,finalGeometry,raw,currentWorldId,editorIdInput,others);}
    else if(fullCategory.class)throw Error(webMessage('web.MeasuringModule.239fd202da19'));
  }catch(error){const message=webMessage('web.MeasuringModule.ef2084b03431',{value0:String(workflowPathLabel(configRuntime!,fullCategory)),value1:String(nativeEdit?`编辑方案 ${nativeEdit.plan.workflow.label.zh||nativeEdit.plan.workflow.id}：`:''),value2:String(error instanceof Error?error.message:'原生保存失败。')});setFullSubmissionError(message);alert(message);return;}

  const before=layersRef.current.find(layer=>layer.id===editingLayerId);
  const original=nativeEdit?.original??externalEdit?.session.original;
  const originalIdentityRecord=before?.originalIdentityRecord;
  if(finalFeatureInfo){
    if(original?.OID===undefined)delete finalFeatureInfo.OID;
    else finalFeatureInfo.OID=original.OID;
  }
  const newLayerId = editingLayerId ?? nextLayerId.current++;

  const newGroup = makeLeafletGroup(drawMode as DrawMode, finalCoords, drawColor, finalGeometry);

  const layerObj: LayerType = {
    id: newLayerId,
    mode: drawMode,
    color: drawColor,
    coords: finalCoords,
    visible: true,
    leafletGroup: newGroup,
    ...(originalIdentityRecord?{originalIdentityRecord}:{}),
    jsonInfo: {
      subType:finalFeatureInfo?classificationPathKey(recordCategory(finalFeatureInfo)):'默认',
      featureInfo: finalFeatureInfo,
    },
  };

  setLayers(prev => {
    let next: LayerType[];

    if (editingLayerId !== null) {
      const old = prev.find(l => l.id === editingLayerId);
      if (old) fixedRootRef.current?.removeLayer(old.leafletGroup);
      next = prev.map(l => (l.id === editingLayerId ? layerObj : l));
    } else {
      next = [...prev, layerObj];
    }

    syncFixedRoot(next, null);
    return next;
  });

  cleanupAfterFinish();
};


 
 
 
 
const getLayerJSONOutput = (layer: LayerType) => {
  return layerToJsonText(layer);
};


const getLayersJSONOutputBySubType = (target: FeatureKey | '__ALL__') => {
  const items = layers
    .filter((l) => Boolean(l?.jsonInfo?.featureInfo))
    .filter((l) => {
      if (target === '__ALL__') return true;
      return (l.jsonInfo?.subType as any) === target;
    })
    .map((l) => {
      try {
        const one = JSON.parse(layerToJsonText(l));
        if (Array.isArray(one) && one.length > 0) return one[0];
        return null;
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return stringifyFeatureJsonArray(items);
};

const getAvailableSubTypes = (): FeatureKey[] => {
  const set = new Set<string>();
  for (const l of layers) {
    const st = l.jsonInfo?.subType;
    if (st && typeof st === 'string' && st !== '默认') set.add(st);
  }
  return Array.from(set) as FeatureKey[];
};

// Native export filters use the complete classification identity.
type WorkflowCatalogExportKey = `__WF__:${string}`;
const getAvailableWorkflowCatalogKeys=()=>[...new Map(layers.flatMap(layer=>{const record=layer.jsonInfo?.featureInfo;if(!record?.Class)return [];const path=recordCategory(record),key=('__WF__:'+classificationPathKey(path)) as WorkflowCatalogExportKey;return [[key,{key,label:configRuntime?workflowPathLabel(configRuntime,path):classificationPathKey(path)}] as const];})).values()];
const getLayersJSONOutputByWorkflowCatalogKey=(key:WorkflowCatalogExportKey)=>stringifyFeatureJsonArray(layers.flatMap(layer=>layer.jsonInfo?.featureInfo&&classificationPathKey(recordCategory(layer.jsonInfo.featureInfo))===key.slice(7)?[layer.jsonInfo.featureInfo]:[]));

const nativeLayerRecord = (layer: LayerType) => {
  const record=layer.jsonInfo?.featureInfo;
  if(!configRuntime||!record||!String(record.ID??'').trim()||!String(record.Class??'').trim())return undefined;
  return resolveGeometryProfile(configRuntime,recordCategory(record),geometryKindForDrawMode(layer.mode))?.enabled?record:undefined;
};
const layerFocusCenter=(layer:LayerType)=>{
  const projection=projectionRef.current;if(!projection)return null;
  const geometry=readMultipartGeometry(layer.jsonInfo?.featureInfo,geometryKindForDrawMode(layer.mode as DrawMode)).geometry;
  const points=geometry?flattenMultipartCoordinates(geometry):layer.coords;
  return projectedFeatureCenter(points,point=>projection.locationToLatLng(point.x,Number.isFinite(point.y)?point.y!:64,point.z));
};
const focusLayer=(layer:LayerType)=>{const map=leafletMapRef.current,center=layerFocusCenter(layer);if(!map||!center)return;map.stop();map.panTo(center);};
const layerFocusButton=(layer:LayerType)=><AppButton type="button" className="h-[1.875rem] w-[1.875rem] shrink-0 justify-center p-0 text-sm border bg-white" aria-label={webMessage('web.MeasuringModule.dfbc7cbcfb5d')} title={layerFocusCenter(layer)?webMessage('web.MeasuringModule.dfbc7cbcfb5d'):webMessage('web.MeasuringModule.da4c5a43ede6')} disabled={!layerFocusCenter(layer)} onClick={()=>focusLayer(layer)}><LocateFixed size={16}/></AppButton>;
const getLayerDisplayTitle=(layer:LayerType)=>{const record=layer.jsonInfo?.featureInfo;return record?.ID?String(record.ID)+(record.Name?' '+String(record.Name):''):'#'+layer.id+' '+layer.mode;};
const getLayerPrimaryIdValue=(layer:LayerType)=>String(layer.jsonInfo?.featureInfo?.ID??'');
const getLayerPrimaryNameValue=(layer:LayerType)=>String(layer.jsonInfo?.featureInfo?.Name??'');

const csvEscape = (v: any) => {
  const s = v === null || v === undefined ? '' : String(v);

  // 额外处理少见“Unicode 换行符”，避免部分软件乱断行
  const normalized = s.replace(/\u2028|\u2029/g, ' ');

  const escaped = normalized.replace(/"/g, '""');
  return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
};

const buildBriefCsvFromLayers = (list: LayerType[], worldIdFallback: string) => {
  const header = ['Type', 'Class', 'World', 'ID', 'Name'];

  // Windows/Excel 更稳：用 CRLF
  const CRLF = '\r\n';

  const rows = list.map((l) => {
    const fi: any = l?.jsonInfo?.featureInfo ?? {};
    const cls = String(nativeLayerRecord(l)?.Class ?? l?.jsonInfo?.subType ?? '默认');

    const type =
      (fi?.Type ?? fi?.type) ??
      (l.mode === 'point' ? 'Point' : l.mode === 'polyline' ? 'Line' : 'Polygon');
    const world = (fi?.World ?? fi?.world ?? worldIdFallback) ?? '';
    const id = getLayerPrimaryIdValue(l);
    const name = getLayerPrimaryNameValue(l);

    return [type, cls, world, id, name].map(csvEscape).join(',');
  });

  // 加 BOM：Excel/WPS 双击打开更容易识别 UTF-8
  return `\uFEFF${header.join(',')}${CRLF}${rows.join(CRLF)}${CRLF}`;
};

const downloadTextFile = (text: string, filename: string, mime: string) => {
  try {
    // 这里 text 已含 BOM；如果你不想在 text 里加 BOM，也可以 Blob 前加 bytes
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // ignore
  }
};

const readTempRuleSources = (): Record<string, TempRuleSource[]> => readTemporaryRuleSources() as Record<string, TempRuleSource[]>;

const readTempRuleOverrideIds = (): Record<string, string[]> => readTemporaryRuleOverrideIds();


const readTempRuleDeleteIds = (): Record<string, string[]> => readTemporaryRuleDeleteIds();

const writeTempRuleDeleteIds = (all: Record<string, string[]>) => {
  writeTemporaryRuleDeleteIds(all);
  window.dispatchEvent(
    new CustomEvent('ria-temp-rule-deletes-changed', { detail: { worldId: currentWorldId } }),
  );
  requestTempMountNavigationRebuild(currentWorldId);
};

const clearTempRuleDeleteIdsForWorld = () => {
  const all = readTempRuleDeleteIds();
  if (all && typeof all === 'object' && (all as any)[currentWorldId]) {
    const next = { ...all } as any;
    delete next[currentWorldId];
    writeTempRuleDeleteIds(next);
  } else {
    window.dispatchEvent(
      new CustomEvent('ria-temp-rule-deletes-changed', { detail: { worldId: currentWorldId } }),
    );
  }
};

const syncTempRuleDeleteIdsForCurrentWorld = () => {
  const all = readTempRuleDeleteIds();
  const ids = relayPackageDraft.deleteMarks.map((x) => String(x.ID ?? '').trim()).filter(Boolean);
  if (ids.length > 0) writeTempRuleDeleteIds({ ...all, [currentWorldId]: Array.from(new Set(ids)) });
  else if ((all as any)[currentWorldId]) {
    const next = { ...all } as any;
    delete next[currentWorldId];
    writeTempRuleDeleteIds(next);
  } else {
    window.dispatchEvent(new CustomEvent('ria-temp-rule-deletes-changed', { detail: { worldId: currentWorldId } }));
  }
};

const requestTempMountNavigationRebuild = (worldId: string) => {
  const wid = String(worldId ?? '').trim();
  if (!wid) return;
  Promise.resolve().then(async () => {
    try {
      await rebuildRoadGraphCacheForWorld(wid);
    } catch {
      // ignore
    }
    try {
      await rebuildRailNewIndexCacheForWorld(wid);
    } catch {
      // ignore
    }
    try {
      await rebuildRailNewNavigationCacheForWorld(wid);
    } catch {
      // ignore
    }
    try {
      await rebuildTeleportNewCacheForWorld(wid);
    } catch {
      // ignore
    }
  });
};

const writeTempRuleOverrideIds = (all: Record<string, string[]>) => {
  writeTemporaryRuleOverrideIds(all);
  window.dispatchEvent(
    new CustomEvent('ria-temp-rule-overrides-changed', { detail: { worldId: currentWorldId } }),
  );
  requestTempMountNavigationRebuild(currentWorldId);
};

const clearTempRuleOverrideIdsForWorld = () => {
  const all = readTempRuleOverrideIds();
  if (all && typeof all === 'object' && (all as any)[currentWorldId]) {
    const next = { ...all } as any;
    delete next[currentWorldId];
    writeTempRuleOverrideIds(next);
  } else {
    // 仍然发事件，确保 RuleDrivenLayer 刷新
    window.dispatchEvent(
      new CustomEvent('ria-temp-rule-overrides-changed', { detail: { worldId: currentWorldId } }),
    );
  }
};

const writeTempRuleSources = (all: Record<string, TempRuleSource[]>) => {
  writeTemporaryRuleSources(all);
  window.dispatchEvent(new CustomEvent('ria-temp-rule-sources-changed', { detail: { worldId: currentWorldId } }));
  requestTempMountNavigationRebuild(currentWorldId);
};

const [tempMountUiVersion, setTempMountUiVersion] = useState(0);

const getLayerTempUid = (layerId: number) => `${currentWorldId}::layer-${layerId}`;

const getTempMountedEntryByLayer = (layerId: number): TempRuleSource | undefined => {
  const uid = getLayerTempUid(layerId);
  const all = readTempRuleSources();
  const list = (all?.[currentWorldId] ?? []) as any[];
  if (!Array.isArray(list)) return undefined;
  const found = list.find((x) => x && typeof x === 'object' && String((x as any).uid) === uid);
  return found as any;
};

const checkTempMountBusinessJson = (records: Parameters<typeof validateBusinessJsonRecords>[1]) => {
  if (!configRuntime) return true;
  const issues = validateBusinessJsonRecords(configRuntime, records);
  if (!issues.length) return true;
  const messages = issues.map(issue => {
    const feature = issue.affectedFeatures?.[0];
    return [feature?.name, feature?.id && feature.id !== feature.name ? '(' + feature.id + ')' : '', issue.message]
      .filter(Boolean).join(' ');
  });
  setTempMountConflictText(webMessage('web.MeasuringModule.584c1da9cbd4') + messages.join('\n'));
  setTempMountFormatBlocked(true);
  setTempMountConflictAllowOverride(false);
  setTempMountPendingLayers(null);
  setTempMountPendingOverrideIds([]);
  setTempMountConflictOpen(true);
  return false;
};

const checkTempMountLayers = (layerList: LayerType[]) => checkTempMountBusinessJson(layerList.flatMap(layer =>
  layer.visible && layer.jsonInfo?.featureInfo ? [layer.jsonInfo.featureInfo] : []));

const setTempMountedEnabledForLayer = (layerId: number, enabled: boolean) => {
  const uid = getLayerTempUid(layerId);
  const all = readTempRuleSources();
  const prev = Array.isArray(all?.[currentWorldId]) ? (all[currentWorldId] as any[]) : [];
  const source = prev.find(item => item?.uid === uid);
  if (enabled && !checkTempMountBusinessJson(source?.items ?? [])) return;
  const next = prev.map((x) => {
    if (x && typeof x === 'object' && String((x as any).uid) === uid) {
      return { ...(x as any), enabled: Boolean(enabled) };
    }
    return x;
  });
  writeTempRuleSources({ ...all, [currentWorldId]: next as any });
  setTempMountUiVersion((v) => v + 1);
};

const removeAllTempMountedLayersForWorld = (layerIds: number[]) => {
  const all = readTempRuleSources();
  const prev = Array.isArray(all?.[currentWorldId]) ? (all[currentWorldId] as any[]) : [];
  const uidSet = new Set(layerIds.map((id) => getLayerTempUid(id)));
  const next = prev.filter((x) => !(x && typeof x === 'object' && uidSet.has(String((x as any).uid))));
  writeTempRuleSources({ ...all, [currentWorldId]: next as any });
  setTempMountUiVersion((v) => v + 1);
};


const buildTempRulePicturesByIdForLayer = (layer: LayerType): TempRuleSource['picturesById'] | undefined => {
  const id = String(getLayerPrimaryIdValue(layer) ?? '').trim();
  if (!id) return undefined;
  const src = relayPackageDraft.picturesById[id] ?? [];
  const active = src
    .filter((pic) => !pic.deleted)
    .map((pic, idx) => ({ pic, idx }))
    .sort((a, b) => {
      const ao = Number(a.pic.order ?? a.idx + 1);
      const bo = Number(b.pic.order ?? b.idx + 1);
      return ao - bo || a.idx - b.idx;
    })
    .map(({ pic }) => {
      const source: 'pub' | 'dat' | 'formal' | 'external' = pic.source === 'external' ? 'external' : pic.source === 'pub' || pic.source === 'dat' || pic.source === 'formal' ? pic.source : 'dat';
      const url = String(pic.externalUrl ?? pic.previewUrl ?? pic.relativePath ?? '').trim();
      return {
        source,
        url,
        filename: String(pic.originalName ?? '').trim() || undefined,
        relativePath: pic.relativePath,
      };
    })
    .filter((pic) => Boolean(pic.url || pic.relativePath));
  return active.length > 0 ? { [id]: active } : undefined;
};

const mountAllLayersToTempSources = (layerList: LayerType[]) => {
  const all = readTempRuleSources();
  const prev = Array.isArray(all?.[currentWorldId]) ? (all[currentWorldId] as any[]) : [];

  // 先移除同 uid 的旧条目（避免重复）
  const uidSet = new Set(layerList.map((l) => getLayerTempUid(l.id)));
  const kept = prev.filter((x) => !(x && typeof x === 'object' && uidSet.has(String((x as any).uid))));

  const nextEntries: TempRuleSource[] = [];
  for (const layer of layerList) {
    let items: any[] = [];
    try {
      const one = JSON.parse(layerToJsonText(layer));
      if (Array.isArray(one)) items = one;
    } catch {
      items = [];
    }
    if (!items.length) continue;
    const picturesById = buildTempRulePicturesByIdForLayer(layer);
    nextEntries.push({
      uid: getLayerTempUid(layer.id),
      worldId: currentWorldId,
      label: getLayerDisplayTitle(layer),
      enabled: Boolean(layer.visible),
      items,
      ...(picturesById ? { picturesById } : {}),
    });
  }

  writeTempRuleSources({ ...all, [currentWorldId]: [...kept, ...nextEntries] as any });
  setTempMountUiVersion((v) => v + 1);
};

//（单图层临时挂载按钮已被“全局临时挂载”替代，故移除相关逻辑）
// ======== 临时挂载(全局)状态同步：若当前 world 存在 layer-* 的临时源，则视为已进入挂载模式 ========
useEffect(() => {
  const sync = () => {
    const all = readTempRuleSources();
    const list = (all?.[currentWorldId] ?? []) as any[];
    const has = Array.isArray(list) && list.some((x) => {
      const uid = x && typeof x === 'object' ? String((x as any).uid ?? '') : '';
      return uid.startsWith(`${currentWorldId}::layer-`);
    });
    setTempMountAllActive(has);
  };

  sync();
  const handler = () => sync();
  window.addEventListener('ria-temp-rule-sources-changed', handler as any);
  return () => window.removeEventListener('ria-temp-rule-sources-changed', handler as any);
}, [currentWorldId]);

useEffect(() => {
  if (!tempMountAllActive) return;
  syncTempRuleDeleteIdsForCurrentWorld();
}, [tempMountAllActive, relayPackageDraft.deleteMarks, currentWorldId]);

// ======== 图层管理：顶部横向滚动条（始终可见）与内容区横向滚动同步 ========
const layerMgrTopXRef = useRef<HTMLDivElement | null>(null);
const layerMgrBodyRef = useRef<HTMLDivElement | null>(null);
const layerMgrSpacerRef = useRef<HTMLDivElement | null>(null);
const layerMgrSyncLockRef = useRef(false);
const layerMgrCardRef = useRef<HTMLDivElement | null>(null);
const [layerMgrListMaxHeight, setLayerMgrListMaxHeight] = useState(280);

useEffect(() => {
  const top = layerMgrTopXRef.current;
  const body = layerMgrBodyRef.current;
  const spacer = layerMgrSpacerRef.current;
  if (!top || !body || !spacer) return;

  const syncSpacerWidth = () => {
    spacer.style.width = `${body.scrollWidth}px`;
  };
  syncSpacerWidth();

  const onTopScroll = () => {
    if (layerMgrSyncLockRef.current) return;
    layerMgrSyncLockRef.current = true;
    body.scrollLeft = top.scrollLeft;
    layerMgrSyncLockRef.current = false;
  };
  const onBodyScroll = () => {
    if (layerMgrSyncLockRef.current) return;
    layerMgrSyncLockRef.current = true;
    top.scrollLeft = body.scrollLeft;
    layerMgrSyncLockRef.current = false;
  };

  top.addEventListener('scroll', onTopScroll);
  body.addEventListener('scroll', onBodyScroll);

  const ro = new ResizeObserver(syncSpacerWidth);
  ro.observe(body);

  return () => {
    top.removeEventListener('scroll', onTopScroll);
    body.removeEventListener('scroll', onBodyScroll);
    ro.disconnect();
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [layers.length, tempMountAllActive, tempMountUiVersion, measuringActive, layerMgrListMaxHeight]);

useEffect(() => {
  if (!measuringActive || layersInSidebar) return;

  let frame = 0;
  const updateListMaxHeight = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      const card = layerMgrCardRef.current;
      const body = layerMgrBodyRef.current;
      if (!card || !body) return;

      const panelMaxHeight = Math.floor(window.innerHeight * 0.7);
      const cardTop = card.getBoundingClientRect().top;
      const bodyTop = body.getBoundingClientRect().top;
      const fixedHeight = Math.max(0, bodyTop - cardTop);
      const next = Math.max(120, panelMaxHeight - fixedHeight - 12);
      setLayerMgrListMaxHeight((prev) =>
        Math.abs(prev - next) > 1 ? next : prev,
      );
    });
  };

  updateListMaxHeight();
  window.addEventListener('resize', updateListMaxHeight);

  const observer = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(updateListMaxHeight)
    : null;
  if (observer) {
    if (layerMgrCardRef.current) observer.observe(layerMgrCardRef.current);
    if (layerMgrTopXRef.current) observer.observe(layerMgrTopXRef.current);
  }

  return () => {
    window.removeEventListener('resize', updateListMaxHeight);
    observer?.disconnect();
    if (frame) window.cancelAnimationFrame(frame);
  };
}, [
  layersInSidebar,
  measuringActive,
  layers.length,
  tempMountAllActive,
  tempMountUiVersion,
  relayPackageDraft.deleteMarks.length,
  relayPackageDraft.meta.draftStatus,
  relayPackageDraft.meta.operator,
  relayPackageDraft.meta.note,
  relayPackageDraft.meta.packageVersion,
  relayPackageDraft.meta.updatedAt,
]);

 
const restorePointSequence=(snapshot?:SequenceSnapshot)=>{const sequence=pointSequenceRef.current,active=sequence.active;if(snapshot)sequence.restore(snapshot);else sequence.sync(tempPointsRef.current);if(active&&!sequence.active)setMultipartInputError(webMessage('web.MeasuringModule.b0840b1f540f'));const endpoint=sequence.active?sequence.points[sequence.index]:tempPointsRef.current[tempPointsRef.current.length-1];if(endpoint)updateLatestEndpointMarker(endpoint,drawColorRef.current);else draftEndpointRef.current?.clearLayers();};

const handleUndo = () => {
  if(writeBlocked()||showMultipartPartLabelsRef.current||controlPointSessionBusyRef.current||curveInputFrozenRef.current||shapeInputOpenRef.current||insertionPickingRef.current)return;
  const whole=completeHistory.current.undo[completeHistory.current.undo.length-1];
  if(whole&&sameDrawingValue(workflowBridge.getDrawingDraft?.(),whole.after)){
    writeInternally(()=>workflowBridge.restoreDrawingDraft?.(whole.before));restorePointSequence(whole.sequenceBefore);completeHistory.current.undo.pop();completeHistory.current.redo.push(whole);setHistoryRevision(v=>v+1);return;
  }
  if(!tempPoints.length)return;

  const last = tempPoints[tempPoints.length - 1];
  const updated = tempPoints.slice(0, tempPoints.length - 1);
  if (!acceptActiveMultipartCoords(updated)) return;
  setRedoStack((prev) => [...prev, last]);
  if (multipartEnabledRef.current) persistActiveEditorCoords(updated);
  setTempPoints(updated);

  drawDraftGeometry(updated, drawMode, drawColorRef.current);

  if (updated.length === 0) draftEndpointRef.current?.clearLayers();
  else updateLatestEndpointMarker(updated[updated.length - 1], drawColorRef.current);
};

const handleRedo = () => {
  if(writeBlocked()||showMultipartPartLabelsRef.current||controlPointSessionBusyRef.current||curveInputFrozenRef.current||shapeInputOpenRef.current||insertionPickingRef.current)return;
  const whole=completeHistory.current.redo[completeHistory.current.redo.length-1];
  if(whole&&sameDrawingValue(workflowBridge.getDrawingDraft?.(),whole.before)){
    writeInternally(()=>workflowBridge.restoreDrawingDraft?.(whole.after));restorePointSequence(whole.sequenceAfter);completeHistory.current.redo.pop();completeHistory.current.undo.push(whole);setHistoryRevision(v=>v+1);return;
  }
  if(!redoStack.length)return;

  const redoPoint = redoStack[redoStack.length - 1];
  const updated = [...tempPoints, redoPoint];
  if (!acceptActiveMultipartCoords(updated)) return;
  setRedoStack((prev) => prev.slice(0, prev.length - 1));
  if (multipartEnabledRef.current) persistActiveEditorCoords(updated);
  setTempPoints(updated);

  drawDraftGeometry(updated, drawMode, drawColorRef.current);
  updateLatestEndpointMarker(redoPoint, drawColorRef.current);
};

// Normal drawing owns browser-style history only while no focused text editor
// or specialised tool owns it. ControlPointsT keeps its own transactional
// undo/redo and therefore deliberately takes precedence.
useEffect(() => {
  const onKeyDown = (event: KeyboardEvent) => {
    if (!measuringActive || !drawing || drawMode === 'none' || writeBlocked()) return;
    if (showMultipartPartLabelsRef.current) return;
    if (manualPointInputOpen || curveInputOpen || shapeInputOpen || insertionPicking || controlPointSessionBusy) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;

    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      if (!tempPoints.length&&!completeHistory.current.undo.length) return;
      event.preventDefault();
      handleUndo();
      return;
    }
    if (key === 'y' || (key === 'z' && event.shiftKey)) {
      if (!redoStack.length&&!completeHistory.current.redo.length) return;
      event.preventDefault();
      handleRedo();
    }
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}, [measuringActive, drawing, drawMode, manualPointInputOpen, curveInputOpen, shapeInputOpen, insertionPicking, controlPointSessionBusy, tempPoints, redoStack, historyRevision]);

 
 
 // ========= 清除所有图层 =========
const clearAllLayers = () => {
  if(completeArrayOpenRef.current){window.alert(webMessage('web.MeasuringModule.e6de06573b79'));return;}
  if(fullFrozenRef.current&&!window.confirm(webMessage('web.MeasuringModule.64f9c28919b5')))return;
  fullFrozenRef.current=false;worldReadOnlyRef.current=false;
  // 1) 清空三个容器（fixed + workflow + draft）
  fixedRootRef.current?.clearLayers();
  workflowRootRef.current?.clearLayers();
  workflowPreviewMapRef.current.clear();
  clearDraftOverlays();
  resetMultipartEditor();

  // 2) 清空 state
  setLayers([]);

  // 3) 重置绘制/编辑态
  setTempPoints([]);
  setRedoStack([]);
  setEditingLayerId(null);
  setDrawing(false);
  setDrawMode('none');
    resetWorkflowStyleEditorState();
    resetMultipartEditor();

  // 4) 工作流态复位
  setWorkflowRunning(false);

  // 控制点显示也复位（避免下次进来直接常显）
  setShowDraftControlPoints(false);
  setShowDraftControlPointCoords(false);

  clearControlPointSessionState();
  setShowDraftControlPointsLocked(false);
};




 
 
 const toggleLayerVisible = (id: number) => {
   setLayers(prev => {
     const next = prev.map(l => (l.id === id ? { ...l, visible: !l.visible } : l));
 
     // 编辑中的层：只改状态，不把它塞回 fixedRoot（否则会“编辑层 + 固定层”并存成幽灵）
     // 非编辑层：用 fixedRoot 统一重建，确保顺序/显隐与状态一致
     syncFixedRoot(next, editingLayerId);
 
     return next;
   });
 };
 
 
 
 const moveLayerUp = (id: number) => {
   setLayers(prev => {
     const idx = prev.findIndex(l => l.id === id);
     if (idx <= 0) return prev;
 
     const next = [...prev];
     [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
 
     syncFixedRoot(next, editingLayerId);
     return next;
   });
 };
 
 
 const moveLayerDown = (id: number) => {
   setLayers(prev => {
     const idx = prev.findIndex(l => l.id === id);
     if (idx < 0 || idx >= prev.length - 1) return prev;
 
     const next = [...prev];
     [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
 
     syncFixedRoot(next, editingLayerId);
     return next;
   });
 };
 
 
 // --------- 当前临时输出文本 ---------
const currentTempOutput = () => {
  if (tempPoints.length === 0 || drawMode === 'none') return '';

  if(nativeEdit||externalEdit||fullExternalCreate)return '';


  const pts = tempPoints.map((p) => `${formatGridNumber(p.x)},${formatGridNumber(p.z)}`);

  if (drawMode === 'point') return `<point:${pts.join(';')}>`;
  if (drawMode === 'polyline') return `<polyline:${pts.join(';')}>`;
  return `<polygon:${pts.join(';')}>`;
};

 
function rawFormalOidRecord(worldId:string,oid:unknown):Record<string,unknown>|undefined {
  if(typeof oid!=='string')return undefined;
  const dataset=useRuleDataStore.getState().datasets[worldId];
  const record=dataset&&rawRuntimeDataset(dataset).features.find(row=>row.OID===oid);
  return record?structuredClone(record):undefined;
}

function preserveOid(record:Record<string,unknown>, original?:Record<string,unknown>){
  const next={...record};
  if(original?.OID===undefined)delete next.OID;
  else next.OID=original.OID;
  return next;
}

const editLayer = (id: number) => {
  if (guardTempMountReadonly()) return;
  const layer = layers.find(l => l.id === id);
  if (!layer) return;
  if(!layer.originalIdentityRecord)layer.originalIdentityRecord=rawFormalOidRecord(currentWorldId,layer.jsonInfo?.featureInfo?.OID);
  let nativeContext:typeof nativeEdit=null;
  let externalContext:typeof externalEdit=null;
  if(configRuntime&&layer.jsonInfo?.featureInfo)try {
    const workflow=findEditingWorkflow(configRuntime,layer.jsonInfo.featureInfo);
    if(workflow?.mode==='composed'){const config=structuredClone(configRuntime),plan=compileWorkflowEditPlan(workflow,config),original=structuredClone(layer.jsonInfo.featureInfo);nativeContext={config,plan,original,draft:hydrateWorkflowEdit(plan,original),world:normalizeV3WorldId(String(original.World??currentWorldId))};}
    else if(workflow?.mode==='external'&&workflow.external?.purpose==='edit'){const config=structuredClone(configRuntime),session=createTrpExternalEditSession(config,workflow,layer.jsonInfo.featureInfo);externalContext={config,workflow:structuredClone(workflow),session,world:normalizeV3WorldId(String(session.original.World??currentWorldId))};}
  }catch(error){alert(error instanceof Error?error.message:webMessage('web.MeasuringModule.63b44b248ff8'));return;}

  if(layer.jsonInfo?.featureInfo?.Class&&!nativeContext&&!externalContext){alert(webMessage('web.MeasuringModule.f0c002e62d69'));return;}

  // 从固定容器移除（用 removeLayer 更稳）
  fixedRootRef.current?.removeLayer(layer.leafletGroup);

  // 备份原始坐标
  editingBackupCoordsRef.current = layer.coords;

  const geometryKind = geometryKindForDrawMode(layer.mode);
  const persistedGeometry = readMultipartGeometry(layer.jsonInfo?.featureInfo, geometryKind);
  if (persistedGeometry.geometry) {
    multipartDraftRef.current = persistedGeometry.geometry;
    const hasMultipleParts = persistedGeometry.geometry.parts.length > 1;
    const hasHoles = persistedGeometry.geometry.type === 'Polygon' && persistedGeometry.geometry.parts.some((part) => part.length > 1);
    multipartEnabledRef.current = hasMultipleParts || hasHoles;
    setMultipartEnabled(hasMultipleParts || hasHoles);
    setActiveMultipartPart(0);
    activeMultipartPartRef.current = 0;
    setInnerSpaceEnabled(false);
    innerSpaceEnabledRef.current = false;
    setEditSelectedInnerSpace(false);
    editSelectedInnerSpaceRef.current = false;
    setActiveInnerSpace(0);
    activeInnerSpaceRef.current = 0;
  } else {
    resetMultipartEditor();
  }

  // 进入编辑态
  setEditingLayerId(id);
  setDrawing(true);
  drawModeRef.current=layer.mode;
  setDrawMode(layer.mode);
  setDrawColor(layer.color);

  // 恢复坐标并画草稿
  const editCoords = persistedGeometry.geometry
    ? activeEditorCoordsFromMultipart(persistedGeometry.geometry)
    : layer.coords;
  setTempPoints(editCoords);
  drawDraftGeometry(editCoords, layer.mode, layer.color);

  resetWorkflowStyleEditorState();

  setFeatureInfo(layer.jsonInfo?.featureInfo??{});setGroupInfo({});
  const path=layer.jsonInfo?.featureInfo?.Class?recordCategory(layer.jsonInfo.featureInfo):{class:''};
  setFullCategory(path);setSubType(path.class?classificationPathKey(path):'默认');
  if(nativeContext){setNativeEdit(nativeContext);setEditUiMode('native-workflow');}
  if(externalContext){setExternalEdit(externalContext);setEditUiMode('external-workflow');}

};


 
 
 
 
 
 
 
 // ========= 删除图层 =========
 const deleteLayer = (id: number) => {
   if(guardTempMountReadonly())return;
   setLayers(prev => {
     const target = prev.find(l => l.id === id);
 
     // 先从固定容器移除（不要只 target.leafletGroup.remove()，否则可能仍残留在父 group 里，后续会“复活”）:contentReference[oaicite:3]{index=3}
     if (target) {
       fixedRootRef.current?.removeLayer(target.leafletGroup);
     }
 
if (editingLayerId === id) {
  clearDraftOverlays();
  setTempPoints([]);
  setRedoStack([]);
  resetWorkflowStyleEditorState();
}

 
     const next = prev.filter(l => l.id !== id);
 
     syncFixedRoot(next, editingLayerId === id ? null : editingLayerId);
     return next;
   });
 };
 
 
 

 
// ---------- 批量导入（文本/文件）：只支持“新规范 JSON 条目” ----------
// Batch import uses the current package native record contract.


const runBatchImportFromText = (rawText: string, sourceLabel: string,prepareOnly=false) => {
  if(writeBlocked()){window.alert(webMessage('web.MeasuringModule.4a26e38d0630'));return;}
  const text = String(rawText ?? '').trim();
  if (!text) return;

  const proj = projectionRef.current;
  const fixedRoot = fixedRootRef.current;

  if (!proj || !fixedRoot) {
    alert(webMessage('web.MeasuringModule.78948673c87a'));
    return;
  }

  const tryParseFlexible = (raw: string): any => {
    const t = String(raw ?? '').trim();
    if (!t) return null;
    try {
      return JSON.parse(t);
    } catch {
      // ignore
    }
    const normalized = t
      .replace(/\r\n/g, '\n')
      .replace(/\n+/g, '\n')
      .replace(/}\s*,\s*{/g, '},{')
      .replace(/}\s*\n\s*{/g, '},{')
      .trim()
      .replace(/,\s*$/g, '');
    const wrapped = `[${normalized}]`;
    try {
      return JSON.parse(wrapped);
    } catch {
      return null;
    }
  };

  const parsed = tryParseFlexible(text);
  if (!parsed) {
    alert(webMessage('web.MeasuringModule.d78fb70a2b4f',{value0:String(sourceLabel)}));
    return;
  }

  let items: any[] = [];
  if (Array.isArray(parsed)) items = parsed;
  else if (parsed && typeof parsed === 'object') {
    if (Array.isArray((parsed as any).items)) items = (parsed as any).items;
    else if (Array.isArray((parsed as any).features)) items = (parsed as any).features;
    else items = [parsed];
  }

  if (!items.length) {
    alert(webMessage('web.MeasuringModule.d6d05796bbf5',{value0:String(sourceLabel)}));
    return;
  }

  const errors: string[] = [];
  const newLayers: LayerType[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    let nativeImport:ReturnType<typeof prepareDownstreamNativeImport>|undefined;
    if(configRuntime)try{nativeImport=prepareDownstreamNativeImport(configRuntime,item,currentWorldId,useRuleDataStore.getState().datasets[normalizeV3WorldId(currentWorldId)]?.features??[]);}catch(error){errors.push(`${sourceLabel} 第 ${i+1} 条：${error instanceof Error?error.message:'原生记录无效。'}`);continue;}
    if(!nativeImport){errors.push(sourceLabel+' 第 '+(i+1)+webMessage('web.MeasuringModule.c4a96b1653a6'));continue;}
    const mode=nativeImport.mode,coords=nativeImport.coords,importedGeometry={geometry:nativeImport.geometry},featureInfoOut=nativeImport.record;
    const itemColor = randomColor();
    const group = L.layerGroup();

    const yForDisplay =
      Number.isFinite(Number((item as any)?.height)) ? Number((item as any).height)
      : Number.isFinite(Number((item as any)?.heightH)) ? Number((item as any).heightH)
      : 64;

    const latlngs = coords.map(p => proj.locationToLatLng(p.x, yForDisplay, p.z));
    const toLatLng = (point: { x: number; y: number; z: number }) =>
      proj.locationToLatLng(point.x, yForDisplay, point.z);

    if (mode === 'point') {
      const points = importedGeometry.geometry.type === 'Point'
        ? importedGeometry.geometry.parts.map(toLatLng)
        : latlngs;
      points.forEach(ll => {
        L.circleMarker(ll, { color: itemColor, fillColor: itemColor, radius: 6 }).addTo(group);
      });
    } else if (mode === 'polyline') {
      const parts = importedGeometry.geometry.type === 'LineString'
        ? importedGeometry.geometry.parts.map((part) => part.map(toLatLng))
        : latlngs;
      L.polyline(parts as any, { color: itemColor }).addTo(group);
    } else {
      const parts = importedGeometry.geometry.type === 'Polygon'
        ? importedGeometry.geometry.parts.map((part) => part.map((ring) => ring.map(toLatLng)))
        : latlngs;
      L.polygon(parts as any, { color: itemColor }).addTo(group);
    }

    const id = nextLayerId.current++;
    newLayers.push({
      id,
      mode,
      color: itemColor,
      coords,
      visible: true,
      leafletGroup: group,
      jsonInfo: {
        subType: classificationPathKey(recordCategory(featureInfoOut)),
        featureInfo: featureInfoOut,
      },
    });
  }

  if (errors.length) {
    if(prepareOnly)throw Error(errors.join('；'));
    alert(webMessage('web.MeasuringModule.ce8d61a52cc2',{value0:String(errors.slice(0, 10).join('\n\n')),value1:String(errors.length > 10 ? `\n\n...(共 ${errors.length} 条错误)` : '')}));
    return;
  }

  if(prepareOnly)return newLayers;
  setLayers(prev => {
    const next = [...prev, ...newLayers];
    syncFixedRoot(next, editingLayerId);
    return next;
  });
};


const resolveMergedRelayDraftStatus = (
  base: RelayPackageDraft,
  incoming: RelayPackageDraft,
): RelayPackageDraftStatus => {
  const incomingStatus = incoming.meta.draftStatus;
  const baseStatus = base.meta.draftStatus;
  if (incomingStatus === 'imported_package') return 'imported_package';
  if (baseStatus === 'imported_package') return 'imported_package';
  if (baseStatus === 'exported_draft' || incomingStatus === 'exported_draft') return 'exported_draft';
  return 'new_draft';
};

const buildRelayPackageVersionStamp = (): string => {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `draft-${y}${m}${d}-${hh}${mm}${ss}`;
};

const mergeRelayPackageDrafts = (base: RelayPackageDraft, incoming: RelayPackageDraft): RelayPackageDraft => {
  const nextDeleteMarks = new Map<string, any>();
  for (const item of base.deleteMarks) nextDeleteMarks.set(deleteIdentityKey(item), item);
  for (const item of incoming.deleteMarks) nextDeleteMarks.set(deleteIdentityKey(item), item);

  const nextPicturesById = { ...base.picturesById };
  for (const [id, pictures] of Object.entries(incoming.picturesById ?? {})) {
    nextPicturesById[id] = pictures;
  }

  const nextStatus = resolveMergedRelayDraftStatus(base, incoming);
  const incomingVersion = incoming.meta.packageVersion;
  const baseVersion = base.meta.packageVersion;

  return {
    meta: {
      ...base.meta,
      operator: base.meta.operator || incoming.meta.operator,
      note: base.meta.note || incoming.meta.note,
      draftStatus: nextStatus,
      updatedAt: new Date().toISOString(),
      packageVersion: incomingVersion ?? baseVersion,
      schemaVersion: incoming.meta.schemaVersion || base.meta.schemaVersion,
    },
    deleteMarks: Array.from(nextDeleteMarks.values()),
    picturesById: nextPicturesById,
    oidOriginals:{...base.oidOriginals,...incoming.oidOriginals},
  };
};

const applyParsedRelayPackage = (parsed: { draft: RelayPackageDraft; jsonItems: any[] }) => {
  if(writeBlocked()){window.alert(webMessage('web.MeasuringModule.de497df18bfb'));return;}
  try{
    const incoming=parsed.jsonItems.length?runBatchImportFromText(JSON.stringify(parsed.jsonItems),'标准包导入',true):[];
    if(!incoming)return;
    const claimed=new Set<string>(),ids=new Set<string>(),removed=new Set<number>();
    for(const layer of incoming){
      const record=layer.jsonInfo?.featureInfo;
      if(!record)continue;
      const world=resolveRelayPackageWorldId(record.World,currentWorldId);
      const idKey=JSON.stringify([world,record.ID]);
      if(ids.has(idKey))throw Error(webMessage('web.MeasuringModule.6c8cba3e6af4')+record.ID);
      ids.add(idKey);
      if(record.OID!==undefined){
        const oidKey=JSON.stringify([world,record.OID]);
        if(claimed.has(oidKey))throw Error(webMessage('web.MeasuringModule.ab9e0ed37558')+record.OID);
        claimed.add(oidKey);
      }
      for(const existing of layersRef.current){
        const prior=existing.jsonInfo?.featureInfo;
        if(!prior||resolveRelayPackageWorldId(prior.World,currentWorldId)!==world)continue;
        if(record.OID!==undefined&&record.OID===prior.OID){
          removed.add(existing.id);
          layer.originalIdentityRecord=existing.originalIdentityRecord;
        }
      }
    }
    // Match remaining IDs only after all explicit OID replacements have released their draft IDs.
    const remaining=layersRef.current.filter(layer=>!removed.has(layer.id));
    for(const layer of incoming){
      const record=layer.jsonInfo?.featureInfo;
      if(!record)continue;
      const world=resolveRelayPackageWorldId(record.World,currentWorldId);
      for(const existing of remaining){
        const prior=existing.jsonInfo?.featureInfo;
        if(!prior||record.ID!==prior.ID||resolveRelayPackageWorldId(prior.World,currentWorldId)!==world)continue;
        if(record.OID!==undefined&&prior.OID!==undefined)throw Error(webMessage('web.MeasuringModule.8799afe274b8')+record.ID);
        removed.add(existing.id);
      }
    }
    const next=[...layersRef.current.filter(layer=>!removed.has(layer.id)),...incoming];
    syncFixedRoot(next,editingLayerId);
    layersRef.current=next;
    setLayers(next);
    setRelayPackageDraft(prev=>mergeRelayPackageDrafts(prev,parsed.draft));
  }catch(error){
    window.alert(String((error as Error)?.message??error));
  }
};



const buildRelayDraftFromReviewItem = (item: ReviewInboxItem): RelayPackageDraft => {
  const draft = createEmptyRelayPackageDraft();
  const picturesById: RelayPackageDraft['picturesById'] = {};
  for (const [id, entries] of Object.entries(item.picturesById ?? {})) {
    picturesById[id] = (entries ?? []).map((entry, index) => ({
      uid: `review:${item.packageId}:${id}:${index}`,
      originalName: entry.filename || `${id}_${index + 1}.png`,
      relativePath: entry.relativePath,
      previewUrl: entry.url,
      deleted: false,
      order: index + 1,
      source: entry.source,
    }));
  }
  return {
    meta: {
      ...draft.meta,
      operator: item.meta?.operator ?? item.review?.reviewer ?? '',
      note: item.meta?.note ?? `review:${item.packageId}`,
      draftStatus: 'imported_package',
      updatedAt: new Date().toISOString(),
      packageVersion: item.meta?.packageVersion,
    },
    deleteMarks: item.deleteMarks ?? [],
    oidOriginals: item.oidOriginals,
    picturesById,
  };
};

const reviewBaselineSignatureRef = useRef<string | null>(null);
const reviewDirtyRef = useRef(false);
const reviewJustLoadedRef = useRef(false);
const [reviewActionDirty, setReviewActionDirty] = useState(false);
const [reviewSaveInProgress, setReviewSaveInProgress] = useState(false);
const [reviewNotice, setReviewNotice] = useState<string | null>(null);

const reviewAppliedRequest=useRef<string>();
const reviewHandledRequest=useRef<string>();
useEffect(()=>{
 const request=reviewLoadRequest;
 if(!isReviewWorkspace||!request||reviewHandledRequest.current===request.requestId||!mapReady||!projectionRef.current||!fixedRootRef.current)return;
 reviewHandledRequest.current=request.requestId;
 try {
  if(writeBlocked())throw Error(webMessage('web.MeasuringModule.79c6cacbf154'));
  const features=request.item.features??[];
  const prepared=features.length?runBatchImportFromText(JSON.stringify(features),'审核包导入',true):[];
  if(!prepared)throw Error(webMessage('web.MeasuringModule.97001eeb2d54'));
  const draft=buildRelayDraftFromReviewItem(request.item);
  // Prepare all records before committing the replacement to the editor.
  onBecameActive?.();clearAllLayers();clearTempRuleOverrideIdsForWorld();clearTempRuleDeleteIdsForWorld();setTempMountAllActive(false);
  resetFeatureSelectionState();setImportPanelOpen(false);setWorkflowRunning(false);setMeasureDropdownOpen(false);setMeasuringVariant('full');setDrawing(false);setDrawMode('none');setTempPoints([]);setRedoStack([]);setEditingLayerId(null);
  reviewBaselineSignatureRef.current=null;reviewDirtyRef.current=false;reviewJustLoadedRef.current=true;onReviewDirtyChange?.(false);
  setRelayPackageDraft(draft);setLayers(prepared);syncFixedRoot(prepared,null);setMeasuringActive(true);reviewAppliedRequest.current=request.requestId;
 }catch(error){onReviewLoadResult?.(request.requestId,error instanceof Error?error.message:String(error));}
},[isReviewWorkspace,reviewLoadRequest,mapReady,currentWorldId]);
useEffect(()=>{
 if(reviewLoadRequest&&measuringActive&&reviewAppliedRequest.current===reviewLoadRequest.requestId){reviewAppliedRequest.current=undefined;onReviewLoadResult?.(reviewLoadRequest.requestId);}
},[reviewLoadRequest,measuringActive,layers,relayPackageDraft,onReviewLoadResult]);

const applyMinimalFeatureEditPackage = (pkg: MinimalFeatureEditPackage) => {
  if(writeBlocked()){window.alert(webMessage('web.MeasuringModule.ca2d471d16f9'));return;}
  const item = (pkg?.feature ?? {}) as any;
  if (!item || typeof item !== 'object') return;

  const cls = String(item.Class ?? '').trim();
  const { idValue } = pickIdFieldValue(item, cls);
  const id = String(idValue ?? '').trim();
  if (!id) return;

  const incomingDraft: RelayPackageDraft = {
    ...createEmptyRelayPackageDraft(),
    picturesById: {
      [id]: (pkg.pictures ?? []).map((pic, idx) => ({
        uid: `${id}:${pic.filename ?? idx + 1}:${Date.now()}`,
        originalName: pic.filename || `${id}_${idx + 1}.png`,
        relativePath: pic.relativePath,
        previewUrl: pic.url,
        deleted: false,
        order: idx + 1,
        source: pic.source,
      })),
    },
    meta: {
      ...createEmptyRelayPackageDraft().meta,
      draftStatus: 'new_draft',
      updatedAt: new Date().toISOString(),
      packageVersion: undefined,
    },
  };

  applyParsedRelayPackage({ draft: incomingDraft, jsonItems: [item] });
};

useEffect(() => {
  const handler = (ev: Event) => {
    const detail = (ev as CustomEvent<MinimalFeatureEditPackage>).detail;
    if (!detail) return;
    const requestId = String((detail as any)?.__riaImportRequestId ?? '').trim();
    try {
      applyMinimalFeatureEditPackage(detail);
      if (!measuringActive) {
        setMeasuringActive(true);
      }
    } finally {
      if (requestId) {
        window.dispatchEvent(new CustomEvent('ria:importFeatureEditPackageDone', { detail: { requestId } }));
      }
    }
  };
  window.addEventListener('ria:importFeatureEditPackage', handler as EventListener);
  return () => window.removeEventListener('ria:importFeatureEditPackage', handler as EventListener);
}, [measuringActive, currentWorldId, layers, relayPackageDraft]);

const layerDeleteCandidateFromLayer = (layer: LayerType) => {
  const fi = layer.jsonInfo?.featureInfo as any;
  const cls = String(fi?.Class ?? layer.jsonInfo?.subType ?? '').trim();
  const { idValue } = pickIdFieldValue(fi, cls);
  const id = String(idValue ?? '').trim();
  if (!id) return null;
  return {
    ID: id,
    Name: String(fi?.Name ?? fi?.Label ?? '').trim() || getLayerDisplayTitle(layer),
    className: cls,
    worldId: resolveRelayPackageWorldId(fi?.World, currentWorldId),
  };
};

const buildDeleteCandidatesFromLayers = (): DeletePanelItem[] => layers.reduce<DeletePanelItem[]>((acc, l) => {
  if (l.id === editingLayerId || !l.jsonInfo?.featureInfo) return acc;
  const candidate = layerDeleteCandidateFromLayer(l);
  if (candidate) acc.push(candidate);
  return acc;
}, []);

const getLayerPictureBindingContext = (layerId: number | null) => {
  const layer = layers.find((l) => l.id === layerId);
  if (!layer || !layer.jsonInfo?.featureInfo) return null;
  const fi = layer.jsonInfo.featureInfo as any;
  const cls = String(fi?.Class ?? layer.jsonInfo.subType ?? '').trim();
  const { idValue } = pickIdFieldValue(fi, cls);
  const id = String(idValue ?? '').trim();
  if (!id) return null;
  const name = String(fi?.Name ?? fi?.Label ?? getLayerDisplayTitle(layer)).trim() || id;
  return {
    id,
    title: webMessage('web.MeasuringModule.64f398cbc091',{value0:String(name)}),
    pictures: relayPackageDraft.picturesById[id] ?? [],
  };
};

const applyPictureBindingForLayer = (layerId: number | null, pictures: any[]) => {
  const ctx = getLayerPictureBindingContext(layerId);
  if (!ctx) return;
  setRelayPackageDraft((prev) => ({
    ...prev,
    picturesById: { ...prev.picturesById, [ctx.id]: pictures },
    meta: { ...prev.meta, updatedAt: new Date().toISOString() },
  }));
  setPicturePanelOpen(false);
};

const buildRelayPackageArtifact = async (operator: string, note: string, confirmedReplacements?:string): Promise<{ blob: Blob; filename: string; nextMeta: RelayPackageDraft['meta'] }> => {
  const visibleList = layersRef.current.filter((l) => l.id !== editingLayerId);
  const packageVersion = buildRelayPackageVersionStamp();
  const nextMeta = {
    ...relayPackageDraft.meta,
    operator,
    note,
    draftStatus: 'exported_draft' as RelayPackageDraftStatus,
    packageVersion,
    updatedAt: new Date().toISOString(),
  };
  let blob: Blob;
  try {
    if(!configRuntime)throw Error(webMessage('web.MeasuringModule.29abe54389ea'));
    const datasets=useRuleDataStore.getState().datasets;
    assertExportStructureTargets(configRuntime,visibleList.flatMap(layer=>layer.jsonInfo?.featureInfo?[layer.jsonInfo.featureInfo]:[]),Object.values(datasets).flatMap(dataset=>dataset.features),relayPackageDraft.deleteMarks,Object.keys(datasets));
    blob = await buildRelayPackageZip({
      layers: visibleList as any,
      configuration: configRuntime,
      formalRecords: Object.values(datasets).flatMap(dataset=>rawRuntimeDataset(dataset).features),
      currentWorldId,
      confirmedReplacements,
      draft: {
        ...relayPackageDraft,
        meta: nextMeta,
      },
      operator,
      note,
    });
  } catch (error) {
    if((error as {replacementToken?:string})?.replacementToken)throw error;
    throw Object.assign(new Error(webMessage('web.MeasuringModule.3adc070617d6',{value0:String(String((error as Error)?.message ?? error ?? '未知错误'))})), {issues:(error as {issues?:unknown})?.issues});
  }
  const filename = relayPackageFilename(operator,currentWorldId);
  return { blob, filename, nextMeta };
};

const handleExportRelayPackage = async (operator: string, note: string,confirmedReplacements?:string): Promise<{ blob: Blob; filename: string }> => {
  if(writeBlocked())throw Error(webMessage('web.MeasuringModule.5bb02968288c'));
  const artifact = await buildRelayPackageArtifact(operator, note,confirmedReplacements);
  if(writeBlocked())throw Error(webMessage('web.MeasuringModule.2a0a714a51d6'));
  setRelayPackageDraft((prev) => ({ ...prev, meta: { ...prev.meta, ...artifact.nextMeta } }));
  return artifact;
};

const handleImport = () => {
  runBatchImportFromText(importText, '文本导入');
  setImportText('');
  setImportPanelOpen(false);
};

const handleUploadFileClick = () => {
  importFileInputRef.current?.click();
};

const handleImportFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  e.target.value = ''; // 允许重复选同一文件
  if (!file) return;
  setImportFileBusy(true);
  try {
    const name = file.name || '文件';
    const lower = name.toLowerCase();
    if (lower.endsWith('.json')) {
      const text = await file.text();
      runBatchImportFromText(text, `文件导入：${name}`);
      setImportPanelOpen(false);
      return;
    }
    if (!lower.endsWith('.zip')) {
      alert(webMessage('web.MeasuringModule.3014717a2de1',{value0:String(name)}));
      return;
    }

    // 先尝试按 RelayPackage 解析。
    // 若 ZIP 已具备 RelayPackage 结构，则不允许回退到旧 ZIP JSON 导入，避免 INDEX/Delete/Picture/Tool_Refresh 被误处理。
    try {
      const parsed = await materializeRiaReviewPackageForWorkspace(file);
      if (parsed.isRelayPackageLike) {
        if (
          (Array.isArray(parsed.jsonItems) && parsed.jsonItems.length > 0) ||
          parsed.parsedPictureCount > 0 ||
          parsed.parsedDeleteCount > 0
        ) {
          applyParsedRelayPackage(parsed);
          setImportPanelOpen(false);
          return;
        }

        alert(
          webMessage('web.MeasuringModule.3c6e9b1d91cd')
        );
        return;
      }
    } catch (err: any) {
      alert(webMessage('web.MeasuringModule.05454f6f1bd7',{value0:String(String(err?.message ?? err))}));
      return;
    }

    // 非 RelayPackage ZIP：动态加载 jszip，回退旧 ZIP 批量 JSON 导入。
    // - 使用 @ts-ignore 避免在未安装依赖时直接 TypeScript 编译报错
    // - 运行时若缺失，会给出安装提示
    let JSZip: any = null;
    try {
      // @ts-ignore
      JSZip = (await import('jszip')).default;
    } catch {
      alert(webMessage('web.MeasuringModule.82166a82d733'));
      return;
    }

    const buf = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buf);
    const errors: string[] = [];
    const jsonFiles: Array<{ path: string; text: string }> = [];

    const entries = Object.values(zip.files) as any[];
    for (const f of entries) {
      if (f.dir) continue;
      const p = String(f.name || '');
      if (!p.toLowerCase().endsWith('.json')) {
        errors.push(`ZIP 包含非 JSON 文件：${p}`);
        continue;
      }
      try {
        const t = await f.async('string');
        jsonFiles.push({ path: p, text: t });
      } catch (err: any) {
        errors.push(`读取 JSON 失败：${p}（${String(err?.message ?? err)}）`);
      }
    }

    if (!jsonFiles.length) {
      alert(webMessage('web.MeasuringModule.83d114f1ae6b',{value0:String(errors.length ? `\n\n${errors.slice(0, 10).join('\n')}` : '')}));
      return;
    }

    for (const jf of jsonFiles) {
      try {
        runBatchImportFromText(jf.text, `ZIP 导入：${jf.path}`);
      } catch (err: any) {
        errors.push(`导入失败：${jf.path}（${String(err?.message ?? err)}）`);
      }
    }

    if (errors.length) {
      alert(webMessage('web.MeasuringModule.941040208c03',{value0:String(errors.slice(0, 15).join('\n')),value1:String(errors.length > 15 ? `\n...(共 ${errors.length} 条)` : '')}));
    }
    setImportPanelOpen(false);
  } finally {
    setImportFileBusy(false);
  }
};




const currentCreateForm=():CreateForm=>{
 if(nativeEdit&&!nativeEdit.original)return {kind:'native',plan:nativeEdit.plan,draft:nativeEdit.draft};
 if(fullExternalCreate)return {kind:'external',workflow:fullExternalCreate.workflow,view:fullExternalCreate.view,values:fullExternalCreate.values,unparsed:fullExternalCreate.unparsed};
 throw Error(webMessage('web.MeasuringModule.9104e92eb522'));
};
const applyCreateForm=(config:ConfigPackageV3,path:ClassificationPath,form:CreateForm,type:MultipartGeometry['type'],world:string,geometry?:WorkflowDrawingDraft)=>{
 drawingEpochRef.current++;
 writeInternally(()=>{
  setExternalEdit(null);setFullCategory(path);setCandidateCategory(path);setFullCategoryError('');setFullSubmissionError('');
  if(form.kind==='native'){setNativeEdit({config,plan:form.plan,draft:form.draft,world});setFullExternalCreate(null);setEditUiMode('native-workflow');}
  else {setNativeEdit(null);setFullExternalCreate({config,workflow:form.workflow,path,view:form.view,values:form.values,unparsed:form.unparsed,world});setEditUiMode('external-workflow');}
  const mode=type==='Point'?'point':type==='LineString'?'polyline':'polygon';drawModeRef.current=mode;setDrawMode(mode);setDrawing(world===normalizeV3WorldId(currentWorldId));
  completeHistory.current={undo:[],redo:[]};
  if(geometry)workflowBridge.restoreDrawingDraft?.(geometry);else {resetMultipartEditor();setTempPoints([]);setRedoStack([]);clearDraftOverlays();}
 });
 fullFrozenRef.current=false;fullSwitchSnapshot.current=null;setFullSelectionState('loaded');
};
const confirmFullCategory=()=>{
 if(!configRuntime||editingLayerId!==null||fullSelectionState!=='unloaded'||isTempMountReadonly)return;
 try {const config=structuredClone(configRuntime),target=resolveCreateForm(config,candidateCategory);applyCreateForm(config,structuredClone(candidateCategory),target.form,target.type,normalizeV3WorldId(currentWorldId));}
 catch(e){setFullCategoryError(e instanceof Error?e.message:String(e));}
};
const unlockFullCategory=()=>{
 if(writeBlocked()||editingLayerId!==null||fullSelectionState!=='loaded')return;
 try {
  if(specialDraftMode!=='none')throw Error(webMessage('web.MeasuringModule.585b2625a211'));
  if(manualPointInputOpen||curveInputOpen||shapeInputOpen||insertionPicking||pointSequenceRef.current.active||controlPointSessionBusy||showMultipartPartLabels)throw Error(webMessage('web.MeasuringModule.a9f9baaa2817'));
  if(activeEditWorld!==normalizeV3WorldId(currentWorldId))throw Error(webMessage('web.MeasuringModule.8b8832ed57c4'));
  const form=currentCreateForm(),config=nativeEdit?.config??fullExternalCreate!.config,geometry=workflowBridge.getDrawingDraft?.();if(!geometry)throw Error(webMessage('web.MeasuringModule.d179a7ae459d'));
  projectCreateDraft(config,fullCategory,form);
  const error=validateEditingGeometry(geometry.geometry);if(error)throw Error(error);
  if(geometry.geometry.parts.length>1&&!categoryAllowsParts(config,fullCategory,geometry.geometry.type))throw Error(webMessage('web.MeasuringModule.3328d8c7b0e1'));
  fullSwitchSnapshot.current=structuredClone({config,path:fullCategory,form,geometry,world:activeEditWorld!,color:drawColor,actor:editorIdInput,history:completeHistory.current});
  drawingEpochRef.current++;fullFrozenRef.current=true;setCandidateCategory(fullCategory);setFullCategoryError('');setFullSubmissionError('');setFullSelectionState('switching');
 }catch(e){setFullCategoryError(e instanceof Error?e.message:String(e));}
};
const tryFullCategory=()=>{
 const saved=fullSwitchSnapshot.current;if(!saved||!fullFrozenRef.current)return;
 try {
  if(saved.world!==normalizeV3WorldId(currentWorldId))throw Error(webMessage('web.MeasuringModule.f134a69477ac'));
  if(configRuntime&&(saved.config.packageId!==configRuntime.packageId||saved.config.revision!==configRuntime.revision||saved.config.contractRevision!==configRuntime.contractRevision||JSON.stringify(saved.config)!==JSON.stringify(configRuntime)))throw Error(webMessage('web.MeasuringModule.9bd3c2518ee1'));
  const target=resolveCreateForm(saved.config,candidateCategory),geometry=convertEditingGeometry(saved.geometry.geometry,target.type,categoryAllowsParts(saved.config,candidateCategory,target.type));
  const form=transferCreateDraft(saved.config,saved.path,saved.form,candidateCategory,target.form);
  const draft=replaceDraftGeometry(saved.geometry,geometry);draft.coordinates=structuredClone(saved.geometry.coordinates);draft.representatives=structuredClone(saved.geometry.representatives);draft.point=structuredClone(saved.geometry.point);
  applyCreateForm(saved.config,structuredClone(candidateCategory),form,target.type,saved.world,draft);
 }catch(e){setFullCategoryError(e instanceof Error?e.message:String(e));}
};
const restoreFullCategory=()=>{
 const saved=fullSwitchSnapshot.current;if(!saved)return;
 applyCreateForm(saved.config,saved.path,saved.form,saved.geometry.geometry.type,saved.world,saved.geometry);completeHistory.current=structuredClone(saved.history);setDrawColor(saved.color);setEditorIdInput(saved.actor);
};
const sameDrawingValue=(a:WorkflowDrawingDraft|null|undefined,b:WorkflowDrawingDraft)=>!!a&&JSON.stringify(a.geometry)===JSON.stringify(b.geometry);
const openCompleteArray=()=>{
 if(writeBlocked()||showMultipartPartLabelsRef.current||isTempMountReadonly||activeEditWorld&&activeEditWorld!==normalizeV3WorldId(currentWorldId))return;
 if(manualPointInputOpen||curveInputOpen||shapeInputOpen||insertionPicking||pointSequenceRef.current.active||controlPointSessionBusy){setMultipartInputError(webMessage('web.MeasuringModule.c32841720a7e'));return;}
 const draft=workflowBridge.getDrawingDraft?.();if(!draft)return;
 setMeasureDropdownOpen(false);completeArrayOpenRef.current=true;const id=++completeArrayEpoch.current;
 setCompleteArray({geometry:structuredClone(draft.geometry),id,world:normalizeV3WorldId(currentWorldId),allowParts:partsPermission()});
};
const closeCompleteArray=()=>{completeArrayOpenRef.current=false;completeArrayEpoch.current++;setCompleteArray(null);};
const applyCompleteArray=(geometry:MultipartGeometry,id:number)=>{
 if(!completeArrayOpenRef.current||completeArrayEpoch.current!==id||!completeArray||completeArray.world!==normalizeV3WorldId(currentWorldId)||fullFrozenRef.current||showMultipartPartLabelsRef.current||isTempMountReadonly)throw Error(webMessage('web.MeasuringModule.7b2235282130'));
 const valid=parseCompleteArray(completeArrayText(geometry),geometry.type,partsPermission()),before=workflowBridge.getDrawingDraft?.();if(!before||before.geometry.type!==geometry.type)throw Error(webMessage('web.MeasuringModule.4ce5bd458489'));
 const after=replaceDraftGeometry(before,valid);drawingEpochRef.current++;writeInternally(()=>workflowBridge.restoreDrawingDraft?.(after));
 completeHistory.current.undo.push({before,after});completeHistory.current.redo=[];setHistoryRevision(v=>v+1);
 setMultipartInputError(webMessage('web.MeasuringModule.fbeef1bd8bda'));
};

const selectFullCategory=(path:ClassificationPath)=>{
  if(writeBlocked())return;
  if(drawMode==='none'||!configRuntime)return;
  const mode=geometryKindForDrawMode(drawMode);
  const apply=()=>{
    const config=nativeEdit?.config??externalEdit?.config??fullExternalCreate?.config??configRuntime;
    const complete=multipartDraftRef.current;
    const diagnostic=path.class||nativeEdit?.original||externalEdit?diagnoseEditorClassification({config,path,geometry:mode,parts:complete?.parts.length??1,workflow:nativeEdit?.original?nativeEdit.plan.workflow:externalEdit?.workflow,plan:nativeEdit?.original?nativeEdit.plan:undefined,externalPaths:externalEdit?externalRolePaths(config,externalEdit.workflow,'tradePoint'):undefined}):[];
    setFullCategory(path);setFullCategoryError('');setFullSubmissionError('');
    if(diagnostic.length){setFullCategoryError(diagnostic.map(issue=>issue.message).join('\n'));return;}
    if(nativeEdit?.original){
      const slots={...nativeEdit.draft.slots};for(const control of nativeEdit.plan.controls)if(control.kind==='classificationPicker')slots[control.slot??control.id]=JSON.stringify(path);
      setNativeEdit({...nativeEdit,draft:{...nativeEdit.draft,classification:path,slots}});return;
    }
    if(externalEdit){
      setExternalEdit({...externalEdit,session:{...externalEdit.session,view:specializedFormView(config,externalEdit.workflow,path,'tradePoint'),values:{...externalEdit.session.values,__workflowEditorClassification:[path.kind??'',path.skind??'',path.skind2??''].join('||')}}});return;
    }
    if(nativeEdit&&classificationPathKey(nativeEdit.draft.classification)===classificationPathKey(path))return;
    setNativeEdit(null);setExternalEdit(null);setFullExternalCreate(null);setEditUiMode('full-fallback');resetSpecialDrafts();
    setSubType(path.class?classificationPathKey(path):'默认');setFeatureInfo({});setGroupInfo({});
    if(!path.class)return;
    try{
      const snapshot=structuredClone(config),workflow=fullEditorWorkflow(snapshot,path,mode),world=normalizeV3WorldId(currentWorldId);
      if(workflow.mode==='composed'){const plan=compileWorkflowEditPlan(workflow,snapshot);setNativeEdit({config:snapshot,plan,draft:initializeFullEditor(snapshot,plan,path),world});setEditUiMode('native-workflow');}
      else {const view=specializedFormView(snapshot,workflow,path,'tradePoint'),fields=resolveEffectiveFields(snapshot,path),values:WorkflowEditorDraftValues={ID:''};for(const field of view.fields){const definition=fields.find(item=>item.key===field.path);values[field.path]=definition?.defaultValue!==undefined?structuredClone(definition.defaultValue):field.control==='bool'?false:field.control==='trpTrade'?[]:'';}setFullExternalCreate({config:snapshot,workflow,path,view,values,unparsed:[],world});}
    }catch(error){setFullCategoryError(webMessage('web.MeasuringModule.af6400b7e571',{value0:String(workflowPathLabel(config,path)),value1:String(error instanceof Error?error.message:String(error))}));}
  };
  if(editingLayerId!==null)apply();else requestSwitchWithExtraWarn(apply);
};
const renderFullCategoryPicker=()=>{
 const config=nativeEdit?.config??externalEdit?.config??fullExternalCreate?.config??configRuntime;
 if(!config)return <p role="alert">{webMessage('web.MeasuringModule.37992b04e7e3')}</p>;
 return <div className="mb-2 space-y-2" data-full-category-state={editingLayerId!==null?'editing':fullSelectionState}>
  {editingLayerId===null?<><CategoryPathPicker config={config} value={fullSelectionState==='loaded'?fullCategory:candidateCategory} onChange={path=>{if(fullSelectionState==='loaded'||completeArrayOpenRef.current)return;setCandidateCategory(path);setFullCategoryError('');}} disabled={fullSelectionState==='loaded'||completeArray!==null||isTempMountReadonly} label={webMessage('web.MeasuringModule.830636d2008e')}/>
  {fullSelectionState==='unloaded'?<AppButton type="button" className="w-full rounded border px-3 py-2" disabled={isTempMountReadonly} onClick={confirmFullCategory}>{webMessage('web.MeasuringModule.89d9f9dc7897')}</AppButton>:fullSelectionState==='loaded'?<AppButton type="button" className="w-full rounded border px-3 py-2" disabled={completeArray!==null||isTempMountReadonly} onClick={unlockFullCategory}>{webMessage('web.MeasuringModule.69da6f403045')}</AppButton>:<div className="flex gap-2"><AppButton type="button" className="flex-1 rounded border px-3 py-2" onClick={tryFullCategory}>{webMessage('web.MeasuringModule.26612f96d03a')}</AppButton><AppButton type="button" className="flex-1 rounded border px-3 py-2" onClick={restoreFullCategory}>{webMessage('web.MeasuringModule.722710d3644e')}</AppButton></div>}</>:null}
  {fullCategoryError?<p role="alert" className="whitespace-pre-line text-xs text-rose-700">{fullCategoryError}</p>:null}{fullSubmissionError?<p role="alert" className="whitespace-pre-line text-xs text-rose-700">{fullSubmissionError}</p>:null}
 </div>;
};
const renderFullForm=()=>{
  const config=nativeEdit?.config??externalEdit?.config??fullExternalCreate?.config??configRuntime;
  if(!config)return null;
  const roles=new Set<ExternalRole>();
  for(const workflow of config.workflows.filter(workflow=>workflow.mode==='external'))for(const role of externalComponentRoles(config,workflow.external?.componentKey??''))try{if(externalRolePaths(config,workflow,role).some(path=>classificationPathKey(path)===classificationPathKey(fullCategory)))roles.add(role);}catch{/* The binding validator reports this declaration. */}
  const mergeProps={config,world:normalizeV3WorldId(currentWorldId),editor:editorIdInput,onEditorChange:(value:string)=>{if(!writeBlocked())setEditorIdInput(value);},records:nativeEditSearchRecords};
  return <section className="mb-2 border-t pt-2"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{webMessage('web.MeasuringModule.5c1d9e0aaf19')}{nativeEdit?' · '+nativeEdit.plan.workflow.label.zh:externalEdit?' · '+externalEdit.workflow.label.zh:fullExternalCreate?' · '+fullExternalCreate.workflow.label.zh:''}</strong>
    <div className="flex gap-2">{editingLayerId===null&&drawMode==='point'&&roles.has('platform')?<AppButton type="button" onClick={()=>requestExitSpecialDraftIfNeeded(()=>setSpecialDraftMode(specialDraftMode==='merge-point-platform-station'?'none':'merge-point-platform-station'))}>{webMessage('web.MeasuringModule.563b7d3e8156')}</AppButton>:null}
    {editingLayerId===null&&drawMode==='polygon'&&(roles.has('platformFootprint')||roles.has('stationBuilding'))?<AppButton type="button" onClick={()=>requestExitSpecialDraftIfNeeded(()=>setSpecialDraftMode(specialDraftMode==='merge-polygon-outline-building'?'none':'merge-polygon-outline-building'))}>{webMessage('web.MeasuringModule.364928bcabab')}</AppButton>:null}
    {drawMode==='polyline'&&roles.has('railLine')?<RailwayDirectionReverseButton enabled={tempPoints.length>=2&&!drawClickSuppressed&&!showMultipartPartLabels} onReverse={()=>{if(showMultipartPartLabelsRef.current)return;const reversed=[...tempPoints].reverse();if(multipartEnabledRef.current)persistActiveEditorCoords(reversed);setTempPoints(reversed);drawDraftGeometry(reversed,'polyline',drawColor);setNativeEdit(current=>current?{...current,draft:reverseWorkflowEditEndpoints(current.plan,current.draft)}:current);}}/>:null}</div>
   </div>
   {specialDraftMode==='merge-point-platform-station'?<MergePointPlatformStation {...mergeProps} draft={mergePointPSDraft} onChange={setMergePointPSDraft}/>:specialDraftMode==='merge-polygon-outline-building'?<MergePolygonOutlineBuilding {...mergeProps} draft={mergePolygonOBDraft} onChange={setMergePolygonOBDraft}/>:externalEdit?<fieldset disabled={externalEditWorldMismatch}><ExternalFeatureEditHost onClassificationChange={selectFullCategory} config={externalEdit.config} workflow={externalEdit.workflow} session={externalEdit.session} bridge={workflowBridge} context={{initialRecord:externalEdit.session.original,featureIdentity:{layerId:editingLayerId!,originalId:String(externalEdit.session.original.ID)},activeWorld:externalEdit.world,originalGeometry:externalEdit.session.originalGeometry,currentGeometry:multipartDraftRef.current??undefined,editor:editorIdInput,onEditorChange:(value:string)=>{if(!writeBlocked())setEditorIdInput(value);},onUpdate:finishLayer,onCancel:clearTemporaryForVariantSwitch,saveDisabled:isTempMountReadonly||externalEditWorldMismatch||writeBlocked()||showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking}} onDraftChange={session=>!toolWriteBlocked()&&setExternalEdit(current=>current?{...current,session}:current)}/></fieldset>:nativeEdit?<fieldset disabled={nativeEditWorldMismatch}>{nativeEditWorldMismatch?<p role="alert">{webMessage('web.MeasuringModule.0a7b62bed782')}{nativeEdit.world}{webMessage('web.MeasuringModule.68dc65c17777')}</p>:null}<NativeWorkflowEditPanel turnoutDrawing={{enable:enabled=>setDrawing(enabled),clear:()=>{setTempPoints([]);clearDraftOverlays();},read:()=>buildCurrentMultipartGeometry(drawMode as DrawMode,tempPointsRef.current)}} idActions={nativeEdit.original&&nativeEdit.config.contractRevision>=26?{inspect:()=>setIdBatchAction('inspect'),batch:()=>setIdBatchAction('batch')}:undefined} config={nativeEdit.config} plan={nativeEdit.plan} draft={nativeEdit.draft} records={nativeEditSearchRecords} world={nativeEdit.world} editor={editorIdInput} onEditorChange={value=>{if(!writeBlocked())setEditorIdInput(value);}} onCancel={clearTemporaryForVariantSwitch} onSave={finishLayer} saveDisabled={isTempMountReadonly||nativeEditWorldMismatch||writeBlocked()||showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking} onChange={draft=>!toolWriteBlocked()&&setNativeEdit(current=>current?{...current,draft}:current)} mode={nativeEdit.original?'edit':'create'} hideClassification={!nativeEdit.original} onClassificationChange={selectFullCategory}/></fieldset>:fullExternalCreate?<fieldset disabled={fullExternalWorldMismatch}>{fullExternalWorldMismatch?<p role="alert">{webMessage('web.MeasuringModule.0a7b62bed782')}{fullExternalCreate.world}{webMessage('web.MeasuringModule.ffde1ca74f49')}</p>:null}<WorkflowStyleEditPanel editorIdentityLast footer={<FeatureEditActions mode="create" onCancel={clearTemporaryForVariantSwitch} onSave={finishLayer} saveDisabled={isTempMountReadonly||writeBlocked()||showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking}/>} view={fullExternalCreate.view} values={fullExternalCreate.values} unparsedEntries={fullExternalCreate.unparsed} bridge={{...workflowBridge,getCaptureContext:()=>({config:fullExternalCreate.config,workflow:fullExternalCreate.workflow})}} idFirst classificationContent={<p className="text-xs">{webMessage('web.MeasuringModule.a703c0ad7f50')}</p>} onChangeValue={(key,value)=>!toolWriteBlocked()&&setFullExternalCreate(current=>current?{...current,values:{...current.values,[key]:value}}:current)} onChangeUnparsedEntries={unparsed=>!toolWriteBlocked()&&setFullExternalCreate(current=>current?{...current,unparsed}:current)} editorId={editorIdInput} onChangeEditorId={value=>{if(!writeBlocked())setEditorIdInput(value);}}/></fieldset>:<p className="text-xs text-slate-500">{webMessage('web.MeasuringModule.85f829bd8071')}</p>}
   {specialDraftMode!=='none'?<FeatureEditActions mode="create" onCancel={clearTemporaryForVariantSwitch} onSave={finishLayer} saveDisabled={isTempMountReadonly||nativeEditWorldMismatch||writeBlocked()||showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking}/>:null}
  </section>;
};
const isWorkflowStyleEditing=Boolean(nativeEdit||externalEdit||fullExternalCreate);

// Responsive shells share the same editor/portal. A viewport change is not an
// instruction to discard geometry or exit a running workflow.

const resetFeatureFormToDefault=()=>{setSubType('默认');setFeatureInfo({});setGroupInfo({});resetWorkflowStyleEditorState();};

// =========================
// Workflow（快捷模式）桥接层
// =========================
const specializedWorkflowRegistry={railway:RailwayWorkflow,station:StationWorkflow,trp_point:TradePointWorkflow} as WorkflowRegistry;
const workflowRegistry=specializedWorkflowRegistry;
const WORKFLOW_SELECT_OPTIONS:Array<{key:WorkflowKey;label:string;hidden?:boolean}>=configRuntime?availableQuickWorkflows(configRuntime,currentWorldId).map(workflow=>({key:workflow.id as WorkflowKey,label:workflow.label.zh})):[];

const stopWorkflowToSelector = () => {
  if(writeBlocked())return;
  // 回到“工作流初始选择页面”（不退出测绘）
  setWorkflowRunning(false);
  setNativeWorkflowSnapshot(null);

  // 清空草稿与预览（保留 fixed 图层不动）
  workflowRootRef.current?.clearLayers();
  workflowPreviewMapRef.current.clear();
  clearDraftOverlays();
  // Workflow output intentionally remains one path/ring only; do not inherit
  // a full-editor component or hole selection when entering this mode.
  resetMultipartEditor();

  workflowDrawingTargetRef.current=null;

  setTempPoints([]);
  setRedoStack([]);
  setDrawing(false);
  setDrawMode('none');
};

const startWorkflow = () => {
  if (guardTempMountReadonly()) return;
  if (workflowRunning) return;
  if (configRuntime) {
    const report = validateConfigPackage(configRuntime);
    const workflow = configRuntime.workflows.find(item => item.id === workflowKey);
    if (!report.valid || !workflow||!isQuickMappingWorkflow(workflow)||!availableQuickWorkflows(configRuntime,currentWorldId).some(item=>item.id===workflow.id)) { window.alert(webMessage('web.MeasuringModule.4d266aef4bba')); return; }
    setNativeWorkflowSnapshot({ config: structuredClone(configRuntime), workflow: structuredClone(workflow) });
  }

  try {
    if(!configRuntime){alert(webMessage('web.MeasuringModule.2d4160802be4'));return;}
  } catch {
    // config-driven workflow diagnostics should never block legacy workflow startup
  }

  // 快捷模式下：开始工作流前重置草稿/临时输出（保持 fixed 不动）
  workflowRootRef.current?.clearLayers();
  workflowPreviewMapRef.current.clear();
  clearDraftOverlays();

  setTempPoints([]);
  setRedoStack([]);
  setDrawing(false);
  setDrawMode('none');

  // 为避免 UI 中残留的 subtype/附加信息影响（工作流运行中会隐藏这些区域），这里统一回到默认
  resetFeatureFormToDefault();

  setWorkflowRunning(true);
};

// Fixed native/specialized outputs require the complete validated geometry.
const makeLeafletGroupForGeometry = (geometry:MultipartGeometry,color:string) => {
  color=fixedDrawingColor(color,drawColorRef.current);
  const proj=projectionRef.current;
  if(!proj)throw Error(webMessage('web.MeasuringModule.b8ae6f1a2b62'));
  const project=(point:{x:number;z:number})=>proj.locationToLatLng(point.x,64,point.z);
  const layers=geometry.type==='Point'?geometry.parts.map(point=>L.circleMarker(project(point),{color,fillColor:color,radius:6})):geometry.type==='LineString'?geometry.parts.map(part=>L.polyline(part.map(project),{color})):geometry.parts.map(part=>L.polygon(part.map(ring=>ring.map(project)),{color}));
  return L.layerGroup(layers);
};

const upsertWorkflowPreview = (
  key: string,
  kind: WorkflowPreviewKind,
  points: WorldPoint[],
  style?: WorkflowPreviewStyle,
  geometry?: import('@/core/geometry/multipartGeometry').MultipartGeometry
) => {
  const proj = projectionRef.current;
  const root = workflowRootRef.current;
  if (!proj || !root) return;

  // remove old
  const old = workflowPreviewMapRef.current.get(key);
  if (old) root.removeLayer(old);

  const color = style?.color ?? drawColorRef.current;
  const weight = style?.weight ?? 4;
  const dashArray = style?.dashArray;
  const interactive=style?.interactive??true;

  const latlngs = (points ?? []).map(p => proj.locationToLatLng(p.x, 64, p.z));

  let layer: L.Layer;
  if(geometry) {
    const project=(point:{x:number;z:number})=>proj.locationToLatLng(point.x,64,point.z);
    layer=L.layerGroup(geometry.type==='Point'?geometry.parts.map(point=>L.circleMarker(project(point),{color,fillColor:color,radius:6,interactive})):geometry.type==='LineString'?geometry.parts.map(part=>L.polyline(part.map(project),{color,weight,dashArray,interactive})):geometry.parts.map(part=>L.polygon(part.map(ring=>ring.map(project)),{color,weight,dashArray,interactive})));
  } else if (kind === 'point') {
    if (latlngs.length === 0) return;
    layer = L.circleMarker(latlngs[0], { color, fillColor: color, radius: 6, interactive });
  } else if (kind === 'polygon') {
    layer = L.polygon(latlngs, { color, weight, dashArray, interactive } as any);
  } else {
    layer = L.polyline(latlngs, { color, weight, dashArray, interactive } as any);
  }

  layer.addTo(root);
  if(!interactive){
    const behind=(item:L.Layer)=>{if(item instanceof L.LayerGroup)item.eachLayer(behind);else if(item instanceof L.Path)item.bringToBack();};
    behind(layer);
  }
  workflowPreviewMapRef.current.set(key, layer);
};

const clearWorkflowPreview = (key?: string) => {
  const root = workflowRootRef.current;
  if (!root) return;

  if (!key) {
    workflowPreviewMapRef.current.forEach((layer) => root.removeLayer(layer));
    workflowPreviewMapRef.current.clear();
    return;
  }

  const old = workflowPreviewMapRef.current.get(key);
  if (old) {
    root.removeLayer(old);
    workflowPreviewMapRef.current.delete(key);
  }
};

const commitFeatureFromWorkflow = (args: WorkflowCommitArgs) => {
  if(writeBlocked())return {ok:false as const,error:'请先结束当前编辑事务。'};
  const map = leafletMapRef.current;
  const proj = projectionRef.current;
  if (!map || !proj) return { ok: false as const, error: '地图未就绪' };

  const config=args.configuration??configRuntime,workflow=args.workflowDefinition;
  if(!config||!workflow||!args.role)return {ok:false as const,error:'专用采集缺少配置、工作流或业务角色。'};
  const geometry=args.geometry??multipartGeometryFromSinglePath(geometryKindForDrawMode(args.mode),args.mode==='point'?args.coords.slice(0,1):args.coords);
  const geometryError=validateMultipartGeometry(geometry);
  if(geometryError||geometry.type!==geometryKindForDrawMode(args.mode))return {ok:false as const,error:geometryError??'专用几何类型不一致。'};
  const workflowCoords=geometry.type==='Point'?geometry.parts:geometry.type==='LineString'?geometry.parts[0]:geometry.parts[0]?.[0]??[];
  let finalFeatureInfo:Record<string,unknown>;
  try{finalFeatureInfo=prepareSpecializedCapture(config,workflow,args.role,geometry,args.values??{},args.groupInfo??{},currentWorldId,args.editorId??editorIdInput,getEffectiveRecords(),args.classification);}catch(error){return {ok:false as const,error:error instanceof Error?error.message:'专用要素无效。'};}

  const id = nextLayerId.current++;
  const color = workflowOutputColor(workflow.external?.componentKey,drawColorRef.current,finalFeatureInfo.color,args.color);
  const newGroup = makeLeafletGroupForGeometry(geometry,color);

  const layerObj: LayerType = {
    id,
    mode: args.mode as any,
    color,
    coords: workflowCoords,
    visible: true,
    leafletGroup: newGroup,
    jsonInfo: {
      subType: args.subType,
      featureInfo: finalFeatureInfo,
    },
  };

  const committedLayers=[...layersRef.current,layerObj];
  layersRef.current=committedLayers;syncFixedRoot(committedLayers,null);setLayers(committedLayers);

  return { ok: true as const, layerId: id };
};

const commitNativeWorkflow = (config: ConfigPackageV3, workflow: WorkflowDefinition, outputs: V3WorkflowRunResult) => {
  if(writeBlocked())throw Error(webMessage('web.MeasuringModule.b175fc199ccb'));
  if (!leafletMapRef.current || !projectionRef.current) throw new Error(webMessage('web.MeasuringModule.cea400b7ccd8'));
  const prepared = prepareNativeWorkflowCommit(config, workflow, outputs, currentWorldId);
  const existing = new Set(layers.map(layer => String(layer.jsonInfo?.featureInfo?.ID ?? '')));
  if (prepared.some(item => existing.has(String(item.record.ID)))) throw new Error(webMessage('web.MeasuringModule.b24ff1eb5f0c'));
  const firstId = nextLayerId.current;
  const batch: LayerType[] = prepared.map((item, index) => {
    const color = workflowOutputColor(undefined,drawColorRef.current);
    return { id: firstId + index, mode: item.mode, color, coords: item.coords, visible: true,
      leafletGroup: makeLeafletGroupForGeometry(item.geometry,color),
      jsonInfo: { subType: classificationPathKey(recordCategory(item.record)), featureInfo: item.record },
    };
  });
  nextLayerId.current += batch.length;
  setLayers(previous => { const next = [...previous, ...batch]; syncFixedRoot(next, null); return next; });
};

type WorkflowBeforeImage={world:string;layers:LayerType[];temp:ReturnType<typeof readTempRuleSources>};
const captureWorkflowCommittedState=():WorkflowBeforeImage=>({world:currentWorldId,layers:layersRef.current.map(layer=>({...layer,jsonInfo:layer.jsonInfo?structuredClone(layer.jsonInfo):undefined})),temp:structuredClone(readTempRuleSources())});
const rollbackWorkflowWrites=(writes:ReadonlyArray<{layerId:number;before:unknown}>)=>{
  if(writeBlocked())throw Error(webMessage('web.MeasuringModule.2e335fdeea58'));
  const snapshots=writes.map(write=>({...write,before:write.before as WorkflowBeforeImage}));
  if(snapshots.some(write=>write.before?.world!==currentWorldId||!Array.isArray(write.before.layers)))throw Error(webMessage('web.MeasuringModule.08d988952df0'));
  const oldTemp=readTempRuleSources(),nextTemp={...oldTemp};let next=[...layersRef.current];
  for(const {layerId,before} of snapshots){
    const index=next.findIndex(layer=>layer.id===layerId),prior=before.layers.find(layer=>layer.id===layerId);
    if(index>=0)next.splice(index,1);
    if(prior)next.splice(Math.min(before.layers.findIndex(layer=>layer.id===layerId),next.length),0,prior);
    const uid=getLayerTempUid(layerId),priorSource=before.temp?.[currentWorldId]?.find(source=>source.uid===uid);
    nextTemp[currentWorldId]=(nextTemp[currentWorldId]??[]).filter(source=>source.uid!==uid);
    if(priorSource)nextTemp[currentWorldId].push(priorSource);
  }
  // Validate everything first; the storage write precedes the React commit.
  try{writeTempRuleSources(nextTemp);}catch(error){try{writeTempRuleSources(oldTemp);}catch{}throw error;}
  layersRef.current=next;setLayers(next);syncFixedRoot(next,null);
  setTempMountUiVersion(version=>version+1);requestTempMountNavigationRebuild(currentWorldId);
};

const idBatchSnapshot=()=>{
  if(!nativeEdit?.original||!configRuntime)throw Error(webMessage('web.MeasuringModule.0dad3400ecd4'));
  return {config:configRuntime,records:getEffectiveRecords() as MountedFeatureRecord[],world:currentWorldId,revision:JSON.stringify([relayPackageDraft.deleteMarks,readTempRuleSources(),nativeEdit.draft,buildCurrentMultipartGeometry(drawMode as DrawMode,tempPointsRef.current)])};
};
const idBatchEditedSource=()=>{
  if(!nativeEdit?.original)throw Error(webMessage('web.MeasuringModule.c2c8fa4af377'));
  const geometry=buildCurrentMultipartGeometry(drawMode as DrawMode,tempPointsRef.current);
  return prepareNativeWorkflowEdit(nativeEdit.config,nativeEdit.plan.workflow,nativeEdit.original,nativeEdit.draft,geometry,currentWorldId,editorIdInput,getEffectiveRecords(editingLayerId)) as MountedFeatureRecord;
};
const applyIdBatch=(plan:IdBatchPlan)=>{
  if(writeBlocked()||!nativeEdit?.original)throw Error(webMessage('web.MeasuringModule.ecad0d07926c'));
  assertIdBatchCurrent(plan,idBatchSnapshot());
  const beforeLayers=layersRef.current,beforePackage=relayPackageDraft,beforeTemp=readTempRuleSources(),nextTemp=structuredClone(beforeTemp);
  const beforeNextId=nextLayerId.current;let next=[...beforeLayers],nextId=beforeNextId;
  // Prepare every geometry and before-image before changing any public state.
  for(const write of plan.writes){
    const kind=geometryTypeFromFeatureType(write.after.Type);if(!kind)throw Error(webMessage('web.MeasuringModule.f1fe1445e490'));
    const read=readMultipartGeometry(write.after,kind);if(read.error||!read.geometry||validateMultipartGeometry(read.geometry))throw Error(webMessage('web.MeasuringModule.76f7476cb839')+String(write.after.ID));
    const geometry=read.geometry,mode:DrawMode=kind==='Point'?'point':kind==='LineString'?'polyline':'polygon',coords=geometry.type==='Point'?geometry.parts:geometry.type==='LineString'?geometry.parts[0]:geometry.parts[0][0];
    const old=next.find(layer=>String(layer.jsonInfo?.featureInfo?.ID)===String(write.before.ID)&&normalizeV3WorldId(String(layer.jsonInfo?.featureInfo?.World??currentWorldId))===normalizeV3WorldId(currentWorldId));
    const id=old?.id??nextId++,color=fixedDrawingColor(old?.color,drawColorRef.current);
    const layer:LayerType={id,mode,color,coords,visible:old?.visible??true,leafletGroup:makeLeafletGroupForGeometry(geometry,color),originalIdentityRecord:old?.originalIdentityRecord??rawFormalOidRecord(currentWorldId,write.before.OID),jsonInfo:{subType:classificationPathKey(recordCategory(write.after)),featureInfo:write.after}};
    next=old?next.map(value=>value.id===old.id?layer:value):[...next,layer];
    if(old){const uid=getLayerTempUid(old.id);nextTemp[currentWorldId]=(nextTemp[currentWorldId]??[]).map(source=>source.uid===uid?{...source,items:[write.after]}:source);}
  }
  const nextPackage={...beforePackage,deleteMarks:[...beforePackage.deleteMarks.filter(mark=>!(mark.ID===plan.oldId&&normalizeV3WorldId(mark.worldId??currentWorldId)===normalizeV3WorldId(currentWorldId))),...(plan.deleteOriginal?[plan.deleteOriginal]:[])],meta:{...beforePackage.meta,updatedAt:new Date().toISOString()}};
  try{
    writeTemporaryRuleSources(nextTemp);layersRef.current=next;setLayers(next);setRelayPackageDraft(nextPackage);nextLayerId.current=nextId;syncFixedRoot(next,null);
  }catch(error){
    writeTemporaryRuleSources(beforeTemp);layersRef.current=beforeLayers;setLayers(beforeLayers);setRelayPackageDraft(beforePackage);nextLayerId.current=beforeNextId;syncFixedRoot(beforeLayers,editingLayerId);throw error;
  }
  clearTemporaryForVariantSwitch();setTempMountUiVersion(value=>value+1);window.dispatchEvent(new CustomEvent('ria-temp-rule-sources-changed',{detail:{worldId:currentWorldId}}));requestTempMountNavigationRebuild(currentWorldId);
};

const commitWorkflowBatch=(args:WorkflowBatchArgs):WorkflowBatchResult=>{
  try{
    if(writeBlocked()||!configRuntime)throw Error(webMessage('web.MeasuringModule.2e335fdeea58'));
    if(args.world!==currentWorldId||args.input!==JSON.stringify(getEffectiveRecords()))throw Error(webMessage('web.MeasuringModule.33aec193fa94'));
    if(JSON.stringify(args.configuration)!==JSON.stringify(configRuntime))throw Error(webMessage('web.MeasuringModule.f39ec1a9e121'));
    const before=layersRef.current,records=getEffectiveRecords(),priorIds=new Set<string>(),writeIds=new Set<string>();
    for(const item of args.writes){
      const paths=externalRolePaths(args.configuration,args.workflow,item.role),path=recordCategory(item.record);
      if(!paths.some(candidate=>classificationPathKey(candidate)===classificationPathKey(path)))throw Error(webMessage('web.MeasuringModule.8a1379cdee5b'));
      const id=String(item.record.ID??'');if(!id||writeIds.has(id))throw Error(webMessage('web.MeasuringModule.4cc653814151'));writeIds.add(id);
      if(item.before){if(String(item.before.ID)!==id)throw Error(webMessage('web.MeasuringModule.063ff57fa121'));const current=records.filter(r=>r.ID===id&&normalizeV3WorldId(String(r.World??currentWorldId))===normalizeV3WorldId(currentWorldId));if(current.length!==1||JSON.stringify(current[0])!==JSON.stringify(item.before))throw Error(webMessage('web.MeasuringModule.7dd07fbdc711'));priorIds.add(id);}
      else if(records.some(r=>r.ID===id&&normalizeV3WorldId(String(r.World??currentWorldId))===normalizeV3WorldId(currentWorldId)))throw Error(webMessage('web.MeasuringModule.6bb28333eb33')+id);
      const geometryError=validateMultipartGeometry(item.geometry);if(geometryError)throw Error(geometryError);
    }
    const final=records.filter(r=>!(normalizeV3WorldId(String(r.World??currentWorldId))===normalizeV3WorldId(currentWorldId)&&priorIds.has(String(r.ID)))).concat(args.writes.map(w=>w.record));
    const issues=[...c26RelationIssues(configRuntime,final as MountedFeatureRecord[],'error'),...railModelRecordIssues(configRuntime,final as MountedFeatureRecord[])].filter(issue=>issue.severity==='error'&&issue.affectedFeatures?.some(feature=>writeIds.has(feature.id)));
    if(issues.length)throw Error(issues.slice(0,5).map(issue=>issue.message).join('\n'));
    let nextId=nextLayerId.current;
    const replacements=args.writes.map(item=>{
      const old=item.before?before.find(layer=>String(layer.jsonInfo?.featureInfo?.ID)===String(item.before!.ID)):undefined,geometry=item.geometry;
      const color=old?fixedDrawingColor(old.color,drawColorRef.current):workflowOutputColor(args.workflow.external?.componentKey,drawColorRef.current,item.record.color,item.color),mode:DrawMode=geometry.type==='Point'?'point':geometry.type==='LineString'?'polyline':'polygon';
      const layer:LayerType={id:old?.id??nextId++,mode,color,coords:geometry.type==='Point'?geometry.parts:geometry.type==='LineString'?geometry.parts[0]:geometry.parts[0][0],visible:old?.visible??true,leafletGroup:makeLeafletGroupForGeometry(geometry,color),originalIdentityRecord:old?.originalIdentityRecord??rawFormalOidRecord(currentWorldId,item.before?.OID),jsonInfo:{subType:classificationPathKey(recordCategory(item.record)),featureInfo:preserveOid(item.record,item.before)}};
      return layer;
    });
    const ids=new Set(replacements.map(layer=>layer.id)),next=[...before.filter(layer=>!ids.has(layer.id)),...replacements];
    // Leaflet allocation and all data validation are complete. This synchronous
    // owner commit exposes the whole batch, never an intermediate output.
    const beforeTemp=readTempRuleSources(),nextTemp=structuredClone(beforeTemp);
    for(const layer of replacements){const uid=getLayerTempUid(layer.id);nextTemp[currentWorldId]=(nextTemp[currentWorldId]??[]).map(source=>source.uid===uid?{...source,items:[layer.jsonInfo!.featureInfo]}:source);}
    try{writeTemporaryRuleSources(nextTemp);syncFixedRoot(next,null);}catch(error){writeTemporaryRuleSources(beforeTemp);syncFixedRoot(before,null);throw error;}
    layersRef.current=next;setLayers(next);nextLayerId.current=nextId;setTempMountUiVersion(value=>value+1);window.dispatchEvent(new CustomEvent('ria-temp-rule-sources-changed',{detail:{worldId:currentWorldId}}));requestTempMountNavigationRebuild(currentWorldId);
    return {ok:true,layerIds:replacements.map(layer=>layer.id)};
  }catch(error){return {ok:false,error:(error as Error).message};}
};

const workflowBridge: WorkflowBridge = {
  getEffectiveRecords:()=>getEffectiveRecords(),
  commitBatch:commitWorkflowBatch,
  captureCommittedState:captureWorkflowCommittedState,
  rollbackWorkflowWrites,
  getCurrentWorldId: () => currentWorldId,
  getEditorId: () => editorIdInput,
  setEditorId: (id: string) => setEditorIdInput(id),

  setDrawMode: (mode: 'none' | DrawMode) => {
    if(toolWriteBlocked())return;
    // 工作流内部切换模式：不走 UI 确认弹窗
    if (mode === 'none') {
      clearDraftOverlays();
      setTempPoints([]);
      setRedoStack([]);
      setEditingLayerId(null);
      setDrawing(false);
      setDrawMode('none');
      drawModeRef.current = 'none';
      resetMultipartEditor();
      resetSpecialDrafts();
      return;
    }

    clearDraftOverlays();
    setRedoStack([]);
    setEditingLayerId(null);
    setDrawMode(mode);
    drawModeRef.current = mode as any;
    setDrawing(true);
    resetMultipartEditor();
    resetSpecialDrafts();
  },

  suspendDrawMode: () => {
    if(!internalWriteRef.current&&renderedDrawingEpoch!==drawingEpochRef.current)return;
    if(fullFrozenRef.current)return;
    if(completeArrayOpenRef.current){completeArrayEpoch.current++;setCompleteArray(v=>v?{...v}:v);}
    setEditingLayerId(null);
    setDrawing(false);
    setDrawMode('none');
    drawModeRef.current = 'none';
    resetMultipartEditor();
    resetSpecialDrafts();
  },

  setDrawColor: (hex: string) => chooseDrawColor(hex),
  setDrawingColorHint:color=>setDrawingColorHint(color?fixedDrawingColor(color,drawColorRef.current):undefined),
  getDrawColor:()=>drawColorRef.current,
  getDrawColorRevision:()=>drawColorRevision.current,

  getTempPoints: () => tempPointsRef.current,
  subscribeDrawingChanges: listener => {drawingListeners.current.add(listener);return()=>{drawingListeners.current.delete(listener);};},
  setTempPoints: (pts: WorldPoint[]) => {
    if(toolWriteBlocked())return;
    if(showMultipartPartLabelsRef.current){setMultipartInputError(webMessage('web.MeasuringModule.22cb9e7314e4'));return;}
    const next = (pts ?? []) as any;
    // Legacy tool projection only. Native task archival uses getDrawingDraft.
    setTempPoints(next);
    // 同步草稿几何显示（避免 setState 异步导致绘制模式滞后）
    drawDraftGeometry(next, drawModeRef.current, drawColorRef.current);
  },
  clearTempPoints: () => {
    if(toolWriteBlocked())return;
    setTempPoints([]);
    resetMultipartEditor();
    clearDraftOverlays();
  },
  setDrawingTarget:(path,allowParts)=>{
    const next=path?{path,allowParts}:null;
    if(JSON.stringify(next)===JSON.stringify(workflowDrawingTargetRef.current))return;
    workflowDrawingTargetRef.current=next;setDrawingTargetRevision(value=>value+1);
  },
  getDrawingGeometry:()=>drawModeRef.current==='none'?null:structuredClone(buildCurrentMultipartGeometry(drawModeRef.current,tempPointsRef.current)),
  prepareDrawingTransition:()=>{
    if(manualPointInputOpen||curveInputFrozenRef.current||shapeInputOpenRef.current||completeArrayOpenRef.current||fullFrozenRef.current)return false;
    return closeControlPointSessions();
  },
  getDrawingDraft:():WorkflowDrawingDraft|null=>drawModeRef.current==='none'?null:{
    geometry:structuredClone(buildCurrentMultipartGeometry(drawModeRef.current,tempPointsRef.current)),
    coordinates:tempPointsRef.current.map(point=>({...point})),
    point:rawPartPointsRef.current.has(0)?{...rawPartPointsRef.current.get(0)!}:undefined,
    representatives:structuredClone([...rawPartPointsRef.current]),
    editor:{multipart:multipartEnabledRef.current,part:activeMultipartPartRef.current,innerSpace:innerSpaceEnabledRef.current,editingHole:editSelectedInnerSpaceRef.current,hole:activeInnerSpaceRef.current,panelOpen:multipartPanelOpen,showingPartNumbers:showMultipartPartLabelsRef.current},
    redo:redoStack.map(point=>({...point})),
  },
  restoreDrawingDraft:draft=>{
    if(toolWriteBlocked())return;
    if(drawModeRef.current==='none'||draft.geometry.type!==geometryKindForDrawMode(drawModeRef.current))throw Error(webMessage('web.MeasuringModule.f27d89640a72'));
    // Restore unfinished or newly incompatible drafts intact. Submission and
    // the editor's existing controls enforce policy; restoration never trims.
    resetMultipartEditor();
    const editor=draft.editor,geometry=structuredClone(draft.geometry);
    multipartDraftRef.current=editor.multipart?geometry:null;
    multipartEnabledRef.current=editor.multipart;setMultipartEnabled(editor.multipart);
    const part=Math.max(0,Math.min(editor.part,Math.max(0,geometry.parts.length-1)));
    activeMultipartPartRef.current=part;setActiveMultipartPart(part);
    const holes=geometry.type==='Polygon'?Math.max(0,(geometry.parts[part]?.length??1)-1):0;
    const hole=Math.max(0,Math.min(editor.hole,Math.max(0,holes-1))),editingHole=editor.editingHole&&holes>0;
    innerSpaceEnabledRef.current=editor.innerSpace;setInnerSpaceEnabled(editor.innerSpace);
    editSelectedInnerSpaceRef.current=editingHole;setEditSelectedInnerSpace(editingHole);
    activeInnerSpaceRef.current=hole;setActiveInnerSpace(hole);
    setMultipartPanelOpen(editor.panelOpen);
    // Keep raw optional Y; deriving the path from canonical geometry would
    // turn a display fallback into an explicitly captured height.
    const coordinates=draft.coordinates.map(point=>({...point}));
    rawPartPointsRef.current=new Map<number,WorldPoint>(structuredClone(draft.representatives??(draft.point?[[0,draft.point]]:[])));
    setTempPoints(coordinates);setRedoStack(draft.redo.map(point=>({...point})));
    showMultipartPartLabelsRef.current=editor.showingPartNumbers;setShowMultipartPartLabels(editor.showingPartNumbers);
    drawDraftGeometry(coordinates,drawModeRef.current,drawColorRef.current);
  },
  setDrawingGeometry:geometry=>{
    if(toolWriteBlocked())return;
    if(showMultipartPartLabelsRef.current){setMultipartInputError(webMessage('web.MeasuringModule.22cb9e7314e4'));return;}
    if(drawModeRef.current==='none'||geometry.type!==geometryKindForDrawMode(drawModeRef.current))throw Error(webMessage('web.MeasuringModule.8a6cd3707dfe'));
    if(geometry.parts.length>1&&workflowDrawingTargetRef.current?.allowParts===false)throw Error(webMessage('web.MeasuringModule.c82825218575'));
    resetMultipartEditor();
    multipartDraftRef.current=structuredClone(geometry);
    for(let index=0;index<geometry.parts.length;index++){
      const part={...geometry,parts:geometry.parts.slice(index,index+1)} as MultipartGeometry;
      const point=firstMultipartCoordinate(part);
      if(point)rawPartPointsRef.current.set(index,{...point});
    }
    multipartEnabledRef.current=true;setMultipartEnabled(true);
    activeMultipartPartRef.current=0;editSelectedInnerSpaceRef.current=false;activeInnerSpaceRef.current=0;
    const holes=geometry.type==='Polygon'&&(geometry.parts[0]?.length??0)>1;innerSpaceEnabledRef.current=holes;setInnerSpaceEnabled(holes);
    renderSelectedMultipartCoords(multipartDraftRef.current,drawColorRef.current);
  },

  requestUndo: () => handleUndo(),
  requestRedo: () => handleRedo(),

  upsertWorkflowPreview,
  clearWorkflowPreview,

  commitFeature: commitFeatureFromWorkflow,

  getCommittedLayerJsonInfos: () => {
    return (layers ?? []).map((l: any) => l?.jsonInfo).filter(Boolean) as any;
  },

  getDeleteMarkedFeatureIds: () => {
    return (relayPackageDraft.deleteMarks ?? []).map((x) => String(x?.ID ?? '').trim()).filter(Boolean);
  },

  exitWorkflowToSelector: () => stopWorkflowToSelector(),
};

  const measureDropdownMenu = (
    <AppCard
      className={`w-44 border border-gray-200 py-1 transition-all duration-150 ${
        measureDropdownOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
      }`}
      onMouseDownCapture={() => focusMeasureDropdown()}
    >
      {/* 开始测绘（完整/快捷） 或 结束测绘 */}
      {!measuringActive ? (
        <>
          <AppButton
            onClick={() => startMeasuringFromMenu('full')}
            className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-700"
            type="button"
          >
            <Pencil className="w-4 h-4" />
            <span>{webMessage('web.MeasuringModule.85ce48dac35d')}</span>
          </AppButton>

          <AppButton
            onClick={() => startMeasuringFromMenu('workflow')}
            className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-700"
            type="button"
          >
            <Pencil className="w-4 h-4" />
            <span>{webMessage('web.MeasuringModule.b59ed51e4ad1')}</span>
          </AppButton>
        </>
      ) : (
        <>
          <AppButton
            onClick={() => switchMeasuringVariantFromMenu('full')}
            className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
              measuringVariant === 'full'
                ? 'text-gray-400 cursor-not-allowed'
                : 'hover:bg-gray-50 text-gray-700'
            }`}
            type="button"
            disabled={measuringVariant === 'full'}
            title={measuringVariant === 'full' ? webMessage('web.MeasuringModule.6734644d5c8a') : webMessage('web.MeasuringModule.d0b00d3f9627')}
          >
            <Pencil className="w-4 h-4" />
            <span>{webMessage('web.MeasuringModule.2f042e5d7600')}</span>
          </AppButton>

          <AppButton
            onClick={() => switchMeasuringVariantFromMenu('workflow')}
            className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
              measuringVariant === 'workflow'
                ? 'text-gray-400 cursor-not-allowed'
                : 'hover:bg-gray-50 text-gray-700'
            }`}
            type="button"
            disabled={measuringVariant === 'workflow'}
            title={measuringVariant === 'workflow' ? webMessage('web.MeasuringModule.5ef1d0bcfb86') : webMessage('web.MeasuringModule.5ecfc207234e')}
          >
            <Pencil className="w-4 h-4" />
            <span>{webMessage('web.MeasuringModule.1ac64dabf341')}</span>
          </AppButton>

          <AppButton
            onClick={endMeasuringFromMenu}
            className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-700"
            type="button"
          >
            <X className="w-4 h-4" />
            <span className="font-medium">{webMessage('web.MeasuringModule.e564d2357239')}</span>
          </AppButton>
        </>
      )}

      {/* 导入数据：仅开始测绘后显示 */}
      {measuringActive && !disablePackageUpload && (
        <AppButton
          onClick={() => {if(!writeBlocked())setImportPanelOpen(true);}}
          className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-700"
          type="button"
        >
          <Upload className="w-4 h-4" />
          <span>{webMessage('web.MeasuringModule.955e6f6be0d1')}</span>
        </AppButton>
      )}

      {/* 清空所有图层 */}
      <AppButton
        onClick={clearAllLayers}
        className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-gray-50 transition-colors text-gray-700"
        type="button"
      >
        <Trash2 className="w-4 h-4" />
        <span>{webMessage('web.MeasuringModule.8e0d3bea3940')}</span>
      </AppButton>
    </AppCard>
  );

  const measureDropdownPortal = measureDropdownDesktop && measureDropdownOpen && measureDropdownPortalRoot && measureDropdownRect
    ? createPortal(
        <div
          className="fixed pointer-events-auto origin-top-right"
          style={{
            top: measureDropdownRect.top,
            right: measureDropdownRect.right,
            zIndex: measureDropdownZIndex,
          }}
          onMouseDownCapture={() => focusMeasureDropdown()}
        >
          {measureDropdownMenu}
        </div>,
        measureDropdownPortalRoot
      )
    : null;

  const launcherContent = (
    <div ref={measureLauncherRef} className="relative">
      <ToolIconButton
        label={webMessage('web.MeasuringModule.03e4b5b683cf')}
        icon={<Pencil className="w-5 h-5" />}
        active={measuringActive}
        tone="blue"
        onClick={toggleMeasureDropdown}
        className="h-11 w-11"
      />

    </div>
  );

  // ======== 图层管理：临时挂载(全局)切换（存在即移除） ========
  const cancelTempMountConflict = () => {
    setTempMountConflictOpen(false);
    setTempMountConflictText('');
    setTempMountConflictAllowOverride(false);
    setTempMountFormatBlocked(false);
    setTempMountPendingLayers(null);
    setTempMountPendingOverrideIds([]);
  };

  const confirmTempMountConflictOverride = () => {
    if (!tempMountPendingLayers || tempMountPendingLayers.length === 0) {
      cancelTempMountConflict();
      return;
    }
    if (!checkTempMountLayers(tempMountPendingLayers)) return;

    // 写入覆盖屏蔽列表：固定数据源中同 ID 的要素在挂载期间不可读
    const all = readTempRuleOverrideIds();
    writeTempRuleOverrideIds({ ...all, [currentWorldId]: tempMountPendingOverrideIds });
    syncTempRuleDeleteIdsForCurrentWorld();

    // 通过确认：批量挂载所有图层（仅用于测试显示/去重/关联）
    mountAllLayersToTempSources(tempMountPendingLayers);
    setTempMountAllActive(true);
    // 挂载模式下仅观看：隐藏测绘图层显示，避免与规则渲染叠加
    fixedRootRef.current?.clearLayers();

    cancelTempMountConflict();
  };

  const toggleTempMountAllLayers = async (layerList: LayerType[], busy: boolean) => {
    if (busy || showMultipartPartLabels || writeBlocked()) return;
    const ids = layerList.map((l) => l.id);

    // 已挂载：移除所有 layer-* 临时源，并恢复测绘图层显示（存在即移除）
    if (tempMountAllActive) {
      removeAllTempMountedLayersForWorld(ids);
      // 退出挂载：清除“覆盖屏蔽列表”，恢复固定数据源可读
      clearTempRuleOverrideIdsForWorld();
      clearTempRuleDeleteIdsForWorld();
      setTempMountAllActive(false);
      // 恢复 fixedRoot 显示（避免退出挂载后仍然空白）
      syncFixedRoot(layers, editingLayerId);
      return;
    }

    if (!checkTempMountLayers(layerList)) return;

    // 未挂载：先做“全局数据库（RULE_DATA_SOURCES 全文件）”ID 重复性检查
    const candidates: TempLayerIdCandidate[] = layerList
      .map((l) => ({
        title: getLayerDisplayTitle(l),
        id: getLayerPrimaryIdValue(l),
        classCode:String(l.jsonInfo?.featureInfo?.Class??''),
        oid:l.jsonInfo?.featureInfo?.OID,
      }))
      .filter((c) => String(c.id ?? '').trim().length > 0);

    let overrideIds:string[]=[];
    let shown = false;
    const timer = window.setTimeout(() => {
      shown = true;
      setTempMountIdCheckText(webMessage('web.MeasuringModule.7e0703f9e37a'));
      setTempMountIdCheckOpen(true);
    }, 1000);

    try {
      setTempMountIdCheckText(webMessage('web.MeasuringModule.95cb2612a2d4'));
      const res = await checkTempMountIdConflictsDetailed({ worldId: currentWorldId, candidates });
      overrideIds=res.conflictIds;
      if (res.messages.length > 0) {
        if (shown) setTempMountIdCheckOpen(false);

        // 内部冲突：临时图层之间已冲突 —— 不能提供“确定/更新挂载”入口
        if (res.internalConflict) {
          setTempMountConflictText(res.messages.join('\n'));
          setTempMountConflictAllowOverride(false);
          setTempMountPendingLayers(null);
          setTempMountPendingOverrideIds([]);
          setTempMountConflictOpen(true);
          return;
        }

        // 全局冲突：提供“返回/更新挂载”两个选项（使用站内弹窗，避免浏览器 confirm 被拦截）
        setTempMountConflictText(
          webMessage('web.MeasuringModule.53558ee728b1',{value0:String(res.messages.join('\n'))})
        );
        setTempMountConflictAllowOverride(true);
        setTempMountPendingLayers(layerList);
        setTempMountPendingOverrideIds(res.conflictIds);
        setTempMountConflictOpen(true);
        return;
      }
    } finally {
      window.clearTimeout(timer);
      if (shown) setTempMountIdCheckOpen(false);
    }

    // 通过检查：批量挂载所有图层（仅用于测试显示/去重/关联）
    if (!checkTempMountLayers(layerList)) return;
    if(overrideIds.length)writeTempRuleOverrideIds({...readTempRuleOverrideIds(),[currentWorldId]:overrideIds});
    else clearTempRuleOverrideIdsForWorld();
    syncTempRuleDeleteIdsForCurrentWorld();
    mountAllLayersToTempSources(layerList);
    setTempMountAllActive(true);
    // 挂载模式下仅观看：隐藏测绘图层显示，避免与规则渲染叠加
    fixedRootRef.current?.clearLayers();
  };


  const buildReviewWorkspaceSignature = () => JSON.stringify({
    layers: layers.map((l) => ({
      id: l.id,
      title: getLayerDisplayTitle(l),
      subType: l.jsonInfo?.subType ?? l.mode,
      featureInfo: l.jsonInfo?.featureInfo ?? null,
      visible: l.visible,
    })),
    deleteMarks: relayPackageDraft.deleteMarks,
    pictureKeys: Object.keys(relayPackageDraft.picturesById ?? {}).sort(),
    pictureCounts: Object.fromEntries(Object.entries(relayPackageDraft.picturesById ?? {}).map(([id, list]) => [id, list.filter((x) => !x.deleted).length])),
  });

  useEffect(() => {
    if (!isReviewWorkspace || !measuringActive) return;
    const signature = buildReviewWorkspaceSignature();
    if (reviewJustLoadedRef.current) {
      reviewJustLoadedRef.current = false;
      reviewBaselineSignatureRef.current = signature;
      reviewDirtyRef.current = false;
      setReviewActionDirty(false);
      onReviewDirtyChange?.(false);
      return;
    }
    if (reviewBaselineSignatureRef.current === null) {
      reviewBaselineSignatureRef.current = signature;
      reviewDirtyRef.current = false;
      setReviewActionDirty(false);
      onReviewDirtyChange?.(false);
      return;
    }
    const dirty = signature !== reviewBaselineSignatureRef.current;
    if (dirty !== reviewDirtyRef.current) {
      reviewDirtyRef.current = dirty;
      setReviewActionDirty(dirty);
      onReviewDirtyChange?.(dirty);
    }
  }, [isReviewWorkspace, measuringActive, layers, relayPackageDraft, onReviewDirtyChange]);

  const resetReviewDirtyBaseline = () => {
    reviewBaselineSignatureRef.current = buildReviewWorkspaceSignature();
    reviewDirtyRef.current = false;
    setReviewActionDirty(false);
    onReviewDirtyChange?.(false);
  };

  const handleReviewSaveAction = async (): Promise<boolean> => {
    if (!reviewDirtyRef.current || reviewSaveInProgress) return false;
    if (!onReviewSave) {
      setReviewNotice(webMessage('web.MeasuringModule.e4ce9ed42a84'));
      return false;
    }
    const operator = String(relayPackageDraft.meta.operator || reviewSession?.reviewerLabel || 'reviewer').trim() || 'reviewer';
    const note = String(relayPackageDraft.meta.note || `审核编辑修订：${reviewPackageLabel || 'review-package'}`).trim();
    setReviewSaveInProgress(true);
    try {
      const artifact = await buildRelayPackageArtifact(operator, note);
      await onReviewSave({
        packageName: artifact.filename,
        blob: artifact.blob,
        summary: `审核编辑修订：${reviewPackageLabel || artifact.filename}`,
      });
      setRelayPackageDraft((prev) => ({ ...prev, meta: { ...prev.meta, ...artifact.nextMeta } }));
      resetReviewDirtyBaseline();
      setReviewNotice(webMessage('web.MeasuringModule.ebb281756c73'));
      return true;
    } catch (error) {
      setReviewNotice(webMessage('web.MeasuringModule.920263c1f5d7',{value0:String(String((error as Error)?.message ?? error ?? '未知错误'))}));
      return false;
    } finally {
      setReviewSaveInProgress(false);
    }
  };

  const requestReviewStatusDraft = (
    state: 'pending' | 'approved' | 'rejected' | 'archived',
    decisionAction: 'approve' | 'reject' | 'request-changes' | 'archive' | 'reopen',
  ) => {
    const submissionId = reviewSession?.submissionContext?.submissionId ?? reviewPackageLabel;
    if (!submissionId) {
      setReviewNotice(webMessage('web.MeasuringModule.ac32e4273ef0'));
      return;
    }
    // ReviewModule owns the authoritative in-session draft and renders the
    // confirmation/reason input above every draggable panel.  This workspace
    // only requests a local lamp change; it never writes a remote state.
    window.dispatchEvent(new CustomEvent('cairn-review-status-draft', {
      detail: { submissionId, state, decisionAction },
    }));
  };

  const layerPanelCard = (
  <AppCard className={`w-96 overflow-hidden border ${isReviewWorkspace ? 'flex h-[70vh] max-h-[70vh] flex-col' : ''}`} style={{ maxHeight: '70vh' }}>
      <div ref={layerMgrCardRef} className={isReviewWorkspace ? 'flex min-h-0 flex-1 flex-col' : undefined}>
      {/* 标题栏（拖拽区域：前 48px） */}
      <div className="cm-panel-title-bar flex items-center justify-between px-4 py-3 border-b">
        <h3 className="font-bold text-gray-800" data-draggable-title>{isReviewWorkspace ? webMessage('web.MeasuringModule.29764288a277') : webMessage('web.MeasuringModule.f2926eb3bb7c')}</h3>
        <AppButton
          onClick={closeMeasuringUI}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
          aria-label={webMessage('web.MeasuringModule.3fd47edce45b')}
          title={isReviewWorkspace ? webMessage('web.MeasuringModule.7a40f46064e2') : webMessage('web.MeasuringModule.390bb986c0df')}
          type="button"
        >
          <X className="w-4 h-4" />
        </AppButton>
      </div>

      {(() => {
        const busy = (drawing && drawMode !== 'none') || editingLayerId !== null;
        // “快捷测绘模式(便捷)”启用时（面板处于 workflow 变体），禁止图层编辑：
        // 该限制不依赖 measuringActive（因为图层栏可在多种状态下被打开）。
        const quickMeasuringActive = measuringVariant === 'workflow';
        const visibleList = layers.filter((l) => l.id !== editingLayerId);
        const hasDefaultLayer = visibleList.some((l) => (l?.jsonInfo?.subType ?? '默认') === '默认'&&!nativeLayerRecord(l));
        const hasRelayExportContent = visibleList.length > 0 || relayPackageDraft.deleteMarks.length > 0;
        const relayExportTitle = busy
          ? webMessage('web.MeasuringModule.39aba285bcf6')
          : !hasRelayExportContent
            ? webMessage('web.MeasuringModule.5ef0e617bfad')
            : visibleList.length === 0
              ? webMessage('web.MeasuringModule.ae79c6de5b1d')
              : webMessage('web.MeasuringModule.723e9d54e07a');

        return (
          <>
            {/* Both review surfaces use one in-session status draft.  The
                workspace restores the historical 3x3 command layout while
                the package detail remains an equivalent auxiliary entry. */}
            {isReviewWorkspace ? (
              <div className="grid grid-cols-3 gap-2 px-4 py-3 border-b">
                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${reviewActionDirty && !reviewSaveInProgress ? 'bg-blue-600 text-white hover:bg-blue-700 border-blue-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200'}`}
                  title={reviewActionDirty ? (reviewSaveInProgress ? webMessage('web.MeasuringModule.7890d4a216ef') : webMessage('web.MeasuringModule.4895c7dab2e8')) : webMessage('web.MeasuringModule.2af5025a1be7')}
                  disabled={!reviewActionDirty || reviewSaveInProgress}
                  onClick={handleReviewSaveAction}
                >
                  {reviewSaveInProgress ? webMessage('web.MeasuringModule.ff509c9ba052') : webMessage('web.MeasuringModule.a3030bf8f16d')}
                </AppButton>
                <AppButton type="button" aria-pressed={reviewStatusDraft === 'approved'} className={`px-2 py-1 text-sm rounded border bg-green-600 text-white border-green-700 hover:bg-green-700 ${reviewStatusDraft === 'approved' ? 'ring-2 ring-green-300 ring-offset-1' : ''}`} onClick={() => requestReviewStatusDraft('approved', 'approve')}>{webMessage('web.MeasuringModule.1e9f2561b7cf')}</AppButton>
                <AppButton type="button" aria-pressed={reviewStatusDraft === 'rejected'} className={`px-2 py-1 text-sm rounded border bg-rose-600 text-white border-rose-700 hover:bg-rose-700 ${reviewStatusDraft === 'rejected' ? 'ring-2 ring-rose-300 ring-offset-1' : ''}`} onClick={() => requestReviewStatusDraft('rejected', 'reject')}>{webMessage('web.MeasuringModule.a20f13e2a0ce')}</AppButton>
                <AppButton type="button" aria-pressed={reviewStatusDraft === 'archived'} className={`px-2 py-1 text-sm rounded border bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200 ${reviewStatusDraft === 'archived' ? 'ring-2 ring-slate-300 ring-offset-1' : ''}`} onClick={() => requestReviewStatusDraft('archived', 'archive')}>{webMessage('web.MeasuringModule.5292ab1a36c5')}</AppButton>
                <AppButton type="button" aria-pressed={reviewStatusDraft === 'rejected'} className={`px-2 py-1 text-sm rounded border bg-red-50 text-red-700 border-red-200 hover:bg-red-100 ${reviewStatusDraft === 'rejected' ? 'ring-2 ring-rose-300 ring-offset-1' : ''}`} onClick={() => requestReviewStatusDraft('rejected', 'request-changes')}>{webMessage('web.MeasuringModule.d7496aeeb259')}</AppButton>
                <AppButton type="button" aria-pressed={reviewStatusDraft === 'pending'} className={`px-2 py-1 text-sm rounded border bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 ${reviewStatusDraft === 'pending' ? 'ring-2 ring-amber-300 ring-offset-1' : ''}`} onClick={() => requestReviewStatusDraft('pending', 'reopen')}>{webMessage('web.MeasuringModule.af14a9387c7c')}</AppButton>

                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${
                    busy || showMultipartPartLabels || visibleList.length === 0 || (!tempMountAllActive && hasDefaultLayer)
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200'
                      : tempMountAllActive
                        ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                        : 'bg-emerald-200 text-emerald-900 border-emerald-300 hover:bg-emerald-300'
                  }`}
                  title={
                    busy
                      ? webMessage('web.MeasuringModule.39aba285bcf6')
                      : showMultipartPartLabels
                        ? webMessage('web.MeasuringModule.eeab82e07d05')
                      : visibleList.length === 0
                        ? webMessage('web.MeasuringModule.3b7d2a23a5b6')
                        : (!tempMountAllActive && hasDefaultLayer)
                          ? webMessage('web.MeasuringModule.172d1bed57c3')
                        : tempMountAllActive
                          ? webMessage('web.MeasuringModule.55f4537ba6e0')
                          : webMessage('web.MeasuringModule.0ec0473fa6b0')
                  }
                  disabled={busy || showMultipartPartLabels || visibleList.length === 0 || (!tempMountAllActive && hasDefaultLayer)}
                  onClick={() => void toggleTempMountAllLayers(visibleList, busy)}
                >{webMessage('web.MeasuringModule.64c42d793990')}</AppButton>

                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${busy || !hasRelayExportContent ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200' : 'bg-white text-gray-800 hover:bg-gray-50 border-gray-300'}`}
                  title={relayExportTitle}
                  disabled={busy || !hasRelayExportContent}
                  onClick={() => { if (!busy && hasRelayExportContent) setRelayPackageExportOpen(true); }}
                >{webMessage('web.MeasuringModule.76420433f22d')}</AppButton>

                <AppButton
                  type="button"
                  className="px-2 py-1 text-sm rounded border bg-white text-gray-800 hover:bg-gray-50 border-gray-300"
                  title={webMessage('web.MeasuringModule.7ddb50a0363f')}
                  onClick={() => { setDeletePickedCandidate(null); setDeleteMapPickEnabled(false); setDeletePanelOpen(true); }}
                >{webMessage('web.MeasuringModule.2f9daa828907')}</AppButton>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-4 py-2 border-b">
                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${
                    busy || visibleList.length === 0
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200'
                      : 'bg-white text-gray-800 hover:bg-gray-50 border-gray-300'
                  }`}
                  title={
                    busy
                      ? webMessage('web.MeasuringModule.27171522a375')
                      : visibleList.length === 0
                        ? webMessage('web.MeasuringModule.3b7d2a23a5b6')
                        : webMessage('web.MeasuringModule.f8926267185c')
                  }
                  disabled={busy || visibleList.length === 0}
                  onClick={() => {
                    if (busy || visibleList.length === 0) return;
                    setJsonExportSubType('__ALL__');
                    setJsonPanelText(getLayersJSONOutputBySubType('__ALL__'));
                    setJsonPanelOpen(true);
                  }}
                >{webMessage('web.MeasuringModule.2b2c3143e8ad')}</AppButton>

                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${
                    busy || visibleList.length === 0 || hasDefaultLayer
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200'
                      : 'bg-white text-gray-800 hover:bg-gray-50 border-gray-300'
                  }`}
                  title={
                    busy
                      ? webMessage('web.MeasuringModule.2d6ea522cc6a')
                      : visibleList.length === 0
                        ? webMessage('web.MeasuringModule.3b7d2a23a5b6')
                        : hasDefaultLayer
                          ? webMessage('web.MeasuringModule.7718da8c9d9c')
                          : webMessage('web.MeasuringModule.beda9485b8aa')
                  }
                  disabled={busy || visibleList.length === 0 || hasDefaultLayer}
                  onClick={() => {
                    if (busy || visibleList.length === 0 || hasDefaultLayer) return;
                    const csv = buildBriefCsvFromLayers(visibleList, currentWorldId);
                    const now = new Date();
                    const y = String(now.getFullYear());
                    const m = String(now.getMonth() + 1).padStart(2, '0');
                    const d = String(now.getDate()).padStart(2, '0');
                    const filename = `brief_${y}${m}${d}.csv`;
                    downloadTextFile(csv, filename, 'text/csv;charset=utf-8');
                  }}
                >{webMessage('web.MeasuringModule.9f4561358b23')}</AppButton>

                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${
                    busy || visibleList.length === 0 || (!tempMountAllActive && hasDefaultLayer)
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200'
                      : tempMountAllActive
                        ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                        : 'bg-emerald-200 text-emerald-900 border-emerald-300 hover:bg-emerald-300'
                  }`}
                  title={
                    busy
                      ? webMessage('web.MeasuringModule.39aba285bcf6')
                      : visibleList.length === 0
                        ? webMessage('web.MeasuringModule.3b7d2a23a5b6')
                        : (!tempMountAllActive && hasDefaultLayer)
                          ? webMessage('web.MeasuringModule.172d1bed57c3')
                        : tempMountAllActive
                          ? webMessage('web.MeasuringModule.55f4537ba6e0')
                          : webMessage('web.MeasuringModule.172e8f5a5bb7')
                  }
                  disabled={busy || visibleList.length === 0 || (!tempMountAllActive && hasDefaultLayer)}
                  onClick={() => void toggleTempMountAllLayers(visibleList, busy)}
                >
                  {tempMountAllActive ? webMessage('web.MeasuringModule.7c9bcf918574') : webMessage('web.MeasuringModule.3e25504ff999')}
                </AppButton>

                <AppButton
                  type="button"
                  className={`px-2 py-1 text-sm rounded border ${busy || !hasRelayExportContent ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200' : 'bg-white text-gray-800 hover:bg-gray-50 border-gray-300'}`}
                  title={relayExportTitle}
                  disabled={busy || !hasRelayExportContent}
                  onClick={() => { if (!busy && hasRelayExportContent) setRelayPackageExportOpen(true); }}
                >{webMessage('web.MeasuringModule.f20c537f71e3')}</AppButton>

                <AppButton
                  type="button"
                  className="px-2 py-1 text-sm rounded border bg-white text-gray-800 hover:bg-gray-50 border-gray-300"
                  title={webMessage('web.MeasuringModule.792b538466fc')}
                  onClick={() => { setDeletePickedCandidate(null); setDeleteMapPickEnabled(false); setDeletePanelOpen(true); }}
                >{webMessage('web.MeasuringModule.d5fd064d65d0')}</AppButton>
              </div>
            )}

            <div className="px-4 py-2 border-b text-xs text-gray-600 space-y-1">
              {isReviewWorkspace && reviewPackageLabel ? (
                <div><span className="font-bold">{webMessage('web.MeasuringModule.0922be5958ec')}</span>{reviewPackageLabel}</div>
              ) : null}
              <div><span className="font-bold">{webMessage('web.MeasuringModule.00048133c50b')}</span>{relayDraftStatusLabel(relayPackageDraft.meta.draftStatus)}</div>
              {relayDraftShowsMeta(relayPackageDraft.meta.draftStatus) ? (
                <div><span className="font-bold">{webMessage('web.MeasuringModule.77d7badec324')}</span>{relayPackageDraft.meta.operator || '-'}</div>
              ) : null}
              {relayDraftShowsMeta(relayPackageDraft.meta.draftStatus) ? (
                <div><span className="font-bold">{webMessage('web.MeasuringModule.c2296fb7e7db')}</span>{relayPackageDraft.meta.note || '-'}</div>
              ) : null}
              <div><span className="font-bold">{webMessage('web.MeasuringModule.9aa6970baa2f')}</span>{relayPackageDraft.deleteMarks.length}　<span className="font-bold">{webMessage('web.MeasuringModule.863a8bc432ad')}</span>{countActiveRelayPictures(relayPackageDraft)}</div>
              <div>
                {relayDraftShowsMeta(relayPackageDraft.meta.draftStatus) ? (
                  <><span className="font-bold">{webMessage('web.MeasuringModule.9121c6d40f59')}</span>{relayPackageDraft.meta.packageVersion ?? '-'}　</>
                ) : null}
                <span className="font-bold">{webMessage('web.MeasuringModule.ccc10870c6e4')}</span>{relayPackageDraft.meta.updatedAt || '-'}
              </div>
            </div>

            {/* 顶部横向滚动条：始终可见 */}
            <div className="px-3 pt-2">
              <div
                ref={layerMgrTopXRef}
                className="overflow-x-auto overflow-y-hidden h-3 rounded bg-gray-50 border"
                title={webMessage('web.MeasuringModule.453d08190ddc')}
              >
                <div ref={layerMgrSpacerRef} className="h-1" />
              </div>
            </div>

            {/* 列表：纵向滚动 + 横向滚动（与顶部同步） */}
            <div className={isReviewWorkspace ? 'min-h-0 flex-1 px-3 pb-3' : 'px-3 pb-3'}>
              <div
                ref={layerMgrBodyRef}
                className="cm-workspace-long-table cm-bounded-scroll"
                style={{ maxHeight: isReviewWorkspace ? 'min(48vh, 34rem)' : layerMgrListMaxHeight }}
                tabIndex={0}
                aria-label={webMessage('web.MeasuringModule.457d5666c277')}
                onWheel={event=>event.stopPropagation()}
              >
                {relayPackageDraft.deleteMarks.length > 0 && (
                  <div className="px-4 py-2 border-b text-xs text-gray-700 bg-rose-50/60 space-y-1">
                    <div className="font-bold text-rose-800">{webMessage('web.MeasuringModule.3cc6c94b2a49')}</div>
                    <div className="flex flex-wrap gap-1">
                      {relayPackageDraft.deleteMarks.map((it) => (
                        <button
                          key={it.ID}
                          type="button"
                          className="px-2 py-0.5 rounded border border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                          title={it.ID}
                          onClick={() => setRelayPackageDraft((prev) => ({
                            ...prev,
                            deleteMarks: prev.deleteMarks.filter((x) => x.ID !== it.ID),
                            meta: { ...prev.meta, updatedAt: new Date().toISOString() },
                          }))}
                        >
                          {it.Name || it.ID}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="min-w-max">
                {visibleList.map((l) => {
                  const entry = getTempMountedEntryByLayer(l.id);
                  const enabled = entry ? Boolean(entry.enabled) : false;

                  // 挂载模式：仅显示 enabled 开关（true/false）与标题
                  if (tempMountAllActive) {
                    return (
                      <div key={l.id} className="flex items-center gap-2 mb-1 whitespace-nowrap min-w-[520px]">
                        {layerFocusButton(l)}
                        <AppButton
                          type="button"
                          className={`px-2 py-1 text-sm rounded border ${
                            enabled
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-gray-200 text-gray-700 border-gray-300'
                          }`}
                          onClick={() => setTempMountedEnabledForLayer(l.id, !enabled)}
                          title={webMessage('web.MeasuringModule.732313cc3445')}
                        >
                          {enabled ? 'enabled=true' : 'enabled=false'}
                        </AppButton>

                        <div className="flex-1 text-sm truncate">
                          {getLayerDisplayTitle(l)}
                          <span className="text-gray-400"> {layerClassificationCaption(configRuntime,l.jsonInfo?.featureInfo,String(l.jsonInfo?.subType??l.mode))}</span>
                        </div>
                      </div>
                    );
                  }

                  // 普通模式：保留原图层管理能力（不再提供单图层“临时挂载”按钮）
                  const toolbarExpanded = Boolean(expandedLayerToolbars[l.id]);
                  return (
                    <div key={l.id} className="flex items-center gap-1 mb-1 whitespace-nowrap min-w-[640px]">
                      {layerFocusButton(l)}
                      <AppButton
                        className="px-2 py-1 text-sm border bg-white"
                        onClick={() => setExpandedLayerToolbars((prev) => ({ ...prev, [l.id]: !prev[l.id] }))}
                        type="button"
                        title={toolbarExpanded ? webMessage('web.MeasuringModule.2ef750e5d8bb') : webMessage('web.MeasuringModule.08f5ae4059ca')}
                      >
                        {toolbarExpanded ? '<' : '>'}
                      </AppButton>

                      <AppButton
                        className="px-2 py-1 text-sm border bg-white"
                        onClick={() => { setPicturePanelLayerId(l.id); setPicturePanelOpen(true); }}
                        type="button"
                        title={webMessage('web.MeasuringModule.e38378efbc99')}
                      >{webMessage('web.MeasuringModule.8013578e5e87')}</AppButton>

                      {toolbarExpanded ? (
                        <>
                          <AppButton
                            className={`px-2 py-1 text-sm ${l.visible ? 'bg-green-300' : 'bg-gray-300'}`}
                            onClick={() => toggleLayerVisible(l.id)}
                            type="button"
                          >
                            {l.visible ? webMessage('web.MeasuringModule.145219e726b8') : webMessage('web.MeasuringModule.4e1449e7d5e5')}
                          </AppButton>

                          <AppButton className="px-2 py-1 text-sm bg-blue-200" onClick={() => moveLayerUp(l.id)} type="button">↑</AppButton>
                          <AppButton className="px-2 py-1 text-sm bg-blue-200" onClick={() => moveLayerDown(l.id)} type="button">↓</AppButton>

                          <AppButton
                            className={`px-2 py-1 text-sm ${(busy || quickMeasuringActive) ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-yellow-300 hover:bg-yellow-400'}`}
                            disabled={busy || quickMeasuringActive}
                            onClick={() => { if (busy || quickMeasuringActive) return; editLayer(l.id); }}
                            type="button"
                            title={busy ? webMessage('web.MeasuringModule.39aba285bcf6') : quickMeasuringActive ? webMessage('web.MeasuringModule.a48a08b68891') : webMessage('web.MeasuringModule.051836569928')}
                          >{webMessage('web.MeasuringModule.051836569928')}</AppButton>

                          <AppButton className="px-2 py-1 text-sm bg-red-400 text-white" onClick={() => deleteLayer(l.id)} type="button">{webMessage('web.MeasuringModule.7bf9abab4563')}</AppButton>

                          <AppButton
                            className="px-3 py-1 text-sm bg-purple-400 text-white"
                            onClick={() => { setJsonPanelText(getLayerJSONOutput(l)); setJsonPanelOpen(true); }}
                            type="button"
                          >{webMessage('web.MeasuringModule.db1a21a0bc2e')}</AppButton>
                        </>
                      ) : null}

                      <div className="flex-1 text-sm truncate">
                        {getLayerDisplayTitle(l)}
                        <span className="text-gray-400"> {layerClassificationCaption(configRuntime,l.jsonInfo?.featureInfo,String(l.jsonInfo?.subType??l.mode))}</span>
                        <span style={{ color: l.color }} className="ml-1">■</span>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            </div>
          </>
        );
      })()}
      </div>
    </AppCard>
  );



// 1) 启动按钮节点：允许被外部收纳，但不要影响其它面板渲染
const launcherNode = launcherSlot ? (
  launcherSlot(launcherContent)
) : (
  <div className="hidden sm:block">
    <div className="fixed top-4 right-4 z-[1001]">
      {launcherContent}
    </div>
  </div>
);

// 2) 桌面端图层管理：仅在 measuringActive 时出现（与测绘主面板一致：可拖拽，关闭=退出测绘并清理）
const layerManagerDesktopNode = measuringActive ? (
  <div className="hidden sm:block">
    <DraggablePanel
      id="measuring-layers"
      inWorkspaceSidebar
      defaultPosition={{ x: 960, y: 120 }}
      zIndex={1790}
      constrainExpandedToViewport
    >
      {layerPanelCard}
    </DraggablePanel>
  </div>
) : null;

// 3) 合并输出：launcherSlot 只影响 launcher，不再“短路”图层管理
const rightDockNode = (
  <>
    {launcherNode}
    {/*
      The fixed toolbar may deliberately hide the legacy launcher with
      launcherSlot={() => null}. Keep the desktop portal outside that slot so
      an externally-triggered mapping menu remains renderable.
    */}
    {measureDropdownPortal}
    {!measureDropdownDesktop && measureDropdownOpen ? <div className="sm:hidden fixed right-4 top-[40%] z-[2600] max-h-[55vh] overflow-y-auto">{measureDropdownMenu}</div> : null}
  </>
);





const measuringWindowActions = (
  <>
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFeatureInteractionSuppressionEnabled((v) => !v);
      }}
      className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
        featureInteractionSuppressionEnabled
          ? 'border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100'
          : 'border-gray-200 bg-white text-gray-400 hover:bg-gray-50 hover:text-gray-600'
      }`}
      aria-label={webMessage('web.MeasuringModule.da047a3023a4')}
      title={featureInteractionSuppressionEnabled ? webMessage('web.MeasuringModule.3f263b2dbc1f') : webMessage('web.MeasuringModule.bac777217f09')}
    >
      <MousePointerClick className="h-4 w-4" />
    </button>
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setToolPanelDisplaySuppressionEnabled((v) => !v);
      }}
      className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
        toolPanelDisplaySuppressionEnabled
          ? 'border-purple-200 bg-purple-50 text-purple-600 hover:bg-purple-100'
          : 'border-gray-200 bg-white text-gray-400 hover:bg-gray-50 hover:text-gray-600'
      }`}
      aria-label={webMessage('web.MeasuringModule.6d8fa264a867')}
      title={toolPanelDisplaySuppressionEnabled ? webMessage('web.MeasuringModule.d2d692f80b27') : webMessage('web.MeasuringModule.e62917e7bba4')}
    >
      <EyeOff className="h-4 w-4" />
    </button>
  </>
);





const coordinateContextKey = JSON.stringify([currentWorldId, editingLayerId, drawMode, drawingTargetRevision, activeMultipartPart, editSelectedInnerSpace, activeInnerSpace, renderedDrawingEpoch, measuringActive, drawing]);
useEffect(() => {
  pointSequenceRef.current.reset(tempPointsRef.current); setInsertionOpen(false); setInsertionPicking(false);
  shapeInputRef.current?.requestCloseAndClear();
}, [coordinateContextKey]);
useEffect(() => {
  const wasActive=pointSequenceRef.current.active; pointSequenceRef.current.sync(tempPoints);
  if(wasActive&&!pointSequenceRef.current.active){setMultipartInputError(webMessage('web.MeasuringModule.b0840b1f540f'));setHistoryRevision(value=>value+1);}
}, [tempPoints]);

  return (
    <>
      {nativeWorkflowSnapshot ? createPortal(<NativeWorkflowHost readOnly={completeArray!==null} key={nativeWorkflowSnapshot.workflow.id} config={nativeWorkflowSnapshot.config} workflow={nativeWorkflowSnapshot.workflow} bridge={workflowBridge} getRecords={getEffectiveRecords} registry={specializedWorkflowRegistry} onCommit={commitNativeWorkflow} onExit={stopWorkflowToSelector} />, nativeHostElement) : null}
      {rightDockNode}

      {/* =========================
          测绘菜单：桌面端（可拖拽）
         ========================= */}
      {measuringActive && (
        <div className="hidden sm:block">
          <DraggablePanel
            id="measuring-main"
            inWorkspaceSidebar
            defaultPosition={{ x: 16, y: 240 }}
            zIndex={1800}
            expandedHeaderActions={measuringWindowActions}
          >
            <AppCard className="w-96 max-h-[70vh] overflow-hidden border" data-draggable-proxy-close="true">
              {/* 标题栏（拖拽区域） */}
              <div className="cm-panel-title-bar flex items-center px-4 py-3 pr-40 border-b">
                <h3 className="font-bold text-gray-800" data-draggable-title>{isReviewWorkspace ? webMessage('web.MeasuringModule.28a180881dec') : webMessage('web.MeasuringModule.03e4b5b683cf')}</h3>
                <button
                  type="button"
                  data-draggable-close
                  onClick={closeMeasuringUI}
                  className="sr-only"
                  aria-label={webMessage('web.MeasuringModule.3fd47edce45b')}
                  title={webMessage('web.MeasuringModule.3fd47edce45b')}
                />
              </div>

              {/* 内容区 */}
               <div className="cm-workspace-long-content p-3 overflow-y-auto max-h-[calc(70vh-48px)]">

{/* 点/线/面（完整模式） / 工作流选择（快捷模式） */}
{measuringVariant === 'full' ? null : (
  <div className="flex gap-2 mb-2">
    <select
      className="flex-1 border p-1 rounded"
      value={workflowKey}
      disabled={workflowRunning}
      onChange={(e) => setWorkflowKey(e.target.value as WorkflowKey)}
    >
      {WORKFLOW_SELECT_OPTIONS.filter((item) => !item.hidden).map((item) => (
        <option key={item.key} value={item.key}>
          {item.label}
        </option>
      ))}
    </select>

    <AppButton
      className={`px-3 py-1 rounded border ${workflowRunning || isTempMountReadonly ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
      type="button"
      disabled={workflowRunning || isTempMountReadonly}
      onClick={startWorkflow}
    >{webMessage('web.MeasuringModule.d2bb025a2e51')}</AppButton>

    <AppButton
      className={`px-3 py-1 rounded border ${!workflowRunning ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
      type="button"
      disabled={!workflowRunning}
      onClick={stopWorkflowToSelector}
    >{webMessage('web.MeasuringModule.c7b24e7997e9')}</AppButton>
  </div>
)}



                {/* 要素类型下拉 */}
                {measuringVariant === 'full' ? renderFullCategoryPicker() : null}
<fieldset disabled={fullFrozenRef.current||completeArray!==null}>

                {/* 颜色 */}
                {drawMode !== 'none' && (
                  <div className="mb-2">
                    <label className="block mb-1 text-sm">{webMessage('web.MeasuringModule.070a8016fcc3')}</label>
                    <input
                      type="color"
                      value={drawingColorHint??drawColor}
                      onChange={(e) => {if(!writeBlocked())chooseDrawColor(e.target.value);}}
                      className="w-full"
                    />
                  </div>
                )}

{drawMode !== 'none' && (
  <div className="flex gap-2 mb-2">
    <AppButton className="bg-yellow-400 text-white px-2 py-1 rounded flex-1 disabled:opacity-40" onClick={handleUndo} disabled={showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking} type="button">{webMessage('web.MeasuringModule.926a50b98ece')}</AppButton>
    <AppButton className="bg-orange-400 text-white px-2 py-1 rounded flex-1 disabled:opacity-40" onClick={handleRedo} disabled={showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking} type="button">{webMessage('web.MeasuringModule.03717b6f1070')}</AppButton>


  </div>
)}


<div className={shouldShowDrawingToolPanel ? '' : 'hidden'} aria-hidden={!shouldShowDrawingToolPanel}>
{/* 显示控制点 / 显示坐标：始终可见（坐标按钮仍只在开启后显示） */}
<div className="flex gap-2 mb-2">
  <AppButton
    type="button"
    className={`flex-1 px-2 py-1 rounded text-sm border ${
      showDraftControlPoints ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
    } ${(showDraftControlPointsLocked || insertionOpen || pointSequenceRef.current.active) ? 'opacity-70 cursor-not-allowed' : ''}`}
    onClick={() => {
      if (showDraftControlPointsLocked || insertionOpen || pointSequenceRef.current.active) return;

      setShowDraftControlPoints((v) => {
        const next = !v;
        if (!next) setShowDraftControlPointCoords(false);
        return next;
      });
    }}
    title={showDraftControlPointsLocked || insertionOpen || pointSequenceRef.current.active ? webMessage('web.MeasuringModule.879c79a3f315') : webMessage('web.MeasuringModule.36376f9adce4')}
  >{webMessage('web.MeasuringModule.2d480b485570')}</AppButton>

  {(showDraftControlPoints || insertionOpen || pointSequenceRef.current.active) && (
    <AppButton
      type="button"
      className={`flex-1 px-2 py-1 rounded text-sm border ${
        showDraftControlPointCoords ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
      }`}
      onClick={() => setShowDraftControlPointCoords((v) => !v)}
      title={webMessage('web.MeasuringModule.9ef3d5b82961')}
    >{webMessage('web.MeasuringModule.45469ef1b3e6')}</AppButton>
  )}
</div>

{/* 坐标网格模式（点击创建点后立刻生效，可随时切换） */}
<div className="mb-2">
  <GridSnapModeSwitch />
</div>

{/* 手动输入 & 曲线输入：同一行并平分空间 */}
<div className="flex gap-2 mb-2">
  <ManualPointInput
    enabled={measuringActive && drawing && drawMode !== 'none' && !showMultipartPartLabels && !controlPointSessionBusy && !drawClickSuppressed && !curveInputFrozen && !shapeInputOpen}
    activeMode={drawMode}
    defaultY={-64}
    onSubmit={onManualPointSubmit}
    onOpenChange={(open)=>{if(open)setInsertionPicking(false);setManualPointInputOpen(open);}}
    getInputToken={getManualInputToken}
    onSubmitBatch={(points,token)=>{if(token!==undefined&&token!==getManualInputToken()){setMultipartInputError(webMessage('web.MeasuringModule.5f230c52620e'));return false;}return commitCoordinatePoints(points,false);}}
    outerClassName="flex-1"
  />

  <CurveInputT
    ref={curveInputTRef}
    enabled={measuringActive && drawing && !showMultipartPartLabels && (drawMode === 'polyline' || drawMode === 'polygon') && !controlPointSessionBusy && !manualPointInputOpen && !shapeInputOpen}
    externallySuppressed={drawClickSuppressed || curveInputFrozen}
    mapReady={mapReady}
    leafletMapRef={leafletMapRef}
    projectionRef={projectionRef}
    activeMode={drawMode}
    outerClassName="flex-1"
    // 曲线输入开启时：完全冻结主绘制/编辑交互（不影响 ControlPointsT 的抑制状态）
    onSetDrawClickSuppressed={(v) => setCurveInputFrozenImmediate(v)}
    onOpenChange={(open)=>{if(open)setInsertionPicking(false);setCurveInputOpen(open);}}
    getInputToken={getCoordinateInputToken}
    validateInput={validateCoordinateInput}
    filterWorldPointByAssistLine={(p) => {
      const assist = assistLineToolsRef.current;
      if (assist?.isEnabled?.()) {
        const r = assist.transformWorldPoint(p);
        return r?.point ?? p;
      }
      return p;
    }}
    onCommitPoints={(points,token) => commitCoordinatePoints(points,false,token)}
  />
  <ShapeInputT ref={shapeInputRef} enabled={measuringActive&&drawing&&['polyline','polygon'].includes(drawMode)&&!controlPointSessionBusy&&!curveInputOpen&&!manualPointInputOpen&&!showMultipartPartLabels&&!isTempMountReadonly&&!writeBlocked()}
    mapReady={mapReady} leafletMapRef={leafletMapRef} projectionRef={projectionRef} polygon={drawMode==='polygon'}
    defaultY={tempPoints.find(point=>point.y!==undefined)?.y??-64} getInputToken={getCoordinateInputToken}
    onOpenChange={(open)=>{shapeInputOpenRef.current=open;if(open)setInsertionPicking(false);setShapeInputOpen(open);}}
    filterWorldPoint={(point)=>assistLineToolsRef.current?.transformWorldPoint?.(point)?.point??point}
    candidate={(points)=>pointSequenceRef.current.candidate(points,drawMode==='polygon').points}
    validate={(points,token)=>validateCoordinateInput(points,token)}
    commit={(points,token)=>commitCoordinatePoints(points,true,token)} />
</div>


{/* 辅助线 */}
<div className="mb-2">
  <AssistLineTools
    ref={assistLineToolsRef}
    contextKey={currentWorldId}
    getMountedRecords={()=>{
      if(!configRuntime)return [];
      const formal=useRuleDataStore.getState().datasets[normalizeV3WorldId(currentWorldId)]?.features??[];
      const mounted=(readTempRuleSources()?.[currentWorldId]??[]).filter(source=>source.enabled!==false).flatMap(source=>source.items??[]);
      const base=effectiveMappingRecords(configRuntime,formal,mounted);
      const ids=new Set(base.map(record=>String(record.ID)));
      const local=layersRef.current.flatMap(layer=>layer.jsonInfo?.featureInfo&&ids.has(String(layer.jsonInfo.featureInfo.ID))?[layer.jsonInfo.featureInfo]:[]);
      return effectiveMappingRecords(configRuntime,base,local,relayPackageDraft.deleteMarks);
    }}
    mapReady={mapReady}
    leafletMapRef={leafletMapRef}
    projectionRef={projectionRef}
  />
</div>



{/* 控制点修改/添加/保存*/}
{drawMode !== 'none' && (
  <ControlPointsT
    ref={controlPointsTDesktopRef}
    readOnly={(controlPointSessionBusy&&!controlPointBusyShellsRef.current.has('desktop'))||isTempMountReadonly||showMultipartPartLabels||fullFrozenRef.current||completeArray!==null||pointSequenceRef.current.active||insertionPicking||manualPointInputOpen||curveInputOpen||shapeInputOpen||Boolean(activeEditWorld&&activeEditWorld!==normalizeV3WorldId(currentWorldId))}
    contextKey={coordinateContextKey}
    additionalControls={<PointInsertionTool contextKey={coordinateContextKey} sequence={pointSequenceRef.current} open={insertionOpen} picking={insertionPicking}
      disabled={showMultipartPartLabels||controlPointSessionBusy||manualPointInputOpen||curveInputOpen||shapeInputOpen||isTempMountReadonly||writeBlocked()||!['polyline','polygon'].includes(drawMode)}
      polygon={drawMode==='polygon'} revision={historyRevision} mapReady={mapReady} leafletMapRef={leafletMapRef} projectionRef={projectionRef}
      onOpen={setInsertionOpen} onPicking={setInsertionPicking} onChange={()=>{setHistoryRevision(value=>value+1);const sequence=pointSequenceRef.current;const endpoint=sequence.active?sequence.points[sequence.index]:tempPointsRef.current[tempPointsRef.current.length-1];if(endpoint)updateLatestEndpointMarker(endpoint,drawColorRef.current);}} />}
    onOpenCompleteArray={openCompleteArray}
    mapReady={mapReady}
    leafletMapRef={leafletMapRef}
    projectionRef={projectionRef}
    activeMode={drawMode}
    activeColor={drawColor}
    activeCoords={tempPoints}
    validateCandidateCoords={validateCompletedCoordinates}
    onSessionStateChange={({ busy }) => updateControlPointSessionState('desktop', busy)}
    onApplyActiveCoords={commitWholeCoordinates}
    onSetDrawClickSuppressed={(v) => {
      updateControlPointDrawSuppression('desktop', v);
    }}
    showControlPointsEnabled={showDraftControlPoints}
    showControlPointsLocked={showDraftControlPointsLocked}
    setShowControlPointsEnabled={(v) => {
      setShowDraftControlPoints(v);
      if (!v) setShowDraftControlPointCoords(false);
    }}
    setShowControlPointsLocked={setShowDraftControlPointsLocked}
    filterWorldPointByAssistLine={(p) => {
      const assist = assistLineToolsRef.current;
      if (assist?.isEnabled?.()) {
        const r = assist.transformWorldPoint(p);
        return r?.point ?? p;
      }
      return p;
    }}
  />
)}

{/* 多部件编辑：tempPoints 始终只指向当前下拉选择的部件（或当前内洞）。 */}
{renderMultipartEditor()}
</div>


{/* 临时输出：默认关闭；仅“默认” subtype 启用 */}
</fieldset>
{measuringVariant === 'workflow' ? (
  workflowRunning ? (
    <div
  className="mb-2 border-t pt-2 pointer-events-auto"
  onMouseDownCapture={(e) => e.stopPropagation()}
  onPointerDownCapture={(e) => e.stopPropagation()}
  onTouchStartCapture={(e) => e.stopPropagation()}
>
  {nativeWorkflowSnapshot ? (measureDropdownDesktop ? <div ref={node => { if (node && nativeHostElement.parentElement !== node) node.appendChild(nativeHostElement); }} /> : null) : <WorkflowHost
    workflowKey={workflowKey}
    bridge={workflowBridge}
    registry={workflowRegistry}
    onExit={stopWorkflowToSelector}
  />}
</div>

  ) : null
) : (
  /* 临时输出：默认关闭；仅“默认” subtype 启用 */
  drawMode !== 'none' && subType === '默认' && !isWorkflowStyleEditing && (
    <div className="mb-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold">{webMessage('web.MeasuringModule.2cd1de8f388e')}</label>
        <AppButton
          type="button"
          className={`px-2 py-1 text-xs rounded border ${
            tempOutputOpen ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
          }`}
          onClick={() => setTempOutputOpen(v => !v)}
        >
          {tempOutputOpen ? webMessage('web.MeasuringModule.afd4b783536b') : webMessage('web.MeasuringModule.00bd3960fea8')}
        </AppButton>
      </div>

      {tempOutputOpen && (
        <textarea aria-label={webMessage('web.MeasuringModule.b99e5cc36af7')} readOnly className="cm-workspace-output cm-bounded-scroll w-full h-20 border p-1 text-xs" value={currentTempOutput()} onWheel={event=>event.stopPropagation()}/>
      )}
    </div>
  )
)}



                {/* JSON 输入区 */}
<fieldset disabled={fullFrozenRef.current||completeArray!==null}>
{measuringVariant==='full'&&drawMode!=='none'?renderFullForm():null}
</fieldset>

              </div>
            </AppCard>
          </DraggablePanel>
        </div>
      )}

      {/* 测绘菜单：手机端（固定布局，风格一致） */}
      {measuringActive && (
        <div className="sm:hidden fixed top-[240px] left-2 right-2 z-[1800]">
          <AppCard className="overflow-hidden border max-h-[70vh]">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="font-bold text-gray-800">{isReviewWorkspace ? webMessage('web.MeasuringModule.28a180881dec') : webMessage('web.MeasuringModule.03e4b5b683cf')}</h3>
              <AppButton
                onClick={closeMeasuringUI}
                className="text-gray-400 hover:text-gray-600"
                aria-label={webMessage('web.MeasuringModule.3fd47edce45b')}
                type="button"
              >
                <X className="w-5 h-5" />
              </AppButton>
            </div>

            <div className="p-3 overflow-y-auto max-h-[calc(70vh-48px)]">
              {measuringVariant==='full'?renderFullCategoryPicker():null}
<fieldset disabled={fullFrozenRef.current||completeArray!==null}>

              {drawMode !== 'none' && (
                <div className="mb-2">
                  <label className="block mb-1 text-sm">{webMessage('web.MeasuringModule.070a8016fcc3')}</label>
                  <input
                    type="color"
                    value={drawingColorHint??drawColor}
                    onChange={(e) => {if(!writeBlocked())chooseDrawColor(e.target.value);}}
                    className="w-full"
                  />
                </div>
              )}

{drawMode !== 'none' && (
  <div className="flex gap-2 mb-2">
    <AppButton className="bg-yellow-400 text-white px-2 py-1 rounded flex-1 disabled:opacity-40" onClick={handleUndo} disabled={showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking} type="button">{webMessage('web.MeasuringModule.926a50b98ece')}</AppButton>
    <AppButton className="bg-orange-400 text-white px-2 py-1 rounded flex-1 disabled:opacity-40" onClick={handleRedo} disabled={showMultipartPartLabels||controlPointSessionBusy||curveInputOpen||shapeInputOpen||insertionPicking} type="button">{webMessage('web.MeasuringModule.03717b6f1070')}</AppButton>


  </div>
)}


{/* 控制点修改/添加/保存 */}
{drawMode !== 'none' && (
  <ControlPointsT
    ref={controlPointsTCompactRef}
    readOnly={(controlPointSessionBusy&&!controlPointBusyShellsRef.current.has('compact'))||isTempMountReadonly||showMultipartPartLabels||fullFrozenRef.current||completeArray!==null||pointSequenceRef.current.active||insertionPicking||manualPointInputOpen||curveInputOpen||shapeInputOpen||Boolean(activeEditWorld&&activeEditWorld!==normalizeV3WorldId(currentWorldId))}
    contextKey={coordinateContextKey}
    onOpenCompleteArray={openCompleteArray}
    mapReady={mapReady}
    leafletMapRef={leafletMapRef}
    projectionRef={projectionRef}
    activeMode={drawMode}
    activeColor={drawColor}
    activeCoords={tempPoints}
    validateCandidateCoords={validateCompletedCoordinates}
    onSessionStateChange={({ busy }) => updateControlPointSessionState('compact', busy)}
    onApplyActiveCoords={commitWholeCoordinates}
    onSetDrawClickSuppressed={(v) => {
      updateControlPointDrawSuppression('compact', v);
    }}
    showControlPointsEnabled={showDraftControlPoints}
    showControlPointsLocked={showDraftControlPointsLocked}
    setShowControlPointsEnabled={(v) => {
      setShowDraftControlPoints(v);
      if (!v) setShowDraftControlPointCoords(false);
    }}
    setShowControlPointsLocked={setShowDraftControlPointsLocked}
    filterWorldPointByAssistLine={(p) => {
      const assist = assistLineToolsRef.current;
      if (assist?.isEnabled?.()) {
        const r = assist.transformWorldPoint(p);
        return r?.point ?? p;
      }
      return p;
    }}
  />
)}

{/* 紧凑面板与桌面面板共用同一套多部件/内部洞编辑器。 */}
{renderMultipartEditor()}



</fieldset>
{measuringVariant === 'workflow' ? (
  workflowRunning ? (
    <div
  className="mb-2 border-t pt-2 pointer-events-auto"
  onMouseDownCapture={(e) => e.stopPropagation()}
  onPointerDownCapture={(e) => e.stopPropagation()}
  onTouchStartCapture={(e) => e.stopPropagation()}
>
  {nativeWorkflowSnapshot ? (!measureDropdownDesktop ? <div ref={node => { if (node && nativeHostElement.parentElement !== node) node.appendChild(nativeHostElement); }} /> : null) : <WorkflowHost
    workflowKey={workflowKey}
    bridge={workflowBridge}
    registry={workflowRegistry}
    onExit={stopWorkflowToSelector}
  />}
</div>

  ) : null
) : (
  /* 临时输出：默认关闭；仅“默认” subtype 启用 */
  drawMode !== 'none' && subType === '默认' && !isWorkflowStyleEditing && (
    <div className="mb-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-bold">{webMessage('web.MeasuringModule.2cd1de8f388e')}</label>
        <AppButton
          type="button"
          className={`px-2 py-1 text-xs rounded border ${
            tempOutputOpen ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
          }`}
          onClick={() => setTempOutputOpen(v => !v)}
        >
          {tempOutputOpen ? webMessage('web.MeasuringModule.afd4b783536b') : webMessage('web.MeasuringModule.00bd3960fea8')}
        </AppButton>
      </div>

      {tempOutputOpen && (
        <textarea readOnly className="w-full h-20 border p-1" value={currentTempOutput()} />
      )}
    </div>
  )
)}



<fieldset disabled={fullFrozenRef.current||completeArray!==null}>
{measuringVariant==='full'&&drawMode!=='none'?renderFullForm():null}
</fieldset>

            </div>
          </AppCard>
        </div>
      )}

      {layerManagerDesktopNode}
      {/* =========================
          导入面板：桌面端（可拖拽）
         ========================= */}
      {importPanelOpen && (
        <div className="hidden sm:block">
          <DraggablePanel id="measuring-import" inWorkspaceSidebar revealInWorkspaceSidebar defaultPosition={{ x: 420, y: 240 }} zIndex={1800}>
            <AppCard className="w-96 overflow-hidden border">
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <h3 className="font-bold text-gray-800">{webMessage('web.MeasuringModule.afa453b37a8e')}</h3>
                <AppButton
                  onClick={() => setImportPanelOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                  aria-label={webMessage('web.MeasuringModule.3fd47edce45b')}
                  title={webMessage('web.MeasuringModule.3fd47edce45b')}
                  type="button"
                >
                  <X className="w-4 h-4" />
                </AppButton>
              </div>

              <div className="cm-workspace-long-content p-4 space-y-3 max-h-[60vh] overflow-y-auto">
                <div className="text-sm font-bold">{webMessage('web.MeasuringModule.0e8b1c78c5f3')}</div>
                <div className="text-xs text-gray-600">{webMessage('web.MeasuringModule.59d1db4756b8')}</div>


                <label className="block text-sm font-bold mb-1">{webMessage('web.MeasuringModule.56737a981ff6')}</label>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  className="w-full border rounded p-2 text-sm"
placeholder={webMessage('web.MeasuringModule.abd331a87cae')}
                  rows={6}
                />

                <AppButton
                  className="bg-blue-600 text-white px-3 py-2 rounded-lg w-full disabled:opacity-60"
                  onClick={handleUploadFileClick}
                  type="button"
                  disabled={importFileBusy}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Upload className="w-4 h-4" />
                    <span>{webMessage('web.MeasuringModule.bb5caa9c5976')}</span>
                  </span>
                </AppButton>
                <input
                  ref={importFileInputRef}
                  type="file"
                  accept=".zip,application/zip,.json,application/json"
                  className="hidden"
                  onChange={handleImportFileSelected}
                />
                <AppButton className="bg-green-600 text-white px-3 py-2 rounded-lg w-full" onClick={handleImport} type="button">{webMessage('web.MeasuringModule.576d81bb0631')}</AppButton>
              </div>
            </AppCard>
          </DraggablePanel>
        </div>
      )}

      {/* 导入面板：手机端（固定） */}
      {importPanelOpen && (
        <div className="sm:hidden fixed bottom-24 left-2 right-2 z-[1800]">
          <AppCard className="overflow-hidden border">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="font-bold text-gray-800">{webMessage('web.MeasuringModule.afa453b37a8e')}</h3>
              <AppButton
                onClick={() => setImportPanelOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                aria-label={webMessage('web.MeasuringModule.3fd47edce45b')}
                title={webMessage('web.MeasuringModule.3fd47edce45b')}
                type="button"
              >
                <X className="w-4 h-4" />
              </AppButton>
            </div>

            <div className="p-4 space-y-3">
              <div className="text-sm font-bold">{webMessage('web.MeasuringModule.0e8b1c78c5f3')}</div>
                <div className="text-xs text-gray-600">{webMessage('web.MeasuringModule.59d1db4756b8')}</div>


              <label className="block text-sm font-bold mb-1">{webMessage('web.MeasuringModule.56737a981ff6')}</label>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full border rounded p-2 text-sm"
                rows={6}
              />

                <AppButton
                  className="bg-blue-600 text-white px-3 py-2 rounded-lg w-full disabled:opacity-60"
                  onClick={handleUploadFileClick}
                  type="button"
                  disabled={importFileBusy}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Upload className="w-4 h-4" />
                    <span>{webMessage('web.MeasuringModule.bb5caa9c5976')}</span>
                  </span>
                </AppButton>
                <input
                  ref={importFileInputRef}
                  type="file"
                  accept=".zip,application/zip,.json,application/json"
                  className="hidden"
                  onChange={handleImportFileSelected}
                />
              <AppButton className="bg-green-600 text-white px-3 py-2 rounded-lg w-full" onClick={handleImport} type="button">{webMessage('web.MeasuringModule.576d81bb0631')}</AppButton>
            </div>
          </AppCard>
        </div>
      )}

      {/* ======== 图层控制器（手机端） ======== */}
      {measuringActive && (
        <div className="sm:hidden fixed top-20 right-2 left-2 z-[1000]">
          {layerPanelCard}
        </div>
      )}


      {/* ======== JSON 导出窗口（替代 alert/print） ======== */}
{measuringActive && jsonPanelOpen && (
  <DraggablePanel id="measuring-json-export" inWorkspaceSidebar revealInWorkspaceSidebar defaultPosition={{ x: 340, y: 260 }} zIndex={1900}>
    <AppCard className="w-[520px] max-h-[70vh] overflow-hidden border">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="font-bold text-gray-800">{webMessage('web.MeasuringModule.2105cf87ff00')}</h3>
        <AppButton
          onClick={() => setJsonPanelOpen(false)}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
          aria-label={webMessage('web.MeasuringModule.3fd47edce45b')}
          title={webMessage('web.MeasuringModule.3fd47edce45b')}
          type="button"
        >
          <X className="w-4 h-4" />
        </AppButton>
      </div>

      <div className="cm-workspace-export p-3 flex gap-3">
        {/* 左侧：按要素类型分区导出 */}
        <div className="w-28 shrink-0 border rounded p-2 bg-gray-50 max-h-[50vh] overflow-hidden flex flex-col min-h-0">
          <div className="text-xs text-gray-500 mb-2">{webMessage('web.MeasuringModule.16ab91a55018')}</div>
          <div className="cm-bounded-scroll space-y-1 flex-1" tabIndex={0} aria-label={webMessage('web.MeasuringModule.85b198500f57')} onWheel={event=>event.stopPropagation()}>
            <AppButton
              type="button"
              className={`w-full px-2 py-1 text-sm rounded border ${
                jsonExportSubType === '__ALL__'
                  ? 'bg-blue-600 text-white border-blue-700'
                  : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
              }`}
              onClick={() => {
                setJsonExportSubType('__ALL__');
                setJsonPanelText(getLayersJSONOutputBySubType('__ALL__'));
              }}
            >{webMessage('web.MeasuringModule.5c55a67935af')}</AppButton>
            {getAvailableSubTypes().map((k) => (
              <AppButton
                key={k}
                type="button"
                className={`w-full px-2 py-1 text-sm rounded border ${
                  jsonExportSubType === k
                    ? 'bg-blue-600 text-white border-blue-700'
                    : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
                }`}
                onClick={() => {
                  setJsonExportSubType(k);
                  setJsonPanelText(getLayersJSONOutputBySubType(k));
                }}
              >
                {k}
              </AppButton>
            ))}
            {getAvailableWorkflowCatalogKeys().length > 0 && (
              <>
                <div className="mt-3 pt-2 border-t border-black/10 text-xs text-black/60">{webMessage('web.MeasuringModule.1c6d2398ffe7')}</div>
                {getAvailableWorkflowCatalogKeys().map((it) => (
                  <AppButton
                    key={it.key}
                    type="button"
                    className={`w-full px-2 py-1 text-sm rounded border ${
                      jsonExportSubType === it.key
                        ? 'bg-blue-600 text-white border-blue-700'
                        : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-50'
                    }`}
                    onClick={() => {
                      setJsonExportSubType(it.key);
                      setJsonPanelText(getLayersJSONOutputByWorkflowCatalogKey(it.key));
                    }}
                  >
                    {it.label}
                  </AppButton>
                ))}
              </>
            )}
          </div>

          {/* 红框位置：复制（把原“复制”按钮挪到左侧底部） */}
          <div className="pt-2">
            <AppButton
              className="w-full bg-blue-600 text-white px-2 py-2 rounded-lg"
              onClick={async () => {
                const text = jsonPanelText ?? '';
                try {
                  await navigator.clipboard.writeText(text);
                } catch {
                  // fallback
                  const ta = document.createElement('textarea');
                  ta.value = text;
                  ta.style.position = 'fixed';
                  ta.style.left = '-9999px';
                  document.body.appendChild(ta);
                  ta.focus();
                  ta.select();
                  try {
                    document.execCommand('copy');
                  } finally {
                    document.body.removeChild(ta);
                  }
                }
              }}
              type="button"
            >{webMessage('web.MeasuringModule.63d90d977348')}</AppButton>
          </div>
        </div>

        {/* 右侧：内容 + 操作 */}
        <div className="min-w-0 flex-1 space-y-2">
            <textarea aria-label={webMessage('web.MeasuringModule.e184707f1a62')} readOnly className="cm-workspace-output cm-bounded-scroll cm-workspace-export-text w-full border p-2 text-xs font-mono rounded" value={jsonPanelText} onWheel={event=>event.stopPropagation()}/>

          <div className="flex gap-2">
            {/* 原“复制” → 下载(分条) */}
            <AppButton
              className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg"
              onClick={() => {
                const text = jsonPanelText ?? '';

                const safeName = (s: string) =>
                  String(s)
                    .trim()
                    .replace(/[\\/\s:*?"<>|]+/g, '_')
                    .replace(/_+/g, '_')
                    .slice(0, 120);

                let arr: any[] = [];
                try {
                  const parsed = JSON.parse(text);
                  if (Array.isArray(parsed)) arr = parsed;
                  else if (parsed && typeof parsed === 'object') arr = [parsed];
                } catch {
                  window.alert(webMessage('web.MeasuringModule.f0931e1a971c'));
                  return;
                }

                if (!arr.length) {
                  window.alert(webMessage('web.MeasuringModule.3b168866fc1d'));
                  return;
                }

                const files = arr.map((obj, idx) => {
                  const clsGuess = String((obj as any)?.Class ?? (obj as any)?.subType ?? (obj as any)?.Type ?? '').trim();
                  const { idValue } = pickIdFieldValue(obj, clsGuess);
                  const id = String(idValue ?? '').trim();
                  const base = safeName(id || `item_${String(idx + 1).padStart(3, '0')}`);
                  return {
                    name: `${base}.json`,
                    text: stringifyFeatureJson(obj),
                  };
                });

                const zipBlob = buildZipStore(files);
                const now = new Date();
                const y = String(now.getFullYear());
                const m = String(now.getMonth() + 1).padStart(2, '0');
                const d = String(now.getDate()).padStart(2, '0');
                const scopeName = jsonExportSubType === '__ALL__' ? 'ALL' : String(jsonExportSubType);
                const zipName = `${safeName(scopeName)}_${y}${m}${d}_split.zip`;

                try {
                  const url = URL.createObjectURL(zipBlob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = zipName;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                } catch {
                  // ignore
                }
              }}
              type="button"
            >{webMessage('web.MeasuringModule.38f71d55630d')}</AppButton>

            {/* 原“下载” → 下载(完整)（功能不变） */}
            <AppButton
              className="flex-1 bg-green-600 text-white px-3 py-2 rounded-lg"
              onClick={() => {
                const text = jsonPanelText ?? '';
                const now = new Date();
                const y = String(now.getFullYear());
                const m = String(now.getMonth() + 1).padStart(2, '0');
                const d = String(now.getDate()).padStart(2, '0');
                const name = jsonExportSubType === '__ALL__' ? 'ALL' : String(jsonExportSubType);
                const filename = `${name}_${y}${m}${d}.json`;
                try {
                  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = filename;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                } catch {
                  // ignore
                }
              }}
              type="button"
            >{webMessage('web.MeasuringModule.850de7809053')}</AppButton>

            <AppButton
              className="flex-1 bg-gray-200 text-gray-800 px-3 py-2 rounded-lg"
              onClick={() => setJsonPanelOpen(false)}
              type="button"
            >{webMessage('web.MeasuringModule.3fd47edce45b')}</AppButton>
          </div>
        </div>
      </div>
    </AppCard>
  </DraggablePanel>
)}

{switchWarnOpen && (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40">
    <AppCard className="w-[420px] max-w-[90vw] border">
      <div className="px-4 py-3 border-b font-bold text-sm">{webMessage('web.MeasuringModule.b17de28c3f63')}</div>
      <div className="px-4 py-3 text-sm text-gray-800">{webMessage('web.MeasuringModule.e08eabef1c51')}</div>
      <div className="px-4 py-3 border-t flex justify-end gap-2">
        <AppButton
          type="button"
          className="px-3 py-1.5 rounded border bg-white text-gray-800 hover:bg-gray-50"
          onClick={cancelExtraSwitch}
        >{webMessage('web.MeasuringModule.2cd0f3be8738')}</AppButton>
        <AppButton
          type="button"
          className="px-3 py-1.5 rounded border bg-blue-600 text-white border-blue-700 hover:bg-blue-700"
          onClick={confirmExtraSwitch}
        >{webMessage('web.MeasuringModule.fac2a67ad878')}</AppButton>
      </div>
    </AppCard>
  </div>
)}

{tempMountConflictOpen && (
  <>
    {/* 桌面端：可拖动 Panel（固定高度 + 纵向滚动），避免长报告溢出无法交互 */}
    <div className="hidden sm:block">
      <div className="fixed inset-0 z-[9998] bg-black/40" />
      <DraggablePanel id="temp-mount-conflict" defaultPosition={{ x: 420, y: 220 }} zIndex={9999}>
        <AppCard className="w-[560px] max-w-[90vw] max-h-[70vh] overflow-hidden border">
          <div className="px-4 py-3 border-b font-bold text-sm">{tempMountFormatBlocked ? webMessage('web.MeasuringModule.d2634431d48f') : webMessage('web.MeasuringModule.02d31e3eaa92')}</div>
          <div className="px-4 py-3 text-sm text-gray-800 whitespace-pre-wrap overflow-y-auto max-h-[calc(70vh-96px)]">
            {tempMountConflictText}
          </div>
          <div className="px-4 py-3 border-t flex justify-end gap-2">
            <AppButton
              type="button"
              className="px-3 py-1.5 rounded border bg-white text-gray-800 hover:bg-gray-50"
              onClick={cancelTempMountConflict}
            >{webMessage('web.MeasuringModule.572cf45ba436')}</AppButton>
            {tempMountConflictAllowOverride && (
              <AppButton
                type="button"
                className="px-3 py-1.5 rounded border bg-blue-600 text-white border-blue-700 hover:bg-blue-700"
                onClick={confirmTempMountConflictOverride}
              >{webMessage('web.MeasuringModule.fac2a67ad878')}</AppButton>
            )}
          </div>
        </AppCard>
      </DraggablePanel>
    </div>

    {/* 移动端：底部面板（固定高度 + 纵向滚动） */}
    <div className="sm:hidden fixed inset-0 z-[9999] bg-black/40 flex items-end">
      <AppCard className="w-full max-h-[70vh] overflow-hidden border rounded-t-2xl">
        <div className="px-4 py-3 border-b font-bold text-sm">{tempMountFormatBlocked ? webMessage('web.MeasuringModule.d2634431d48f') : webMessage('web.MeasuringModule.02d31e3eaa92')}</div>
        <div className="px-4 py-3 text-sm text-gray-800 whitespace-pre-wrap overflow-y-auto max-h-[calc(70vh-96px)]">
          {tempMountConflictText}
        </div>
        <div className="px-4 py-3 border-t flex justify-end gap-2">
          <AppButton
            type="button"
            className="px-3 py-1.5 rounded border bg-white text-gray-800 hover:bg-gray-50"
            onClick={cancelTempMountConflict}
          >{webMessage('web.MeasuringModule.572cf45ba436')}</AppButton>
          {tempMountConflictAllowOverride && (
            <AppButton
              type="button"
              className="px-3 py-1.5 rounded border bg-blue-600 text-white border-blue-700 hover:bg-blue-700"
              onClick={confirmTempMountConflictOverride}
            >{webMessage('web.MeasuringModule.fac2a67ad878')}</AppButton>
          )}
        </div>
      </AppCard>
    </div>
  </>
)}

{tempMountIdCheckOpen && (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40">
    <AppCard className="w-[420px] max-w-[90vw] border">
      <div className="px-4 py-3 border-b font-bold text-sm">{webMessage('web.MeasuringModule.d04fcbda737f')}</div>
      <div className="px-4 py-3 text-sm text-gray-800">{tempMountIdCheckText}</div>
      <div className="px-4 py-3 border-t">
        <div className="h-2 bg-gray-200 rounded overflow-hidden">
          <div className="h-2 bg-blue-600 rounded animate-pulse" style={{ width: '60%' }} />
        </div>
      </div>
    </AppCard>
  </div>
)}

<BlockingFullscreenModal open={externalClearConfirmation !== null} onBackdropClick={() => resolveExternalClearConfirmation(false)}>
  <AppCard className="cm-modal-frame w-[440px] max-w-[92vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" role="dialog" aria-modal="true" aria-label={webMessage('web.MeasuringModule.00180b442813')}>
    <div className="cm-modal-header border-b border-slate-200 px-5 py-4 text-lg font-bold text-slate-900">{webMessage('web.MeasuringModule.bbe038cd77d6')}</div>
    <div className="cm-modal-body px-5 py-4 text-sm leading-6 text-slate-700">
      {externalClearConfirmation?.mode === 'review-dirty'
        ? webMessage('web.MeasuringModule.d4b21ccad9bc',{value0:String(externalClearConfirmation.label)})
        : webMessage('web.MeasuringModule.4c8d0fb65207',{value0:String(externalClearConfirmation?.label ?? '此操作'),value1:String(isReviewWorkspace ? '审核' : '测绘')})}
    </div>
    <div className="cm-modal-actions flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
      <AppButton type="button" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50" onClick={() => resolveExternalClearConfirmation(false)}>{externalClearConfirmation?.mode === 'review-dirty' ? webMessage('web.MeasuringModule.fd4b9e3b6c68') : webMessage('web.MeasuringModule.2cd0f3be8738')}</AppButton>
      {externalClearConfirmation?.mode === 'review-dirty' ? <AppButton type="button" disabled={reviewSaveInProgress} className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-blue-300" onClick={() => { void (async () => { if (await handleReviewSaveAction()) resolveExternalClearConfirmation(true); })(); }}>{reviewSaveInProgress ? webMessage('web.MeasuringModule.ff509c9ba052') : webMessage('web.MeasuringModule.c005c8de0828')}</AppButton> : null}
      <AppButton type="button" className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700" onClick={() => resolveExternalClearConfirmation(true)}>{externalClearConfirmation?.mode === 'review-dirty' ? webMessage('web.MeasuringModule.75a82d01bc9d') : webMessage('web.MeasuringModule.4ed43b57ba91')}</AppButton>
    </div>
  </AppCard>
</BlockingFullscreenModal>

<BlockingFullscreenModal open={reviewNotice !== null} onBackdropClick={() => setReviewNotice(null)}>
  <AppCard className="cm-modal-frame w-[440px] max-w-[92vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" role="dialog" aria-modal="true" aria-label={webMessage('web.MeasuringModule.8fa35d492a8d')}>
    <div className="cm-modal-header border-b border-slate-200 px-5 py-4 text-lg font-bold text-slate-900">{webMessage('web.MeasuringModule.c9a6b98f784b')}</div>
    <div className="cm-modal-body whitespace-pre-wrap px-5 py-4 text-sm leading-6 text-slate-700">{reviewNotice}</div>
    <div className="cm-modal-actions flex justify-end border-t border-slate-200 px-5 py-3">
      <AppButton type="button" className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700" onClick={() => setReviewNotice(null)}>{webMessage('web.MeasuringModule.de32e20193ad')}</AppButton>
    </div>
  </AppCard>
</BlockingFullscreenModal>

{endMeasuringWarnOpen && (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40">
    <AppCard className="w-[420px] max-w-[90vw] border">
      <div className="px-4 py-3 border-b font-bold text-sm">{webMessage('web.MeasuringModule.c7c1fd48e027')}</div>
      <div className="px-4 py-3 text-sm text-gray-800">{webMessage('web.MeasuringModule.2c60b928320d')}</div>
      <div className="px-4 py-3 border-t flex justify-end gap-2">
        <AppButton
          type="button"
          className="px-3 py-1.5 rounded border bg-white text-gray-800 hover:bg-gray-50"
          onClick={cancelEndMeasuring}
        >{webMessage('web.MeasuringModule.572cf45ba436')}</AppButton>
        <AppButton
          type="button"
          className="px-3 py-1.5 rounded border bg-blue-600 text-white border-blue-700 hover:bg-blue-700"
          onClick={confirmEndMeasuring}
        >{webMessage('web.MeasuringModule.36f33adaf094')}</AppButton>
      </div>
    </AppCard>
  </div>
)}


      {idBatchAction&&nativeEdit?.original?<IdBatchPanel action={idBatchAction} oldId={String(nativeEdit.original.ID)} getSnapshot={idBatchSnapshot} getEditedSource={idBatchEditedSource} onApply={applyIdBatch} onClose={()=>setIdBatchAction(null)}/>:null}
      <RelayPackageExportPanel
        open={relayPackageExportOpen}
        draft={relayPackageDraft}
        contentVersion={JSON.stringify([layers.map(layer=>layer.jsonInfo?.featureInfo),relayPackageDraft.deleteMarks,relayPackageDraft.picturesById])}
        configuration={configRuntime}
        featureCount={layers.filter((l) => l.id !== editingLayerId && l.jsonInfo?.featureInfo).length}
        onClose={() => setRelayPackageExportOpen(false)}
        onExport={handleExportRelayPackage}
        onUploadToReview={onReviewPackageUpload ? async ({ blob, filename, note }) => onReviewPackageUpload({ blob, packageName: filename, summary: note }) : undefined}
      />

      <DeleteFeatureSelectionPanel
        open={deletePanelOpen}
        items={relayPackageDraft.deleteMarks}
        candidates={buildDeleteCandidatesFromLayers()}
        currentWorldId={currentWorldId}
        onClose={() => { setDeletePanelOpen(false); setDeleteMapPickEnabled(false); setDeletePickPanelOpen(false); setDeletePickCandidate(null); setDeletePickedCandidate(null); }}
        mapPickEnabled={deleteMapPickEnabled && deletePickPanelOpen}
        pickedItem={deletePickedCandidate}
        onOpenPickPanel={() => { setDeletePickPanelOpen(true); setDeleteMapPickEnabled(true); setDeletePickCandidate(null); }}
        onConfirm={(items) => {
          setRelayPackageDraft((prev) => ({
            ...prev,
            deleteMarks: items.map(item=>{
              const prior=prev.deleteMarks.find(row=>deleteIdentityKey(row,currentWorldId)===deleteIdentityKey(item,currentWorldId));
              if(prior)return prior;
              const mark=deleteDraftIdentity(item,currentWorldId),dataset=useRuleDataStore.getState().datasets[mark.worldId];
              const matches=dataset?rawRuntimeDataset(dataset).features.filter(row=>row.ID===mark.ID&&row.Class===mark.classCode):[];
              const original=matches.length===1?matches[0]:undefined;
              return typeof original?.OID==='string'?{...mark,OID:original.OID,originalRecord:structuredClone(original)}:mark;
            }),
            meta: { ...prev.meta, updatedAt: new Date().toISOString() },
          }));
          setDeletePanelOpen(false);
          setDeleteMapPickEnabled(false);
          setDeletePickPanelOpen(false);
          setDeletePickCandidate(null);
          setDeletePickedCandidate(null);
        }}
      />

      <DeleteFeaturePickPanel
        open={deletePickPanelOpen}
        active={deleteMapPickEnabled}
        candidate={deletePickCandidate}
        onCancel={() => { setDeletePickPanelOpen(false); setDeleteMapPickEnabled(false); setDeletePickCandidate(null); }}
        onConfirm={(item) => {
          setDeletePickedCandidate(item);
          setDeletePickPanelOpen(false);
          setDeleteMapPickEnabled(false);
          setDeletePickCandidate(null);
        }}
      />

      <FeaturePictureBindingPanel
        open={picturePanelOpen}
        title={getLayerPictureBindingContext(picturePanelLayerId)?.title ?? '图片绑定'}
        pictures={getLayerPictureBindingContext(picturePanelLayerId)?.pictures ?? []}
        onClose={() => setPicturePanelOpen(false)}
        onConfirm={(pictures) => applyPictureBindingForLayer(picturePanelLayerId, pictures)}
      />


  {completeArray?<CompleteArrayEditor key={completeArray.id} initial={completeArray.geometry} sessionId={completeArray.id} allowParts={completeArray.allowParts} readOnly={fullFrozenRef.current||showMultipartPartLabels||isTempMountReadonly||completeArray.world!==normalizeV3WorldId(currentWorldId)||completeArray.id!==completeArrayEpoch.current} onApply={applyCompleteArray} onClose={closeCompleteArray}/>:null}
      </>
);
});

MappingEditorCore.displayName = 'MappingEditorCore';
export default MappingEditorCore;
