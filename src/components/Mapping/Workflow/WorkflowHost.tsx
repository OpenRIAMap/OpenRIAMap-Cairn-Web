import {registeredComponent} from '../../../core/workflow/external';
import {coreMessage} from '../../../i18n/web';
// File: src/components/Mapping/Workflow/WorkflowHost.tsx
import { useEffect, useMemo, useRef, type ComponentType } from 'react';
import * as L from 'leaflet';

import type { FeatureKey, DrawMode } from '@/components/Common/featurePrimitives';
import AppButton from '@/components/ui/AppButton';
import type {ClassificationPath,ConfigPackageV3,ExternalRole,WorkflowDefinition} from '@/configStudio/types';
import type {MultipartGeometry} from '@/core/geometry/multipartGeometry';
import type {RailCaptureRole} from '@/configStudio/externalCapturePaths';

/** 与 MeasuringModule 内部一致的世界坐标点 */
export type WorldPoint = { x: number; z: number; y?: number };

/** In-memory editor state, including unfinished components; never record/config
 * data. The measuring editor remains the sole owner of structural operations. */
export type WorkflowDrawingDraft = {
  geometry: MultipartGeometry;
  coordinates: WorldPoint[];
  /** Raw representative point: omitted Y must remain distinct from the
   * canonical geometry's display fallback, so height-slot values can apply. */
  point?: WorldPoint;
  /** Raw first-point metadata per part, preserving omitted versus explicit Y. */
  representatives?: Array<[number,WorldPoint]>;
  editor: {
    multipart: boolean;
    part: number;
    innerSpace: boolean;
    editingHole: boolean;
    hole: number;
    panelOpen: boolean;
    showingPartNumbers: boolean;
  };
  redo: WorldPoint[];
};

/** 目前实现：railway / station / ngf_*；后续可扩展 */
export type WorkflowKey =
  | 'railway'
  | 'station'
  | 'tpp_point'
  | 'wrp_point'
  | 'trp_point'
  | 'rod_road'
  | 'ngf_land'
  | 'ngf_lis'
  | 'ngf_wtb'
  | 'ngf_wtr'
  | 'ngf_bod'
  | 'adm_dbz_set'
  | 'adm_plz_plan'
  | 'adm_line_settlement'
  | 'adm_point_special'
  | 'bud_building'
  | 'flr_unit';

export type WorkflowPreviewKind = 'point' | 'polyline' | 'polygon';

export type WorkflowPreviewStyle = {
  interactive?: boolean;
  color?: string;
  weight?: number;
  dashArray?: string;
};

export type WorkflowCommitArgs = {
  role?: ExternalRole;
  workflowDefinition?: WorkflowDefinition;
  subType: FeatureKey;
  mode: DrawMode;
  coords: WorldPoint[];
  color?: string;

  values?: Record<string, any>;
  groupInfo?: Record<string, any[]>;
  editorId?: string;
  /** Complete geometry; coords remains the legacy single-path projection. */
  geometry?: MultipartGeometry;
  classification?: ClassificationPath;
  configuration?: ConfigPackageV3;
};

export type WorkflowCommitResult =
  | { ok: true; layerId: number }
  | { ok: false; error: string };

export type WorkflowBatchArgs={configuration:ConfigPackageV3;workflow:WorkflowDefinition;world:string;input:string;writes:Array<{role:ExternalRole;record:Record<string,unknown>;geometry:MultipartGeometry;color?:string;before?:Record<string,unknown>}>};
export type WorkflowBatchResult={ok:true;layerIds:number[]}|{ok:false;error:string};

export type WorkflowBridge = {
  getCaptureContext?: () => {config:ConfigPackageV3;workflow:WorkflowDefinition};
  /** 当前世界（用于 LineID world 字母转换） */
  getCurrentWorldId: () => string;

  /** 编辑者（CreateBy） */
  getEditorId: () => string;
  setEditorId: (id: string) => void;

  /** 切换绘制模式（none/point/polyline/polygon） */
  setDrawMode: (mode: 'none' | DrawMode) => void;

  /** 暂停绘制但保留当前草稿（用于多页工作流返回上一步） */
  suspendDrawMode: () => void;

  /** 设置绘制颜色（#rrggbb） */
  setDrawColor: (hex: string) => void;
  /** Optional scoped automatic color; never changes the user's chosen color. */
  setDrawingColorHint?: (color:string|undefined)=>void;
  getDrawColor?:()=>string;
  getDrawColorRevision?:()=>number;

  /** 草稿点序 */
  getTempPoints: () => WorldPoint[];
  /** Event driven notifications, including drag, undo/redo and explicit clears. */
  subscribeDrawingChanges?: (listener: () => void) => () => void;
  setTempPoints: (pts: WorldPoint[]) => void;
  clearTempPoints: () => void;
  getDrawingGeometry?: () => MultipartGeometry | null;
  setDrawingGeometry?: (geometry: MultipartGeometry) => void;
  /** Archive before suspend/mode changes; restore after activating the mode.
   * Restoring an incompatible draft preserves it for correction, never trims. */
  getDrawingDraft?: () => WorkflowDrawingDraft | null;
  restoreDrawingDraft?: (draft: WorkflowDrawingDraft) => void;
  /** Preserve an existing tool transaction when the user declines to close it. */
  prepareDrawingTransition?: () => boolean;
  setDrawingTarget?: (path:ClassificationPath|undefined,allowParts?:boolean) => void;
  setCaptureRole?: (role:RailCaptureRole|undefined) => void;

  /** undo/redo（若 MeasuringModule 侧实现了） */
  requestUndo?: () => void;
  requestRedo?: () => void;

  /** 工作流预览（可选；用于在非草稿容器中长期显示） */
  upsertWorkflowPreview: (
    key: string,
    kind: WorkflowPreviewKind,
    points: WorldPoint[],
    style?: WorkflowPreviewStyle,
    geometry?: import('@/core/geometry/multipartGeometry').MultipartGeometry
  ) => void;
  clearWorkflowPreview: (key?: string) => void;

  /** 写入固定测绘图层 */
  commitFeature: (args: WorkflowCommitArgs) => WorkflowCommitResult;
  /** One complete effective snapshot, including saved local edits and deletes. */
  getEffectiveRecords?:()=>Record<string,unknown>[];
  /** Validates and stages all writes before one public layer-state change. */
  commitBatch?:(args:WorkflowBatchArgs)=>WorkflowBatchResult;
  /** Opaque, owner-maintained before images; never persisted into records. */
  captureCommittedState?: () => unknown;
  rollbackWorkflowWrites?: (writes:ReadonlyArray<{layerId:number;before:unknown}>) => void;

  /**
   * 读取固定测绘图层的 jsonInfo 列表（可选）。
   * 用途：工作流内的检索池扩展（例如：目标 Warp 点检索不仅看预挂载数据，也看当前已绘制但未挂载的图层）。
   */
  getCommittedLayerJsonInfos?: () => Array<{ subType: FeatureKey; featureInfo: any }>;

  /** 读取当前标准包删除标记目标 ID；工作流搜索框会将这些要素从静态/图层管理搜索结果中排除。 */
  getDeleteMarkedFeatureIds?: () => string[];

  /** 退出到“工作流选择页”（由 MeasuringModule 侧实现） */
  exitWorkflowToSelector: () => void;
};

export type WorkflowComponentProps = {
  workflowKey: WorkflowKey;
  bridge: WorkflowBridge;
  onExit: () => void;
};

export type WorkflowRegistry = Record<
  WorkflowKey,
  ComponentType<WorkflowComponentProps>
>;

export type WorkflowHostProps = {
  workflowKey: WorkflowKey;
  bridge: WorkflowBridge;
  registry: Partial<WorkflowRegistry>;
  onExit: () => void;
};

/**
 * WorkflowHost：承载工作流 UI，并做 Leaflet 事件隔离（不影响按钮 click）。
 * 注意：不要在这里使用 onClickCapture 去 stopPropagation，否则会吞掉内部按钮 onClick。
 */
export default function WorkflowHost(props: WorkflowHostProps) {
  const { workflowKey, bridge, registry, onExit } = props;

  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    // Leaflet 官方做法：阻止事件冒泡到地图（不影响面板内部交互）
    try {
      L.DomEvent.disableClickPropagation(el);
      L.DomEvent.disableScrollPropagation(el);
    } catch {
      // ignore
    }
  }, []);

  const WorkflowComponent = useMemo(() => {
    return registeredComponent(registry,workflowKey) ?? null;
  }, [registry, workflowKey]);

  if (!WorkflowComponent) {
    return (
      <div ref={hostRef} className="p-3 rounded border border-gray-300 bg-white">
        <div className="text-sm font-semibold mb-1">{coreMessage('core.WorkflowHost.4a9c6462dca3')}</div>
        <div className="text-xs text-gray-600">{coreMessage('core.WorkflowHost.6be241afbf9f')}<span className="font-mono">{workflowKey}</span>
        </div>
        <div className="mt-3">
          <AppButton
            type="button"
            className="px-3 py-1.5 rounded bg-emerald-600 text-white text-sm hover:bg-emerald-700"
            onClick={() => {
              try {
                bridge.exitWorkflowToSelector();
              } catch {
                onExit();
              }
            }}
          >{coreMessage('core.WorkflowHost.fb3c4e13357d')}</AppButton>
        </div>
      </div>
    );
  }

  return (
    <div ref={hostRef} className="w-full">
      <WorkflowComponent
        workflowKey={workflowKey}
        bridge={bridge}
        onExit={() => {
          try {
            bridge.exitWorkflowToSelector();
          } catch {
            onExit();
          }
        }}
      />
    </div>
  );
}
