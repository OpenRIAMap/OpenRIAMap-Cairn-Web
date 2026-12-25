import {coreMessage} from '../../../i18n/web';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/RoadWorkflow.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint } from './WorkflowHost';
import * as wfRegistry from './workflowRegistryLabels';
import AppButton from '@/components/ui/AppButton';
import {
  EXT_VALUE_TYPE_TEXT,
  type ExtValueType,
  EXT_VALUE_TYPE_OPTIONS,
  listCatalogClassOptions,
} from '@/legacy/formats/featureFormats';
import WorkflowFeatureSearchSelect, { type SearchSelectConfig } from './WorkflowFeatureSearchSelect';
import { ROAD_TRAVEL_PROFILES } from '@/components/Navigation/Navigation_Road';

const WF_KEY = 'rod_road';

// Mapping is intentionally independent from login and cloud workflows.  These
// values live only in the current JavaScript process and are cleared when this
// workflow closes; they must never become a localStorage profile.
let roadSessionPreference: { catAbbr: string; modeCodes: string[] } = { catAbbr: '', modeCodes: [] };

/**
 * RoadWorkflow（工作流：道路）
 *
 * 页面结构（与 NaturalLandSurfaceWorkflow 同一风格）：
 * 1) 填写者信息（CreateBy）
 * 2) 信息填写（类型下拉 + 道路层级/是否单向/限速 + 名称/简称/命名者/wiki + extensions）
 * 3) 绘制道路（polyline）：完成后写入固定图层，并退出回到快捷测绘主页面
 */

type Step = 'creator' | 'info' | 'draw';

type InfoForm = {
  // 目录类型（ROD）
  kind: string;
  skind: string;
  skind2: string;

  name: string;
  // 仅用于组装 ID 的“所属分类代号”（不落盘）
  catAbbr: string;
  abbr: string;
  nomenclator: string;
  wiki?: string;

  // tags (可选)
  land?: string; // tags.Land
  uadm?: string; // tags.UAdm
  uadmg?: string; // tags.UAdmG

  // Road specific
  level: number; // [-10,10]
  oneway: boolean;
  enter: boolean;
  exit: boolean;
  selfJunction: boolean;
  speed: string; // optional float input

  // 显式连接/黑名单（可选）
  connectL: Array<{ mode: 'endpoint' | 'middle'; tgt: string }>;
  blacklist: string[];

  // 允许的出行方式（Mode，可选；仅用于导航筛选，不影响速度）
  modeCodes: string[];
};

type ExtensionItem = {
  extGroup: string;
  extKey: string;
  extType: ExtValueType;
  extValue: string;
};

// 与其他工作流一致的 World 前缀映射
let WORLD_ID_TO_CODE=applicationWorldCodeMap();

let WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();

function resolveWorldPrefix(worldIdRaw: string): string {
  const w = String(worldIdRaw ?? '').trim();
  if (!w) return 'Z';

  const asNum = Number(w);
  if (Number.isFinite(asNum) && WORLD_CODE_TO_PREFIX[asNum as any]) return WORLD_CODE_TO_PREFIX[asNum as any];

  const code = WORLD_ID_TO_CODE[w];
  if (Number.isFinite(code)) return WORLD_CODE_TO_PREFIX[code];

  if (/^[ZNHELY]$/i.test(w)) return w.toUpperCase();

  return 'Z';
}

function nonEmpty(s: string) {
  return String(s ?? '').trim().length > 0;
}

function normalizeAbbr(raw: string) {
  // ID 片段：保守收敛为 [A-Za-z0-9_-]
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[^A-Za-z0-9_-]/g, '');
}


function normalizeRoadClassification(kindRaw: string, skindRaw: string, skind2Raw: string) {
  const kind = String(kindRaw ?? '').trim() || 'NOM';
  const skind = String(skindRaw ?? '').trim();
  const skind2 = String(skind2Raw ?? '').trim();
  return {
    kind,
    skind: skind && skind !== kind ? skind : '',
    skind2,
  };
}

function makeRoadTypeOptionValue(kind: string, skind: string) {
  return `${String(kind ?? '').trim() || 'NOM'}::${String(skind ?? '').trim()}`;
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
          >{coreMessage('core.RoadWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}
        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!nextDisabled}
            onClick={onNext}
            type="button"
          >{coreMessage('core.RoadWorkflow.acfc4e74a650')}</AppButton>
        ) : null}
      </div>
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
 * 注意：必须在组件外定义，避免父组件 re-render 时“组件类型变化”导致 input 被卸载重建。
 */
function LabeledInput(props: LabeledInputProps) {
  const { label, value, placeholder, onChange, type = 'text' } = props;
  return (
    <label className="block space-y-1">
      <div className="text-xs opacity-80">{label}</div>
      <input
        type={type}
        className="w-full border p-1 rounded text-sm"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onMouseDownCapture={(e) => e.stopPropagation()}
        onPointerDownCapture={(e) => e.stopPropagation()}
        onTouchStartCapture={(e) => e.stopPropagation()}
      />
    </label>
  );
}

export default function RoadWorkflow(props: WorkflowComponentProps) {
  const { bridge } = props;

  const bridgeRef = useRef(bridge);
  useEffect(() => {
    bridgeRef.current = bridge;
  }, [bridge]);

  const [step, setStep] = useState<Step>('creator');

  // Page 1
  const [creatorId, setCreatorId] = useState<string>(() => (bridgeRef.current.getEditorId?.() ?? '').trim());

  // Page 2
  const [info, setInfo] = useState<InfoForm>(() => {
    return {
      kind: 'NOM',
      // SKind / SKind2 已去必填：仅当用户明确选择/填写时才写入 JSON
      skind: '',
      skind2: '',

      name: '',
      catAbbr: roadSessionPreference.catAbbr,
      abbr: '',
      nomenclator: '',
      wiki: '',

      land: '',
      uadm: '',
      uadmg: '',

      level: 0,
      oneway: false,
      enter: true,
      exit: true,
      selfJunction: false,
      speed: '',

      connectL: [],
      blacklist: [],

      modeCodes: [...roadSessionPreference.modeCodes],
    };
  });
  useEffect(() => () => { roadSessionPreference = { catAbbr: '', modeCodes: [] }; }, []);
  const [extItems, setExtItems] = useState<ExtensionItem[]>([]);

  // Page 3
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>('');

  const worldPrefix = useMemo(() => resolveWorldPrefix(bridge.getCurrentWorldId?.() ?? ''), [bridge]);

  const rodTypeOptions = useMemo(() => {
    // Class=ROD 下所有线要素（Kind/SKind）
    return listCatalogClassOptions({ classCode: 'ROD', geom: '线' });
  }, []);

  // ===== 复用检索组件：道路要素（ROD） =====
  const rodSearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ROD_ALL_ID_NAME',
      filter: (fi: any) => String(fi.Class ?? fi.class ?? '').trim() === 'ROD',
      getId: (fi: any) => String(fi.ID ?? fi.Id ?? fi.id ?? '').trim(),
      getName: (fi: any) => String(fi.Name ?? fi.name ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );

  // ===== 复用检索组件：所属地理单元 / 所属聚落（与 TeleportPointWorkflow 一致） =====
  const landUnitSearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ISG_NGF_LAD_WTB',
      filter: (fi: any) => {
        const cls = String(fi.Class ?? fi.class ?? '').trim();
        if (cls !== 'ISG') return false;
        const kind = String(fi.PGonKind ?? fi.Kind ?? fi?.tags?.PGonKind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.PGonSKind ?? fi.SKind ?? fi?.tags?.PGonSKind ?? fi?.tags?.SKind ?? '').trim();
        return kind === 'NGF' && (skind === 'LAD' || skind === 'WTB');
      },
      getId: (fi: any) => String(fi.PGonID ?? fi.PgonID ?? fi.pgonID ?? '').trim(),
      getName: (fi: any) => String(fi.PGonName ?? fi.PgonName ?? fi.pgonName ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );

  const uadmLandmarkSearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ISP_ADM_DBP_SHR',
      filter: (fi: any) => {
        const cls = String(fi.Class ?? fi.class ?? '').trim();
        if (cls !== 'ISP') return false;
        const kind = String(fi.PointKind ?? fi.Kind ?? fi?.tags?.PointKind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.PointSKind ?? fi.SKind ?? fi?.tags?.PointSKind ?? fi?.tags?.SKind ?? '').trim();
        const sk2 = String(fi.PointSKind2 ?? fi.SKind2 ?? fi?.tags?.PointSKind2 ?? fi?.tags?.SKind2 ?? '').trim();
        return kind === 'ADM' && skind === 'DBP' && sk2 === 'SHR';
      },
      getId: (fi: any) => String(fi.PointID ?? fi.pointID ?? '').trim(),
      getName: (fi: any) => String(fi.PointName ?? fi.pointName ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );

  const uadmGSearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ISG_ADM_DBP_PLZ',
      filter: (fi: any) => {
        const cls = String(fi.Class ?? fi.class ?? '').trim();
        if (cls !== 'ISG') return false;
        const kind = String(fi.PGonKind ?? fi.Kind ?? fi?.tags?.PGonKind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.PGonSKind ?? fi.SKind ?? fi?.tags?.PGonSKind ?? fi?.tags?.SKind ?? '').trim();
        return kind === 'ADM' && (skind === 'DBP' || skind === 'PLZ');
      },
      getId: (fi: any) => String(fi.PGonID ?? fi.PgonID ?? fi.pgonID ?? '').trim(),
      getName: (fi: any) => String(fi.PGonName ?? fi.PgonName ?? fi.pgonName ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );

  // --------- step enter effects (draw mode) ----------
  useEffect(() => {
    // 同步 CreateBy
    if (nonEmpty(creatorId)) {
      bridgeRef.current.setEditorId(creatorId.trim());
    }

    if (step !== 'draw') {
      bridgeRef.current.suspendDrawMode();
      setSaveError('');
      return;
    }

    // draw
    bridgeRef.current.setDrawMode('polyline');
  }, [step, creatorId]);

  const canGoNextFromCreator = useMemo(() => nonEmpty(creatorId), [creatorId]);

  const abbrNormalized = useMemo(() => normalizeAbbr(info.abbr), [info.abbr]);

  const canGoNextFromInfo = useMemo(() => {
    // 类型（Kind/SKind）+ Name/abbr/nomenclator + Level/Oneway
    if (!nonEmpty(info.kind)) return false;
    // nomenclator 改为可选（不再阻塞下一步）
    if (!nonEmpty(info.name) || !nonEmpty(abbrNormalized)) return false;
    if (!Number.isFinite(Number(info.level))) return false;
    // speed 可空；若填必须是 float
    const sp = String(info.speed ?? '').trim();
    if (sp && !Number.isFinite(Number(sp))) return false;
    return true;
  }, [info.kind, info.name, abbrNormalized, info.level, info.speed]);

  // 绘制页：不缓存草稿点序，直接读取 bridge.getTempPoints()
  const draftLine: WorldPoint[] = step === 'draw' ? (bridge.getTempPoints?.() ?? []) : [];

  const canCommit = useMemo(() => {
    return canGoNextFromInfo && Array.isArray(draftLine) && draftLine.length >= 2 && !saving;
  }, [canGoNextFromInfo, draftLine.length, saving]);

  const addExtensionRow = () => {
    setExtItems((prev) => [...prev, { extGroup: '', extKey: '', extType: EXT_VALUE_TYPE_TEXT, extValue: '' }]);
  };

  const updateExtensionRow = (idx: number, patch: Partial<ExtensionItem>) => {
    setExtItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeExtensionRow = (idx: number) => {
    setExtItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCommit = async () => {
    if (!canCommit) return;
    setSaving(true);
    setSaveError('');

    try {
      const coords = bridgeRef.current.getTempPoints?.() ?? [];
      if (!Array.isArray(coords) || coords.length < 2) {
        setSaveError(coreMessage('core.RoadWorkflow.714d87eb752b'));
        return;
      }

      // ---- ID 组合规则（新）：World + ROD + (可选 _所属分类代号) + _ + abbr ----
      const normalizedClass = normalizeRoadClassification(info.kind, info.skind, info.skind2);
      const kind = normalizedClass.kind;
      const skind = normalizedClass.skind;
      const skind2 = normalizedClass.skind2;
      const cat = normalizeAbbr(info.catAbbr ?? '');
      roadSessionPreference.catAbbr = cat;
      const id = `${worldPrefix}ROD${cat ? `_${cat}` : ''}_${abbrNormalized}`;

      // extensions：
      // - link.wiki（若填写）
      // - 其他自定义 extensions
      const extList: Array<{ extGroup: string; extKey: string; extType: ExtValueType; extValue: string }> = [];
      const wiki = String(info.wiki ?? '').trim();
      if (wiki) {
        extList.push({ extGroup: 'link', extKey: 'wiki', extType: EXT_VALUE_TYPE_TEXT, extValue: wiki });
      }
      for (const it of extItems ?? []) {
        const g = String(it.extGroup ?? '').trim();
        const k = String(it.extKey ?? '').trim();
        if (!g || !k) continue;
        // 避免重复 link.wiki
        if (g === 'link' && k === 'wiki') continue;
        extList.push({
          extGroup: g,
          extKey: k,
          extType: (it.extType ?? EXT_VALUE_TYPE_TEXT) as ExtValueType,
          extValue: String(it.extValue ?? ''),
        });
      }

      // tags：nomenclator 改为可选（若填写则写入 tags.nomenclator）
      const tags: Array<{ tagKey: string; tagValue: string }> = [];
      const nom = String(info.nomenclator ?? '').trim();
      if (nom) tags.push({ tagKey: 'nomenclator', tagValue: nom });

      // 以下三个字段与传送点工作流一致：作为可选 tags 写入
      const land = String(info.land ?? '').trim();
      const uadm = String(info.uadm ?? '').trim();
      const uadmg = String(info.uadmg ?? '').trim();
      if (land) tags.push({ tagKey: 'Land', tagValue: land });
      if (uadm) tags.push({ tagKey: 'UAdm', tagValue: uadm });
      if (uadmg) tags.push({ tagKey: 'UAdmG', tagValue: uadmg });

      const level = Math.trunc(Number(info.level));
      const oneway = Boolean(info.oneway);
      const enter = typeof info.enter === 'boolean' ? Boolean(info.enter) : true;
      const exit = typeof info.exit === 'boolean' ? Boolean(info.exit) : true;
      const selfJunction = typeof info.selfJunction === 'boolean' ? Boolean(info.selfJunction) : false;
      const spRaw = String(info.speed ?? '').trim();
      const speed = spRaw ? Number(spRaw) : undefined;

      // ConnectL / Blacklist：仅做基本过滤；更严格的“是否存在/是否合法ID”在导航构图侧完成
      const connectL = (info.connectL ?? [])
        .map((x) => ({ mode: x.mode === 'middle' ? 'middle' : 'endpoint', tgt: String(x.tgt ?? '').trim() }))
        .filter((x) => x.tgt);

      const blacklist = (info.blacklist ?? [])
        .map((x) => String(x ?? '').trim())
        .filter(Boolean)
        .map((x) => [x]);

      // values：SKind / SKind2 仅当用户明确填写时才写入。
      // 如果 skind 与 kind 相同，通常属于默认/回填，也视为未明确填写。
      const values: Record<string, any> = {
        ID: id,
        Name: String(info.name ?? '').trim(),
        Kind: kind,
        Level: level,
        Oneway: oneway,
        Enter: enter,
        Exit: exit,
        SelfJunction: selfJunction,
        Speed: speed as any, // optional
        Mode: (info.modeCodes ?? []).map((c) => [String(c ?? '').trim()]).filter((x) => x[0]),

        // 可选字段
        ConnectL: connectL.length ? connectL : undefined,
        Blacklist: blacklist.length ? blacklist : undefined,
      };

      if (skind && skind !== kind) values.SKind = skind;
      if (skind2) values.SKind2 = skind2;

      const res = bridgeRef.current.commitFeature({
        subType: '道路',
        mode: 'polyline',
        coords,
        editorId: creatorId.trim(),
        values,
        groupInfo: {
          tags,
          extensions: extList.map((it) => ({
            extGroup: it.extGroup,
            extKey: it.extKey,
            extType: it.extType,
            extValue: it.extValue,
          })),
        },
      });

      if (!res.ok) {
        setSaveError(res.error || '保存失败');
        return;
      }

      // 清理草稿并返回快捷测绘主页面
      bridgeRef.current.clearTempPoints();
      bridgeRef.current.exitWorkflowToSelector();
    } catch (e: any) {
      setSaveError(String(e?.message ?? e ?? '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  // --------- render ----------
  if (step === 'creator') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav title={coreMessage('core.RoadWorkflow.7c692c495fac')} showNext nextDisabled={!canGoNextFromCreator} onNext={() => setStep('info')} />

        <div className="space-y-2">
          <LabeledInput label={coreMessage('core.RoadWorkflow.90906ba337e6')} value={creatorId} placeholder={coreMessage('core.RoadWorkflow.599de8d03541')} onChange={(v) => setCreatorId(v)} />
          <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.8f5d3198db69')}</div>
        </div>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.RoadWorkflow.bcb09d36ad04')}
          showPrev
          showNext
          prevDisabled={saving}
          nextDisabled={!canGoNextFromInfo}
          onPrev={() => setStep('creator')}
          onNext={() => setStep('draw')}
        />

        <div className="space-y-3">
          {/* 类型（Class=ROD） */}
          <label className="block space-y-1">
            <div className="text-xs opacity-80">{wfRegistry.getWorkflowClassificationLabel(WF_KEY)}</div>
            <select
              className="w-full border p-1 rounded text-sm"
              value={makeRoadTypeOptionValue(info.kind, info.skind)}
              onChange={(e) => {
                const v = String(e.target.value ?? '');
                const [k, s = ''] = v.split('::');
                const normalized = normalizeRoadClassification(k, s, '');
                setInfo((prev) => ({ ...prev, kind: normalized.kind, skind: normalized.skind, skind2: normalized.skind2 }));
              }}
              onMouseDownCapture={(e) => e.stopPropagation()}
              onPointerDownCapture={(e) => e.stopPropagation()}
              onTouchStartCapture={(e) => e.stopPropagation()}
            >
              {rodTypeOptions.map((o) => (
                <option key={makeRoadTypeOptionValue(o.kind, o.skind)} value={makeRoadTypeOptionValue(o.kind, o.skind)}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          {/* Road specific fields */}
          <div className="grid grid-cols-3 gap-2">
            <label className="block space-y-1">
              <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Level')}</div>
              <select
                className="w-full border p-1 rounded text-sm"
                value={String(info.level)}
                onChange={(e) => setInfo((prev) => ({ ...prev, level: Number(e.target.value) }))}
                onMouseDownCapture={(e) => e.stopPropagation()}
                onPointerDownCapture={(e) => e.stopPropagation()}
                onTouchStartCapture={(e) => e.stopPropagation()}
              >
                {Array.from({ length: 21 }).map((_, i) => {
                  const v = i - 10;
                  return (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="block space-y-1">
              <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Oneway')}</div>
              <select
                className="w-full border p-1 rounded text-sm"
                value={info.oneway ? 'true' : 'false'}
                onChange={(e) => setInfo((prev) => ({ ...prev, oneway: e.target.value === 'true' }))}
                onMouseDownCapture={(e) => e.stopPropagation()}
                onPointerDownCapture={(e) => e.stopPropagation()}
                onTouchStartCapture={(e) => e.stopPropagation()}
              >
                <option value="false">{coreMessage('core.RoadWorkflow.fcbcf165908d')}</option>
                <option value="true">{coreMessage('core.RoadWorkflow.b5bea41b6c62')}</option>
              </select>
            </label>

            <label className="block space-y-1">
              <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Enter')}</div>
              <select
                className="w-full border p-1 rounded text-sm"
                value={info.enter ? 'true' : 'false'}
                onChange={(e) => setInfo((prev) => ({ ...prev, enter: e.target.value === 'true' }))}
                onMouseDownCapture={(e) => e.stopPropagation()}
                onPointerDownCapture={(e) => e.stopPropagation()}
                onTouchStartCapture={(e) => e.stopPropagation()}
              >
                <option value="true">{coreMessage('core.RoadWorkflow.b5bea41b6c62')}</option>
                <option value="false">{coreMessage('core.RoadWorkflow.fcbcf165908d')}</option>
              </select>
            </label>

            <label className="block space-y-1">
              <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Exit')}</div>
              <select
                className="w-full border p-1 rounded text-sm"
                value={info.exit ? 'true' : 'false'}
                onChange={(e) => setInfo((prev) => ({ ...prev, exit: e.target.value === 'true' }))}
                onMouseDownCapture={(e) => e.stopPropagation()}
                onPointerDownCapture={(e) => e.stopPropagation()}
                onTouchStartCapture={(e) => e.stopPropagation()}
              >
                <option value="true">{coreMessage('core.RoadWorkflow.b5bea41b6c62')}</option>
                <option value="false">{coreMessage('core.RoadWorkflow.fcbcf165908d')}</option>
              </select>
            </label>

            <label className="block space-y-1">
              <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'SelfJunction')}</div>
              <select
                className="w-full border p-1 rounded text-sm"
                value={info.selfJunction ? 'true' : 'false'}
                onChange={(e) => setInfo((prev) => ({ ...prev, selfJunction: e.target.value === 'true' }))}
                onMouseDownCapture={(e) => e.stopPropagation()}
                onPointerDownCapture={(e) => e.stopPropagation()}
                onTouchStartCapture={(e) => e.stopPropagation()}
              >
                <option value="false">{coreMessage('core.RoadWorkflow.fcbcf165908d')}</option>
                <option value="true">{coreMessage('core.RoadWorkflow.b5bea41b6c62')}</option>
              </select>
            </label>
          </div>

          {/* 基本信息 */}
          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Name')} value={info.name} placeholder={coreMessage('core.RoadWorkflow.6159e861e89c')} onChange={(v) => setInfo((prev) => ({ ...prev, name: v }))} />
          <LabeledInput
            label={wfRegistry.getWorkflowAuxLabel(WF_KEY, 'catAbbr')}
            value={info.catAbbr}
            placeholder={coreMessage('core.RoadWorkflow.7871ff6f3264')}
            onChange={(v) => {
              const nv = normalizeAbbr(v);
              setInfo((prev) => ({ ...prev, catAbbr: nv }));
              roadSessionPreference.catAbbr = nv;
            }}
          />
          <LabeledInput
            label={wfRegistry.getWorkflowAuxLabel(WF_KEY, 'abbr')}
            value={info.abbr}
            placeholder={coreMessage('core.RoadWorkflow.ee142d19c712')}
            onChange={(v) => setInfo((prev) => ({ ...prev, abbr: v }))}
          />
          <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.001733c2be27')}{worldPrefix}{coreMessage('core.RoadWorkflow.9e5b0ee018f9')}{info.catAbbr ? `_${info.catAbbr}` : ''}_{abbrNormalized}{coreMessage('core.RoadWorkflow.a06b641cc098')}</div>

          {/* 显式连接关系（ConnectL，可选） */}
          <p className="text-xs text-gray-600 dark:text-gray-300">{coreMessage('core.RoadWorkflow.384506b83fc0')}</p>
          <div className="border rounded p-2">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold">{wfRegistry.getWorkflowGroupLabel(WF_KEY, 'ConnectL')}</div>
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                onClick={() => {
                  setInfo((prev) => ({ ...prev, connectL: [...(prev.connectL ?? []), { mode: 'endpoint', tgt: '' }] }));
                }}
              >
                +
              </AppButton>
            </div>

            {(info.connectL ?? []).length ? (
              <div className="space-y-2">
                {(info.connectL ?? []).map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      className="w-24 border p-1 rounded text-sm"
                      value={row.mode}
                      onChange={(e) => {
                        const v = e.target.value === 'middle' ? 'middle' : 'endpoint';
                        setInfo((prev) => {
                          const arr = [...(prev.connectL ?? [])];
                          arr[idx] = { ...arr[idx], mode: v };
                          return { ...prev, connectL: arr };
                        });
                      }}
                      onMouseDownCapture={(e) => e.stopPropagation()}
                      onPointerDownCapture={(e) => e.stopPropagation()}
                      onTouchStartCapture={(e) => e.stopPropagation()}
                    >
                      <option value="endpoint">{coreMessage('core.RoadWorkflow.52fff1680de1')}</option>
                      <option value="middle">{coreMessage('core.RoadWorkflow.74f20f4406a2')}</option>
                    </select>

                    <div className="flex-1">
                      <WorkflowFeatureSearchSelect
                        bridge={bridge}
                        label=""
                        value={String(row.tgt ?? '')}
                        placeholder={coreMessage('core.RoadWorkflow.1968fa29603b')}
                        config={rodSearchCfg}
                        onChange={(v) => {
                          setInfo((prev) => {
                            const arr = [...(prev.connectL ?? [])];
                            arr[idx] = { ...arr[idx], tgt: v };
                            return { ...prev, connectL: arr };
                          });
                        }}
                      />
                    </div>

                    <AppButton
                      type="button"
                      className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                      onClick={() => {
                        setInfo((prev) => ({ ...prev, connectL: (prev.connectL ?? []).filter((_, i) => i !== idx) }));
                      }}
                    >
                      −
                    </AppButton>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.57f2bf9c2d7b')}</div>
            )}
          </div>

          {/* 黑名单（Blacklist，可选） */}
          <div className="border rounded p-2">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold">{wfRegistry.getWorkflowGroupLabel(WF_KEY, 'Blacklist')}</div>
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                onClick={() => {
                  setInfo((prev) => ({ ...prev, blacklist: [...(prev.blacklist ?? []), ''] }));
                }}
              >
                +
              </AppButton>
            </div>

            {(info.blacklist ?? []).length ? (
              <div className="space-y-2">
                {(info.blacklist ?? []).map((id, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="flex-1">
                      <WorkflowFeatureSearchSelect
                        bridge={bridge}
                        label=""
                        value={String(id ?? '')}
                        placeholder={coreMessage('core.RoadWorkflow.1968fa29603b')}
                        config={rodSearchCfg}
                        onChange={(v) => {
                          setInfo((prev) => {
                            const arr = [...(prev.blacklist ?? [])];
                            arr[idx] = v;
                            return { ...prev, blacklist: arr };
                          });
                        }}
                      />
                    </div>
                    <AppButton
                      type="button"
                      className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                      onClick={() => {
                        setInfo((prev) => ({ ...prev, blacklist: (prev.blacklist ?? []).filter((_, i) => i !== idx) }));
                      }}
                    >
                      −
                    </AppButton>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.d35b4711da1a')}</div>
            )}
          </div>

          {/* 出行方式限制（Mode，可选） */}
          <div className="border rounded p-2">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold">{wfRegistry.getWorkflowGroupLabel(WF_KEY, 'Mode')}</div>
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                onClick={() => {
                  setInfo((prev) => ({ ...prev, modeCodes: [...(prev.modeCodes ?? []), ROAD_TRAVEL_PROFILES[0]?.code ?? 'WALK'] }));
                }}
              >
                +
              </AppButton>
            </div>

            {(info.modeCodes ?? []).length ? (
              <div className="space-y-2">
                {(info.modeCodes ?? []).map((c, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      className="flex-1 border p-1 rounded text-sm"
                      value={c}
                      onChange={(e) => {
                        const v = String(e.target.value ?? '');
                        setInfo((prev) => {
                          const arr = [...(prev.modeCodes ?? [])];
                          arr[idx] = v;
                          roadSessionPreference.modeCodes = [...arr];
                          return { ...prev, modeCodes: arr };
                        });
                      }}
                      onMouseDownCapture={(e) => e.stopPropagation()}
                      onPointerDownCapture={(e) => e.stopPropagation()}
                      onTouchStartCapture={(e) => e.stopPropagation()}
                    >
                      {ROAD_TRAVEL_PROFILES.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </select>

                    <AppButton
                      type="button"
                      className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                      onClick={() => {
                        setInfo((prev) => {
                          const arr = (prev.modeCodes ?? []).filter((_, i) => i !== idx);
                          roadSessionPreference.modeCodes = [...arr];
                          return { ...prev, modeCodes: arr };
                        });
                      }}
                    >
                      −
                    </AppButton>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.b68a8eebe42f')}</div>
            )}
          </div>

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Speed')}
            value={info.speed}
            placeholder={coreMessage('core.RoadWorkflow.72c4b8b0e229')}
            onChange={(v) => setInfo((prev) => ({ ...prev, speed: v }))}
            type="number"
          />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'nomenclator')}
            value={info.nomenclator}
            placeholder={coreMessage('core.RoadWorkflow.599de8d03541')}
            onChange={(v) => setInfo((prev) => ({ ...prev, nomenclator: v }))}
          />

          {/* 以下三个可选项与传送点工作流一致，写入 tags.Land / tags.UAdm / tags.UAdmG */}
          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Land')}
            value={String(info.land ?? '')}
            placeholder={coreMessage('core.RoadWorkflow.fa6762e13eee')}
            config={landUnitSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, land: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdm')}
            value={String(info.uadm ?? '')}
            placeholder={coreMessage('core.RoadWorkflow.fa6762e13eee')}
            config={uadmLandmarkSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, uadm: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdmG')}
            value={String(info.uadmg ?? '')}
            placeholder={coreMessage('core.RoadWorkflow.fa6762e13eee')}
            config={uadmGSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, uadmg: v }))}
          />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'wiki')}
            value={info.wiki ?? ''}
            placeholder={coreMessage('core.RoadWorkflow.5730f4e2e5fc')}
            onChange={(v) => setInfo((prev) => ({ ...prev, wiki: v }))}
          />

          {/* extensions */}
          <div className="border-t pt-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">{coreMessage('core.RoadWorkflow.84a4c3e2fe50')}</div>
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                onClick={addExtensionRow}
              >{coreMessage('core.RoadWorkflow.754ae9e27165')}</AppButton>
            </div>

            {extItems.length ? (
              <div className="space-y-2 mt-2">
                {extItems.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                    <label className="col-span-3 space-y-1">
                      <div className="text-xs opacity-80">{coreMessage('core.RoadWorkflow.34ca0e766088')}</div>
                      <input
                        className="w-full border p-1 rounded text-sm"
                        value={it.extGroup}
                        onChange={(e) => updateExtensionRow(idx, { extGroup: e.target.value })}
                        onMouseDownCapture={(e) => e.stopPropagation()}
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onTouchStartCapture={(e) => e.stopPropagation()}
                      />
                    </label>
                    <label className="col-span-3 space-y-1">
                      <div className="text-xs opacity-80">{coreMessage('core.RoadWorkflow.99a52df3ff3d')}</div>
                      <input
                        className="w-full border p-1 rounded text-sm"
                        value={it.extKey}
                        onChange={(e) => updateExtensionRow(idx, { extKey: e.target.value })}
                        onMouseDownCapture={(e) => e.stopPropagation()}
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onTouchStartCapture={(e) => e.stopPropagation()}
                      />
                    </label>
                    <label className="col-span-3 space-y-1">
                      <div className="text-xs opacity-80">{coreMessage('core.RoadWorkflow.baaddf70fb5d')}</div>
                      <select
                        className="w-full border p-1 rounded text-sm"
                        value={it.extType}
                        onChange={(e) => updateExtensionRow(idx, { extType: e.target.value as any })}
                        onMouseDownCapture={(e) => e.stopPropagation()}
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onTouchStartCapture={(e) => e.stopPropagation()}
                      >
                        {EXT_VALUE_TYPE_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="col-span-3 space-y-1">
                      <div className="text-xs opacity-80">{coreMessage('core.RoadWorkflow.8e37953d23da')}</div>
                      <input
                        className="w-full border p-1 rounded text-sm"
                        value={it.extValue}
                        onChange={(e) => updateExtensionRow(idx, { extValue: e.target.value })}
                        onMouseDownCapture={(e) => e.stopPropagation()}
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onTouchStartCapture={(e) => e.stopPropagation()}
                      />
                    </label>
                    <div className="col-span-12 flex justify-end">
                      <AppButton
                        type="button"
                        className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
                        onClick={() => removeExtensionRow(idx)}
                      >{coreMessage('core.RoadWorkflow.2f9daa828907')}</AppButton>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-gray-500 mt-2">{coreMessage('core.RoadWorkflow.748a3fb93083')}</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // draw
  return (
    <div className="p-3 rounded border border-gray-300 bg-white">
      <TopNav
        title={coreMessage('core.RoadWorkflow.f9b3c1b376c3')}
        showPrev
        prevDisabled={saving}
        onPrev={() => {
          bridgeRef.current.suspendDrawMode();
          setStep('info');
        }}
      />

      <div className="space-y-2">
        <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.08a4b1f7882b')}</div>
        <div className="text-xs text-gray-600">{coreMessage('core.RoadWorkflow.63dce4bafa86')}</div>

        {saveError ? <div className="text-xs text-rose-600">{saveError}</div> : null}

        <div className="flex gap-2">
          <AppButton
            type="button"
            className={`flex-1 py-2 rounded border ${canCommit ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
            disabled={!canCommit}
            onClick={handleCommit}
          >
            {saving ? coreMessage('core.RoadWorkflow.ff509c9ba052') : coreMessage('core.RoadWorkflow.ed2c563efd0e')}
          </AppButton>

          <AppButton
            type="button"
            className="px-3 py-2 rounded border bg-white hover:bg-gray-50"
            onClick={() => {
              bridgeRef.current.clearTempPoints();
              setSaveError('');
            }}
          >{coreMessage('core.RoadWorkflow.b5c4f91f1ee4')}</AppButton>
        </div>

        <div className="text-xs text-gray-500">{coreMessage('core.RoadWorkflow.59b80d1598d3')}{draftLine.length}{coreMessage('core.RoadWorkflow.7ad47e85e3fc')}</div>
      </div>
    </div>
  );
}

subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
