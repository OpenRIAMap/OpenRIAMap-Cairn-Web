export * from '../../../../core/display/labelPlacementCache';
import {LabelPlacementCache as Cache} from '../../../../core/display/labelPlacementCache';
export class LabelPlacementCache extends Cache {constructor(){super(()=>Date.now());}}
const defaultLabelPlacementCache = new LabelPlacementCache();

export function getDefaultLabelPlacementCache(): LabelPlacementCache {
  return defaultLabelPlacementCache;
}

export function clearDefaultLabelPlacementCache(): void {
  defaultLabelPlacementCache.clear();
}
