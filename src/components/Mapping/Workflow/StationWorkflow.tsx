import {coreMessage} from '../../../i18n/web';
import {reportExternalMissing} from './externalFormFeedback';
import {RequiredFieldsHint} from '@/configStudio/RequiredFieldsHint';
import WorkflowFeatureSearchSelect from './WorkflowFeatureSearchSelect';
import {specializedReferenceSearch} from './specialized/referenceSearch';
import {ExternalWorkflowJournal} from './externalWorkflowJournal';
import {useExternalWorkflowPages} from './useExternalWorkflowPages';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/StationWorkflow.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint } from './WorkflowHost';
import AppButton from '@/components/ui/AppButton';
import {multipartGeometryFromSinglePath, validateMultipartGeometry} from '#cairn/data';
import type {MultipartGeometry} from '#cairn/foundation';

/**
 * StationWorkflow（工作流：车站和站台）
 *
 * 页面结构：
 * 1) 填写者
 * 2) 基础信息（bureau / line / section / stationNo / Name）
 * 3) 车站总建筑（STB polygon，可跳过；确认后可清除后续内容并回退）
 * 4) 车站轮廓（PFB polygon，可从 STB 导入坐标）
 * 5) 下行站台（PLF point + 状态/线路组，可添加多线路）
 * 6) 上行站台（PLF point，可从下行导入坐标）
 * 7) 站台点（STA point，可从站台导入；若 STB 跳过则需手动输入车站建筑 ID）
 */

type Step = 'creator' | 'base' | 'stb' | 'pfb' | 'plfDown' | 'plfUp' | 'sta';

type BaseForm = {
  bureau: string;
  lineNo: string;
  sectionCode: string;
  stationNo: string;
  Name: string;
};

type LineEntry = {
  ID: string;
  stationCode?: string | number;
  stationDistance?: string | number;
  Avaliable: boolean;
  Overtaking: boolean;
  getin: boolean;
  getout: boolean;
  NextOT?: boolean;
};

let WORLD_ID_TO_CODE=applicationWorldCodeMap();

let WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();

function nonEmpty(s: string) {
  return String(s ?? '').trim().length > 0;
}

function resolveWorldPrefix(worldIdRaw: string): string {
  const w = String(worldIdRaw ?? '').trim();
  if (!w) return 'Z';

  // 允许传入 0..5
  const asNum = Number(w);
  if (Number.isFinite(asNum) && WORLD_CODE_TO_PREFIX[asNum as any]) return WORLD_CODE_TO_PREFIX[asNum as any];

  // 允许传入 zth/naraku/... 等
  const code = WORLD_ID_TO_CODE[w];
  if (Number.isFinite(code)) return WORLD_CODE_TO_PREFIX[code];

  // 允许传入已经是 Z/N/H/E/L/Y
  if (/^[ZNHELY]$/i.test(w)) return w.toUpperCase();

  return 'Z';
}

function firstPointOnly(pts: WorldPoint[]) {
  if (!Array.isArray(pts) || pts.length === 0) return [] as WorldPoint[];
  return [pts[0]];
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
          >{coreMessage('core.StationWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}
        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            aria-disabled={!!nextDisabled}
            onClick={event=>{const root=event.currentTarget.closest<HTMLElement>('.p-3');if(root&&!reportExternalMissing(root))return;if(!nextDisabled)onNext?.();}}
            type="button"
          >{coreMessage('core.StationWorkflow.acfc4e74a650')}</AppButton>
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
  disabled?: boolean;
};

/**
 * 注意：必须在组件外定义，避免父组件 re-render 时“组件类型变化”导致 input 被卸载重建，
 * 从而出现“光标闪一下就消失、无法输入”的现象。
 */
function LabeledInput(props: LabeledInputProps) {
  const { label, value, placeholder, onChange, type = 'text', disabled } = props;
  return (
    <label className="block space-y-1">
      <div className="text-xs opacity-80">{label}{!label.includes('可选')?' *':''}</div>
      <input aria-required={!label.includes('可选')}
        type={type}
        className={`w-full border p-1 rounded text-sm ${disabled ? 'bg-gray-100 text-gray-500' : ''}`}
        value={value}
        placeholder={placeholder}
        disabled={!!disabled}
        onChange={(e) => {e.currentTarget.closest('[data-input-invalid]')?.removeAttribute('data-input-invalid');e.currentTarget.removeAttribute('aria-invalid');onChange(e.target.value);}}
        onMouseDownCapture={(e) => e.stopPropagation()}
        onPointerDownCapture={(e) => e.stopPropagation()}
        onTouchStartCapture={(e) => e.stopPropagation()}
      />
    </label>
  );
}

type ToggleProps = {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
};

function Toggle(props: ToggleProps) {
  const { label, value, onChange } = props;
  return (
    <label className="flex items-center justify-between gap-3 px-3 py-2 border border-gray-200 rounded bg-white">
      <span className="text-sm text-gray-900">{label}</span>
      <input
        type="checkbox"
        checked={!!value}
        onChange={(e) => onChange(e.target.checked)}
        onMouseDownCapture={(e) => e.stopPropagation()}
        onPointerDownCapture={(e) => e.stopPropagation()}
        onTouchStartCapture={(e) => e.stopPropagation()}
      />
    </label>
  );
}

export default function StationWorkflow(props: WorkflowComponentProps) {
  const { bridge } = props;

  const [journal]=useState(()=>new ExternalWorkflowJournal());
  const bridgeRef = useRef(bridge);
  useEffect(() => {
    bridgeRef.current = {...bridge,commitFeature:args=>journal.commit(bridge,args)};
  }, [bridge]);

  const [step, setStepState] = useState<Step>('creator');

  // Page 1
  const [creatorId, setCreatorId] = useState<string>(() => (bridgeRef.current.getEditorId?.() ?? '').trim());

  // Page 2
  const [base, setBase] = useState<BaseForm>({
    bureau: '',
    lineNo: '',
    sectionCode: '',
    stationNo: '',
    Name: '',
  });

  // World
  const worldPrefix = useMemo(() => resolveWorldPrefix(bridge.getCurrentWorldId?.() ?? ''), [bridge]);

  // STB page
  const [stbAbbrA, setStbAbbrA] = useState('');
  const [stbFinalized, setStbFinalized] = useState(false);
  const [stbSkipped, setStbSkipped] = useState(false);
  const [stbId, setStbId] = useState('');
  const [stbPolygon, setStbPolygon] = useState<WorldPoint[]>([]);
  const [stbGeometry,setStbGeometry]=useState<MultipartGeometry|null>(null);

  // PFB page
  const [pfbPolygon, setPfbPolygon] = useState<WorldPoint[]>([]);
  const [pfbGeometry,setPfbGeometry]=useState<MultipartGeometry|null>(null);
  const [pfbId, setPfbId] = useState('');

  // PLF down
  const [plfNoDown, setPlfNoDown] = useState('');
  const [plfSituationDown, setPlfSituationDown] = useState(true);
  const [plfConnectDown, setPlfConnectDown] = useState(true);
  const [plfLinesDown, setPlfLinesDown] = useState<LineEntry[]>(() => [
    {
      ID: '',
      Avaliable: true,
      Overtaking: false,
      getin: true,
      getout: true,
    },
  ]);
  const [plfDownId, setPlfDownId] = useState('');
  const [plfDownPoint, setPlfDownPoint] = useState<WorldPoint[]>([]);

  // PLF up
  const [plfNoUp, setPlfNoUp] = useState('');
  const [plfSituationUp, setPlfSituationUp] = useState(true);
  const [plfConnectUp, setPlfConnectUp] = useState(true);
  const [plfLinesUp, setPlfLinesUp] = useState<LineEntry[]>(() => [
    {
      ID: '',
      Avaliable: true,
      Overtaking: false,
      getin: true,
      getout: true,
    },
  ]);
  const [plfUpId, setPlfUpId] = useState('');
  const [plfUpPoint, setPlfUpPoint] = useState<WorldPoint[]>([]);

  // STA
  const [stbIdManual, setStbIdManual] = useState('');

  const pages=useExternalWorkflowPages({step,setStep:setStepState,state:{creatorId,base,stbAbbrA,stbFinalized,stbSkipped,stbId,stbPolygon,stbGeometry,pfbPolygon,pfbGeometry,pfbId,plfNoDown,plfSituationDown,plfConnectDown,plfLinesDown,plfDownId,plfDownPoint,plfNoUp,plfSituationUp,plfConnectUp,plfLinesUp,plfUpId,plfUpPoint,stbIdManual},order:['creator','base','stb','pfb','plfDown','plfUp','sta'] as const,fields:{creator:['creatorId'],base:['base'],stb:['stbAbbrA','stbFinalized','stbSkipped','stbId','stbPolygon','stbGeometry'],pfb:['pfbPolygon','pfbGeometry','pfbId'],plfDown:['plfNoDown','plfSituationDown','plfConnectDown','plfLinesDown','plfDownId','plfDownPoint'],plfUp:['plfNoUp','plfSituationUp','plfConnectUp','plfLinesUp','plfUpId','plfUpPoint'],sta:['stbIdManual']},bridge:bridgeRef,journal,restore:(saved,target,draft)=>{setCreatorId(saved.creatorId);setBase(saved.base);setStbAbbrA(saved.stbAbbrA);setStbFinalized(saved.stbFinalized);setStbSkipped(saved.stbSkipped);setStbId(saved.stbId);setStbPolygon(saved.stbPolygon);setStbGeometry(saved.stbGeometry);setPfbPolygon(saved.pfbPolygon);setPfbGeometry(saved.pfbGeometry);setPfbId(saved.pfbId);setPlfNoDown(saved.plfNoDown);setPlfSituationDown(saved.plfSituationDown);setPlfConnectDown(saved.plfConnectDown);setPlfLinesDown(saved.plfLinesDown);setPlfDownId(saved.plfDownId);setPlfDownPoint(saved.plfDownPoint);setPlfNoUp(saved.plfNoUp);setPlfSituationUp(saved.plfSituationUp);setPlfConnectUp(saved.plfConnectUp);setPlfLinesUp(saved.plfLinesUp);setPlfUpId(saved.plfUpId);setPlfUpPoint(saved.plfUpPoint);setStbIdManual(saved.stbIdManual);if(draft){if(target==='stb'){setStbPolygon(draft.coordinates);setStbGeometry(draft.geometry);}if(target==='pfb'){setPfbPolygon(draft.coordinates);setPfbGeometry(draft.geometry);}if(target==='plfDown')setPlfDownPoint(draft.coordinates);if(target==='plfUp')setPlfUpPoint(draft.coordinates);}}});
  const setStep=(next:Step)=>{void pages.go(next);};

  // 线路 ID：用于 PFB ID、PLF lines[0].ID
  const lineIdRef = useMemo(() => {
    const bureau = String(base.bureau ?? '').trim();
    const lineNo = String(base.lineNo ?? '').trim();
    const section = String(base.sectionCode ?? '').trim();
    // 区段代码在本工作流中为必填；在其为空时不生成引用ID，避免自动回填写入“缺区段”的临时值。
    // 典型现象：用户先填 stationNo 再填 sectionCode 时，早期 effect 会把默认线路ID锁定为无区段版本，
    // 从而首次进入上下行站台页面出现类似 "ZRT131_D" 的格式。
    if (!bureau || !lineNo) return '';
    // 与铁路工作流保持一致的“线路ID引用”生成方式（不包含测绘次数）
    return [`${worldPrefix}R${bureau}${lineNo}`,section].filter(Boolean).join('_');
  }, [base.bureau, base.lineNo, base.sectionCode, worldPrefix]);

  const lineIdDownRef = useMemo(() => (lineIdRef ? `${lineIdRef}_D` : ''), [lineIdRef]);
  const lineIdUpRef = useMemo(() => (lineIdRef ? `${lineIdRef}_U` : ''), [lineIdRef]);

  const stationId = useMemo(() => {
    const bureau = String(base.bureau ?? '').trim();
    const lineNo = String(base.lineNo ?? '').trim();
    const stationNo = String(base.stationNo ?? '').trim();
    if (!bureau || !lineNo || !stationNo) return '';
    return `${worldPrefix}R${bureau}${lineNo}STA_${stationNo}`;
  }, [base.bureau, base.lineNo, base.stationNo, worldPrefix]);

  const autoLineIds=useRef({down:'',up:'',station:''});
  // Update generated defaults after a confirmed rewind, preserving user-selected values.
  useEffect(() => {
    if (!lineIdDownRef && !lineIdUpRef) return;
    const previousAuto=autoLineIds.current;
    setPlfLinesDown((prev) => {
      if (!prev?.length) return prev;
      const next = [...prev];
      if ((!String(next[0]?.ID ?? '').trim() || next[0]?.ID===previousAuto.down) && lineIdDownRef) next[0] = { ...next[0], ID: lineIdDownRef };
      // stationCode 默认 = stationNo
      const sc = String(base.stationNo ?? '').trim();
      if (sc && (next[0].stationCode === undefined || next[0].stationCode === '' || String(next[0].stationCode)===previousAuto.station)) next[0] = { ...next[0], stationCode: sc };
      return next;
    });
    setPlfLinesUp((prev) => {
      if (!prev?.length) return prev;
      const next = [...prev];
      if ((!String(next[0]?.ID ?? '').trim() || next[0]?.ID===previousAuto.up) && lineIdUpRef) next[0] = { ...next[0], ID: lineIdUpRef };
      const sc = String(base.stationNo ?? '').trim();
      if (sc && (next[0].stationCode === undefined || next[0].stationCode === '' || String(next[0].stationCode)===previousAuto.station)) next[0] = { ...next[0], stationCode: sc };
      return next;
    });
    autoLineIds.current={down:lineIdDownRef,up:lineIdUpRef,station:String(base.stationNo??'').trim()};
  }, [lineIdDownRef, lineIdUpRef, base.stationNo]);

  // step -> draw mode
  useEffect(() => {
    const b = bridgeRef.current;
    if (!b) return;

    if (step === 'creator' || step === 'base') {
      b.setDrawMode('none');
      b.setCaptureRole?.(undefined);
      b.clearTempPoints();
      return;
    }

    if (step === 'stb') {
      b.setDrawMode('polygon');
      b.setCaptureRole?.('STB');
      if(stbGeometry&&b.setDrawingGeometry)b.setDrawingGeometry(stbGeometry);else b.setTempPoints(stbPolygon);
      return;
    }

    if (step === 'pfb') {
      b.setDrawMode('polygon');
      b.setCaptureRole?.('PFB');
      if(pfbGeometry&&b.setDrawingGeometry)b.setDrawingGeometry(pfbGeometry);else b.setTempPoints(pfbPolygon);
      return;
    }

    if (step === 'plfDown') {
      b.setDrawMode('point');
      b.setCaptureRole?.('PLF');
      b.setTempPoints(plfDownPoint);
      return;
    }

    if (step === 'plfUp') {
      b.setDrawMode('point');
      b.setCaptureRole?.('PLF');
      b.setTempPoints(plfUpPoint);
      return;
    }

    if (step === 'sta') {
      b.setDrawMode('point');
      b.setCaptureRole?.('STA');
      b.clearTempPoints();
    }
  }, [step, stbPolygon, pfbPolygon, stbGeometry,pfbGeometry,plfDownPoint, plfUpPoint]);

  // ---------- handlers ----------
  const goCreatorNext = () => {
    const id = String(creatorId ?? '').trim();
    if (!id) return;
    const b = bridgeRef.current;
    b.setEditorId(id);
    setCreatorId(id);
    setStep('base');
  };

  const goBasePrev = () => setStep('creator');
  const goBaseNext = () => {
    const bureau = String(base.bureau ?? '').trim();
    const lineNo = String(base.lineNo ?? '').trim();
    const stationNo = String(base.stationNo ?? '').trim();
    const Name = String(base.Name ?? '').trim();
    if (!bureau || !lineNo || !stationNo || !Name) return;

    // Backtracking restores the target page and removes its later owned outputs.
    setStep('stb');
  };

  const goPrevFromStb = () => setStep('base');

  const finalizeStbSkip = () => {
    if (stbFinalized) return;
    const b = bridgeRef.current;
    const pts = b.getTempPoints() ?? [];
    if (pts.length > 0) return;
    setStbFinalized(true);
    setStbSkipped(true);
    setStbId('');
    setStbPolygon([]);
    setStbGeometry(null);
    b.clearTempPoints();
    setStep('pfb');
  };

  const finalizeStbNext = () => {
    if (stbFinalized) return;
    const b = bridgeRef.current;
    const pts = b.getTempPoints() ?? [];
    const geometry=b.getDrawingGeometry?.()??multipartGeometryFromSinglePath('Polygon',pts);
    const error=validateMultipartGeometry(geometry);
    if(error||geometry.parts.length!==1){alert(error??'车站建筑只允许一个面部件。');return;}

    const abbr = String(stbAbbrA ?? '').trim();
    if (!abbr) {
      alert(coreMessage('core.StationWorkflow.61c52eb9528a'));
      return;
    }

    const bureau = String(base.bureau ?? '').trim();
    const buildingId = `${worldPrefix}R${bureau}STB_${abbr}`;
    const buildingName = String(base.Name ?? '').trim();

    const res = b.commitFeature({
      role: 'stationBuilding', subType: '车站建筑',
      mode: 'polygon',
      coords: pts,
      geometry,
      values: {
        ID: buildingId,
        Name: buildingName,
      },
      groupInfo: {},
      editorId: String(creatorId ?? '').trim(),
    });

    if (!res.ok) {
      alert(res.error);
      return;
    }

    setStbFinalized(true);
    setStbSkipped(false);
    setStbId(buildingId);
    setStbPolygon(pts);
    setStbGeometry(structuredClone(geometry));
    b.clearTempPoints();
    setStep('pfb');
  };

  const goPrevFromPfb=()=>setStep('stb');
  const finalizePfbNext = () => {
    const b = bridgeRef.current;
    const pts = b.getTempPoints() ?? [];
    const geometry=b.getDrawingGeometry?.()??multipartGeometryFromSinglePath('Polygon',pts);
    const error=validateMultipartGeometry(geometry);
    if(error){alert(error);return;}

    if (!nonEmpty(base.bureau) || !nonEmpty(base.lineNo) || !nonEmpty(base.stationNo) || !nonEmpty(base.Name)) {
      alert(coreMessage('core.StationWorkflow.f5f1a96cd25d'));
      return;
    }
    if (!lineIdRef) {
      alert(coreMessage('core.StationWorkflow.e659414c2bcf'));
      return;
    }

    const id = `${worldPrefix}R${String(base.bureau).trim()}${String(base.lineNo).trim()}PFB_${String(base.stationNo).trim()}`;
    const name = String(base.Name ?? '').trim();

    const res = b.commitFeature({
      role: 'platformFootprint', subType: '站台轮廓',
      mode: 'polygon',
      coords: pts,
      geometry,
      values: {
        ID: id,
        Name: name,
        LineID: lineIdRef,
      },
      groupInfo: {},
      editorId: String(creatorId ?? '').trim(),
    });

    if (!res.ok) {
      alert(res.error);
      return;
    }

    setPfbId(id);
    setPfbPolygon(pts);
    setPfbGeometry(structuredClone(geometry));
    b.clearTempPoints();
    setStep('plfDown');
  };

  const normalizeLines = (lines: LineEntry[]) => {
    const out: LineEntry[] = [];
    for (const it of lines ?? []) {
      const ID = String(it?.ID ?? '').trim();
      if (!ID) return { ok: false as const, error: '线路条目中存在空的线路ID(ID)。' };
      const distance=it.stationDistance;const hasDistance=distance!==undefined&&distance!==null&&String(distance).trim()!=='';
      if(hasDistance&&!Number.isFinite(Number(distance)))return {ok:false as const,error:'线路距离 stationDistance 必须为有限数值。'};
      out.push({
        ID,
        ...(it.stationCode!==undefined&&String(it.stationCode).trim()?{stationCode:it.stationCode}:{}),
        ...(hasDistance?{stationDistance:Number(distance)}:{}),
        Avaliable: !!it.Avaliable,
        Overtaking: !!it.Overtaking,
        getin: !!it.getin,
        getout: !!it.getout,
        ...(Object.prototype.hasOwnProperty.call(it,'NextOT')?{NextOT:it.NextOT}:{}),
      });
    }
    return { ok: true as const, lines: out };
  };

  const finalizePlfDownNext = () => {
    const b = bridgeRef.current;
    const pts = firstPointOnly(b.getTempPoints() ?? []);
    if (pts.length < 1) return;
    const no = String(plfNoDown ?? '').trim();
    if (!no) return;

    const chk = normalizeLines(plfLinesDown);
    if (!chk.ok) {
      alert(chk.error);
      return;
    }

    const id = `${worldPrefix}R${String(base.bureau).trim()}${String(base.lineNo).trim()}PLF_${String(base.stationNo).trim()}_D`;
    const name = `${String(base.Name).trim()}-${no}站台`;

    const res = b.commitFeature({
      role: 'platform', subType: '站台',
      mode: 'point',
      coords: pts,
      values: {
        ID: id,
        Name: name,
        Situation: !!plfSituationDown,
        Connect: !!plfConnectDown,
      },
      groupInfo: {
        lines: chk.lines,
      },
      editorId: String(creatorId ?? '').trim(),
    });

    if (!res.ok) {
      alert(res.error);
      return;
    }

    setPlfDownId(id);
    setPlfDownPoint(pts);
    b.clearTempPoints();
    // 默认把下行站台号复制到上行站台
    if (!nonEmpty(plfNoUp)) setPlfNoUp(no);
    setStep('plfUp');
  };

  const finalizePlfUpNext = () => {
    const b = bridgeRef.current;
    const pts = firstPointOnly(b.getTempPoints() ?? []);
    if (pts.length < 1) return;
    const no = String(plfNoUp ?? '').trim();
    if (!no) return;

    const chk = normalizeLines(plfLinesUp);
    if (!chk.ok) {
      alert(chk.error);
      return;
    }

    const id = `${worldPrefix}R${String(base.bureau).trim()}${String(base.lineNo).trim()}PLF_${String(base.stationNo).trim()}_U`;
    const name = `${String(base.Name).trim()}-${no}站台`;

    const res = b.commitFeature({
      role: 'platform', subType: '站台',
      mode: 'point',
      coords: pts,
      values: {
        ID: id,
        Name: name,
        Situation: !!plfSituationUp,
        Connect: !!plfConnectUp,
      },
      groupInfo: {
        lines: chk.lines,
      },
      editorId: String(creatorId ?? '').trim(),
    });

    if (!res.ok) {
      alert(res.error);
      return;
    }

    setPlfUpId(id);
    setPlfUpPoint(pts);
    b.clearTempPoints();
    setStep('sta');
  };

  const finalizeStaNext = () => {
    const b = bridgeRef.current;
    const pts = firstPointOnly(b.getTempPoints() ?? []);
    if (pts.length < 1) return;

    if (!stationId) {
      alert(coreMessage('core.StationWorkflow.19c4a1af5ca9'));
      return;
    }
    if (!plfDownId || !plfUpId) {
      alert(coreMessage('core.StationWorkflow.2ee2bd83b5cb'));
      return;
    }

    const building = stbSkipped ? String(stbIdManual ?? '').trim() : String(stbId ?? '').trim();
    if (!building) {
      alert(coreMessage('core.StationWorkflow.c1221a8d2582'));
      return;
    }

    const res = b.commitFeature({
      role: 'stationArea', subType: '车站',
      mode: 'point',
      coords: pts,
      values: {
        ID: stationId,
        Name: String(base.Name ?? '').trim(),
        STBuilding: building,
      },
      groupInfo: {
        platforms: [{ ID: plfDownId }, { ID: plfUpId }],
      },
      editorId: String(creatorId ?? '').trim(),
    });

    if (!res.ok) {
      alert(res.error);
      return;
    }

    // 完成后回到快捷模式工作流选择页
    b.exitWorkflowToSelector();
  };

  // --------- render ---------

  if (step === 'creator') {
    const canNext = nonEmpty(creatorId);
    return (
      <div className="p-3">
        <TopNav title={coreMessage('core.StationWorkflow.7540c7b5f2d1')} showNext nextDisabled={!canNext} onNext={goCreatorNext} />

        <div className="space-y-3">
          <LabeledInput
            label={coreMessage('core.StationWorkflow.4b4b63f3002e')}
            value={creatorId}
            placeholder={coreMessage('core.StationWorkflow.fa0533e13255')}
            onChange={setCreatorId}
          />

          <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.a8c5a6249a6d')}</div>
        </div>
      </div>
    );
  }

  if (step === 'base') {
    const canNext =
      nonEmpty(base.bureau) &&
      nonEmpty(base.lineNo) &&
      nonEmpty(base.stationNo) &&
      nonEmpty(base.Name);

    return (
      <div className="p-3">
        <TopNav
          title={coreMessage('core.StationWorkflow.1f2409fd0c0a')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canNext}
          onPrev={goBasePrev}
          onNext={goBaseNext}
        />

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledInput label={coreMessage('core.StationWorkflow.c6a656389746')} value={base.bureau} onChange={(v) => setBase((p) => ({ ...p, bureau: v }))} />
            <LabeledInput label={coreMessage('core.StationWorkflow.6618c6f5651f')} value={base.lineNo} onChange={(v) => setBase((p) => ({ ...p, lineNo: v }))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledInput
              label={coreMessage('core.StationWorkflow.15d479ee6e4e')}
              value={base.sectionCode}
              onChange={(v) => setBase((p) => ({ ...p, sectionCode: v }))}
              placeholder={coreMessage('core.StationWorkflow.190581317da0')}
            />
            <LabeledInput
              label={coreMessage('core.StationWorkflow.972b1bb14d7f')}
              value={base.stationNo}
              onChange={(v) => setBase((p) => ({ ...p, stationNo: v }))}
              placeholder={coreMessage('core.StationWorkflow.a384bad80a06')}
            />
          </div>

          <LabeledInput
            label={coreMessage('core.StationWorkflow.25e1b1046552')}
            value={base.Name}
            onChange={(v) => setBase((p) => ({ ...p, Name: v }))}
            placeholder={coreMessage('core.StationWorkflow.4b68e7ae035c')}
          />

          <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.6ed14f45c001')}{worldPrefix}</div>
        </div>
      </div>
    );
  }

  if (step === 'stb') {
    const pts = bridge.getTempPoints?.() ?? [];
    const canNext = pts.length >= 3;
    const canSkip = pts.length === 0;
    const lockedHint = (
      <div className="text-xs text-amber-600">{coreMessage('core.StationWorkflow.f6f6e209cd2c')}</div>
    );

    return (
      <div className="p-3">
        <TopNav
          title={coreMessage('core.StationWorkflow.530de435aeb4')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canNext}
          onPrev={goPrevFromStb}
          onNext={finalizeStbNext}
        />

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LabeledInput
              label={coreMessage('core.StationWorkflow.48dd85673316')}
              value={stbAbbrA}
              onChange={setStbAbbrA}
              placeholder={coreMessage('core.StationWorkflow.41f38084a6bb')}
            />
          </div>

          <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.5cce0fd8e969')}</div>
          {lockedHint}

          <div className="flex gap-2">
            <AppButton
              className={`px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
                !canSkip || stbFinalized ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
              }`}
              type="button"
              disabled={!canSkip || stbFinalized}
              onClick={finalizeStbSkip}
            >{coreMessage('core.StationWorkflow.fc50a99caae0')}</AppButton>
            <div className="text-xs opacity-70 self-center">{coreMessage('core.StationWorkflow.29d94497a1a5')}</div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'pfb') {
    const pts = bridge.getTempPoints?.() ?? [];
    const canNext = pts.length >= 3;

    return (
      <div className="p-3">
        <TopNav
          title={coreMessage('core.StationWorkflow.216a0a5e5283')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canNext}
          onPrev={goPrevFromPfb}
          onNext={finalizePfbNext}
        />

        <div className="space-y-3">
          <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.c2ba9db078c0')}</div>

          {!stbSkipped && stbPolygon.length >= 3 ? (
            <AppButton
              className="px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 hover:bg-gray-100"
              type="button"
              onClick={() => {if(stbGeometry&&bridgeRef.current.setDrawingGeometry)bridgeRef.current.setDrawingGeometry(stbGeometry);else bridgeRef.current.setTempPoints(stbPolygon);}}
            >{coreMessage('core.StationWorkflow.244f88315bb9')}</AppButton>
          ) : null}

          <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.bbf5220793bc')}{pfbId || '(自动生成)'}。</div>
        </div>
      </div>
    );
  }

  if (step === 'plfDown') {
    const pts = bridge.getTempPoints?.() ?? [];
    const canNext = pts.length >= 1 && nonEmpty(plfNoDown);

    return (
      <div className="p-3">
        <TopNav title={coreMessage('core.StationWorkflow.6492bccc094f')} showPrev onPrev={()=>setStep('pfb')} showNext nextDisabled={!canNext} onNext={finalizePlfDownNext} />

        <div className="space-y-3">
          <LabeledInput label={coreMessage('core.StationWorkflow.72bfa9d19029')} value={plfNoDown} onChange={setPlfNoDown} placeholder={coreMessage('core.StationWorkflow.f2b493a4085d')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Toggle label={coreMessage('core.StationWorkflow.fbc425aef3a1')} value={plfSituationDown} onChange={setPlfSituationDown} />
            <Toggle label={coreMessage('core.StationWorkflow.cd311bc1fed8')} value={plfConnectDown} onChange={setPlfConnectDown} />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold">{coreMessage('core.StationWorkflow.c5e2c630a82d')}</div>

            {plfLinesDown.map((ln, idx) => (
              <div key={idx} className="border border-gray-200 rounded p-2 bg-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">{coreMessage('core.StationWorkflow.22ffff705efd')}{idx + 1}</div>
                  {idx > 0 ? (
                    <AppButton
                      className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                      type="button"
                      onClick={() => setPlfLinesDown((p) => p.filter((_, i) => i !== idx))}
                    >{coreMessage('core.StationWorkflow.2f9daa828907')}</AppButton>
                  ) : null}
                </div>

                <WorkflowFeatureSearchSelect required bridge={bridgeRef.current} config={specializedReferenceSearch(bridgeRef.current,'line')}
                  label={coreMessage('core.StationWorkflow.1885374caba9')}
                  value={ln.ID}
                  onChange={(v) =>
                    setPlfLinesDown((p) => {
                      const next = [...p];
                      next[idx] = { ...next[idx], ID: v };
                      return next;
                    })
                  }
                  placeholder={lineIdRef || '例如：ZRT1_A_01'}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <LabeledInput
                    label={coreMessage('core.StationWorkflow.1a84c5cf6d2c')}
                    value={String(ln.stationCode ?? '')}
                    onChange={(v) =>
                      setPlfLinesDown((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], stationCode: v };
                        return next;
                      })
                    }
                    placeholder={String(base.stationNo ?? '')}
                  />
                  <LabeledInput
                    label={coreMessage('core.StationWorkflow.d4af33e75107')}
                    type="number"
                    value={String(ln.stationDistance ?? '')}
                    onChange={(v) =>
                      setPlfLinesDown((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], stationDistance: v };
                        return next;
                      })
                    }
                    placeholder={coreMessage('core.StationWorkflow.293b74110f45')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Toggle
                    label={coreMessage('core.StationWorkflow.14664443dc53')}
                    value={ln.Avaliable}
                    onChange={(v) =>
                      setPlfLinesDown((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], Avaliable: v };
                        return next;
                      })
                    }
                  />
                  <Toggle
                    label={coreMessage('core.StationWorkflow.d2d0cad6ecd6')}
                    value={ln.Overtaking}
                    onChange={(v) =>
                      setPlfLinesDown((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], Overtaking: v };
                        return next;
                      })
                    }
                  />
                  <Toggle
                    label={coreMessage('core.StationWorkflow.677aa89eb85a')}
                    value={ln.getin}
                    onChange={(v) =>
                      setPlfLinesDown((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], getin: v };
                        return next;
                      })
                    }
                  />
                  <Toggle
                    label={coreMessage('core.StationWorkflow.fd9f17e7a00a')}
                    value={ln.getout}
                    onChange={(v) =>
                      setPlfLinesDown((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], getout: v };
                        return next;
                      })
                    }
                  />

                </div>
              </div>
            ))}

            <AppButton
              className="px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 hover:bg-gray-100"
              type="button"
              onClick={() =>
                setPlfLinesDown((p) => [
                  ...p,
                  {
                    ID: '',
                    Avaliable: true,
                    Overtaking: false,
                    getin: true,
                    getout: true,
                                },
                ])
              }
            >{coreMessage('core.StationWorkflow.c08bba25b96c')}</AppButton>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'plfUp') {
    const pts = bridge.getTempPoints?.() ?? [];
    const canNext = pts.length >= 1 && nonEmpty(plfNoUp);

    return (
      <div className="p-3">
        <TopNav title={coreMessage('core.StationWorkflow.73571a33559e')} showPrev onPrev={()=>setStep('plfDown')} showNext nextDisabled={!canNext} onNext={finalizePlfUpNext} />

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.ef152fafb2cf')}</div>
            <AppButton
              className={`px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
                plfDownPoint.length ? 'hover:bg-gray-100' : 'opacity-50 cursor-not-allowed'
              }`}
              type="button"
              disabled={!plfDownPoint.length}
              onClick={() => bridgeRef.current.setTempPoints(plfDownPoint)}
            >{coreMessage('core.StationWorkflow.5280525411b1')}</AppButton>
          </div>

          <LabeledInput label={coreMessage('core.StationWorkflow.72bfa9d19029')} value={plfNoUp} onChange={setPlfNoUp} placeholder={coreMessage('core.StationWorkflow.f2b493a4085d')} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Toggle label={coreMessage('core.StationWorkflow.fbc425aef3a1')} value={plfSituationUp} onChange={setPlfSituationUp} />
            <Toggle label={coreMessage('core.StationWorkflow.cd311bc1fed8')} value={plfConnectUp} onChange={setPlfConnectUp} />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold">{coreMessage('core.StationWorkflow.c5e2c630a82d')}</div>
            {plfLinesUp.map((ln, idx) => (
              <div key={idx} className="border border-gray-200 rounded p-2 bg-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">{coreMessage('core.StationWorkflow.22ffff705efd')}{idx + 1}</div>
                  {idx > 0 ? (
                    <AppButton
                      className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                      type="button"
                      onClick={() => setPlfLinesUp((p) => p.filter((_, i) => i !== idx))}
                    >{coreMessage('core.StationWorkflow.2f9daa828907')}</AppButton>
                  ) : null}
                </div>

                <WorkflowFeatureSearchSelect required bridge={bridgeRef.current} config={specializedReferenceSearch(bridgeRef.current,'line')}
                  label={coreMessage('core.StationWorkflow.1885374caba9')}
                  value={ln.ID}
                  onChange={(v) =>
                    setPlfLinesUp((p) => {
                      const next = [...p];
                      next[idx] = { ...next[idx], ID: v };
                      return next;
                    })
                  }
                  placeholder={lineIdRef || '例如：ZRT1_A_01'}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <LabeledInput
                    label={coreMessage('core.StationWorkflow.1a84c5cf6d2c')}
                    value={String(ln.stationCode ?? '')}
                    onChange={(v) =>
                      setPlfLinesUp((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], stationCode: v };
                        return next;
                      })
                    }
                    placeholder={String(base.stationNo ?? '')}
                  />
                  <LabeledInput
                    label={coreMessage('core.StationWorkflow.d4af33e75107')}
                    type="number"
                    value={String(ln.stationDistance ?? '')}
                    onChange={(v) =>
                      setPlfLinesUp((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], stationDistance: v };
                        return next;
                      })
                    }
                    placeholder={coreMessage('core.StationWorkflow.293b74110f45')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Toggle
                    label={coreMessage('core.StationWorkflow.14664443dc53')}
                    value={ln.Avaliable}
                    onChange={(v) =>
                      setPlfLinesUp((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], Avaliable: v };
                        return next;
                      })
                    }
                  />
                  <Toggle
                    label={coreMessage('core.StationWorkflow.d2d0cad6ecd6')}
                    value={ln.Overtaking}
                    onChange={(v) =>
                      setPlfLinesUp((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], Overtaking: v };
                        return next;
                      })
                    }
                  />
                  <Toggle
                    label={coreMessage('core.StationWorkflow.677aa89eb85a')}
                    value={ln.getin}
                    onChange={(v) =>
                      setPlfLinesUp((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], getin: v };
                        return next;
                      })
                    }
                  />
                  <Toggle
                    label={coreMessage('core.StationWorkflow.fd9f17e7a00a')}
                    value={ln.getout}
                    onChange={(v) =>
                      setPlfLinesUp((p) => {
                        const next = [...p];
                        next[idx] = { ...next[idx], getout: v };
                        return next;
                      })
                    }
                  />

                </div>
              </div>
            ))}

            <AppButton
              className="px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 hover:bg-gray-100"
              type="button"
              onClick={() =>
                setPlfLinesUp((p) => [
                  ...p,
                  {
                    ID: '',
                    Avaliable: true,
                    Overtaking: false,
                    getin: true,
                    getout: true,
                                },
                ])
              }
            >{coreMessage('core.StationWorkflow.c08bba25b96c')}</AppButton>
          </div>
        </div>
      </div>
    );
  }

  // step === 'sta'
  {
    const pts = bridge.getTempPoints?.() ?? [];
    const buildingOk = stbSkipped ? nonEmpty(stbIdManual) : nonEmpty(stbId);
    const canNext = pts.length >= 1 && buildingOk && nonEmpty(plfDownId) && nonEmpty(plfUpId);

    return (
      <div className="p-3">
        <TopNav title={coreMessage('core.StationWorkflow.42f4af12e473')} showPrev onPrev={()=>setStep('plfUp')} showNext nextDisabled={!canNext} onNext={finalizeStaNext} />

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <AppButton
              className={`px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
                plfDownPoint.length ? 'hover:bg-gray-100' : 'opacity-50 cursor-not-allowed'
              }`}
              type="button"
              disabled={!plfDownPoint.length}
              onClick={() => bridgeRef.current.setTempPoints(plfDownPoint)}
            >{coreMessage('core.StationWorkflow.5280525411b1')}</AppButton>
            <AppButton
              className={`px-3 py-2 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
                plfUpPoint.length ? 'hover:bg-gray-100' : 'opacity-50 cursor-not-allowed'
              }`}
              type="button"
              disabled={!plfUpPoint.length}
              onClick={() => bridgeRef.current.setTempPoints(plfUpPoint)}
            >{coreMessage('core.StationWorkflow.c9c6e1f87809')}</AppButton>
          </div>

          {stbSkipped ? (
            <WorkflowFeatureSearchSelect label={coreMessage('core.StationWorkflow.69fd332fd3d5')} required bridge={bridgeRef.current} config={specializedReferenceSearch(bridgeRef.current,'stationBuilding')} value={stbIdManual} onChange={setStbIdManual} placeholder={coreMessage('core.StationWorkflow.6a83f219b7ff')}/>
          ) : (
            <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.e440605dd189')}{stbId || '(未生成)'}{coreMessage('core.StationWorkflow.113fda8806ed')}</div>
          )}

          <div className="text-xs opacity-70">{coreMessage('core.StationWorkflow.98c5414f30db')}{stationId || '(自动生成)'}{coreMessage('core.StationWorkflow.a07d56845710')}{plfDownId || '(D未生成)'} / {plfUpId || '(U未生成)'}
          </div>
        </div>
      </div>
    );
  }
}
subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
