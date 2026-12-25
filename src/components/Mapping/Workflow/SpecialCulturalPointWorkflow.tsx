import {coreMessage} from '../../../i18n/web';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/SpecialCulturalPointWorkflow.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint } from './WorkflowHost';
import * as wfRegistry from './workflowRegistryLabels';
import AppButton from '@/components/ui/AppButton';
import {
  EXT_VALUE_TYPE_OPTIONS,
  EXT_VALUE_TYPE_TEXT,
  type ExtValueType,
  listCatalogKindOptions,
} from '@/legacy/formats/featureFormats';
import WorkflowFeatureSearchSelect, { type SearchSelectConfig } from './WorkflowFeatureSearchSelect';

const WF_KEY = 'adm_point_special';

/**
 * SpecialCulturalPointWorkflow（工作流：特殊人文点要素）
 *
 * 基于 NaturalLandWorkflow 的结构：
 * 1) 填写者信息（CreateBy）
 * 2) 信息填写（Kind=ADM 下所有点要素：选择 SKind/SKind2 + 名称/简称/命名者/wiki + 额外可选字段 + extensions）
 * 3) ISP（地物点）绘制：完成后写入固定图层，并退出回到快捷测绘主页面
 */

type Step = 'creator' | 'info' | 'draw';

type InfoForm = {
  typeKey: string; // `${skind}|${skind2}`
  name: string;
  abbr: string;
  nomenclator: string;
  wiki?: string;

  brief?: string; // 简介
  // optional
  land?: string; // 所属大陆(一级)
  uadm?: string; // 所属上级要素
  pop?: string; // 参与人员
  event?: string; // 事件或类型
};

type ExtensionItem = {
  extGroup: string;
  extKey: string;
  extType: ExtValueType;
  extValue: string;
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
          >{coreMessage('core.SpecialCulturalPointWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}
        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!nextDisabled}
            onClick={onNext}
            type="button"
          >{coreMessage('core.SpecialCulturalPointWorkflow.acfc4e74a650')}</AppButton>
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

function LabeledBriefInput(props: LabeledInputProps) {
  const { label, value, placeholder, onChange } = props;
  return (
    <label className="block space-y-1">
      <div className="text-xs opacity-80">{label}</div>
      <textarea
        className="w-full border p-2 rounded text-sm h-28 resize-none"
        value={value}
        placeholder={placeholder}
        rows={4}
        onChange={(e) => onChange(e.target.value.replace(/\r\n/g, '\n').replace(/\r/g, '\n'))}
        onMouseDownCapture={(e) => e.stopPropagation()}
        onPointerDownCapture={(e) => e.stopPropagation()}
        onTouchStartCapture={(e) => e.stopPropagation()}
      />
    </label>
  );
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

export default function SpecialCulturalPointWorkflow(props: WorkflowComponentProps) {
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
    nomenclator: '',
    wiki: '',
    
    brief: '',land: '',
    uadm: '',
    pop: '',
    event: '',
  });
  const [extItems, setExtItems] = useState<ExtensionItem[]>([]);

  // Page 3
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>('');

  const worldPrefix = useMemo(() => resolveWorldPrefix(bridge.getCurrentWorldId?.() ?? ''), [bridge]);

  // ===== 复用检索组件：所属上级要素（ADM）/ 所属地理单元 =====
  const uadmAdmAnySearchCfg: SearchSelectConfig = useMemo(
    () => ({
      cacheKey: 'ADM_ANY',
      filter: (fi: any) => {
        const kind = String(fi.Kind ?? fi.Kind ?? fi.Kind ?? fi.Kind ?? fi?.tags?.Kind ?? '').trim();
        return kind === 'ADM';
      },
      getId: (fi: any) => String(fi.ID ?? fi.ID ?? fi.ID ?? '').trim(),
      getName: (fi: any) => String(fi.Name ?? fi.Name ?? fi.Name ?? '').trim(),
      formatOption: (name, id) => `${name}(${id})`,
    }),
    []
  );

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
  const kind = 'ADM';

  const typeOptions = useMemo(() => {
    return listCatalogKindOptions({ kind, geom: '点' });
  }, []);

  const selected = useMemo(() => {
    const key = String(info.typeKey ?? '');
    if (!key) return null;
    const [skind, skind2] = key.split('|');
    return typeOptions.find((o) => o.skind === skind && o.skind2 === skind2) ?? null;
  }, [info.typeKey, typeOptions]);

  useEffect(() => {
    if (nonEmpty(creatorId)) {
      bridgeRef.current.setEditorId(creatorId.trim());
    }

    if (step !== 'draw') {
      bridgeRef.current.suspendDrawMode();
      setSaveError('');
      return;
    }

    bridgeRef.current.setDrawMode('point');
  }, [step, creatorId]);

  const canGoNextFromCreator = useMemo(() => nonEmpty(creatorId), [creatorId]);
  const abbrNormalized = useMemo(() => normalizeAbbr(info.abbr), [info.abbr]);

  const canGoNextFromInfo = useMemo(() => {
    return nonEmpty(info.typeKey) && nonEmpty(info.name) && nonEmpty(abbrNormalized);
  }, [info.typeKey, info.name, abbrNormalized]);

  const draftPoint: WorldPoint[] = step === 'draw' ? (bridge.getTempPoints?.() ?? []) : [];

  const canCommit = useMemo(() => {
    return canGoNextFromInfo && Array.isArray(draftPoint) && draftPoint.length >= 1 && !saving;
  }, [canGoNextFromInfo, draftPoint.length, saving]);

  const addExtensionRow = () => {
    setExtItems((prev) => [...prev, { extGroup: '', extKey: '', extType: EXT_VALUE_TYPE_TEXT, extValue: '' }]);
  };

  const updateExtensionRow = (idx: number, patch: Partial<ExtensionItem>) => {
    setExtItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeExtensionRow = (idx: number) => {
    setExtItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const commit = () => {
    if (!canCommit) return;
    setSaving(true);
    setSaveError('');

    try {
      const pts = firstPointOnly(bridgeRef.current.getTempPoints?.() ?? []);
      const coords = (Array.isArray(pts) ? pts : []) as any;
      if (coords.length < 1) {
        setSaveError(coreMessage('core.SpecialCulturalPointWorkflow.d3b78912935f'));
        return;
      }

      const skind = String(selected?.skind ?? '').trim();
      const skind2 = String(selected?.skind2 ?? '').trim();
      if (!skind || !skind2) {
        setSaveError(coreMessage('core.SpecialCulturalPointWorkflow.2bd8a1bca5a6'));
        return;
      }

      // 按需求：ID = World + ADM + DBZ + SKind2 + _ + 字符简称
      const pointId = `${worldPrefix}${kind}DBZ${skind2}_${abbrNormalized}`;

      // extensions: 先写入 link.wiki / character.event，再拼接用户自定义条目
      const extList: ExtensionItem[] = [];
      const wiki = String(info.wiki ?? '').trim();
      if (wiki) {
        extList.push({ extGroup: 'link', extKey: 'wiki', extType: EXT_VALUE_TYPE_TEXT, extValue: wiki });
      }

      const brief = String(info.brief ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
      if (brief) {
        extList.push({ extGroup: 'character', extKey: 'brief', extType: EXT_VALUE_TYPE_TEXT, extValue: brief });
      }
      const event = String(info.event ?? '').trim();
      if (event) {
        extList.push({ extGroup: 'character', extKey: 'event', extType: EXT_VALUE_TYPE_TEXT, extValue: event });
      }
      for (const it of extItems ?? []) {
        const g = String(it.extGroup ?? '').trim();
        const k = String(it.extKey ?? '').trim();
        if (!g || !k) continue;
        if (g === 'link' && k === 'wiki') continue;
        if (g === 'character' && k === 'brief') continue;
        if (g === 'character' && k === 'event') continue;
        extList.push({
          extGroup: g,
          extKey: k,
          extType: (it.extType ?? EXT_VALUE_TYPE_TEXT) as ExtValueType,
          extValue: String(it.extValue ?? ''),
        });
      }

      const tags: Array<{ tagKey: string; tagValue: string }> = [
        
      ];
      // tags：nomenclator 可选（若填写则写入 tags.nomenclator）
      const nom = String(info.nomenclator ?? '').trim();
      if (nom) tags.push({ tagKey: 'nomenclator', tagValue: nom });


      const land = String(info.land ?? '').trim();
      const uadm = String(info.uadm ?? '').trim();
      const pop = String(info.pop ?? '').trim();

      if (land) tags.push({ tagKey: 'Land', tagValue: land });
      if (uadm) tags.push({ tagKey: 'UAdm', tagValue: uadm });
      if (pop) tags.push({ tagKey: 'Pop', tagValue: pop });

      const res = bridgeRef.current.commitFeature({
        subType: '地物点',
        mode: 'point',
        coords,
        editorId: creatorId.trim(),
        values: {
          ID: pointId,
          Name: String(info.name ?? '').trim(),
          Kind: kind,
          SKind: skind,
          SKind2: skind2,
        },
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

      bridgeRef.current.clearTempPoints();
      bridgeRef.current.exitWorkflowToSelector();
    } catch (e: any) {
      setSaveError(String(e?.message ?? e ?? '保存失败'));
    } finally {
      setSaving(false);
    }
  };

  if (step === 'creator') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav title={coreMessage('core.SpecialCulturalPointWorkflow.315231340b18')} showNext nextDisabled={!canGoNextFromCreator} onNext={() => setStep('info')} />

        <div className="space-y-2">
          <LabeledInput label={coreMessage('core.SpecialCulturalPointWorkflow.90906ba337e6')} value={creatorId} placeholder={coreMessage('core.SpecialCulturalPointWorkflow.599de8d03541')} onChange={(v) => setCreatorId(v)} />
          <div className="text-xs text-gray-600">{coreMessage('core.SpecialCulturalPointWorkflow.8f5d3198db69')}</div>
        </div>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.SpecialCulturalPointWorkflow.9d81fda98433')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canGoNextFromInfo}
          onPrev={() => setStep('creator')}
          onNext={() => setStep('draw')}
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
              <option value="">{coreMessage('core.SpecialCulturalPointWorkflow.b084edb35ac1')}</option>
              {typeOptions.map((o) => (
                <option key={`${o.skind}|${o.skind2}`} value={`${o.skind}|${o.skind2}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Name')} value={info.name} placeholder={coreMessage('core.SpecialCulturalPointWorkflow.be06d9c1f28f')} onChange={(v) => setInfo((prev) => ({ ...prev, name: v }))} />

          <LabeledInput
            label={wfRegistry.getWorkflowAuxLabel(WF_KEY, 'abbr')}
            value={info.abbr}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.b49ed3d5390c')}
            onChange={(v) => setInfo((prev) => ({ ...prev, abbr: v }))}
          />
          {info.abbr && abbrNormalized !== info.abbr.trim() ? (
            <div className="text-xs text-gray-600">{coreMessage('core.SpecialCulturalPointWorkflow.4666a221feef')}<span className="font-mono">{abbrNormalized || '(空)'}</span>
            </div>
          ) : null}

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'nomenclator')}
            value={info.nomenclator}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.fa70923deb76')}
            onChange={(v) => setInfo((prev) => ({ ...prev, nomenclator: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Land')}
            value={String(info.land ?? '')}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.fa6762e13eee')}
            config={landUnitSearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, land: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridge}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdm')}
            value={String(info.uadm ?? '')}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.59c3ac214897')}
            config={uadmAdmAnySearchCfg}
            onChange={(v) => setInfo((prev) => ({ ...prev, uadm: v }))}
          />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Pop')}
            value={info.pop ?? ''}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.29ade9bd8460')}
            onChange={(v) => setInfo((prev) => ({ ...prev, pop: v }))}
          />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'event')}
            value={info.event ?? ''}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.6204f2e3e4b7')}
            onChange={(v) => setInfo((prev) => ({ ...prev, event: v }))}
          />

          <LabeledInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'wiki')}
            value={info.wiki ?? ''}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.e98a62ef23bb')}
            onChange={(v) => setInfo((prev) => ({ ...prev, wiki: v }))}
          />



          <LabeledBriefInput
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'brief')}
            value={info.brief ?? ''}
            placeholder={coreMessage('core.SpecialCulturalPointWorkflow.e7ccc8d59f80')}
            onChange={(v) => setInfo((prev) => ({ ...prev, brief: v }))}
          />
          {/* extensions */}
          <div className="border rounded p-2 bg-gray-50">
            <div className="flex items-center justify-between mb-2">
              <div className="text-sm font-semibold">{coreMessage('core.SpecialCulturalPointWorkflow.f9531b3f1fc9')}</div>
              <AppButton type="button" className="px-2 py-1 text-sm rounded border hover:bg-white" onClick={addExtensionRow}>{coreMessage('core.SpecialCulturalPointWorkflow.4800e96e8320')}</AppButton>
            </div>

            {extItems.length === 0 ? (
              <div className="text-xs text-gray-600">{coreMessage('core.SpecialCulturalPointWorkflow.d08cfd6f6762')}</div>
            ) : (
              <div className="space-y-2">
                {extItems.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-3">
                      <LabeledInput label={coreMessage('core.SpecialCulturalPointWorkflow.22701c950494')} value={it.extGroup} placeholder={coreMessage('core.SpecialCulturalPointWorkflow.742c20154fcc')} onChange={(v) => updateExtensionRow(idx, { extGroup: v })} />
                    </div>
                    <div className="col-span-3">
                      <LabeledInput label={coreMessage('core.SpecialCulturalPointWorkflow.ccd742195c24')} value={it.extKey} placeholder={coreMessage('core.SpecialCulturalPointWorkflow.708e814d0b2d')} onChange={(v) => updateExtensionRow(idx, { extKey: v })} />
                    </div>
                    <div className="col-span-3">
                      <label className="block space-y-1">
                        <div className="text-xs opacity-80">{coreMessage('core.SpecialCulturalPointWorkflow.e659c05e3760')}</div>
                        <select
                          className="w-full border p-1 rounded text-sm"
                          value={it.extType}
                          onChange={(e) => updateExtensionRow(idx, { extType: e.target.value as ExtValueType })}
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
                    </div>
                    <div className="col-span-2">
                      <LabeledInput
                        label={coreMessage('core.SpecialCulturalPointWorkflow.a1b7aa4776ff')}
                        value={it.extValue}
                        placeholder={it.extType === 'null' ? coreMessage('core.SpecialCulturalPointWorkflow.7ef0c6a6837e') : '...'}
                        onChange={(v) => updateExtensionRow(idx, { extValue: v })}
                      />
                    </div>
                    <div className="col-span-1">
                      <AppButton
                        type="button"
                        className="w-full px-2 py-1 text-sm rounded border bg-white hover:bg-gray-100"
                        onClick={() => removeExtensionRow(idx)}
                        title={coreMessage('core.SpecialCulturalPointWorkflow.2f9daa828907')}
                      >
                        ✕
                      </AppButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="text-xs text-gray-600">{coreMessage('core.SpecialCulturalPointWorkflow.ec42f4f4cf99')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded border border-gray-300 bg-white">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="text-sm font-semibold">{coreMessage('core.SpecialCulturalPointWorkflow.71b7df501f12')}</div>
        <div className="flex items-center gap-2">
          <AppButton
            type="button"
            className="px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 hover:bg-gray-100"
            onClick={() => setStep('info')}
          >{coreMessage('core.SpecialCulturalPointWorkflow.572cf45ba436')}</AppButton>

          <AppButton
            type="button"
            className={`px-3 py-1.5 rounded text-sm border ${
              canCommit
                ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-200'
            }`}
            disabled={!canCommit}
            onClick={commit}
            title={!canGoNextFromInfo ? coreMessage('core.SpecialCulturalPointWorkflow.d8378a4dfedd') : (draftPoint?.length ?? 0) < 1 ? coreMessage('core.SpecialCulturalPointWorkflow.bb63a07fbd0d') : saving ? coreMessage('core.SpecialCulturalPointWorkflow.a1a1720d3eb5') : coreMessage('core.SpecialCulturalPointWorkflow.d727f7fa45f7')}
          >
            {saving ? coreMessage('core.SpecialCulturalPointWorkflow.917b1c1f18d0') : coreMessage('core.SpecialCulturalPointWorkflow.c0b3fbff51cc')}
          </AppButton>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs text-gray-600">{coreMessage('core.SpecialCulturalPointWorkflow.3579dfcc08c5')}</div>

        <div className="text-xs text-gray-700">{coreMessage('core.SpecialCulturalPointWorkflow.62f441bd973d')}<div className="mt-1 font-mono text-xs break-all">{coreMessage('core.SpecialCulturalPointWorkflow.bcd70e6e0624')}{worldPrefix}{kind}{coreMessage('core.SpecialCulturalPointWorkflow.75f9365f9131')}{selected?.skind2 || '...'}_{abbrNormalized || '...'}
          </div>
        </div>

        <div className="text-xs text-gray-700">{coreMessage('core.SpecialCulturalPointWorkflow.9712a0b450ac')}<span className="font-mono">{Array.isArray(draftPoint) ? draftPoint.length : 0}</span>
          <AppButton
            type="button"
            className="ml-2 px-2 py-1 text-sm rounded border bg-white hover:bg-gray-100"
            onClick={() => {
              bridgeRef.current.clearTempPoints();
            }}
          >{coreMessage('core.SpecialCulturalPointWorkflow.b5c4f91f1ee4')}</AppButton>
        </div>

        {saveError ? <div className="text-xs text-red-600">{saveError}</div> : null}
      </div>
    </div>
  );
}

subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
