import {coreMessage} from '../../../i18n/web';
import {reportExternalMissing} from './externalFormFeedback';
import {RequiredFieldsHint} from '@/configStudio/RequiredFieldsHint';
import {ExternalWorkflowJournal} from './externalWorkflowJournal';
import {useExternalWorkflowPages} from './useExternalWorkflowPages';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/RailwayWorkflow.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint, WorkflowCommitArgs } from './WorkflowHost';
import AppButton from '@/components/ui/AppButton';

/**
 * RailwayWorkflow（工作流：铁路）
 *
 * 关键实现约束（按你的最新确认）：
 * 1) “上下行单划”模式：输出 PLpoints 必须完全按用户绘制点序原样决定（不做自动反转/排序）。
 * 2) startplf / endplf 也必须遵循用户点序：
 *    - 我们仅有两个文本输入（起始站、终点站），因此需要决定是否交换它们。
 *    - 这里采用“与中心线方向（第二页）对齐”的判定：比较用户绘制线段的首点更接近中心线的起点还是终点，
 *      若更接近中心线终点，则认为用户点序与中心线方向相反 -> 交换 start/end。
 *    - 注意：这是“按点序与参考方向的相对关系”推断交换，不会改动用户点序本身。
 *
 * 注意：
 * - 本组件不直接操作 Leaflet / layers，仅通过 bridge 与 MeasuringModule 通信。
 * - MeasuringModule 需保证：setDrawMode('none') 时隐藏绘制相关按钮；setDrawMode('polyline') 时允许绘制。
 */

type DirChoice = '上行' | '下行' | '联络线' | '其他' | '股道' | '支线' | '无方向联络线';
type BranchChoice = '三线合一' | '上下行单划';

type Step =
  | 'creator'   // 第 1 页：填写 CreateBy
  | 'center'    // 第 2 页：中心线 + 方向
  | 'branch'    // 第 3 页：三线合一 / 上下行单划（联络线/其他跳过）
  | 'info'      // 信息填写页（无前后）
  | 'down'      // 下行绘制页（仅下一步）
  | 'up';       // 上行绘制页（完成并保存）

type InfoForm = {
  lineName: string;
  sectionCode: string;
  bureau: string;
  lineNo: string;
  colorHexNoHash: string;  // 不含#
  startStation: string;
  endStation: string;
};


let WORLD_ID_TO_CODE=applicationWorldCodeMap();

let WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();


function dist2(a: WorldPoint, b: WorldPoint) {
  const dx = (a.x ?? 0) - (b.x ?? 0);
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return dx * dx + dz * dz;
}

function reversePoints(pts: WorldPoint[]) {
  return [...pts].reverse();
}

/**
 * 按“点序相对中心线方向”决定 start/end 是否交换：
 * - canonicalStart/End 来自中心线（第二页）
 * - 若 polyline 首点更接近 canonicalEnd，则认为方向相反 => 交换 start/end
 */
function resolveStartEndByPointOrder(args: {
  polyline: WorldPoint[];
  canonicalStart?: WorldPoint;
  canonicalEnd?: WorldPoint;
  startName: string;
  endName: string;
}) {
  const { polyline, canonicalStart, canonicalEnd, startName, endName } = args;

  if (!polyline || polyline.length < 2) {
    return { startplf: startName, endplf: endName, swapped: false };
  }
  if (!canonicalStart || !canonicalEnd) {
    return { startplf: startName, endplf: endName, swapped: false };
  }

  const first = polyline[0];
  const dToStart = dist2(first, canonicalStart);
  const dToEnd = dist2(first, canonicalEnd);

  if (dToEnd < dToStart) {
    return { startplf: endName, endplf: startName, swapped: true };
  }
  return { startplf: startName, endplf: endName, swapped: false };
}

function sanitizeColorNoHash(s: string) {
  const raw = String(s ?? '').trim();
  if (!raw) return '';
  return raw.startsWith('#') ? raw.slice(1) : raw;
}

function nonEmpty(s: string) {
  return String(s ?? '').trim().length > 0;
}

type TopNavProps = {
  title: string;
  showPrev?: boolean;
  showNext?: boolean;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
};

function TopNav(props: TopNavProps) {
  const { title, showPrev, showNext, prevDisabled, nextDisabled, onPrev, onNext } = props;
  return (
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="text-sm font-semibold">{title}</div>
      <div className="flex items-center gap-2">
        {showPrev ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              prevDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!prevDisabled}
            onClick={onPrev}
            type="button"
          >{coreMessage('core.RailwayWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}
        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            aria-disabled={!!nextDisabled}
            onClick={event=>{const root=event.currentTarget.closest<HTMLElement>('.p-3');if(root&&!reportExternalMissing(root))return;if(!nextDisabled)onNext?.();}}
            type="button"
          >{coreMessage('core.RailwayWorkflow.acfc4e74a650')}</AppButton>
        ) : null}
      </div>
      <RequiredFieldsHint/>
    </div>
  );
}

type LabeledInputProps = {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (v: string) => void;
  type?: 'text' | 'number';
};

/**
 * 注意：必须在组件外定义，避免父组件 re-render 时“组件类型变化”导致 input 被卸载重建，
 * 从而出现“光标闪一下就消失、无法输入”的现象。
 */
function LabeledInput(props: LabeledInputProps) {
  const { label, value, placeholder, onChange, type = 'text' } = props;
  return (
    <label className="block space-y-1">
      <div className="text-xs opacity-80">{label}{!label.includes('可选')?' *':''}</div>
      <input aria-required={!label.includes('可选')}
        type={type}
        className="w-full border p-1 rounded text-sm"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {e.currentTarget.closest('[data-input-invalid]')?.removeAttribute('data-input-invalid');e.currentTarget.removeAttribute('aria-invalid');onChange(e.target.value);}}
        onMouseDownCapture={(e) => e.stopPropagation()}
        onPointerDownCapture={(e) => e.stopPropagation()}
        onTouchStartCapture={(e) => e.stopPropagation()}
      />
    </label>
  );
}


export default function RailwayWorkflow(props: WorkflowComponentProps) {
  const { bridge } = props;
  const [journal]=useState(()=>new ExternalWorkflowJournal());
  const bridgeRef = useRef(bridge);
  useEffect(() => {
    bridgeRef.current = {...bridge,commitFeature:args=>journal.commit(bridge,args)};
  }, [bridge]);
  useEffect(()=>{bridgeRef.current.setCaptureRole?.('RLE');return()=>bridgeRef.current.setCaptureRole?.(undefined);},[]);


  const [step, setStepState] = useState<Step>('creator');

  // Page 1
  const [creatorId, setCreatorId] = useState<string>(() => (bridgeRef.current.getEditorId?.() ?? '').trim());

  // Page 2
  const [dirChoice, setDirChoice] = useState<DirChoice>('下行');
  const [centerPoints, setCenterPoints] = useState<WorldPoint[]>([]);
  const [centerSavedOnce, setCenterSavedOnce] = useState(false);

  // Page 3
  const [branchChoice, setBranchChoice] = useState<BranchChoice | null>(null);
  const [branchLocked, setBranchLocked] = useState(false);

  // Info
  const [info, setInfo] = useState<InfoForm>({
    lineName: '',
    sectionCode: '',
    bureau: '',
    lineNo: '',
    colorHexNoHash: '',
    startStation: '',
    endStation: '',
  });

  // Down/Up
  const [downPoints, setDownPoints] = useState<WorldPoint[]>([]);
  const [upPoints, setUpPoints] = useState<WorldPoint[]>([]);

  // 计算中心线起终点（用于 start/end 自动交换判定）
  const canonicalStart = useMemo(() => (centerPoints.length >= 2 ? centerPoints[0] : undefined), [centerPoints]);
  const canonicalEnd = useMemo(
    () => (centerPoints.length >= 2 ? centerPoints[centerPoints.length - 1] : undefined),
    [centerPoints]
  );

  const shouldSkipBranch = useMemo(() => ['联络线', '其他', '股道', '支线', '无方向联络线'].includes(dirChoice), [dirChoice]);

  const pages=useExternalWorkflowPages({step,setStep:setStepState,state:{creatorId,dirChoice,centerPoints,centerSavedOnce,branchChoice,branchLocked,info,downPoints,upPoints},order:(shouldSkipBranch?['creator','center','info','down','up']:['creator','center','branch','info','down','up']) as Step[],fields:{creator:['creatorId'],center:['dirChoice','centerPoints','centerSavedOnce'],branch:['branchChoice','branchLocked'],info:['info'],down:['downPoints'],up:['upPoints']},bridge:bridgeRef,journal,restore:(saved,target,draft)=>{setCreatorId(saved.creatorId);setDirChoice(saved.dirChoice);setCenterPoints(saved.centerPoints);setCenterSavedOnce(saved.centerSavedOnce);setBranchChoice(saved.branchChoice);setBranchLocked(saved.branchLocked);setInfo(saved.info);setDownPoints(saved.downPoints);setUpPoints(saved.upPoints);if(draft){if(target==='center')setCenterPoints(draft.coordinates);if(target==='down')setDownPoints(draft.coordinates);if(target==='up')setUpPoints(draft.coordinates);}}});
  const setStep=(next:Step)=>{void pages.go(next);};

  // --------- Step enter effects (控制绘制模式/草稿点载入) ----------
  useEffect(() => {
    // 将 CreateBy 同步到 MeasuringModule（系统字段写入依赖）
    if (nonEmpty(creatorId)) {
      bridgeRef.current.setEditorId(creatorId.trim());
    }

    if (step === 'creator' || step === 'branch' || step === 'info') {
      bridgeRef.current.setDrawMode('none');
      bridgeRef.current.clearTempPoints();
      return;
    }

    // 绘制类页面：polyline
    bridgeRef.current.setDrawMode('polyline');

    if (step === 'center') {
      bridgeRef.current.setTempPoints(centerPoints);
      return;
    }
    if (step === 'down') {
      bridgeRef.current.setTempPoints(downPoints);
      return;
    }
    if (step === 'up') {
      bridgeRef.current.setTempPoints(upPoints);
      return;
    }
  }, [
    step,
    creatorId,

    centerPoints,
    downPoints,
    upPoints,
  ]);

  // --------- Workflow preview helpers ----------
  const previewStyle = useMemo(() => {
    // 仅给一个默认样式，具体颜色仍由 MeasuringModule 顶部色带控制
    return { weight: 4 };
  }, []);

  const saveCenterFromDraft = () => {
    const pts = bridgeRef.current.getTempPoints();
    if (!Array.isArray(pts)) return { ok: false as const, error: '无法读取中心线点序' };

    setCenterPoints(pts);
    setCenterSavedOnce(true);

    // 持久预览
    bridgeRef.current.upsertWorkflowPreview('railway:center', 'polyline', pts, previewStyle);

    return { ok: true as const, pts };
  };

  const saveDownFromDraft = () => {
    const pts = bridgeRef.current.getTempPoints();
    if (!Array.isArray(pts)) return { ok: false as const, error: '无法读取下行点序' };
    setDownPoints(pts);
    bridgeRef.current.upsertWorkflowPreview('railway:down', 'polyline', pts, previewStyle);
    return { ok: true as const, pts };
  };

  const saveUpFromDraft = () => {
    const pts = bridgeRef.current.getTempPoints();
    if (!Array.isArray(pts)) return { ok: false as const, error: '无法读取上行点序' };
    setUpPoints(pts);
    bridgeRef.current.upsertWorkflowPreview('railway:up', 'polyline', pts, previewStyle);
    return { ok: true as const, pts };
  };

  // --------- Navigation actions ----------
  const goTo = (next: Step) => setStep(next);

  const onNextFromCreator = () => {
    const id = creatorId.trim();
    if (!id) {
      window.alert(coreMessage('core.RailwayWorkflow.9695e65f053b'));
      return;
    }
    bridgeRef.current.setEditorId(id);
    goTo('center');
  };

  const onPrevFromCenter = () => {
    // 保存中心线（允许为空）
    saveCenterFromDraft();
    goTo('creator');
  };

  const onNextFromCenter = () => {
    const saved = saveCenterFromDraft();
    if (!saved.ok) {
      window.alert(saved.error);
      return;
    }
    if (!saved.pts || saved.pts.length < 2) {
      window.alert(coreMessage('core.RailwayWorkflow.7558b68eb35f'));
      return;
    }

    if (shouldSkipBranch) {
      goTo('info');
    } else {
      // 上/下行需要分支选择
      goTo('branch');
    }
  };

  const onPrevFromBranch = () => {
    goTo('center');
  };

  const onNextFromBranch = () => {
    if (!branchChoice) {
      // 未选中不允许下一步
      return;
    }
    // 一旦离开该页，锁定（不可回到此页）
    setBranchLocked(true);
    goTo('info');
  };

  // --------- Build ID / Values ----------
  const buildBaseLineId = () => {
    const worldId = String(bridgeRef.current.getCurrentWorldId?.() ?? 'zth').trim() || 'zth';
    const worldCode = Number.isFinite(WORLD_ID_TO_CODE[worldId]) ? WORLD_ID_TO_CODE[worldId] : 0;
    const prefix = WORLD_CODE_TO_PREFIX[worldCode] ?? 'Z';

    const bureau = String(info.bureau ?? '').trim();
    const lineNo = String(info.lineNo ?? '').trim();
    const section = String(info.sectionCode ?? '').trim();

    // 例：ZRT1_A
    return [`${prefix}R${bureau}${lineNo}`,section].filter(Boolean).join('_');
  };

  const buildColor = () => sanitizeColorNoHash(info.colorHexNoHash);

  const buildDirectionValue = () => {
    if (dirChoice === '联络线') return 4;
    if (dirChoice === '股道') return 5;
    if (dirChoice === '支线') return 6;
    if (dirChoice === '无方向联络线') return 7;
    if (dirChoice === '其他') return 2;
    // 上/下行：展示线
    return 3;
  };

  const commitRle = (args: {
    coords: WorldPoint[];
    lineId: string;
    lineName: string;
    direction: number;
    startName: string;
    endName: string;
    allowAutoSwapByCanonical: boolean;
  }) => {
    const coords = args.coords ?? [];
    if (coords.length < 2) return { ok: false as const, error: '坐标点不足（至少 2 点）' };

    const startStation = String(args.startName ?? '').trim();
    const endStation = String(args.endName ?? '').trim();
    if (!startStation || !endStation) return { ok: false as const, error: '起始站/终点站未填写' };

    const resolved =
      args.allowAutoSwapByCanonical
        ? resolveStartEndByPointOrder({
            polyline: coords,
            canonicalStart,
            canonicalEnd,
            startName: startStation,
            endName: endStation,
          })
        : { startplf: startStation, endplf: endStation, swapped: false };

    const values: WorkflowCommitArgs['values'] = {
      ID: args.lineId,
      Name: args.lineName,
      bureau: String(info.bureau ?? '').trim(),
      line: String(info.lineNo ?? '').trim(),
      color: buildColor(),
      direction: args.direction,
      startplf: resolved.startplf,
      endplf: resolved.endplf,
    };

    const payload: WorkflowCommitArgs = {
      role: 'railLine', subType: '铁路',
      mode: 'polyline',
      coords,
      values,
      editorId: creatorId.trim(),
    };

    return bridgeRef.current.commitFeature(payload);
  };

  // --------- Info page: Complete actions ----------
  const validateInfoForm = () => {
    const need: Array<[keyof InfoForm, string]> = [
      ['lineName', coreMessage('core.RailwayWorkflow.ade1bc6ca798')],
      ['bureau', coreMessage('core.RailwayWorkflow.cc179fd0eced')],
      ['lineNo', coreMessage('core.RailwayWorkflow.57cd7df0be81')],
      ['colorHexNoHash', coreMessage('core.RailwayWorkflow.d993b73df064')],
      ['startStation', coreMessage('core.RailwayWorkflow.c95c05bc3c5c')],
      ['endStation', coreMessage('core.RailwayWorkflow.6f9ccd47bf72')],
    ];
    for (const [k, label] of need) {
      if (!nonEmpty(info[k])) return { ok: false as const, error: `信息未填写完成：缺少 ${label}` };
    }
    const color = sanitizeColorNoHash(info.colorHexNoHash);
    if (!color) return { ok: false as const, error: '信息未填写完成：标准色号为空' };
    return { ok: true as const };
  };

  const onCompleteInfo = () => {
    // 1) 校验
    const active=document.querySelector<HTMLElement>('[data-workflow-external-page="info"]');if(active&&!reportExternalMissing(active))return;
    const v = validateInfoForm();
    if (!v.ok) {
      window.alert(v.error);
      return;
    }
    if (!creatorId.trim()) {
      window.alert(coreMessage('core.RailwayWorkflow.20a48a5ca400'));
      return;
    }
    if (centerPoints.length < 2) {
      window.alert(coreMessage('core.RailwayWorkflow.6f71efb5b451'));
      return;
    }

    // 2) 构建基础字段
    const baseLineId = buildBaseLineId();
    const baseLineName = String(info.lineName ?? '').trim();
    const baseDirection = buildDirectionValue();

    // 3) 输出基础 RLE（dir=3 或 4/2）
    //    注意：基础线 start/end 以“信息页输入”为准；中心线点序即当前方向，不做额外交换
    const baseCommit = commitRle({
      coords: centerPoints,
      lineId: baseLineId,
      lineName: baseLineName,
      direction: baseDirection,
      startName: info.startStation,
      endName: info.endStation,
      allowAutoSwapByCanonical: false,
    });

    if (!baseCommit.ok) {
      window.alert(coreMessage('core.RailwayWorkflow.1b94d1d0a9e7',{value0:String(baseCommit.error)}));
      return;
    }

    // 联络线/其他/股道/支线/无方向联络线：直接结束工作流回到选择页
    if (dirChoice === '联络线' || dirChoice === '其他' || dirChoice === '股道' || dirChoice === '支线' || dirChoice === '无方向联络线') {
      bridgeRef.current.exitWorkflowToSelector();
      return;
    }

    // 上/下行：根据分支处理
    if (!branchChoice) {
      // 理论上不会发生（因为会经过 branch 页），但做兜底
      window.alert(coreMessage('core.RailwayWorkflow.d3e183cc8cdd'));
      return;
    }

    if (branchChoice === '三线合一') {
      // 立即输出上下行两条（dir=0/1）
      // 规则：若第二步方向选择为下行，则原中心线为下行（dir=0），反转为上行（dir=1）
      //       若第二步方向选择为上行，则相反
      const isDownFirst = dirChoice === '下行';

      const originalCoords = centerPoints;
      const reversedCoords = reversePoints(centerPoints);

      const start = info.startStation;
      const end = info.endStation;

      const downLineId = `${baseLineId}_D`;
      const upLineId = `${baseLineId}_U`;
      const downName = `${baseLineName}-下行`;
      const upName = `${baseLineName}-上行`;

      // 对“反转点序”的那条线：必须交换 start/end（严格遵循点序）
      const downFromOriginal = {
        coords: originalCoords,
        startName: start,
        endName: end,
      };
      const upFromReversed = {
        coords: reversedCoords,
        startName: end,
        endName: start,
      };

      const downFromReversed = {
        coords: reversedCoords,
        startName: end,
        endName: start,
      };
      const upFromOriginal = {
        coords: originalCoords,
        startName: start,
        endName: end,
      };

      if (isDownFirst) {
        const c1 = commitRle({
          coords: downFromOriginal.coords,
          lineId: downLineId,
          lineName: downName,
          direction: 0,
          startName: downFromOriginal.startName,
          endName: downFromOriginal.endName,
          allowAutoSwapByCanonical: false,
        });
        if (!c1.ok) {
          window.alert(coreMessage('core.RailwayWorkflow.afe95b616023',{value0:String(c1.error)}));
          return;
        }

        const c2 = commitRle({
          coords: upFromReversed.coords,
          lineId: upLineId,
          lineName: upName,
          direction: 1,
          startName: upFromReversed.startName,
          endName: upFromReversed.endName,
          allowAutoSwapByCanonical: false,
        });
        if (!c2.ok) {
          window.alert(coreMessage('core.RailwayWorkflow.1885fc02cf9d',{value0:String(c2.error)}));
          return;
        }
      } else {
        const c1 = commitRle({
          coords: upFromOriginal.coords,
          lineId: upLineId,
          lineName: upName,
          direction: 1,
          startName: upFromOriginal.startName,
          endName: upFromOriginal.endName,
          allowAutoSwapByCanonical: false,
        });
        if (!c1.ok) {
          window.alert(coreMessage('core.RailwayWorkflow.1885fc02cf9d',{value0:String(c1.error)}));
          return;
        }

        const c2 = commitRle({
          coords: downFromReversed.coords,
          lineId: downLineId,
          lineName: downName,
          direction: 0,
          startName: downFromReversed.startName,
          endName: downFromReversed.endName,
          allowAutoSwapByCanonical: false,
        });
        if (!c2.ok) {
          window.alert(coreMessage('core.RailwayWorkflow.afe95b616023',{value0:String(c2.error)}));
          return;
        }
      }

      // 结束工作流
      bridgeRef.current.exitWorkflowToSelector();
      return;
    }

    // 上下行单划：进入下行绘制页
    // 清空上下行状态与预览（保留中心线预览）
    setDownPoints([]);
    setUpPoints([]);
    bridgeRef.current.clearWorkflowPreview('railway:down');
    bridgeRef.current.clearWorkflowPreview('railway:up');

    goTo('down');
  };

  // --------- Down/Up actions ----------
  const onNextFromDown = () => {
    const saved = saveDownFromDraft();
    if (!saved.ok) {
      window.alert(saved.error);
      return;
    }
    if (!saved.pts || saved.pts.length < 2) {
      window.alert(coreMessage('core.RailwayWorkflow.a812c4e105df'));
      return;
    }
    goTo('up');
  };

  const onCompleteUp = () => {
    const saved = saveUpFromDraft();
    if (!saved.ok) {
      window.alert(saved.error);
      return;
    }
    if (!saved.pts || saved.pts.length < 2) {
      window.alert(coreMessage('core.RailwayWorkflow.9a8afabb1944'));
      return;
    }
    if (downPoints.length < 2) {
      window.alert(coreMessage('core.RailwayWorkflow.396cb203031d'));
      return;
    }

    // 输出上下行两条：点序原样使用；start/end 根据点序相对中心线方向自动交换
    const active=document.querySelector<HTMLElement>('[data-workflow-external-page="info"]');if(active&&!reportExternalMissing(active))return;
    const v = validateInfoForm();
    if (!v.ok) {
      window.alert(v.error);
      return;
    }

    const baseLineId = buildBaseLineId();
    const baseLineName = String(info.lineName ?? '').trim();

    const downLineId = `${baseLineId}_D`;
    const upLineId = `${baseLineId}_U`;
    const downName = `${baseLineName}-下行`;
    const upName = `${baseLineName}-上行`;

    const downCommit = commitRle({
      coords: downPoints,
      lineId: downLineId,
      lineName: downName,
      direction: 0,
      startName: info.startStation,
      endName: info.endStation,
      allowAutoSwapByCanonical: true, // 按点序决定是否交换 start/end
    });
    if (!downCommit.ok) {
      window.alert(coreMessage('core.RailwayWorkflow.afe95b616023',{value0:String(downCommit.error)}));
      return;
    }

    const upCommit = commitRle({
      coords: saved.pts,
      lineId: upLineId,
      lineName: upName,
      direction: 1,
      startName: info.startStation,
      endName: info.endStation,
      allowAutoSwapByCanonical: true, // 按点序决定是否交换 start/end
    });
    if (!upCommit.ok) {
      window.alert(coreMessage('core.RailwayWorkflow.1885fc02cf9d',{value0:String(upCommit.error)}));
      return;
    }

    // 完成：回到工作流选择
    bridgeRef.current.exitWorkflowToSelector();
  };

  // --------- UI ----------


  if (step === 'creator') {
    return (
      <div className="p-3">
        <TopNav
          title={coreMessage('core.RailwayWorkflow.ca74617e7150')}
          showNext
          nextDisabled={!creatorId.trim()}
          onNext={onNextFromCreator}
        />

        <div className="space-y-3">
          <LabeledInput
            label={coreMessage('core.RailwayWorkflow.4b4b63f3002e')}
            value={creatorId}
            placeholder={coreMessage('core.RailwayWorkflow.fa0533e13255')}
            onChange={setCreatorId}
          />

          <div className="text-xs opacity-80">{coreMessage('core.RailwayWorkflow.0b4a2004e575')}</div>
        </div>
      </div>
    );
  }

  if (step === 'center') {
    const draftCount = bridgeRef.current.getTempPoints()?.length ?? 0;

    return (
      <div className="p-3">
        <TopNav
          title={coreMessage('core.RailwayWorkflow.3ac4ca8778b1')}
          showPrev
          showNext
          onPrev={onPrevFromCenter}
          onNext={onNextFromCenter}
        />

        <div className="space-y-3">
          <div className="text-xs opacity-80">{coreMessage('core.RailwayWorkflow.14aba3be5c1d')}{draftCount}
          </div>

          <label className="block space-y-1">
            <div className="text-xs opacity-80">{coreMessage('core.RailwayWorkflow.4828e4e80ad6')}</div>
            <select
              className="w-full px-3 py-2 rounded bg-white border border-gray-300 text-sm text-gray-900 outline-none focus:border-gray-500"
              value={dirChoice}
              onChange={(e) => setDirChoice(e.target.value as DirChoice)}
            >
              <option value="上行">{coreMessage('core.RailwayWorkflow.9043e17f4fbe')}</option>
              <option value="下行">{coreMessage('core.RailwayWorkflow.1cc22077b864')}</option>
              <option value="联络线">{coreMessage('core.RailwayWorkflow.5764b8cf5e40')}</option>
              <option value="股道">{coreMessage('core.RailwayWorkflow.7efbac9f515c')}</option>
              <option value="支线">{coreMessage('core.RailwayWorkflow.245ef833a5db')}</option>
              <option value="无方向联络线">{coreMessage('core.RailwayWorkflow.cd4f207a8a54')}</option>
              <option value="其他">{coreMessage('core.RailwayWorkflow.d2909f1647e7')}</option>
            </select>
          </label>

          <div className="text-xs opacity-70">{coreMessage('core.RailwayWorkflow.3cb638145032')}</div>

          {centerSavedOnce ? (
  <div className="text-xs text-emerald-600">{coreMessage('core.RailwayWorkflow.f688b50b0eaf')}</div>
) : (
  <div className="text-xs text-gray-500">{coreMessage('core.RailwayWorkflow.df7868111c4c')}</div>
)}

        </div>
      </div>
    );
  }

if (step === 'branch') {
  const canNext = !!branchChoice;

  return (
    <div className="p-3">
      <TopNav
        title={coreMessage('core.RailwayWorkflow.0047e8508ce2')}
        showPrev
        showNext={canNext}
        prevDisabled={false}
        nextDisabled={!canNext}
        onPrev={onPrevFromBranch}
        onNext={onNextFromBranch}
      />

      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AppButton
            type="button"
            className={`p-4 rounded border text-left ${
              branchChoice === '三线合一'
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-gray-300 bg-white hover:bg-gray-50'
            }`}
            onClick={() => {
              if (branchLocked) return;
              setBranchChoice('三线合一');
            }}
          >
            <div className="text-sm font-semibold mb-1 text-gray-900">{coreMessage('core.RailwayWorkflow.193ebb2dc971')}</div>
            <div className="text-xs text-gray-600">{coreMessage('core.RailwayWorkflow.9cd3d751c655')}</div>
          </AppButton>

          <AppButton
            type="button"
            className={`p-4 rounded border text-left ${
              branchChoice === '上下行单划'
                ? 'border-emerald-600 bg-emerald-50'
                : 'border-gray-300 bg-white hover:bg-gray-50'
            }`}
            onClick={() => {
              if (branchLocked) return;
              setBranchChoice('上下行单划');
            }}
          >
            <div className="text-sm font-semibold mb-1 text-gray-900">{coreMessage('core.RailwayWorkflow.deab2f9cbdf8')}</div>
            <div className="text-xs text-gray-600">{coreMessage('core.RailwayWorkflow.d74a36f0c210')}</div>
          </AppButton>
        </div>

        {branchChoice ? (
          <div className="text-xs text-amber-600">{coreMessage('core.RailwayWorkflow.57944453f9c5')}</div>
        ) : null}
      </div>
    </div>
  );
}


  if (step === 'info') {
    return (
      <div className="p-3" data-workflow-external-page="info"><RequiredFieldsHint/>
        <div className="flex items-center justify-between gap-2 mb-3"><AppButton type="button" className="rounded border px-3 py-1" onClick={()=>goTo('down')}>{coreMessage('core.RailwayWorkflow.da336fdc0dbd')}</AppButton>
          <div className="text-sm font-semibold">{coreMessage('core.RailwayWorkflow.19dda8336543')}</div><AppButton type="button" className="rounded border px-3 py-1" onClick={()=>goTo(shouldSkipBranch?'center':'branch')}>{coreMessage('core.RailwayWorkflow.da336fdc0dbd')}</AppButton>
          <AppButton
            className="px-3 py-1.5 rounded border text-sm hover:bg-gray-100"
            onClick={() => {
              // 信息页无“前一步/后一步”，但允许用户直接退出回到工作流选择（不输出）
              const ok = window.confirm(coreMessage('core.RailwayWorkflow.4a9b849c40a6'));
              if (!ok) return;
              bridgeRef.current.exitWorkflowToSelector();
            }}
          >{coreMessage('core.RailwayWorkflow.498e1d59b4d7')}</AppButton>
        </div>

        <div className="space-y-3">
          <LabeledInput
            label={coreMessage('core.RailwayWorkflow.ade1bc6ca798')}
            value={info.lineName}
            onChange={(v) => setInfo((s) => ({ ...s, lineName: v }))}
          />
          <LabeledInput
              label={coreMessage('core.RailwayWorkflow.15d479ee6e4e')}
              value={info.sectionCode}
              onChange={(v) => setInfo((s) => ({ ...s, sectionCode: v }))}
              placeholder={coreMessage('core.RailwayWorkflow.190581317da0')}
            />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledInput
              label={coreMessage('core.RailwayWorkflow.36996bc2a5c1')}
              value={info.bureau}
              onChange={(v) => setInfo((s) => ({ ...s, bureau: v }))}
              placeholder={coreMessage('core.RailwayWorkflow.a5e990a25720')}
            />
            <LabeledInput
              label={coreMessage('core.RailwayWorkflow.c7c4325a47c8')}
              value={info.lineNo}
              onChange={(v) => setInfo((s) => ({ ...s, lineNo: v }))}
              placeholder={coreMessage('core.RailwayWorkflow.f2b493a4085d')}
            />
          </div>

          <LabeledInput
            label={coreMessage('core.RailwayWorkflow.f45eb58fd789')}
            value={info.colorHexNoHash}
            onChange={(v) => setInfo((s) => ({ ...s, colorHexNoHash: v }))}
            placeholder={coreMessage('core.RailwayWorkflow.652c7e9fe068')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledInput
              label={coreMessage('core.RailwayWorkflow.32d30747d034')}
              value={info.startStation}
              onChange={(v) => setInfo((s) => ({ ...s, startStation: v }))}
            />
            <LabeledInput
              label={coreMessage('core.RailwayWorkflow.93e9a940a803')}
              value={info.endStation}
              onChange={(v) => setInfo((s) => ({ ...s, endStation: v }))}
            />
          </div>

          <AppButton
            className="w-full px-4 py-2.5 rounded bg-emerald-600 text-white text-sm hover:bg-emerald-700"
            onClick={onCompleteInfo}
          >{coreMessage('core.RailwayWorkflow.3bac0cd9683c')}</AppButton>

          <div className="text-xs opacity-70">{coreMessage('core.RailwayWorkflow.299d60a330e8')}</div>
        </div>
      </div>
    );
  }

  if (step === 'down') {
    const draftCount = bridgeRef.current.getTempPoints()?.length ?? 0;

    return (
      <div className="p-3">
        <TopNav title={coreMessage('core.RailwayWorkflow.f253416f9e77')} showNext onNext={onNextFromDown} />

        <div className="space-y-3">
          <div className="text-xs opacity-80">{coreMessage('core.RailwayWorkflow.5338766693fd')}{draftCount}
          </div>

          <AppButton
            className="px-3 py-2 rounded border text-sm hover:bg-gray-100"
            onClick={() => {
              if (centerPoints.length < 2) {
                window.alert(coreMessage('core.RailwayWorkflow.b74d50ce8661'));
                return;
              }
              // 导入中心线点序到当前工作区（便于分离绘制）
              bridgeRef.current.setTempPoints(centerPoints);
            }}
          >{coreMessage('core.RailwayWorkflow.04e2565bf763')}</AppButton>

          <div className="text-xs opacity-70">{coreMessage('core.RailwayWorkflow.2ce98a31d01b')}</div>
        </div>
      </div>
    );
  }

  // step === 'up'
  {
    const draftCount = bridgeRef.current.getTempPoints()?.length ?? 0;

    return (
      <div className="p-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="text-sm font-semibold">{coreMessage('core.RailwayWorkflow.ace868051f59')}</div>
          <AppButton
            className="px-3 py-1.5 rounded border text-sm hover:bg-gray-100"
            onClick={() => {
              const ok = window.confirm(coreMessage('core.RailwayWorkflow.7a9e01e88b92'));
              if (!ok) return;
              bridgeRef.current.exitWorkflowToSelector();
            }}
          >{coreMessage('core.RailwayWorkflow.498e1d59b4d7')}</AppButton>
        </div>

        <div className="space-y-3">
          <div className="text-xs opacity-80">{coreMessage('core.RailwayWorkflow.c69d6c911d25')}{draftCount}
          </div>

          <AppButton
            className="px-3 py-2 rounded border text-sm hover:bg-gray-100"
            onClick={() => {
              if (centerPoints.length < 2) {
                window.alert(coreMessage('core.RailwayWorkflow.b74d50ce8661'));
                return;
              }
              // 导入中心线点序到当前工作区（便于分离绘制）
              bridgeRef.current.setTempPoints(centerPoints);
            }}
          >{coreMessage('core.RailwayWorkflow.04e2565bf763')}</AppButton>

          <AppButton
            className="w-full px-4 py-2.5 rounded bg-emerald-600 text-white text-sm hover:bg-emerald-700"
            onClick={onCompleteUp}
          >{coreMessage('core.RailwayWorkflow.d727f7fa45f7')}</AppButton>

          <div className="text-xs opacity-70">{coreMessage('core.RailwayWorkflow.85d9c1f3fa96')}</div>
        </div>
      </div>
    );
  }
}
subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
