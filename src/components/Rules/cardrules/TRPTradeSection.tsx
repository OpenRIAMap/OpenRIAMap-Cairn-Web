import {webMessage} from '../../../i18n/web';
import {RemoteCardImage} from '@/components/Common/RemoteCardImage';
import React from 'react';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type WheelEvent } from 'react';

import type { FeatureRecord } from '@/components/Rules/rendering/renderPrimitives';
import type { CardFeatureLinkTarget, ResolveFeatureById } from './cardInteractions';
// 仅作为 TRP 专用展示模块，不依赖 FIELD_RULES。
import {classificationDisplayName} from '@/configStudio/classificationPresentation';
import {recordCategory} from '@/configStudio/multipartPolicy';
import {resolveExternalReferenceSource} from '@/configStudio/externalBindings';
import {migrationReferenceBindings} from '@/configStudio/c16Migration';
import type {ConfigPackageV3,ExternalReferenceSource} from '@/configStudio/types';
import { pickFeatureDisplayName } from './fieldRules';
import { readTradeEntryType, tradeEntryTypeLabels } from '@/components/Mapping/SpecialInput/TradeEntryTypeSelect';
import TRPItemTooltip from './TRPItemTooltip';

type Props = {
  configuration?: ConfigPackageV3;
  componentOptions?: Record<string,unknown>;
  feature: FeatureRecord;
  /** 可选：用于解析内链目标显示文本。 */
  resolveFeatureById?: ResolveFeatureById;
  /** 可选：用于“所属地理单元”等内链接跳转 */
  onTryTriggerLabelClickById?: (id: string, linkTarget?: CardFeatureLinkTarget) => void;
};

type TradeItem = {
  Name?: string;
  Img?: string;
  Count?: any;
  ItemID?: string;
  Brief?: string;
};

type TradeGroup = {
  TradeNum?: any;
  EntryType?: unknown;
  Note?: string;
  OfferItems?: TradeItem[];
  ReceiveItems?: TradeItem[];
};

function nonEmpty(v: any): boolean {
  return String(v ?? '').trim().length > 0;
}

function resolveImgSrc(raw: any): string {
  const s = String(raw ?? '').trim();
  if (!s) return '/logo.png?v=c18-20261105';
  if (/^https?:\/\//i.test(s)) return s;
  return '/logo.png?v=c18-20261105';
}

function normalizeTradeList(raw: any): Array<{ key: string; label: string; note: string; offers: TradeItem[]; receives: TradeItem[] }> {
  const arr = Array.isArray(raw) ? raw : [];
  return arr.map((it: TradeGroup, idx: number) => {
    const offers = Array.isArray(it?.OfferItems) ? it.OfferItems : [];
    const receives = Array.isArray(it?.ReceiveItems) ? it.ReceiveItems : [];
    const tradeNum = String(it?.TradeNum ?? idx + 1).trim();
    const key = tradeNum || String(idx + 1);
    const note = String(it?.Note ?? '').trim();
    return { key, label: tradeEntryTypeLabels[readTradeEntryType(it?.EntryType)], note, offers, receives };
  });
}

function itemBrief(value: unknown): string {
  return String(value ?? '').trim().replace(/\r\n|\r|\\n/g, '\n');
}

type ActiveItem = {
  item: TradeItem;
  position: string;
  anchor: HTMLButtonElement;
  pinned: boolean;
};

function TrpItemLine({ item, ...trigger }: { item: TradeItem } & ComponentProps<'button'>) {
  const imgSrc = resolveImgSrc(item?.Img);
  const imgSize = 42;

  return (
    <button
      type="button"
      className="flex min-w-0 w-full items-center gap-2 rounded text-left cursor-help focus-visible:outline focus-visible:outline-1"
      {...trigger}
    >
      <RemoteCardImage
        src={imgSrc}
        alt=""
        style={{ width: imgSize, height: imgSize }}
        className="rounded border border-black/10 bg-white object-contain shrink-0"
        draggable={false}
        onError={(ev) => {
          const img = ev.currentTarget;
          if (img && img.src && !img.src.endsWith('/logo.png?v=c18-20261105')) img.src = '/logo.png?v=c18-20261105';
        }}
      />

      <span className="min-w-0 break-words whitespace-pre-wrap text-xs font-medium text-gray-800">{item?.Name}</span>
    </button>
  );
}

export default function TRPTradeSection({ feature, resolveFeatureById, onTryTriggerLabelClickById,configuration,componentOptions }: Props) {
  const fi: any = feature?.featureInfo ?? {};

  const typeLabel = useMemo(() => classificationDisplayName(configuration,recordCategory(fi)), [configuration,fi]);
  const interaction = String(fi?.Interaction ?? fi?.interaction ?? '').trim();
  const situation = String(fi?.Situation ?? fi?.situation ?? '').trim();
  const landId = String(fi?.tags?.Land ?? fi?.tags?.land ?? '').trim();
  const reference=useMemo(()=>{
    try{
      if(!configuration)throw Error(webMessage('web.TRPTradeSection.f6e61fce5cb2'));
      const sources=componentOptions?.referenceBindings as Record<string,ExternalReferenceSource>|undefined;
      const binding=sources?.landUnit?resolveExternalReferenceSource(configuration,sources.landUnit):configuration.contractRevision<16?migrationReferenceBindings(configuration).find(binding=>binding.bindingId==='landUnit'):undefined;
      if(!binding||!binding.classificationGroup?.selectors.length)throw Error(webMessage('web.TRPTradeSection.d69c30123d04'));
      return {target:{classificationGroup:binding.classificationGroup,matchField:binding.search?.returnField??'ID',displayField:'Name',fallbackDisplay:'raw'} as CardFeatureLinkTarget,error:''};
    }catch(error){return {target:undefined,error:error instanceof Error?error.message:String(error)};}
  },[configuration,componentOptions]);
  const landLinkTarget=reference.target;
  const landDisplay = useMemo(() => {
    if (!landId) return '';
    if(!landLinkTarget)return landId;
    const target = resolveFeatureById?.(landId, landLinkTarget);
    const displayFromTarget = String((target?.featureInfo as any)?.Name ?? '').trim();
    return displayFromTarget || pickFeatureDisplayName(target) || landId;
  }, [landId, landLinkTarget, resolveFeatureById]);
  const wiki = String(fi?.extensions?.link?.wiki ?? fi?.extensions?.Link?.wiki ?? '').trim();
  const briefRaw = String(fi?.extensions?.character?.brief ?? fi?.extensions?.Character?.brief ?? '').trim();
  const brief = briefRaw
    ? briefRaw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\\n/g, '\n')
    : '';

  const trades = useMemo(() => normalizeTradeList(fi?.Trade ?? fi?.trade), [fi]);
  const tooltipId = useId();
  const [activeItem, setActiveItem] = useState<ActiveItem | null>(null);
  const dismissTimer = useRef<number | undefined>(undefined);
  const cancelDismiss = useCallback(() => window.clearTimeout(dismissTimer.current), []);
  const dismiss = useCallback(() => {
    cancelDismiss();
    setActiveItem(null);
  }, [cancelDismiss]);
  useEffect(() => cancelDismiss, [cancelDismiss]);

  const scheduleDismiss = () => {
    if (!activeItem || activeItem.pinned || activeItem.anchor.matches(':focus-visible')) return;
    cancelDismiss();
    dismissTimer.current = window.setTimeout(dismiss, 150);
  };

  const renderItem = (item: TradeItem, position: string) => (
    <TrpItemLine
      item={item}
      aria-describedby={activeItem?.position === position ? tooltipId : undefined}
      onPointerEnter={event => {
        if (event.pointerType !== 'mouse') return;
        cancelDismiss();
        if (activeItem?.anchor !== event.currentTarget) {
          setActiveItem({ item, position, anchor: event.currentTarget, pinned: false });
        }
      }}
      onPointerLeave={scheduleDismiss}
      onFocus={event => {
        if (!event.currentTarget.matches(':focus-visible')) return;
        cancelDismiss();
        setActiveItem({ item, position, anchor: event.currentTarget, pinned: false });
      }}
      onBlur={event => {
        if (activeItem?.anchor === event.currentTarget) dismiss();
      }}
      onClick={event => {
        event.stopPropagation();
        if (activeItem?.anchor === event.currentTarget && activeItem.pinned) {
          dismiss();
        } else {
          cancelDismiss();
          setActiveItem({ item, position, anchor: event.currentTarget, pinned: true });
        }
      }}
    />
  );

  // trade list horizontal scroll (wheel-to-x like picture strip)
  const tradeRef = useRef<HTMLDivElement>(null);
  const onTradeWheel = (e: WheelEvent<HTMLDivElement>) => {
    const el = tradeRef.current;
    if (!el) return;
    // allow vertical page scroll when there is no horizontal overflow
    if (el.scrollWidth <= el.clientWidth) return;
    e.preventDefault();
    e.stopPropagation();
    el.scrollLeft += e.deltaY;
  };

  return (
    <div className="mt-1 rounded-md border border-black/10 bg-white">
      <div className="px-3 py-2 border-b border-black/10">
        <div className="text-xs font-semibold text-gray-800">{webMessage('web.TRPTradeSection.45ee0771e7cb')}</div>
      </div>

      <div className="px-3 py-2 space-y-1">
        <div className="flex items-start justify-between gap-3">
          <div className="text-[11px] text-gray-500 shrink-0">{webMessage('web.TRPTradeSection.ba40014ff496')}</div>
          <div className="text-[11px] text-gray-800 text-right">{typeLabel || '（未匹配）'}</div>
        </div>
        <div className="flex items-start justify-between gap-3">
          <div className="text-[11px] text-gray-500 shrink-0">{webMessage('web.TRPTradeSection.315b0ac29ea8')}</div>
          <div className="text-[11px] text-gray-800 text-right">{interaction || '（空）'}</div>
        </div>
        <div className="flex items-start justify-between gap-3">
          <div className="text-[11px] text-gray-500 shrink-0">{webMessage('web.TRPTradeSection.cf541b757d58')}</div>
          <div className="text-[11px] text-gray-800 text-right">{situation || '（空）'}</div>
        </div>

        {/* ===== 专项解析：Land / wiki / brief（与全局信息卡风格一致） ===== */}
        {landId ? (
          <div className="flex items-start justify-between gap-3">
            <div className="text-[11px] text-gray-500 shrink-0">{webMessage('web.TRPTradeSection.a01ec068105c')}</div>
            <div className="text-[11px] text-right">
              <span
                style={landLinkTarget?{color:'var(--cm-dark-link, #2563eb)',textDecoration:'underline',cursor:'pointer'}:{}}
                title={landId}
                onClick={(e) => {
                  e.stopPropagation();
                  try {
                    landLinkTarget&&onTryTriggerLabelClickById?.(landId, landLinkTarget);
                  } catch {
                    // 静默失败
                  }
                }}
              >
                {landDisplay || landId}
              </span>
            </div>
          </div>
        ) : null}

        {wiki ? (
          <div className="flex items-start justify-between gap-3">
            <div className="text-[11px] text-gray-500 shrink-0">{webMessage('web.TRPTradeSection.686eefafb1c5')}</div>
            <div className="text-[11px] text-right">
              <a
                href={wiki.startsWith('http') || wiki.startsWith('//') ? wiki : `https://${wiki}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--cm-dark-link, #2563eb)', textDecoration: 'underline', cursor: 'pointer' }}
                onClick={(e) => e.stopPropagation()}
              >
                {wiki}
              </a>
            </div>
          </div>
        ) : null}

        {brief ? (
          <div className="flex items-start justify-between gap-3">
            <div className="text-[11px] text-gray-500 shrink-0">{webMessage('web.TRPTradeSection.8131eafd0239')}</div>
            <div
              className="text-[11px] text-gray-800 text-right"
              style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
            >
              {brief}
            </div>
          </div>
        ) : null}
      </div>

      <div className="px-3 py-2 border-t border-black/10">
        <div className="text-xs font-semibold text-gray-800 mb-2">{webMessage('web.TRPTradeSection.f3d89b3d96dc')}</div>

                <div className="rounded-md border border-black/10 overflow-hidden">
          <div
            ref={tradeRef}
            className="overflow-x-auto overflow-y-hidden"
            onWheel={onTradeWheel}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <table className="w-max min-w-full table-auto text-[11px]">
              <colgroup>
                <col />
                <col style={{ width: '5ch' }} />
                <col />
                <col style={{ width: '5ch' }} />
              </colgroup>

              <thead className="bg-black/5 text-gray-700">
                <tr className="border-b border-black/10">
                  <th className="text-left font-semibold px-2 py-2">{webMessage('web.TRPTradeSection.fa4b9ffe8b88')}</th>
                  <th className="text-center font-semibold px-2 py-2">
                    <span className="inline-flex items-center justify-center rounded-md border border-slate-500 px-1 py-1 leading-none min-w-[4ch] justify-center">{webMessage('web.TRPTradeSection.5e29d121dda0')}</span>
                  </th>
                  <th className="text-left font-semibold px-2 py-2">{webMessage('web.TRPTradeSection.4edc65ef0ad8')}</th>
                  <th className="text-center font-semibold px-2 py-2">
                    <span className="inline-flex items-center justify-center rounded-md border border-slate-500 px-1 py-1 leading-none min-w-[4ch] justify-center">{webMessage('web.TRPTradeSection.5e29d121dda0')}</span>
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white text-gray-800">
                {trades.length > 0 ? (
                  trades.map((t, idx) => {
                    const offers = t.offers.length > 0 ? t.offers : ([null] as any[]);
                    const receives = t.receives.length > 0 ? t.receives : ([null] as any[]);
                    const lines = Math.max(offers.length, receives.length);

                    const renderQty = (v: any) => {
                      const s = String(v ?? '').trim();
                      const empty = !s;
                      return (
                        <div
                          className={[
                            'h-[42px] w-full rounded-xl bg-black/5',
                            'flex items-center justify-center tabular-nums',
                            empty ? 'text-gray-400' : 'text-gray-900',
                          ].join(' ')}
                        >
                          {empty ? '—' : s}
                        </div>
                      );
                    };

                    const renderEmptyItem = () => (
                      <div className="h-[42px] w-full flex items-center justify-center text-gray-400">—</div>
                    );

                    return (
                      <React.Fragment key={`${t.key}-${idx}`}>
                        <tr className="border-t border-black/10">
                          <td colSpan={4} className="px-2 pt-2">
                            <span className="inline-block rounded border border-black/10 px-2 py-0.5 text-[11px] text-gray-700">
                              {t.label}
                            </span>
                          </td>
                        </tr>
                        {Array.from({ length: lines }).map((_, li) => {
                          const o = offers[li] ?? null;
                          const r = receives[li] ?? null;
                          return (
                            <tr key={`${t.key}-${idx}-line-${li}`}>
                              <td className="px-2 py-2 align-middle">
                                <div className="min-w-0" style={{ maxWidth: 'calc(42px + 10ch + 24px)' }}>
      {reference.error?<p role="alert" className="text-xs text-rose-700">{reference.error}</p>:null}
                                  {o ? renderItem(o, [idx, li, 'offer'].join('-')) : renderEmptyItem()}
                                </div>
                              </td>
                              <td className="px-2 py-2 align-middle text-center">{renderQty(o?.Count)}</td>
                              <td className="px-2 py-2 align-middle">
                                <div className="min-w-0" style={{ maxWidth: 'calc(42px + 10ch + 24px)' }}>
                                  {r ? renderItem(r, [idx, li, 'receive'].join('-')) : renderEmptyItem()}
                                </div>
                              </td>
                              <td className="px-2 py-2 align-middle text-center">{renderQty(r?.Count)}</td>
                            </tr>
                          );
                        })}

                        {nonEmpty(t.note) ? (
                          <tr key={`${t.key}-${idx}-note`} className="border-b border-black/10">
                            <td colSpan={4} className="px-2 pb-3 -mt-1 text-[11px] text-gray-600 break-words whitespace-pre-wrap">
                              <div className="flex items-stretch gap-2">
                                <div className="w-[3px] rounded bg-black/20" />
                                <div className="min-w-0">{t.note}</div>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          <tr key={`${t.key}-${idx}-sp`} className="border-b border-black/10">
                            <td colSpan={4} className="h-2" />
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-[11px] text-gray-500">{webMessage('web.TRPTradeSection.e422517e46a6')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        {activeItem && (
          <TRPItemTooltip
            id={tooltipId}
            anchor={activeItem.anchor}
            name={String(activeItem.item.Name ?? '')}
            brief={itemBrief(activeItem.item.Brief)}
            itemId={String(activeItem.item.ItemID ?? '').trim()}
            onDismiss={dismiss}
            onEnter={cancelDismiss}
            onLeave={scheduleDismiss}
          />
        )}
      </div>
    </div>
  );
}
