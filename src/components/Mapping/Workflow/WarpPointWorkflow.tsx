import {coreMessage} from '../../../i18n/web';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/WarpPointWorkflow.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint } from './WorkflowHost';
import * as wfRegistry from './workflowRegistryLabels';
import AppButton from '@/components/ui/AppButton';
import { EXT_VALUE_TYPE_TEXT, listCatalogClassOptions, type FeatureKey } from '@/legacy/formats/featureFormats';
import { HUB_RETURN_POINTS } from '@/components/Navigation/teleportHubReturnPoints';
import WorkflowFeatureSearchSelect, { type SearchSelectConfig } from './WorkflowFeatureSearchSelect';

const WF_KEY = 'wrp_point';

/**
 * WarpPointWorkflow（工作流：Warp点）
 * - 结构参照 NaturalLandWorkflow
 * - 仅点要素：第 3 页为“起点坐标”并写入 coordinate/elevation
 *
 * 关键字段：
 * - ID = WorldPrefix + 'WRP' + Kind + SKind + '_' + abbr
 * - WRPointI2D = “服内Warp名”（必填）
 * - tags: Land/UAdm/UAdmG
 * - extensions: link.wiki
 * - hub: 直属字段（可选）
 */

type Step = 'creator' | 'info' | 'src';

type InfoForm = {
  typeKey: string; // `${kind}|${skind}`
  name: string;
  abbr: string;

  hub?: string;
  land?: string;
  uadm?: string;
  uadmg?: string;
  wiki?: string;

  wrpI2D: string; // 服内Warp名（必填）
};

type Option = { kind: string; skind: string; label: string };

let WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();

let WORLD_ID_TO_CODE=applicationWorldCodeMap();

function worldPrefixFromWorldId(worldId: string) {
  const w = String(worldId ?? '').trim();
  const code = WORLD_ID_TO_CODE[w];
  if (Number.isFinite(code)) return WORLD_CODE_TO_PREFIX[code];
  if (/^[ZNHELY]$/i.test(w)) return w.toUpperCase();
  return 'Z';
}

function toNumOrUndefined(v: any): number | undefined {
  if (v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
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
  return [pts[0]];
}

type LabeledInputProps = {
  label: string;
  value: string;
  placeholder?: string;
  type?: 'text' | 'number';
  onChange: (v: string) => void;
};

function LabeledInput(props: LabeledInputProps) {
  const { label, value, placeholder, type, onChange } = props;
  return (
    <label className="block">
      <div className="text-xs text-gray-600 mb-1">{label}</div>
      <input
        className="w-full border rounded px-2 py-1 text-sm"
        value={value}
        placeholder={placeholder}
        type={type ?? 'text'}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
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
          >{coreMessage('core.WarpPointWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}

        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!nextDisabled}
            onClick={onNext}
            type="button"
          >{coreMessage('core.WarpPointWorkflow.acfc4e74a650')}</AppButton>
        ) : null}
      </div>
    </div>
  );
}

export default function WarpPointWorkflow(props: WorkflowComponentProps) {
  const { bridge, onExit } = props;

  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;

  const [step, setStep] = useState<Step>('creator');
  const [creatorId, setCreatorId] = useState<string>(bridge.getEditorId?.() ?? '');

  const [info, setInfo] = useState<InfoForm>({
    typeKey: 'NOM|NOM',
    name: '',
    abbr: '',
    hub: '',
    land: '',
    uadm: '',
    uadmg: '',
    wiki: '',
    wrpI2D: '',
  });

  const [srcElevInput, setSrcElevInput] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // draw state
  const draftPoint: WorldPoint[] = step === 'src' ? (bridge.getTempPoints?.() ?? []) : [];
  const [srcPoint, setSrcPoint] = useState<WorldPoint | null>(null);
  const [srcDraftPoint, setSrcDraftPoint] = useState<WorldPoint | null>(null);
  void onExit;
  void srcPoint;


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
      cacheKey: 'ISG_ADM_DBP_PLZ',
      filter: (fi: any) => {
        const cls = String(fi.Class ?? fi.class ?? '').trim();
        if (cls !== 'ISG') return false;
        const kind = String(fi.Kind ?? fi.Kind ?? fi?.tags?.Kind ?? fi?.tags?.Kind ?? '').trim();
        const skind = String(fi.SKind ?? fi.SKind ?? fi?.tags?.SKind ?? fi?.tags?.SKind ?? '').trim();
        return kind === 'ADM' && (skind === 'DBP' || skind === 'PLZ');
      },
      getId: (fi: any) => String(fi.ID ?? fi.PgonID ?? fi.pgonID ?? '').trim(),
      getName: (fi: any) => String(fi.Name ?? fi.PgonName ?? fi.pgonName ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );
  const worldPrefix = useMemo(() => worldPrefixFromWorldId(worldId), [worldId]);

  const kind = useMemo(() => String(info.typeKey.split('|')[0] ?? '').trim(), [info.typeKey]);
  const skind = useMemo(() => String(info.typeKey.split('|')[1] ?? '').trim(), [info.typeKey]);
  const abbrNormalized = useMemo(() => normalizeAbbr(info.abbr), [info.abbr]);

  const typeOptions: Option[] = useMemo(() => {
    // 仅列出 WRP
    const options = listCatalogClassOptions({ classCode: 'WRP', geom: '点' });
    return options.map((o) => ({ kind: o.kind, skind: o.skind, label: `${o.name}（${o.kind}/${o.skind}）` }));
  }, []);

  const hubOptions = useMemo(() => {
    // 从 HUB_RETURN_POINTS 中提取当前世界可用 hub；允许为空
    const list = HUB_RETURN_POINTS[worldId] ?? [];
    const s = new Set<string>();
    for (const p of list) {
      const h = String(p?.hub ?? '').trim();
      if (h) s.add(h);
    }
    return Array.from(s.values()).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
  }, [worldId]);

  // step enter effects
  useEffect(() => {
    if (nonEmpty(creatorId)) bridgeRef.current.setEditorId(creatorId.trim());
    if (step === 'creator' || step === 'info') {
      bridgeRef.current.suspendDrawMode();
      setSaveError('');
      return;
    }

    if (step === 'src') {
      bridgeRef.current.setDrawMode('point');
      const seed = srcDraftPoint ?? srcPoint;
      bridgeRef.current.setTempPoints(seed ? firstPointOnly([seed]) : []);
      setSaveError('');
      return;
    }
  }, [step, creatorId, srcDraftPoint, srcPoint]);

  // enforce single point
  useEffect(() => {
    if (step !== 'src') return;
    if (!Array.isArray(draftPoint)) return;
    if (draftPoint.length <= 1) return;
    bridgeRef.current.setTempPoints(firstPointOnly(draftPoint));
  }, [step, draftPoint.length]);

  const canGoNextFromCreator = useMemo(() => nonEmpty(creatorId), [creatorId]);
  const canGoNextFromInfo = useMemo(() => {
    if (!nonEmpty(info.name)) return false;
    if (!nonEmpty(abbrNormalized)) return false;
    if (!nonEmpty(info.wrpI2D)) return false;
    if (!kind || !skind) return false;
    return true;
  }, [info.name, abbrNormalized, info.wrpI2D, kind, skind]);

  const hasDraftPoint = useMemo(() => Array.isArray(draftPoint) && draftPoint.length >= 1, [draftPoint.length]);
  const canCommit = useMemo(() => canGoNextFromInfo && hasDraftPoint && !saving, [canGoNextFromInfo, hasDraftPoint, saving]);

  const commit = () => {
    const p0 = firstPointOnly(draftPoint)[0];
    if (!p0) return;
    setSrcPoint(p0);
    setSaving(true);
    setSaveError('');

    try {
      const abbr = abbrNormalized;
      const wrId = `${worldPrefix}WRP${kind}${skind}_${abbr}`;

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

      const res = bridgeRef.current.commitFeature({
        subType: 'Warp点' as FeatureKey,
        mode: 'point',
        coords: [{ x: p0.x, z: p0.z, y: p0.y }],
        editorId: creatorId.trim(),
        values: {
          ID: wrId,
          WRPointI2D: String(info.wrpI2D ?? '').trim(),
          Name: String(info.name ?? '').trim(),
          Kind: kind,
          SKind: skind,
          hub: String(info.hub ?? '').trim() || '',
          elevation: elevation ?? '',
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

  // ------------------------------
  // render
  // ------------------------------

  if (step === 'creator') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav title={coreMessage('core.WarpPointWorkflow.2791db1c9af1')} showNext nextDisabled={!canGoNextFromCreator} onNext={() => setStep('info')} />
        <div className="space-y-2">
          <LabeledInput label={coreMessage('core.WarpPointWorkflow.283e9e840f49')} value={creatorId} placeholder={coreMessage('core.WarpPointWorkflow.2e7a57faee26')} onChange={setCreatorId} />
          <div className="text-xs text-gray-600">{coreMessage('core.WarpPointWorkflow.2af6684e246a')}</div>
        </div>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.WarpPointWorkflow.4f860c3f9f8a')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canGoNextFromInfo}
          onPrev={() => setStep('creator')}
          onNext={() => setStep('src')}
        />

        <div className="space-y-2">
          <label className="block">
            <div className="text-xs text-gray-600 mb-1">{coreMessage('core.WarpPointWorkflow.2ff5a40d4071')}</div>
            <select
              className="w-full border rounded px-2 py-1 text-sm"
              value={info.typeKey}
              onChange={(e) => setInfo((s) => ({ ...s, typeKey: e.target.value }))}
            >
              {typeOptions.map((o) => (
                <option key={`${o.kind}|${o.skind}`} value={`${o.kind}|${o.skind}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Name')} value={info.name} placeholder={coreMessage('core.WarpPointWorkflow.c1d4b5b8b2d3')} onChange={(v) => setInfo((s) => ({ ...s, name: v }))} />
          <LabeledInput label={wfRegistry.getWorkflowAuxLabel(WF_KEY, 'abbr')} value={info.abbr} placeholder={coreMessage('core.WarpPointWorkflow.85ec4bc3256c')} onChange={(v) => setInfo((s) => ({ ...s, abbr: v }))} />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'WRPointI2D')}
            value={info.wrpI2D}
            placeholder={coreMessage('core.WarpPointWorkflow.675805262cd7')}
            onChange={(v) => setInfo((s) => ({ ...s, wrpI2D: v }))}
          />

          <label className="block">
            <div className="text-xs text-gray-600 mb-1">{wfRegistry.getWorkflowFieldLabel(WF_KEY, 'hub')}</div>
            <select
              className="w-full border rounded px-2 py-1 text-sm"
              value={String(info.hub ?? '')}
              onChange={(e) => setInfo((s) => ({ ...s, hub: e.target.value }))}
            >
              <option value="">{coreMessage('core.WarpPointWorkflow.c7bcc6d27f3a')}</option>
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
            placeholder={coreMessage('core.WarpPointWorkflow.fa6762e13eee')}
            config={landUnitSearchCfg}
            onChange={(v) => setInfo((s) => ({ ...s, land: v }))}
          />
          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdm')}
            value={String(info.uadm ?? '')}
            placeholder={coreMessage('core.WarpPointWorkflow.fa6762e13eee')}
            config={uadmLandmarkSearchCfg}
            onChange={(v) => setInfo((s) => ({ ...s, uadm: v }))}
          />
          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdmG')}
            value={String(info.uadmg ?? '')}
            placeholder={coreMessage('core.WarpPointWorkflow.fa6762e13eee')}
            config={uadmGSearchCfg}
            onChange={(v) => setInfo((s) => ({ ...s, uadmg: v }))}
          />
          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'wiki')} value={String(info.wiki ?? '')} placeholder={coreMessage('core.WarpPointWorkflow.c60d167b3367')} onChange={(v) => setInfo((s) => ({ ...s, wiki: v }))} />
        </div>
      </div>
    );
  }

  // step === 'src'
  const p0 = firstPointOnly(draftPoint)[0];

  return (
    <div className="p-3 rounded border border-gray-300 bg-white">
      <TopNav
        title={coreMessage('core.WarpPointWorkflow.3860764cc6ea')}
        showPrev
        showNext
        prevDisabled={false}
        nextDisabled={!canCommit}
        onPrev={() => {
          const p = firstPointOnly(bridgeRef.current.getTempPoints?.() ?? [])[0] ?? null;
          setSrcDraftPoint(p);
          setSrcPoint(p);
          setStep('info');
        }}
        onNext={commit}
      />

      <div className="space-y-2">
        <div className="text-xs text-gray-600">{coreMessage('core.WarpPointWorkflow.8f2f76d683cd')}</div>

        <LabeledInput
          label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'elevation')}
          value={srcElevInput}
          placeholder={coreMessage('core.WarpPointWorkflow.db0a0a5eafba')}
          type="number"
          onChange={(v) => setSrcElevInput(v)}
        />

        <div className="text-xs text-gray-700">{coreMessage('core.WarpPointWorkflow.07eae73a97d0')}{p0 ? <span className="font-mono">{`x=${p0.x}, z=${p0.z}${Number.isFinite(p0.y as any) ? `, y=${p0.y}` : ''}`}</span> : coreMessage('core.WarpPointWorkflow.1182c5454f11')}
        </div>

        {saveError ? <div className="text-xs text-red-600">{saveError}</div> : null}

        <div className="flex items-center gap-2 pt-1">
          <AppButton
            type="button"
            className="px-3 py-1.5 rounded text-sm border hover:bg-gray-50"
            onClick={() => {
              try {
                bridgeRef.current.exitWorkflowToSelector();
              } catch {
                // ignore
              }
            }}
          >{coreMessage('core.WarpPointWorkflow.2cd0f3be8738')}</AppButton>
          <div className="text-xs text-gray-600">{coreMessage('core.WarpPointWorkflow.6aed786f9027')}</div>
        </div>
      </div>
    </div>
  );
}

subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
