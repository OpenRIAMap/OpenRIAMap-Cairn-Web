export type TradeEntryType = 'trade' | 'display';

export const tradeEntryTypeLabels: Record<TradeEntryType, string> = {
  trade: '交易',
  display: '展示',
};

export function readTradeEntryType(value: unknown): TradeEntryType {
  return value === 'display' ? 'display' : 'trade';
}

export default function TradeEntryTypeSelect({
  value,
  onChange,
}: {
  value: TradeEntryType | undefined;
  onChange: (value: TradeEntryType) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-xs opacity-80">条目标签</span>
      <select
        className="w-full rounded border p-1 text-sm"
        value={readTradeEntryType(value)}
        onChange={event => onChange(readTradeEntryType(event.target.value))}
      >
        <option value="trade">{tradeEntryTypeLabels.trade}</option>
        <option value="display">{tradeEntryTypeLabels.display}</option>
      </select>
    </label>
  );
}
