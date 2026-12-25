import {coreMessage} from '../../../i18n/web';
import {DatasetInput} from '@/configStudio/DatasetInput';
import { applicationWorldCodeMap, applicationWorldPrefixMap, subscribeApplication } from '@/core/project/applicationRuntime';
// File: src/components/Mapping/Workflow/TradePointWorkflow.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WorkflowComponentProps, WorldPoint } from './WorkflowHost';
import {specializedFormLabels} from './specialized/formLabels';
import AppButton from '@/components/ui/AppButton';
import TradeEntryTypeSelect, { type TradeEntryType } from '../SpecialInput/TradeEntryTypeSelect';
import { EXT_VALUE_TYPE_TEXT, type FeatureKey } from '@/components/Common/featurePrimitives';
import {externalRolePaths} from '@/configStudio/externalBindings';
import {workflowCategoryOptions} from '@/configStudio/workflowCategoryOptions';
import {specializedReferenceSearch} from './specialized/referenceSearch';
import WorkflowFeatureSearchSelect, { type SearchSelectConfig } from './WorkflowFeatureSearchSelect';

const WF_KEY = 'trp_point';

/**
 * TradePointWorkflow（工作流：交易点）
 *
 * 结构对齐 NaturalLandWorkflow（多页表单 + 绘制并写入固定图层），并借鉴 TeleportPointWorkflow 的“粗检索选择”交互。
 *
 * 页面：
 * 1) 填写者信息（CreateBy）
 * 2) 信息填写（Kind/SKind + 名称/简称 + 归属单元/聚落/wiki/交互方式 + Brief）
 * 3) Trade 信息填写（Trade 组；OfferItems/ReceiveItems 子组）
 * 4) 交易点点坐标（point；写入 coordinate + elevation）
 */

type Step = 'creator' | 'info' | 'trade' | 'point';

type InfoForm = {
  typeKey: string; // `${kind}|${skind}`
  name: string;
  abbr: string;

  landId?: string;
  uadmId?: string;
  uadmgId?: string;

  wiki?: string;
  interaction?: string;
  situation?: string;

  brief?: string;
};

type TradeItem = {
  Name: string;
  Img?: string;
  Count: string; // 以字符串存储，提交时转 number
  ItemID?: string;
  Brief?: string;

  // UI 辅助：Img 输入与选择
  ImgText?: string;
};

type TradeGroup = {
  TradeNum: number;
  EntryType: TradeEntryType;
  Note?: string;
  OfferItems: TradeItem[];
  ReceiveItems: TradeItem[];
};

let WORLD_ID_TO_CODE=applicationWorldCodeMap();

let WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();

function resolveWorldPrefix(worldIdRaw: string): string {
  const w = String(worldIdRaw ?? '').trim();
  if (!w) return 'Z';

  const asNum = Number(w);
  if (Number.isFinite(asNum) && WORLD_CODE_TO_PREFIX[asNum as any]) return WORLD_CODE_TO_PREFIX[asNum];

  const code = WORLD_ID_TO_CODE[w];
  if (Number.isFinite(code)) return WORLD_CODE_TO_PREFIX[code];

  if (/^[ZNHELY]$/i.test(w)) return w.toUpperCase();
  return 'Z';
}

function nonEmpty(s: any) {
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

function toNumOrEmpty(raw: string) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  const n = Number(s);
  return Number.isFinite(n) ? n : '';
}

type TopNavProps = {
  title: string;
  showPrev?: boolean;
  showNext?: boolean;
  showExit?: boolean;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onExit?: () => void;
};

function TopNav(props: TopNavProps) {
  const { title, showPrev, showNext, showExit, prevDisabled, nextDisabled, onPrev, onNext, onExit } = props;
  return (
    <div className="flex items-center justify-between gap-2 mb-3">
      <div className="text-sm font-semibold">{title}</div>
      <div className="flex items-center gap-2">
        {showExit ? (
          <AppButton
            className="px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 hover:bg-gray-100"
            type="button"
            onClick={onExit}
          >{coreMessage('core.TradePointWorkflow.572cf45ba436')}</AppButton>
        ) : null}
        {showPrev ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              prevDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!prevDisabled}
            onClick={onPrev}
            type="button"
          >{coreMessage('core.TradePointWorkflow.da336fdc0dbd')}</AppButton>
        ) : null}
        {showNext ? (
          <AppButton
            className={`px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-900 ${
              nextDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
            }`}
            disabled={!!nextDisabled}
            onClick={onNext}
            type="button"
          >{coreMessage('core.TradePointWorkflow.acfc4e74a650')}</AppButton>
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

type LabeledTextareaProps = {
  label: string;
  value: string;
  placeholder?: string;
  rows?: number;
  onChange: (v: string) => void;
};

function LabeledTextarea(props: LabeledTextareaProps) {
  const { label, value, placeholder, rows, onChange } = props;
  return (
    <label className="block space-y-1">
      <div className="text-xs opacity-80">{label}</div>
      <textarea
        className="w-full border p-1 rounded text-sm min-h-[80px]"
        rows={rows}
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

type ImgOption = { key: string; value: string; label: string };
const IMG_OPTIONS: ImgOption[] = [];

function matchImg(o: ImgOption, q: string) {
  const s = q.toLowerCase();
  return o.key.toLowerCase().includes(s) || o.value.toLowerCase().includes(s) || o.label.toLowerCase().includes(s);
}

function isDirectImgPath(v: string): boolean {
  const s = String(v ?? '').trim();
  if (!s) return false;
  return /^https?:\/\//i.test(s);
}

function ensureTradeItem(): TradeItem {
  return { Name: '', Img: '', ImgText: '', Count: '1', ItemID: '', Brief: '' };
}

export default function TradePointWorkflow(props: WorkflowComponentProps) {
  const wfRegistry=specializedFormLabels(props.bridge);
  const { bridge } = props;

  const bridgeRef = useRef(bridge);
  useEffect(() => {
    bridgeRef.current = bridge;
  }, [bridge]);

  const [step, setStep] = useState<Step>('creator');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [dataset,setDataset]=useState<string|undefined>();

  const worldId = bridge.getCurrentWorldId?.() ?? 'zth';
  const worldPrefix = useMemo(() => resolveWorldPrefix(worldId), [worldId]);

  // Page 1
  const [creatorId, setCreatorId] = useState<string>(() => (bridgeRef.current.getEditorId?.() ?? '').trim());

  // Page 2
  const [info, setInfo] = useState<InfoForm>({
    typeKey: '',
    name: '',
    abbr: '',
    landId: '',
    uadmId: '',
    uadmgId: '',
    wiki: '',
    interaction: '',
    situation: '',
    brief: '',
  });

  const [tradeGroups, setTradeGroups] = useState<TradeGroup[]>(() => [
    {
      TradeNum: 1,
      EntryType: 'trade',
      Note: '',
      OfferItems: [ensureTradeItem()],
      ReceiveItems: [ensureTradeItem()],
    },
  ]);

  // Page 4
  const [elevInput, setElevInput] = useState('');

  // 关键修复点：绘制页不要 useMemo 缓存草稿点序，直接读取 bridge.getTempPoints()
  const draftPoint: WorldPoint[] = step === 'point' ? (bridge.getTempPoints?.() ?? []) : [];

  const captureContext=bridge.getCaptureContext?.();
  const typeOptions=useMemo(()=>captureContext?workflowCategoryOptions(captureContext.config,externalRolePaths(captureContext.config,captureContext.workflow,'tradePoint')).map(option=>({...option,kind:option.path.kind??'',skind:option.path.skind??'',skind2:option.path.skind2??''})):[],[captureContext?.config,captureContext?.workflow]);

  const landUnitSearchCfg:SearchSelectConfig=useMemo(()=>specializedReferenceSearch(bridge,'landUnit'),[captureContext?.config,captureContext?.workflow]);
  const uadmLandmarkSearchCfg:SearchSelectConfig=useMemo(()=>specializedReferenceSearch(bridge,'settlementPoint'),[captureContext?.config,captureContext?.workflow]);
  const uadmGSearchCfg:SearchSelectConfig=useMemo(()=>specializedReferenceSearch(bridge,'settlementArea'),[captureContext?.config,captureContext?.workflow]);
  const selectedType=useMemo(()=>typeOptions.find(option=>option.value===info.typeKey)??null,[info.typeKey,typeOptions]);

  const abbrNormalized = useMemo(() => normalizeAbbr(info.abbr), [info.abbr]);

  const canGoNextFromCreator = useMemo(() => nonEmpty(creatorId), [creatorId]);
  const canGoNextFromInfo = useMemo(() => {
    return nonEmpty(creatorId) && Boolean(selectedType) && nonEmpty(info.name) && nonEmpty(abbrNormalized);
  }, [creatorId, selectedType, info.name, abbrNormalized]);

  const canGoNextFromTrade = useMemo(() => {
    if (!canGoNextFromInfo) return false;
    for (const tg of tradeGroups ?? []) {
      if (!Number.isFinite(tg.TradeNum)) return false;
      if (!Array.isArray(tg.OfferItems) || tg.OfferItems.length < 1) return false;
      if (!Array.isArray(tg.ReceiveItems) || tg.ReceiveItems.length < 1) return false;
      for (const it of tg.OfferItems) {
        if (!nonEmpty(it.Name)) return false;
        if (!nonEmpty(it.Count)) return false;
      }
      for (const it of tg.ReceiveItems) {
        if (!nonEmpty(it.Name)) return false;
        if (!nonEmpty(it.Count)) return false;
      }
    }
    return true;
  }, [tradeGroups, canGoNextFromInfo]);

  const hasDraftPoint = useMemo(() => Array.isArray(draftPoint) && draftPoint.length >= 1, [draftPoint.length]);
  const canCommit = useMemo(() => canGoNextFromTrade && hasDraftPoint && !saving, [canGoNextFromTrade, hasDraftPoint, saving]);

  useEffect(() => {
    if (nonEmpty(creatorId)) {
      bridgeRef.current.setEditorId?.(creatorId.trim());
    }

    if (step !== 'point') {
      bridgeRef.current.suspendDrawMode?.();
      setSaveError('');
      return;
    }

    bridgeRef.current.setDrawMode('point');
    setSaveError('');
  }, [step, creatorId]);

  useEffect(() => {
    if (step !== 'point') return;
    if (!Array.isArray(draftPoint)) return;
    if (draftPoint.length <= 1) return;
    bridgeRef.current.setTempPoints(firstPointOnly(draftPoint));
  }, [step, draftPoint.length]);

  const computedIdPreview = useMemo(() => {
    const kind = String(selectedType?.kind ?? '??');
    const skind = String(selectedType?.skind ?? '??');
    return `${worldPrefix}TRP${kind}${skind}_${abbrNormalized || '??'}`;
  }, [worldPrefix, selectedType, abbrNormalized]);

  const addTradeGroup = () => {
    setTradeGroups((prev) => {
      const nextNum = (prev?.length ?? 0) + 1;
      return [
        ...(prev ?? []),
        {
          TradeNum: nextNum,
          EntryType: 'trade',
          Note: '',
          OfferItems: [ensureTradeItem()],
          ReceiveItems: [ensureTradeItem()],
        },
      ];
    });
  };

  const commit = () => {
    if (!canCommit) return;
    setSaving(true);
    setSaveError('');

    try {
      const kind = String(selectedType?.kind ?? '').trim();
      const skind = String(selectedType?.skind ?? '').trim();
      const trpId = `${worldPrefix}TRP${kind}${skind}_${abbrNormalized}`;

      const p0 = firstPointOnly(draftPoint)[0];
      if (!p0) {
        setSaveError(coreMessage('core.TradePointWorkflow.a8cea1cc765c'));
        return;
      }

      const srcY = Number.isFinite(p0.y as any) ? Number(p0.y) : undefined;
      const elevation = srcY ?? (typeof toNumOrEmpty(elevInput) === 'number' ? (toNumOrEmpty(elevInput) as number) : undefined);

      const tags: Array<{ tagKey: string; tagValue: string }> = [];
      const land = String(info.landId ?? '').trim();
      const uadm = String(info.uadmId ?? '').trim();
      const uadmg = String(info.uadmgId ?? '').trim();
      if(dataset)tags.push({tagKey:'dataset',tagValue:dataset});
      if (land) tags.push({ tagKey: 'Land', tagValue: land });
      if (uadm) tags.push({ tagKey: 'UAdm', tagValue: uadm });
      if (uadmg) tags.push({ tagKey: 'UAdmG', tagValue: uadmg });

      const extensions: Array<{ extGroup: string; extKey: string; extType: any; extValue: string }> = [];
      const wiki = String(info.wiki ?? '').trim();
      if (wiki) extensions.push({ extGroup: 'link', extKey: 'wiki', extType: EXT_VALUE_TYPE_TEXT, extValue: wiki });

      const brief = String(info.brief ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
      if (brief) extensions.push({ extGroup: 'character', extKey: 'brief', extType: EXT_VALUE_TYPE_TEXT, extValue: brief });

      const trade = (tradeGroups ?? []).map((tg) => {
        const offer = (tg.OfferItems ?? []).map((it) => ({
          Name: String(it.Name ?? '').trim(),
          Img: String(it.Img ?? '').trim(),
          Count: toNumOrEmpty(it.Count) === '' ? 1 : toNumOrEmpty(it.Count),
          ItemID: String(it.ItemID ?? '').trim(),
          Brief: String(it.Brief ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'),
        }));
        const receive = (tg.ReceiveItems ?? []).map((it) => ({
          Name: String(it.Name ?? '').trim(),
          Img: String(it.Img ?? '').trim(),
          Count: toNumOrEmpty(it.Count) === '' ? 1 : toNumOrEmpty(it.Count),
          ItemID: String(it.ItemID ?? '').trim(),
          Brief: String(it.Brief ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n'),
        }));
        const obj: any = {
          TradeNum: Number(tg.TradeNum),
          EntryType: tg.EntryType,
          OfferItems: offer,
          ReceiveItems: receive,
        };
        const note = String(tg.Note ?? '').trim();
        if (note) obj.Note = note;
        return obj;
      });

      const res = bridgeRef.current.commitFeature({
        role: 'tradePoint', subType: '交易点' as FeatureKey,
        classification:selectedType?.path,
        mode: 'point',
        coords: [{ x: p0.x, z: p0.z, y: p0.y }],
        editorId: creatorId.trim(),
        values: {
          // ===== New normalized self schema =====
          // self 主键/主名：ID / Name
          // 三元分类：Kind / SKind / SKind2
          // 其他外键字段保持原名（此处无外键）
          ID: trpId,
          Name: String(info.name ?? '').trim(),
          Kind: kind,
          SKind: skind,
          SKind2: selectedType?.skind2??'',
          Situation: String(info.situation ?? '').trim(),
          Interaction: String(info.interaction ?? '').trim(),
          elevation: elevation ?? '',
          Trade: trade,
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

  // ===== Render =====
  if (step === 'creator') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.TradePointWorkflow.e7d3dbd8d282')}
          showExit
          showNext
          nextDisabled={!canGoNextFromCreator}
          onExit={() => bridgeRef.current.exitWorkflowToSelector()}
          onNext={() => {
            bridgeRef.current.setEditorId?.(creatorId.trim());
            setStep('info');
          }}
        />

        <div className="space-y-3">
          <LabeledInput label={coreMessage('core.TradePointWorkflow.6541ad352e2e')} value={creatorId} placeholder={coreMessage('core.TradePointWorkflow.2e7a57faee26')} onChange={setCreatorId} />
          <div className="text-xs text-gray-600">{coreMessage('core.TradePointWorkflow.dc0903c4ea73')}</div>
        </div>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.TradePointWorkflow.d71d7754e4ed')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canGoNextFromInfo}
          onPrev={() => setStep('creator')}
          onNext={() => setStep('trade')}
        />

        <div className="space-y-3">
          <label className="block space-y-1">
            <div className="text-xs opacity-80">{wfRegistry.getWorkflowClassificationLabel(WF_KEY)}</div>
            <select
              className="w-full border p-1 rounded text-sm"
              value={String(info.typeKey ?? '')}
              onChange={(e) => setInfo((p) => ({ ...p, typeKey: e.target.value }))}
              onMouseDownCapture={(e) => e.stopPropagation()}
              onPointerDownCapture={(e) => e.stopPropagation()}
              onTouchStartCapture={(e) => e.stopPropagation()}
            >
              <option value="">{coreMessage('core.TradePointWorkflow.b084edb35ac1')}</option>
              {typeOptions.map((o) => (
                <option key={o.key} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Name')} value={info.name} placeholder={coreMessage('core.TradePointWorkflow.03ceda340213')} onChange={(v) => setInfo((p) => ({ ...p, name: v }))} />
          <LabeledInput label={wfRegistry.getWorkflowAuxLabel(WF_KEY, 'abbr')} value={info.abbr} placeholder={coreMessage('core.TradePointWorkflow.f8140eb1d230')} onChange={(v) => setInfo((p) => ({ ...p, abbr: v }))} />

          {captureContext&&captureContext.config.contractRevision>=21?<label className="block text-sm">{coreMessage('core.TradePointWorkflow.7daec7b1e07d')}<DatasetInput config={captureContext.config} world={worldId} path={selectedType?.path} value={dataset} onChange={setDataset}/></label>:null}

          <WorkflowFeatureSearchSelect
            bridge={bridgeRef.current}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Land')}
            placeholder={coreMessage('core.TradePointWorkflow.fa6762e13eee')}
            value={String(info.landId ?? '')}
            config={landUnitSearchCfg}
            onChange={(v) => setInfo((p) => ({ ...p, landId: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridgeRef.current}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdm')}
            placeholder={coreMessage('core.TradePointWorkflow.fa6762e13eee')}
            value={String(info.uadmId ?? '')}
            config={uadmLandmarkSearchCfg}
            onChange={(v) => setInfo((p) => ({ ...p, uadmId: v }))}
          />

          <WorkflowFeatureSearchSelect
            bridge={bridgeRef.current}
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'UAdmG')}
            placeholder={coreMessage('core.TradePointWorkflow.fa6762e13eee')}
            value={String(info.uadmgId ?? '')}
            config={uadmGSearchCfg}
            onChange={(v) => setInfo((p) => ({ ...p, uadmgId: v }))}
          />

          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'wiki')} value={String(info.wiki ?? '')} placeholder={coreMessage('core.TradePointWorkflow.e98a62ef23bb')} onChange={(v) => setInfo((p) => ({ ...p, wiki: v }))} />
          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Interaction')} value={String(info.interaction ?? '')} placeholder={coreMessage('core.TradePointWorkflow.faa07bf0b4dc')} onChange={(v) => setInfo((p) => ({ ...p, interaction: v }))} />
          <LabeledInput label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'Situation')} value={String(info.situation ?? '')} placeholder={coreMessage('core.TradePointWorkflow.8f2e5703cb6c')} onChange={(v) => setInfo((p) => ({ ...p, situation: v }))} />

          <LabeledTextarea
            label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'brief')}
            value={String(info.brief ?? '')}
            placeholder={coreMessage('core.TradePointWorkflow.ae325b1340b4')}
            onChange={(v) => setInfo((p) => ({ ...p, brief: v }))}
          />

          <div className="text-xs text-gray-600">{coreMessage('core.TradePointWorkflow.7d02c9cb77d5')}<span className="font-mono">{computedIdPreview}</span>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'trade') {
    return (
      <div className="p-3 rounded border border-gray-300 bg-white">
        <TopNav
          title={coreMessage('core.TradePointWorkflow.d957c6d10e65')}
          showPrev
          showNext
          prevDisabled={false}
          nextDisabled={!canGoNextFromTrade}
          onPrev={() => setStep('info')}
          onNext={() => setStep('point')}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold">{coreMessage('core.TradePointWorkflow.6d8bc70e0cfa')}</div>
            <AppButton
              type="button"
              className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
              onClick={addTradeGroup}
            >{coreMessage('core.TradePointWorkflow.836c6f096f70')}</AppButton>
          </div>

          {tradeGroups.map((tg, idx) => (
            <div key={idx} className="border border-gray-200 rounded p-2 bg-white space-y-2">
              <div className="text-xs font-semibold">{coreMessage('core.TradePointWorkflow.dc253701e9ea')}{idx + 1}</div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <LabeledInput
                  label={coreMessage('core.TradePointWorkflow.acb7375b18f1')}
                  value={String(tg.TradeNum)}
                  type="number"
                  onChange={(v) =>
                    setTradeGroups((p) => {
                      const next = [...p];
                      next[idx] = { ...next[idx], TradeNum: Number(v || next[idx].TradeNum) };
                      return next;
                    })
                  }
                />
                <TradeEntryTypeSelect
                  value={tg.EntryType}
                  onChange={EntryType => setTradeGroups(groups => groups.map((group, i) =>
                    i === idx ? { ...group, EntryType } : group
                  ))}
                />
              </div>

              <LabeledTextarea
                label={coreMessage('core.TradePointWorkflow.8dcefd75a699')}
                value={String(tg.Note ?? '')}
                placeholder={coreMessage('core.TradePointWorkflow.ae325b1340b4')}
                rows={3}
                onChange={(v) =>
                  setTradeGroups((p) => {
                    const next = [...p];
                    next[idx] = { ...next[idx], Note: v };
                    return next;
                  })
                }
              />

              {/* OfferItems */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">{coreMessage('core.TradePointWorkflow.fd84dc99c63b')}</div>
                  <AppButton
                    type="button"
                    className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                    onClick={() =>
                      setTradeGroups((p) => {
                        const next = [...p];
                        const cur = next[idx];
                        next[idx] = { ...cur, OfferItems: [...(cur.OfferItems ?? []), ensureTradeItem()] };
                        return next;
                      })
                    }
                  >{coreMessage('core.TradePointWorkflow.2f757b3bfb8e')}</AppButton>
                </div>

                {tg.OfferItems.map((it, j) => (
                  <div key={j} className="border border-gray-100 rounded p-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold">{coreMessage('core.TradePointWorkflow.078140913171')}{j + 1}</div>
                      {j > 0 ? (
                        <AppButton
                          type="button"
                          className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                          onClick={() =>
                            setTradeGroups((p) => {
                              const next = [...p];
                              const cur = next[idx];
                              next[idx] = { ...cur, OfferItems: (cur.OfferItems ?? []).filter((_, ii) => ii !== j) };
                              return next;
                            })
                          }
                        >{coreMessage('core.TradePointWorkflow.2f9daa828907')}</AppButton>
                      ) : null}
                    </div>

                    <LabeledInput
                      label={coreMessage('core.TradePointWorkflow.abde0291c402')}
                      value={String(it.Name ?? '')}
                      onChange={(v) =>
                        setTradeGroups((p) => {
                          const next = [...p];
                          const cur = next[idx];
                          const items = [...(cur.OfferItems ?? [])];
                          items[j] = { ...items[j], Name: v };
                          next[idx] = { ...cur, OfferItems: items };
                          return next;
                        })
                      }
                    />

                    {/* Img coarse select */}
                    <div className="space-y-1">
                      <div className="text-xs opacity-80">{coreMessage('core.TradePointWorkflow.94c00a683739')}</div>
                      <input
                        className="w-full border p-1 rounded text-sm"
                        value={String(it.ImgText ?? '')}
                        placeholder={coreMessage('core.TradePointWorkflow.66212e50a4f1')}
                        onChange={(e) => {
                          const v = e.target.value;
                          setTradeGroups((p) => {
                            const next = [...p];
                            const cur = next[idx];
                            const items = [...(cur.OfferItems ?? [])];
                            items[j] = { ...items[j], ImgText: v, Img: isDirectImgPath(v) ? v.trim() : '' };
                            next[idx] = { ...cur, OfferItems: items };
                            return next;
                          });
                        }}
                        onMouseDownCapture={(e) => e.stopPropagation()}
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onTouchStartCapture={(e) => e.stopPropagation()}
                      />
                      {String(it.ImgText ?? '').trim() ? (
                        (() => {
                          const q = String(it.ImgText ?? '').trim();
                          const list = IMG_OPTIONS.filter((o) => matchImg(o, q)).slice(0, 20);
                          return list.length ? (
                            <div className="border rounded bg-white max-h-40 overflow-auto">
                              {list.map((o) => (
                                <button
                                  key={`${o.key}-${o.value}`}
                                  type="button"
                                  className="w-full text-left px-2 py-1 text-sm hover:bg-gray-50"
                                  onClick={() => {
                                    setTradeGroups((p) => {
                                      const next = [...p];
                                      const cur = next[idx];
                                      const items = [...(cur.OfferItems ?? [])];
                                      items[j] = { ...items[j], ImgText: o.label, Img: o.value };
                                      next[idx] = { ...cur, OfferItems: items };
                                      return next;
                                    });
                                  }}
                                >
                                  {o.key}(<span className="font-mono">{o.value}</span>)
                                </button>
                              ))}
                            </div>
                          ) : null;
                        })()
                      ) : null}
                      {nonEmpty(it.Img) ? (
                        <div className="text-xs text-gray-600">{coreMessage('core.TradePointWorkflow.d4102e5d06a3')}<span className="font-mono">{String(it.Img)}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <LabeledInput
                        label={coreMessage('core.TradePointWorkflow.1eefb8ff59d1')}
                        value={String(it.Count ?? '')}
                        type="number"
                        onChange={(v) =>
                          setTradeGroups((p) => {
                            const next = [...p];
                            const cur = next[idx];
                            const items = [...(cur.OfferItems ?? [])];
                            items[j] = { ...items[j], Count: v };
                            next[idx] = { ...cur, OfferItems: items };
                            return next;
                          })
                        }
                      />
                      <LabeledInput
                        label={coreMessage('core.TradePointWorkflow.7318b436e4f0')}
                        value={String(it.ItemID ?? '')}
                        placeholder={coreMessage('core.TradePointWorkflow.fb96b53e682c')}
                        onChange={(v) =>
                          setTradeGroups((p) => {
                            const next = [...p];
                            const cur = next[idx];
                            const items = [...(cur.OfferItems ?? [])];
                            items[j] = { ...items[j], ItemID: v };
                            next[idx] = { ...cur, OfferItems: items };
                            return next;
                          })
                        }
                      />
                    </div>
                    <LabeledTextarea
                      label={coreMessage('core.TradePointWorkflow.8fecaddf9443')}
                      value={String(it.Brief ?? '')}
                      placeholder={coreMessage('core.TradePointWorkflow.ae325b1340b4')}
                      onChange={(v) =>
                        setTradeGroups((p) => {
                          const next = [...p];
                          const cur = next[idx];
                          const items = [...(cur.OfferItems ?? [])];
                          items[j] = { ...items[j], Brief: v };
                          next[idx] = { ...cur, OfferItems: items };
                          return next;
                        })
                      }
                    />
                  </div>
                ))}
              </div>

              {/* ReceiveItems */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold">{coreMessage('core.TradePointWorkflow.a465933de3f1')}</div>
                  <AppButton
                    type="button"
                    className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                    onClick={() =>
                      setTradeGroups((p) => {
                        const next = [...p];
                        const cur = next[idx];
                        next[idx] = { ...cur, ReceiveItems: [...(cur.ReceiveItems ?? []), ensureTradeItem()] };
                        return next;
                      })
                    }
                  >{coreMessage('core.TradePointWorkflow.df9aaf8d1131')}</AppButton>
                </div>

                {tg.ReceiveItems.map((it, j) => (
                  <div key={j} className="border border-gray-100 rounded p-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold">{coreMessage('core.TradePointWorkflow.0d290e922711')}{j + 1}</div>
                      {j > 0 ? (
                        <AppButton
                          type="button"
                          className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                          onClick={() =>
                            setTradeGroups((p) => {
                              const next = [...p];
                              const cur = next[idx];
                              next[idx] = { ...cur, ReceiveItems: (cur.ReceiveItems ?? []).filter((_, ii) => ii !== j) };
                              return next;
                            })
                          }
                        >{coreMessage('core.TradePointWorkflow.2f9daa828907')}</AppButton>
                      ) : null}
                    </div>

                    <LabeledInput
                      label={coreMessage('core.TradePointWorkflow.abde0291c402')}
                      value={String(it.Name ?? '')}
                      onChange={(v) =>
                        setTradeGroups((p) => {
                          const next = [...p];
                          const cur = next[idx];
                          const items = [...(cur.ReceiveItems ?? [])];
                          items[j] = { ...items[j], Name: v };
                          next[idx] = { ...cur, ReceiveItems: items };
                          return next;
                        })
                      }
                    />

                    {/* Img coarse select */}
                    <div className="space-y-1">
                      <div className="text-xs opacity-80">{coreMessage('core.TradePointWorkflow.94c00a683739')}</div>
                      <input
                        className="w-full border p-1 rounded text-sm"
                        value={String(it.ImgText ?? '')}
                        placeholder={coreMessage('core.TradePointWorkflow.66212e50a4f1')}
                        onChange={(e) => {
                          const v = e.target.value;
                          setTradeGroups((p) => {
                            const next = [...p];
                            const cur = next[idx];
                            const items = [...(cur.ReceiveItems ?? [])];
                            items[j] = { ...items[j], ImgText: v, Img: isDirectImgPath(v) ? v.trim() : '' };
                            next[idx] = { ...cur, ReceiveItems: items };
                            return next;
                          });
                        }}
                        onMouseDownCapture={(e) => e.stopPropagation()}
                        onPointerDownCapture={(e) => e.stopPropagation()}
                        onTouchStartCapture={(e) => e.stopPropagation()}
                      />
                      {String(it.ImgText ?? '').trim() ? (
                        (() => {
                          const q = String(it.ImgText ?? '').trim();
                          const list = IMG_OPTIONS.filter((o) => matchImg(o, q)).slice(0, 20);
                          return list.length ? (
                            <div className="border rounded bg-white max-h-40 overflow-auto">
                              {list.map((o) => (
                                <button
                                  key={`${o.key}-${o.value}`}
                                  type="button"
                                  className="w-full text-left px-2 py-1 text-sm hover:bg-gray-50"
                                  onClick={() => {
                                    setTradeGroups((p) => {
                                      const next = [...p];
                                      const cur = next[idx];
                                      const items = [...(cur.ReceiveItems ?? [])];
                                      items[j] = { ...items[j], ImgText: o.label, Img: o.value };
                                      next[idx] = { ...cur, ReceiveItems: items };
                                      return next;
                                    });
                                  }}
                                >
                                  {o.key}(<span className="font-mono">{o.value}</span>)
                                </button>
                              ))}
                            </div>
                          ) : null;
                        })()
                      ) : null}
                      {nonEmpty(it.Img) ? (
                        <div className="text-xs text-gray-600">{coreMessage('core.TradePointWorkflow.d4102e5d06a3')}<span className="font-mono">{String(it.Img)}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <LabeledInput
                        label={coreMessage('core.TradePointWorkflow.1eefb8ff59d1')}
                        value={String(it.Count ?? '')}
                        type="number"
                        onChange={(v) =>
                          setTradeGroups((p) => {
                            const next = [...p];
                            const cur = next[idx];
                            const items = [...(cur.ReceiveItems ?? [])];
                            items[j] = { ...items[j], Count: v };
                            next[idx] = { ...cur, ReceiveItems: items };
                            return next;
                          })
                        }
                      />
                      <LabeledInput
                        label={coreMessage('core.TradePointWorkflow.7318b436e4f0')}
                        value={String(it.ItemID ?? '')}
                        placeholder={coreMessage('core.TradePointWorkflow.fb96b53e682c')}
                        onChange={(v) =>
                          setTradeGroups((p) => {
                            const next = [...p];
                            const cur = next[idx];
                            const items = [...(cur.ReceiveItems ?? [])];
                            items[j] = { ...items[j], ItemID: v };
                            next[idx] = { ...cur, ReceiveItems: items };
                            return next;
                          })
                        }
                      />
                    </div>
                    <LabeledTextarea
                      label={coreMessage('core.TradePointWorkflow.8fecaddf9443')}
                      value={String(it.Brief ?? '')}
                      placeholder={coreMessage('core.TradePointWorkflow.ae325b1340b4')}
                      onChange={(v) =>
                        setTradeGroups((p) => {
                          const next = [...p];
                          const cur = next[idx];
                          const items = [...(cur.ReceiveItems ?? [])];
                          items[j] = { ...items[j], Brief: v };
                          next[idx] = { ...cur, ReceiveItems: items };
                          return next;
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // point step
  const p0 = firstPointOnly(draftPoint)[0];
  return (
    <div className="p-3 rounded border border-gray-300 bg-white">
      <TopNav
        title={coreMessage('core.TradePointWorkflow.01f1c99dc016')}
        showPrev
        showNext
        prevDisabled={false}
        nextDisabled={!canCommit}
        onPrev={() => setStep('trade')}
        onNext={commit}
      />

      <div className="space-y-2">
        <div className="text-xs text-gray-600">{coreMessage('core.TradePointWorkflow.0aadec55e355')}</div>
        <LabeledInput
          label={wfRegistry.getWorkflowFieldLabel(WF_KEY, 'elevation')}
          value={elevInput}
          type="number"
          placeholder={coreMessage('core.TradePointWorkflow.db0a0a5eafba')}
          onChange={setElevInput}
        />

        {p0 ? (
          <div className="text-xs text-gray-600">{coreMessage('core.TradePointWorkflow.13442d9df754')}<span className="font-mono">{p0.x}</span> z=<span className="font-mono">{p0.z}</span> y=<span className="font-mono">{String(p0.y ?? '')}</span>
          </div>
        ) : null}

        {saveError ? <div className="text-xs text-rose-600">{saveError}</div> : null}
      </div>
    </div>
  );
}

subscribeApplication(()=>{WORLD_ID_TO_CODE=applicationWorldCodeMap();WORLD_CODE_TO_PREFIX=applicationWorldPrefixMap();});
