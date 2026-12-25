import {webMessage} from '../i18n/web';
import type {ConfigPackageV3} from '../configStudio/types';
import {getRuleDataSourceSnapshot} from '../components/Rules/data/formalDataSourceRuntime';
import {
  assertFormalReleaseCurrent, fetchFormalJson, FormalReleaseReaderError, readFormalReleaseSet,
  resolveFormalWorldRelease, type FormalReleaseFetchJson, type FormalReleaseSet,
} from '../components/Rules/data/formalReleaseReader';
import {useRuleDataStore} from '../store/ruleDataStore';
import {resolveGeometryProfile} from '../configStudio/runtime';
import {geometryTypeFromFeatureType} from '../core/geometry/multipartGeometry';
import {getRuntimeConfiguration,rawRuntimeDataset} from './runtimeDataView';
import {readableClassification} from './classificationCompatibility';
import {defaultApplicationSettings} from '../core/project/applicationDefaults';

export async function verifyConfigurationWorlds(config: ConfigPackageV3, signal?: AbortSignal) {
  const application = config.application ?? defaultApplicationSettings();
  const datasets = useRuleDataStore.getState().datasets;
  const active = getRuntimeConfiguration();
  const sets = new Map<string, Promise<FormalReleaseSet>>();
  const unreachable = await Promise.all(application.worlds.filter(world => world.enabled).map(async world => {
    const dataset = datasets[world.id];
    const source = getRuleDataSourceSnapshot(world.id, undefined, application);
    if (source.readerKind !== 'formal-release-v2') throw Error(webMessage('web.configurationSourceCompatibility.72c254c46785',{value0:String(world.id)}));
    if (dataset?.effectiveReaderProtocol === 'openriamap.formal-release-reader.v4' &&
        (config.contractRevision < 26 || application.preferences.railwayRoles?.model?.version !== 'rail-v2')) {
      throw Error(webMessage('web.configurationSourceCompatibility.9e648bb083aa',{value0:String(world.id)}));
    }
    if (dataset) {
      const visible = new Set(dataset.features.map(row => row.OID ?? row.ID));
      const incompatible = rawRuntimeDataset(dataset).features.filter(row => {
        if (!visible.has(row.OID ?? row.ID)) return false;
        const path = {
          class: String(row.Class ?? ''), kind: row.Kind ? String(row.Kind) : undefined,
          skind: row.SKind || row.Skind ? String(row.SKind ?? row.Skind) : undefined,
          skind2: row.SKind2 || row.Skind2 ? String(row.SKind2 ?? row.Skind2) : undefined,
        };
        const nextPath = readableClassification(config, path);
        if (!nextPath) return true;
        const geometry = geometryTypeFromFeatureType(row.Type);
        const currentPath = active && readableClassification(active, path);
        return Boolean(active && currentPath && geometry && resolveGeometryProfile(active, currentPath, geometry) &&
          !resolveGeometryProfile(config, nextPath, geometry));
      });
      if (incompatible.length) throw Error(`世界 ${world.id} 的当前要素分类或几何在候选配置中不可读取：` +
        incompatible.slice(0, 4).map(row => row.ID).join('、'));
    }
    const fetchJson: FormalReleaseFetchJson = (key, stage, options) => fetchFormalJson(source, key, stage, {...options, signal});
    const group = JSON.stringify([source.rootUrl, source.objectLayout]);
    try {
      let set = sets.get(group);
      if (!set) { set = readFormalReleaseSet({source, fetchJson}); sets.set(group, set); }
      const releaseSet = await set;
      if (!releaseSet.worlds.includes(source.remoteWorldId ?? world.id)) return;
      const release = await resolveFormalWorldRelease({source, worldId: world.id, configuration: config, releaseSet, fetchJson});
      await assertFormalReleaseCurrent({source, release, fetchJson});
    } catch (error) {
      signal?.throwIfAborted();
      if (error instanceof FormalReleaseReaderError && (error.code === 'network' || error.status === 503 || error.status === 504)) return world.id;
      throw Error(webMessage('web.configurationSourceCompatibility.860134bb430c',{value0:String(world.id),value1:String(error instanceof Error ? error.message : String(error))}));
    }
  }));
  return unreachable.filter((id): id is string => Boolean(id));
}
