import {webMessage} from '../../../i18n/web';
export type TradeEntryType = 'trade' | 'display';

export const tradeEntryTypeLabels: Record<TradeEntryType, string> = {
  trade: webMessage('web.TradeEntryTypeSelect.919ddbbd91c0'),
  display: webMessage('web.TradeEntryTypeSelect.c742537502dc'),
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
      <span className="block text-xs opacity-80">{webMessage('web.TradeEntryTypeSelect.1d760d916cea')}</span>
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
