import {coreMessage} from '../../../i18n/web';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/TeleportPointWorkflow.tsx
import {useRuleDataStore} from '@/store/ruleDataStore';
import {subscribeTemporaryView,temporaryViewRevision} from '@/components/Rules/data/temporaryRuleSession';
import { useSyncExternalStore, useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint } from './WorkflowHost';
import * as wfRegistry from './workflowRegistryLabels';
import AppButton from '@/components/ui/AppButton';
import { EXT_VALUE_TYPE_TEXT, listCatalogClassOptions, type FeatureKey } from '@/legacy/formats/featureFormats';
import { listHubReturnPoints, type HubReturnPoint } from '@/components/Navigation/teleportHubReturnPoints';
import { loadEffectiveRuleItemsForWorld } from '@/components/Rules/data/effectiveRuleItems';
import WorkflowFeatureSearchSelect, { type SearchSelectConfig } from './WorkflowFeatureSearchSelect';

const WF_KEY = 'tpp_point';

/**
 * TeleportPointWorkflow（工作流：传送点）
 *
 * 结构参照 NaturalLandWorkflow：多页表单 + 绘制并写入固定图层
 *
 * 页面：
 * 1) 填写者信息（CreateBy）
 * 2) 信息填写（Class=TPP 下所有点要素：选择 Kind/SKind + 名称/简称 + hub/聚落/wiki 等）
 * 3) 起点坐标（point，写入 coordinate + elevation）
 * 4) 目标点坐标（point，写入 TGTcoordinate + TGTelevation）
 *
 * 字段组合：
 * - ID = WorldPrefix + 'TPP' + Kind + SKind + '_' + abbr
 * - tags: Land/UAdm/UAdmG
 * - extensions: link.wiki
 * - hub: 直属字段（非 tags）
 */

type Step = 'creator' | 'info' | 'src' | 'tgt';

type InfoForm = {
  typeKey: string; // `${kind}|${skind}`
  name: string;
  abbr: string;

  hub?: string;
  land?: string; // 所属大陆(一级)
  uadm?: string; // 所属聚落(地标点)
  uadmg?: string; // 所属聚落(区划)
  wiki?: string; // wiki链接

  // NEW: 目标 Warp 点（可选）
  tgtWarpText?: string; // 输入文本
  tgtWarpId?: string; // 选中的 WRP.ID（写入 TGTWarp）
  tgtWarpName?: string; // 仅用于显示
};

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

function nonEmpty(s: string | undefined | null) {
  return String(s ?? '').trim().length > 0;
}

function normalizeAbbr(raw: string) {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[^A-Za-z0-9_-]/g, '');
}

function firstPointOnly(pts: WorldPoint[]) {
  if (!Array.isArray(pts) || pts.length < 1) return [];
  const p0 = pts[pts.length - 1];
  return [{ x: p0.x, z: p0.z, y: p0.y }];
}

function toNumOrUndefined(raw: string) {
  const s = String(raw ?? '').trim();
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}



// =====================
// WRP pool loader (for typeahead)
// =====================

type WarpOption = { id: string; i2d: string; name: string };

async function loadWarpPool(worldId: string): Promise<WarpOption[]> {
  const {items:arr} = await loadEffectiveRuleItemsForWorld(worldId);
  const out: WarpOption[] = [];
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const cls = String((item as any).Class ?? (item as any).class ?? '').trim();
    if (cls !== 'WRP' && !(cls === 'TPT' && item.Kind === 'WRP')) continue;

    const i2d = String((item as any).WRPointI2D ?? (item as any).wrPointI2D ?? '').trim();
    const name = String((item as any).Name ?? (item as any).Name ?? i2d).trim();
    const id = String(item.ID ?? '').trim();
    if (!id || !name) continue;
    out.push({ id, i2d, name });
  }

  // 去重（以 ID 为主键）
  const map = new Map<string, WarpOption>();
  for (const o of out) map.set(o.id, o);
  const list = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));

  return list;
}

function matchWarp(o: WarpOption, q: string) {
  const s = q.toLowerCase();
  return o.id.toLowerCase().includes(s) || o.i2d.toLowerCase().includes(s) || o.name.toLowerCase().includes(s);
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
          >{coreMessage('core.TeleportPointWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}
        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!nextDisabled}
            onClick={onNext}
            type="button"
          >{coreMessage('core.TeleportPointWorkflow.acfc4e74a650')}</AppButton>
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

export default function TeleportPointWorkflow(props: WorkflowComponentProps) {
  const { bridge } = props;

  const bridgeRef = useRef(bridge);
  useEffect(() => {
    bridgeRef.current = bridge;
  }, [bridge]);

  const [step, setStep] = useState<Step>('creator');

  // Page 1
  const [creatorId, setCreatorId] = useState<string>(() => (bridgeRef.current.getEditorId?.() ?? '').trim());

  // Page 2
  const [info, setInfo] = useState<InfoForm>({
    typeKey: '',
    name: '',
    abbr: '',
    hub: '',
    land: '',
    uadm: '',
    uadmg: '',
    wiki: '',
    tgtWarpText: '',
    tgtWarpId: '',
    tgtWarpName: '',
  });

  // Page 3/4 points
  const [srcPoint, setSrcPoint] = useState<WorldPoint | null>(null);
  const [srcDraftPoint, setSrcDraftPoint] = useState<WorldPoint | null>(null);
  const [tgtDraftPoint, setTgtDraftPoint] = useState<WorldPoint | null>(null);

  const [srcElevInput, setSrcElevInput] = useState<string>('');
  const [tgtElevInput, setTgtElevInput] = useState<string>('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>('');

  const worldId = useMemo(() => String(bridge.getCurrentWorldId?.() ?? '').trim(), [bridge]);

  // ===== 复用检索组件：所属地理单元 / 所属聚落 =====
  const landUnitSearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ISG_NGF_LAD_WTB',
      filter: (fi: any) => {
        const cls = String(fi.Class ?? fi.class ?? '').trim();
        if (cls !== 'ISG') return false;
        const kind = String(fi.Kind ?? fi.Kind ?? fi?.tags?.Kind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.SKind ?? fi.SKind ?? fi?.tags?.SKind ?? fi?.tags?.SKind ?? '').trim();
        return kind === 'NGF' && (skind === 'LAD' || skind === 'WTB');
      },
      getId: (fi: any) => String(fi.ID ?? fi.PgonID ?? fi.pgonID ?? '').trim(),
      getName: (fi: any) => String(fi.Name ?? fi.PgonName ?? fi.pgonName ?? '').trim(),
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
        const kind = String(fi.Kind ?? fi.Kind ?? fi?.tags?.Kind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.SKind ?? fi.SKind ?? fi?.tags?.SKind ?? fi?.tags?.SKind ?? '').trim();
        const sk2 = String(fi.SKind2 ?? fi.SKind2 ?? fi?.tags?.SKind2 ?? fi?.tags?.SKind2 ?? '').trim();
        return kind === 'ADM' && skind === 'DBP' && sk2 === 'SHR';
      },
      getId: (fi: any) => String(fi.ID ?? fi.pointID ?? '').trim(),
      getName: (fi: any) => String(fi.Name ?? fi.pointName ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );

  const uadmGSearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ISG_ADM_DBZ_PLZ',
      filter: (fi: any) => {
        const cls = String(fi.Class ?? fi.class ?? '').trim();
        if (cls !== 'ISG') return false;
        const kind = String(fi.Kind ?? fi.Kind ?? fi?.tags?.Kind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.SKind ?? fi.SKind ?? fi?.tags?.SKind ?? fi?.tags?.SKind ?? '').trim();
        return kind === 'ADM' && (skind === 'DBZ' || skind === 'PLZ');
      },
      getId: (fi: any) => String(fi.ID ?? fi.PgonID ?? fi.pgonID ?? '').trim(),
      getName: (fi: any) => String(fi.Name ?? fi.PgonName ?? fi.pgonName ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );
  const worldPrefix = useMemo(() => resolveWorldPrefix(worldId), [worldId]);

  const typeOptions = useMemo(() => {
    // Class = TPP，geom = 点
    return listCatalogClassOptions({ classCode: 'TPP', geom: '点' });
  }, []);

  const selected = useMemo(() => {
    const key = String(info.typeKey ?? '');
    if (!key) return null;
    const [kind, skind] = key.split('|');
    return typeOptions.find((o) => o.kind === kind && o.skind === skind) ?? null;
  }, [info.typeKey, typeOptions]);

  const hubOptions = useMemo(() => {
    const pts: HubReturnPoint[] = listHubReturnPoints(worldId) ?? [];
    const set = new Set<string>();
    for (const p of pts) {
      const h = String(p?.hub ?? '').trim();
      if (h) set.add(h);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
  }, [worldId]);

  // warp 点检索池（当前世界预挂载的 WRP 要素）
  const dataset=useRuleDataStore(state=>state.datasets[worldId]);
  const source=useRuleDataStore(state=>state.dataSource);
  const revision=useSyncExternalStore(subscribeTemporaryView,temporaryViewRevision);
  const [warpPool, setWarpPool] = useState<WarpOption[]>([]);
  const [warpPoolError, setWarpPoolError] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setWarpPool([]);
    setWarpPoolError('');

    loadWarpPool(worldId)
      .then((list) => {
        if (cancelled) return;
        setWarpPool(list);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setWarpPoolError(String(e?.message ?? e ?? '加载失败'));
      });

    return () => {
      cancelled = true;
    };
  }, [worldId,dataset,source,revision]);
  // Warp 点检索池扩展：除预挂载 WRP 外，也纳入当前已绘制的图层列表中的 WRP（即使未挂载）
  const warpPoolFromLayers = useMemo((): WarpOption[] => {
    const fn = (bridge as any)?.getCommittedLayerJsonInfos as
      | undefined
      | (() => Array<{ subType: any; featureInfo: any }>);
    if (!fn) return [];

    let rawList: any[] = [];
    try {
      rawList = (fn() as any[]) ?? [];
    } catch {
      rawList = [];
    }

    const targetPrefix = resolveWorldPrefix(worldId);
    const targetCode: any = Number.isFinite(Number(worldId)) ? Number(worldId) : (WORLD_ID_TO_CODE as any)[worldId];

    const out: WarpOption[] = [];
    for (const ji of rawList) {
      const fi = (ji as any)?.featureInfo ?? (ji as any)?.jsonInfo?.featureInfo ?? ji;
      if (!fi || typeof fi !== 'object') continue;

      const cls = String((fi as any).Class ?? (fi as any).class ?? '').trim();
      if (cls && cls !== 'WRP' && !(cls === 'TPT' && fi.Kind === 'WRP')) continue;
      if (!cls) {
        const st = String((ji as any)?.subType ?? '').trim();
        if (st && st !== 'Warp点') continue;
      }

      // world filter（best-effort）：优先按数值 World 匹配，其次按字母前缀匹配；无法判定则放行
      const wRaw = (fi as any).World ?? (fi as any).world;
      const wStr = wRaw === undefined || wRaw === null ? '' : String(wRaw).trim();
      if (wStr) {
        const wNum = Number(wStr);
        if (Number.isFinite(targetCode as any) && Number.isFinite(wNum)) {
          if (wNum !== (targetCode as any)) continue;
        } else if (/^[ZNHELY]$/i.test(wStr)) {
          if (wStr.toUpperCase() !== targetPrefix) continue;
        } else {
          // 其他格式：尽量用 resolveWorldPrefix 做一次判定（不强制）
          const wPrefix = resolveWorldPrefix(wStr);
          if (wPrefix && wPrefix !== targetPrefix) {
            // 若能解析出 prefix 且不匹配，则过滤
            continue;
          }
        }
      }

      const i2d = String((fi as any).WRPointI2D ?? (fi as any).wrPointI2D ?? '').trim();
      const name = String(
        (fi as any).Name ?? (fi as any).Name ?? (fi as any).Name ?? (fi as any).name ?? i2d
      ).trim();
      const id = String(fi.ID ?? '').trim();
      if (!id) continue;
      out.push({ id, i2d, name: name || id });
    }

    // 去重（以 ID 为主键）
    const map = new Map<string, WarpOption>();
    for (const o of out) map.set(o.id, o);
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
  }, [bridge, worldId]);

  const mergedWarpPool = useMemo(() => {
    const map = new Map<string, WarpOption>();
    // 先放预挂载，再用图层内的覆盖（图层通常更新更及时）
    for (const o of warpPool) map.set(o.id, o);
    for (const o of warpPoolFromLayers) map.set(o.id, o);
    return Array.from(map.values());
  }, [warpPool, warpPoolFromLayers]);

  const useWarpTarget = useMemo(() => nonEmpty(info.tgtWarpId), [info.tgtWarpId]);

  const warpQuery = useMemo(() => String(info.tgtWarpText ?? '').trim(), [info.tgtWarpText]);

  const warpSuggestions = useMemo(() => {
    const q = warpQuery.trim();
    if (!q) return [];
    return mergedWarpPool.filter((p) => matchWarp(p, q)).slice(0, 20);
  }, [warpQuery, mergedWarpPool]);


  // ----- step enter effects -----
  useEffect(() => {
    if (nonEmpty(creatorId)) bridgeRef.current.setEditorId(creatorId.trim());

    if (step === 'creator' || step === 'info') {
      bridgeRef.current.suspendDrawMode();
      setSaveError('');
      return;
    }

    bridgeRef.current.setDrawMode('point');
    if (step === 'src') {
      const seed = srcDraftPoint ?? srcPoint;
      bridgeRef.current.setTempPoints(seed ? firstPointOnly([seed]) : []);
    } else {
      bridgeRef.current.setTempPoints(tgtDraftPoint ? firstPointOnly([tgtDraftPoint]) : []);
    }
    setSaveError('');
  }, [step, creatorId, srcDraftPoint, srcPoint, tgtDraftPoint]);

  const canGoNextFromCreator = useMemo(() => nonEmpty(creatorId), [creatorId]);

  const abbrNormalized = useMemo(() => normalizeAbbr(info.abbr), [info.abbr]);

  const canGoNextFromInfo = useMemo(() => {
    return nonEmpty(info.typeKey) && nonEmpty(info.name) && nonEmpty(abbrNormalized);
  }, [info.typeKey, info.name, abbrNormalized]);

  const draftPoint: WorldPoint[] = (step === 'src' || step === 'tgt') ? (bridge.getTempPoints?.() ?? []) : [];

  // 约束：只保留最后一个点（避免多点草稿影响下一步判断）
  useEffect(() => {
    if (!(step === 'src' || step === 'tgt')) return;
    if (!Array.isArray(draftPoint)) return;
    if (draftPoint.length <= 1) return;
    bridgeRef.current.setTempPoints(firstPointOnly(draftPoint));
  }, [step, draftPoint.length]);

  const hasDraftPoint = useMemo(() => Array.isArray(draftPoint) && draftPoint.length >= 1, [draftPoint.length]);

  const canGoNextFromSrc = useMemo(() => {
    return canGoNextFromInfo && hasDraftPoint;
  }, [canGoNextFromInfo, hasDraftPoint]);

  const canCommit = useMemo(() => {
    return canGoNextFromInfo && srcPoint !== null && hasDraftPoint && !saving;
  }, [canGoNextFromInfo, srcPoint, hasDraftPoint, saving]);

  const applySrcPointAndNext = () => {
    const p0 = firstPointOnly(draftPoint)[0];
    if (!p0) return;
    setSrcPoint(p0);
    setSrcDraftPoint(p0);

    // 若选择了 Warp 目标，则直接保存（跳过目标坐标页）
    if (useWarpTarget) {
      commitFromSrcWithWarp(p0);
      return;
    }

    setStep('tgt');
  };

  
  const commitFromSrcWithWarp = (p0: WorldPoint) => {
    setSaving(true);
    setSaveError('');

    try {
      const kind = String(selected?.kind ?? '').trim();
      const skind = String(selected?.skind ?? '').trim();

      const abbr = abbrNormalized;
      const tpId = `${worldPrefix}TPP${kind}${skind}_${abbr}`;

      const srcY = Number.isFinite(p0.y as any) ? Number(p0.y) : undefined;
      const elevation = srcY ?? toNumOrUndefined(srcElevInput);

      const tags: Array<{ tagKey: string; tagValue: string }> = [];
      const land = String(info.land ?? '').trim();
      const uadm = String(info.uadm ?? '').trim();
      const uadmg = String(info.uadmg ?? '').trim();
      if (land) tags.push({ tagKey: 'Land', tagValue: land });
      if (uadm) tags.push({ tagKey: 'UAdm', tagValue: uadm });
      if (uadmg) tags.push({ tagKey: 'UAdmG', tagValue: uadmg });

      const wiki = String(info.wiki ?? '').trim();
      const extensions: Array<{ extGroup: string; extKey: string; extType: any; extValue: string }> = [];
      if (wiki) extensions.push({ extGroup: 'link', extKey: 'wiki', extType: EXT_VALUE_TYPE_TEXT, extValue: wiki });

      const tgtWarpId = String(info.tgtWarpId ?? '').trim();
      if (!tgtWarpId) {
        setSaveError(coreMessage('core.TeleportPointWorkflow.3fcfc3543325'));
        return;
      }

      const res = bridgeRef.current.commitFeature({
        subType: '传送点' as FeatureKey,
        mode: 'point',
        coords: [{ x: p0.x, z: p0.z, y: p0.y }],
        editorId: creatorId.trim(),
        values: {
          ID: tpId,
          Name: String(info.name ?? '').trim(),
          Kind: kind,
          SKind: skind,
          hub: String(info.hub ?? '').trim() || '',
          elevation: elevation ?? '',
          TGTWarp: tgtWarpId,
        },
        groupInfo: { tags, extensions },
      });

      if (!res.ok) {
        setSaveError(res.error || '保存失败');
        return;
      }

      bridgeRef.current.clearTempPoints();
      bridgeRef.current.exitWorkflowToSelector();
    } catch (e: any) {
      setSaveError(String(e?.message ?? e ?? '保存失败'));
    } finally {
      setSaving(false);
    }
  };

const commit = () => {
    if (!srcPoint) return;

    const pTgt = firstPointOnly(draftPoint)[0];
    if (!pTgt) return;

    setSaving(true);
    setSaveError('');

    try {
      const kind = String(selected?.kind ?? '').trim();
      const skind = String(selected?.skind ?? '').trim();

      const abbr = abbrNormalized;
      const tpId = `${worldPrefix}TPP${kind}${skind}_${abbr}`;

      const srcY = Number.isFinite(srcPoint.y as any) ? Number(srcPoint.y) : undefined;
      const tgtY = Number.isFinite(pTgt.y as any) ? Number(pTgt.y) : undefined;

      const elevation = srcY ?? toNumOrUndefined(srcElevInput);
      const TGTelevation = tgtY ?? toNumOrUndefined(tgtElevInput);

      const tags: Array<{ tagKey: string; tagValue: string }> = [];
      const land = String(info.land ?? '').trim();
      const uadm = String(info.uadm ?? '').trim();
      const uadmg = String(info.uadmg ?? '').trim();
      if (land) tags.push({ tagKey: 'Land', tagValue: land });
      if (uadm) tags.push({ tagKey: 'UAdm', tagValue: uadm });
      if (uadmg) tags.push({ tagKey: 'UAdmG', tagValue: uadmg });

      const wiki = String(info.wiki ?? '').trim();
      const extensions: Array<{ extGroup: string; extKey: string; extType: any; extValue: string }> = [];
      if (wiki) {
        extensions.push({ extGroup: 'link', extKey: 'wiki', extType: EXT_VALUE_TYPE_TEXT, extValue: wiki });
      }

      const res = bridgeRef.current.commitFeature({
        subType: '传送点',
        mode: 'point',
        coords: [{ x: srcPoint.x, z: srcPoint.z, y: srcPoint.y }],
        editorId: creatorId.trim(),
        values: {
          ID: tpId,
          Name: String(info.name ?? '').trim(),
          Kind: kind,
          SKind: skind,
          // SKind2 预留
          hub: String(info.hub ?? '').trim() || '',
          TGT_x: pTgt.x,
          TGT_z: pTgt.z,
          elevation: elevation ?? '',
          TGTelevation: TGTelevation ?? '',
        },
        groupInfo: {
          tags,
          extensions,
        },
      });

      if (!res.ok) {
        setSaveError(res.error || '保存失败');
        return;
      }

      bridgeRef.current.clearTempPoints();
      bridgeRef.current.exitWorkflowToSelector();
    } catch (e: any) {
      setSaveError(String(e?.message ?? e ?? '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  // -------- render --------
  if (step === 'creator') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav title={coreMessage('core.TeleportPointWorkflow.493b82be5daf')} showNext nextDisabled={!canGoNextFromCreator} onNext={() => setStep('info')} />

        <div className="space-y-2">
          <LabeledInput label={coreMessage('core.TeleportPointWorkflow.90906ba337e6')} value={creatorId} placeholder={coreMessage('core.TeleportPointWorkflow.599de8d03541')} onChange={(v) => setCreatorId(v)} />
          <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.8f5d3198db69')}</div>
        </div>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.TeleportPointWorkflow.1f39e23792f5')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canGoNextFromInfo}
          onPrev={() => setStep('creator')}
          onNext={() => {
            setStep('src');
          }}
        />

        <div className="space-y-3">
          <label className="block space-y-1">
            <div className="text-xs opacity-80">{wfRegistry.getWorkflowClassificationLabel(WF_KEY)}</div>
            <select
              className="w-full border p-1 rounded text-sm"
              value={info.typeKey}
              onChange={(e) => setInfo((prev) => ({ ...prev, typeKey: e.target.value }))}
              onMouseDownCapture={(e) => e.stopPropagation()}
              onPointerDownCapture={(e) => e.stopPropagation()}
              onTouchStartCapture={(e) => e.stopPropagation()}
            >
              <option value="">{coreMessage('core.TeleportPointWorkflow.b084edb35ac1')}</option>
              {typeOptions.map((o) => (
                <option key={`${o.kind}|${o.skind}`} value={`${o.kind}|${o.skind}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Name')} value={info.name} placeholder={coreMessage('core.TeleportPointWorkflow.6567667ffcfb')} onChange={(v) => setInfo((prev) => ({ ...prev, name: v }))} />

          <LabeledInput
            label={wfRegistry.getWorkflowAuxLabel(WF_KEY, 'abbr')}
            value={info.abbr}
            placeholder={coreMessage('core.TeleportPointWorkflow.b49ed3d5390c')}
            onChange={(v) => setInfo((prev) => ({ ...prev, abbr: v }))}
          />
          {info.abbr && abbrNormalized !== info.abbr.trim() ? (
            <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.4666a221feef')}<span className="font-mono">{abbrNormalized || '(空)'}</span>
            </div>
          ) : null}

          <label className="block space-y-1">
            <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'hub')}</div>
            <select
              className="w-full border p-1 rounded text-sm"
              value={String(info.hub ?? '')}
              onChange={(e) => setInfo((prev) => ({ ...prev, hub: e.target.value }))}
              onMouseDownCapture={(e) => e.stopPropagation()}
              onPointerDownCapture={(e) => e.stopPropagation()}
              onTouchStartCapture={(e) => e.stopPropagation()}
            >
              <option value="">{coreMessage('core.TeleportPointWorkflow.c7bcc6d27f3a')}</option>
              {hubOptions.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Land')}
            value={String(info.land ?? '')}
            placeholder={coreMessage('core.TeleportPointWorkflow.fa6762e13eee')}
            config={landUnitSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, land: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdm')}
            value={String(info.uadm ?? '')}
            placeholder={coreMessage('core.TeleportPointWorkflow.fa6762e13eee')}
            config={uadmLandmarkSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, uadm: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdmG')}
            value={String(info.uadmg ?? '')}
            placeholder={coreMessage('core.TeleportPointWorkflow.fa6762e13eee')}
            config={uadmGSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, uadmg: v }))}
          />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'wiki')}
            value={info.wiki ?? ''}
            placeholder={coreMessage('core.TeleportPointWorkflow.e98a62ef23bb')}
            onChange={(v) => setInfo((prev) => ({ ...prev, wiki: v }))}
          />

          {/* NEW: 目标 Warp 点（可选） */}
          <div className="space-y-1">
            <div className="text-xs opacity-80">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'TGTWarp')}</div>
            <input
              className="w-full border p-1 rounded text-sm"
              value={String(info.tgtWarpText ?? '')}
              placeholder={coreMessage('core.TeleportPointWorkflow.ebb6c117a61f')}
              onChange={(e) => {
                const v = e.target.value;
                setInfo((prev) => ({
                  ...prev,
                  tgtWarpText: v,
                  // 只要用户手动改动，就清空选中值，避免“假选中”
                  tgtWarpId: '',
                  tgtWarpName: '',
                }));
              }}
              onMouseDownCapture={(e) => e.stopPropagation()}
              onPointerDownCapture={(e) => e.stopPropagation()}
              onTouchStartCapture={(e) => e.stopPropagation()}
            />

            {warpPoolError ? <div className="text-xs text-rose-600">{coreMessage('core.TeleportPointWorkflow.889c9584f095')}{warpPoolError}</div> : null}

            {warpSuggestions.length ? (
              <div className="border rounded bg-white max-h-40 overflow-auto">
                {warpSuggestions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="w-full text-left px-2 py-1 text-sm hover:bg-gray-50"
                    onClick={() => {
                      setInfo((prev) => ({
                        ...prev,
                        tgtWarpText: `${p.name}(${p.id})`,
                        tgtWarpId: p.id,
                        tgtWarpName: p.name,
                      }));
                    }}
                  >
                    {p.name}(<span className="font-mono">{p.id}</span>)
                  </button>
                ))}
              </div>
            ) : null}

            {useWarpTarget ? (
              <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.d4102e5d06a3')}<span className="font-mono">{String(info.tgtWarpId)}</span>{coreMessage('core.TeleportPointWorkflow.7d9795bb2599')}</div>
            ) : null}
          </div>


          <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.7d02c9cb77d5')}<span className="font-mono">{worldPrefix}{coreMessage('core.TeleportPointWorkflow.bb9af644ff54')}{selected?.kind ?? '??'}{selected?.skind ?? '??'}_{abbrNormalized || '??'}</span>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'src') {
    const p0 = firstPointOnly(draftPoint)[0];
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.TeleportPointWorkflow.179b78515818')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canGoNextFromSrc}
          onPrev={() => {
            const p = firstPointOnly(bridgeRef.current.getTempPoints?.() ?? [])[0] ?? null;
            setSrcDraftPoint(p);
            setStep('info');
          }}
          onNext={applySrcPointAndNext}
        />

        <div className="space-y-2">
          <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.760c9280b7a4')}</div>

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'elevation')}
            value={srcElevInput}
            placeholder={coreMessage('core.TeleportPointWorkflow.db0a0a5eafba')}
            type="number"
            onChange={(v) => setSrcElevInput(v)}
          />

          <div className="text-xs text-gray-700">{coreMessage('core.TeleportPointWorkflow.07eae73a97d0')}{p0 ? <span className="font-mono">{`x=${p0.x}, z=${p0.z}${Number.isFinite(p0.y as any) ? `, y=${p0.y}` : ''}`}</span> : coreMessage('core.TeleportPointWorkflow.1182c5454f11')}
          </div>
        </div>
      </div>
    );
  }

  // step === 'tgt'
  const pTgt = firstPointOnly(draftPoint)[0];
  return (
    <div className="p-3 rounded border border-gray-300 bg-white">
      <TopNav
        title={coreMessage('core.TeleportPointWorkflow.24ab990468b1')}
        showPrev
        showNext
        prevDisabled={false}
        nextDisabled={!canCommit}
        onPrev={() => {
          const p = firstPointOnly(bridgeRef.current.getTempPoints?.() ?? [])[0] ?? null;
          setTgtDraftPoint(p);
          setStep('src');
        }}
        onNext={commit}
      />

      <div className="space-y-2">
        <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.e14abb1372c4')}</div>

        <LabeledInput
          label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'TGTelevation')}
          value={tgtElevInput}
          placeholder={coreMessage('core.TeleportPointWorkflow.db0a0a5eafba')}
          type="number"
          onChange={(v) => setTgtElevInput(v)}
        />

        <div className="text-xs text-gray-700">{coreMessage('core.TeleportPointWorkflow.07eae73a97d0')}{pTgt ? <span className="font-mono">{`x=${pTgt.x}, z=${pTgt.z}${Number.isFinite(pTgt.y as any) ? `, y=${pTgt.y}` : ''}`}</span> : coreMessage('core.TeleportPointWorkflow.1182c5454f11')}
        </div>

        {saveError ? <div className="text-xs text-red-600">{saveError}</div> : null}

        <div className="flex items-center gap-2 pt-1">
          <AppButton
            type="button"
            className={`px-3 py-1.5 rounded text-sm border ${saving ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}
            disabled={saving}
            onClick={() => {
              try {
                bridgeRef.current.exitWorkflowToSelector();
              } catch {
                // ignore
              }
            }}
          >{coreMessage('core.TeleportPointWorkflow.2cd0f3be8738')}</AppButton>

          <div className="text-xs text-gray-600">{coreMessage('core.TeleportPointWorkflow.6aed786f9027')}</div>
        </div>
      </div>
    </div>
  );
}

subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
