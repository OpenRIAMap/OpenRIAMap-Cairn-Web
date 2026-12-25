import {webMessage} from '../../../i18n/web';
import { useMemo } from 'react';

import AppButton from '@/components/ui/AppButton';
import TradeEntryTypeSelect, { type TradeEntryType } from './TradeEntryTypeSelect';

type TradeItem = {
  Name?: string;
  Img?: string;
  Count?: any;
  ItemID?: string;
  Brief?: string;
};

export type TradeGroup = {
  TradeNum?: number | string;
  EntryType?: TradeEntryType;
  Note?: string | number;
  OfferItems?: TradeItem[];
  ReceiveItems?: TradeItem[];
};

export type Props = {
  value: TradeGroup[] | undefined;
  onChange: (v: TradeGroup[]) => void;
};

function ensureTradeItem(): TradeItem {
  return { Name: '', Img: '', Count: '1', ItemID: '', Brief: '' };
}

function ensureGroup(idx: number, g?: TradeGroup): TradeGroup {
  const tradeNum = g?.TradeNum ?? idx + 1;
  const offers = Array.isArray(g?.OfferItems) && g!.OfferItems!.length > 0 ? g!.OfferItems! : [ensureTradeItem()];
  const receives = Array.isArray(g?.ReceiveItems) && g!.ReceiveItems!.length > 0 ? g!.ReceiveItems! : [ensureTradeItem()];
  return {
    ...(g ?? { EntryType: 'trade', Note: '' }),
    TradeNum: tradeNum,
    OfferItems: offers,
    ReceiveItems: receives,
  };
}

export default function TRPTradeEditor(props: Props) {
  const { value, onChange } = props;

  const groups = useMemo(() => {
    const arr = Array.isArray(value) ? value : [];
    const normalized = arr.map((g, i) => ensureGroup(i, g));
    return normalized.length > 0 ? normalized : [ensureGroup(0, undefined)];
  }, [value]);

  const setGroups = (next: TradeGroup[]) => {
    // ensure at least 1
    const arr = next.length > 0 ? next : [ensureGroup(0, undefined)];
    // re-number defaults if missing
    onChange(arr.map((g, i) => ensureGroup(i, g)));
  };

  const addGroup = () => setGroups([...groups, ensureGroup(groups.length, undefined)]);
  const removeGroup = (idx: number) => {
    if (groups.length <= 1) return;
    setGroups(groups.filter((_, i) => i !== idx));
  };

  const updateGroup = (idx: number, patch: Partial<TradeGroup>) => {
    const next = [...groups];
    next[idx] = { ...next[idx], ...patch };
    setGroups(next);
  };

  const updateItem = (
    gIdx: number,
    side: 'OfferItems' | 'ReceiveItems',
    iIdx: number,
    patch: Partial<TradeItem>,
  ) => {
    const next = [...groups];
    const g = ensureGroup(gIdx, next[gIdx]);
    const list = [...(g[side] ?? [])];
    list[iIdx] = { ...(list[iIdx] ?? ensureTradeItem()), ...patch };
    next[gIdx] = { ...g, [side]: list };
    setGroups(next);
  };

  const addItem = (gIdx: number, side: 'OfferItems' | 'ReceiveItems') => {
    const g = ensureGroup(gIdx, groups[gIdx]);
    const list = [...(g[side] ?? [])];
    list.push(ensureTradeItem());
    updateGroup(gIdx, { [side]: list } as any);
  };

  const removeItem = (gIdx: number, side: 'OfferItems' | 'ReceiveItems', iIdx: number) => {
    const g = ensureGroup(gIdx, groups[gIdx]);
    const list = [...(g[side] ?? [])];
    if (list.length <= 1) return; // keep 1
    list.splice(iIdx, 1);
    updateGroup(gIdx, { [side]: list } as any);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold">{webMessage('web.TRPTradeEditor.825f98bdec57')}</div>
        <AppButton
          type="button"
          className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
          onClick={addGroup}
        >{webMessage('web.TRPTradeEditor.836c6f096f70')}</AppButton>
      </div>

      {groups.map((g, gi) => (
        <div key={gi} className="border border-gray-200 rounded p-2 bg-white space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold">{webMessage('web.TRPTradeEditor.dc253701e9ea')}{gi + 1}</div>
            {groups.length > 1 ? (
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                onClick={() => removeGroup(gi)}
              >{webMessage('web.TRPTradeEditor.77fe925a0d90')}</AppButton>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.acb7375b18f1')}</div>
              <input
                type="number"
                className="w-full border p-1 rounded"
                value={String(g.TradeNum ?? gi + 1)}
                onChange={(e) => updateGroup(gi, { TradeNum: Number(e.target.value || gi + 1) })}
              />
            </div>
            <TradeEntryTypeSelect value={g.EntryType} onChange={EntryType => updateGroup(gi, { EntryType })} />
          </div>

          <div>
            <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.8dcefd75a699')}</div>
            <textarea
              className="w-full border p-1 rounded"
              rows={3}
              placeholder={webMessage('web.TRPTradeEditor.ae325b1340b4')}
              value={String(g.Note ?? '')}
              onChange={(e) => updateGroup(gi, { Note: e.target.value })}
            />
          </div>

          {/* Offer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold">{webMessage('web.TRPTradeEditor.fd84dc99c63b')}</div>
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                onClick={() => addItem(gi, 'OfferItems')}
              >{webMessage('web.TRPTradeEditor.2f757b3bfb8e')}</AppButton>
            </div>

            {(g.OfferItems ?? []).map((it, ii) => (
              <div key={ii} className="border border-gray-200 rounded p-2 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold">{webMessage('web.TRPTradeEditor.078140913171')}{ii + 1}</div>
                  {(g.OfferItems?.length ?? 0) > 1 ? (
                    <AppButton
                      type="button"
                      className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                      onClick={() => removeItem(gi, 'OfferItems', ii)}
                    >{webMessage('web.TRPTradeEditor.2f9daa828907')}</AppButton>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.abde0291c402')}</div>
                    <input
                      type="text"
                      className="w-full border p-1 rounded"
                      value={String(it?.Name ?? '')}
                      onChange={(e) => updateItem(gi, 'OfferItems', ii, { Name: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.1eefb8ff59d1')}</div>
                    <input
                      type="number"
                      className="w-full border p-1 rounded"
                      value={String(it?.Count ?? '')}
                      onChange={(e) => updateItem(gi, 'OfferItems', ii, { Count: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.648ddeceacdb')}</div>
                  <input
                    type="text"
                    className="w-full border p-1 rounded"
                    placeholder={webMessage('web.TRPTradeEditor.163aa61bcdf6')}
                    value={String(it?.Img ?? '')}
                    onChange={(e) => updateItem(gi, 'OfferItems', ii, { Img: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.7318b436e4f0')}</div>
                    <input
                      type="text"
                      className="w-full border p-1 rounded"
                      value={String(it?.ItemID ?? '')}
                      onChange={(e) => updateItem(gi, 'OfferItems', ii, { ItemID: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.31312ec9b021')}</div>
                  <textarea
                    className="w-full border p-1 rounded"
                    rows={4}
                    value={String(it?.Brief ?? '')}
                    onChange={(e) => updateItem(gi, 'OfferItems', ii, { Brief: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Receive */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold">{webMessage('web.TRPTradeEditor.a465933de3f1')}</div>
              <AppButton
                type="button"
                className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                onClick={() => addItem(gi, 'ReceiveItems')}
              >{webMessage('web.TRPTradeEditor.df9aaf8d1131')}</AppButton>
            </div>

            {(g.ReceiveItems ?? []).map((it, ii) => (
              <div key={ii} className="border border-gray-200 rounded p-2 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold">{webMessage('web.TRPTradeEditor.0d290e922711')}{ii + 1}</div>
                  {(g.ReceiveItems?.length ?? 0) > 1 ? (
                    <AppButton
                      type="button"
                      className="px-2 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                      onClick={() => removeItem(gi, 'ReceiveItems', ii)}
                    >{webMessage('web.TRPTradeEditor.2f9daa828907')}</AppButton>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.abde0291c402')}</div>
                    <input
                      type="text"
                      className="w-full border p-1 rounded"
                      value={String(it?.Name ?? '')}
                      onChange={(e) => updateItem(gi, 'ReceiveItems', ii, { Name: e.target.value })}
                    />
                  </div>
                  <div>
                    <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.1eefb8ff59d1')}</div>
                    <input
                      type="number"
                      className="w-full border p-1 rounded"
                      value={String(it?.Count ?? '')}
                      onChange={(e) => updateItem(gi, 'ReceiveItems', ii, { Count: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.648ddeceacdb')}</div>
                  <input
                    type="text"
                    className="w-full border p-1 rounded"
                    placeholder={webMessage('web.TRPTradeEditor.163aa61bcdf6')}
                    value={String(it?.Img ?? '')}
                    onChange={(e) => updateItem(gi, 'ReceiveItems', ii, { Img: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.7318b436e4f0')}</div>
                    <input
                      type="text"
                      className="w-full border p-1 rounded"
                      value={String(it?.ItemID ?? '')}
                      onChange={(e) => updateItem(gi, 'ReceiveItems', ii, { ItemID: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <div className="text-xs opacity-80 mb-1">{webMessage('web.TRPTradeEditor.31312ec9b021')}</div>
                  <textarea
                    className="w-full border p-1 rounded"
                    rows={4}
                    value={String(it?.Brief ?? '')}
                    onChange={(e) => updateItem(gi, 'ReceiveItems', ii, { Brief: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
