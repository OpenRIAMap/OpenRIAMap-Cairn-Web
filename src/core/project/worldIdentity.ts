import { getApplicationSettings } from './applicationRuntime';
import type {WorldIdentity} from '#cairn/foundation';

/** Preserve world alias handling for callers without a bound configuration. */
export function normalizeRuleSourceWorldId(worldId: string, worlds?: readonly WorldIdentity[]): string {
  return legacyWorldId(worlds ?? getApplicationSettings().worlds, worldId);
}

/** Compatibility only. Preserve the historical order and spelling rules for old imports. */
function legacyWorldId(worlds: readonly WorldIdentity[], value: unknown): string {
  const raw = String(value ?? '').trim();
  const folded = raw.toLowerCase();
  return worlds.find(w => w.id.toLowerCase() === folded || w.prefix.toLowerCase() === folded ||
    String(w.numericCode) === raw || w.label.zh === raw || (w.label.en && w.label.en === raw))?.id ??
    (raw || worlds.find(w => w.enabled && w.default)?.id || worlds.find(w => w.enabled)?.id || '');
}
