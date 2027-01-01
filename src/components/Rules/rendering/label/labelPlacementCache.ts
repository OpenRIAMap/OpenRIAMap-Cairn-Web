export {LabelPlacementCache} from '#cairn/display';
import {LabelPlacementCache as Cache} from '#cairn/display';
export class LabelPlacementCache extends Cache {constructor(){super(()=>Date.now());}}
const defaultLabelPlacementCache = new LabelPlacementCache();

export function getDefaultLabelPlacementCache(): LabelPlacementCache {
  return defaultLabelPlacementCache;
}

export function clearDefaultLabelPlacementCache(): void {
  defaultLabelPlacementCache.clear();
}
