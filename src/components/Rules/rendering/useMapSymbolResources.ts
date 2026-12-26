import { useEffect, useId } from 'react';
import type { ConfigPackageV3 } from '@/configStudio/types';
import type { FeatureRecord } from './renderPrimitives';
import { FeatureStore } from '../data/featureStore';
import { collectSymbolDemands } from '../configRuntime/symbolAssetSources';
import { registerSymbolScope } from './symbolAssets';
import { symbolDigest } from './symbolAssetStore';
import { normalizeRuleSourceWorldId } from '../data/ruleDataSources';
const configurations = new WeakMap<ConfigPackageV3, Promise<string>>();
const collections = new WeakMap<ConfigPackageV3, WeakMap<FeatureRecord[], Map<string, ReturnType<typeof collectSymbolDemands>>>>();
function identity(config: ConfigPackageV3) {
  let value = configurations.get(config);
  if (!value) { value = symbolDigest(new TextEncoder().encode(JSON.stringify(config)).buffer); configurations.set(config, value); }
  return value;
}
export function useMapSymbolResources(config: ConfigPackageV3 | undefined, world: string, version: number, records: () => FeatureRecord[], preview: boolean, source: string, complete: boolean) {
  const owner = useId();
  useEffect(() => {
    if (!config) return;
    let cancelled = false, dispose: (() => void) | undefined;
    const raw = records();
    let cache = collections.get(config); if (!cache) { cache = new WeakMap(); collections.set(config, cache); }
    let worlds = cache.get(raw); if (!worlds) { worlds = new Map(); cache.set(raw, worlds); }
    let collected = worlds.get(world);
    if (!collected) {
      const all = raw.filter(record => normalizeRuleSourceWorldId(String(record.featureInfo?.World ?? record.meta.World ?? world), config.application?.worlds) === normalizeRuleSourceWorldId(world, config.application?.worlds));
      collected = collectSymbolDemands(config, all, world, new FeatureStore(all, { configuration: config })); worlds.set(world, collected);
    }
    const required = collected;
    void identity(config).then(configuration => {
      if (cancelled) return;
      dispose = registerSymbolScope(`${world}:${source}:${owner}`, { ...required, world, preview, configuration, complete, library: config.resources?.iconLibraries.find(library => library.library === 'pinhead') });
    }).catch(() => { /* A rendering preview without secure storage keeps its normal fallback. */ });
    return () => { cancelled = true; dispose?.(); };
    // Read the current record ref after the preceding layer preparation effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, world, version, preview, source, owner, complete]);
}
