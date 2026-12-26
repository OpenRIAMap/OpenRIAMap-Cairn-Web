import { getApplicationSettings } from './applicationRuntime';
import { legacyWorldId, type WorldIdentity } from '../foundation/world';

/** Preserve world alias handling for callers without a bound configuration. */
export function normalizeRuleSourceWorldId(worldId: string, worlds?: readonly WorldIdentity[]): string {
  return legacyWorldId(worlds ?? getApplicationSettings().worlds, worldId);
}
