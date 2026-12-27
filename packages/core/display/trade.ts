export type TradeItem = {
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
export function tradeRows(raw: unknown, labelFor:(entry:unknown)=>string): Array<{ key: string; label: string; note: string; offers: TradeItem[]; receives: TradeItem[] }> {
  const arr = Array.isArray(raw) ? raw : [];
  return arr.map((it: TradeGroup, idx: number) => {
    const offers = Array.isArray(it?.OfferItems) ? it.OfferItems : [];
    const receives = Array.isArray(it?.ReceiveItems) ? it.ReceiveItems : [];
    const tradeNum = String(it?.TradeNum ?? idx + 1).trim();
    const key = tradeNum || String(idx + 1);
    const note = String(it?.Note ?? '').trim();
    return { key, label: labelFor(it?.EntryType), note, offers, receives };
  });
}
