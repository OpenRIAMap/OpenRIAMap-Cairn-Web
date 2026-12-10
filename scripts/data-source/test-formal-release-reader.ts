import {setRuntimeConfiguration} from '../../src/configRuntime/runtimeDataView';
import type {ConfigPackageV3} from '../../src/configStudio/types';
import {
  FormalReleaseReaderError,
  loadFormalWorldFeatures,
  loadFormalWorldRuleDataset,
  resolveFormalWorldRelease,
  type FormalReleaseFetchJson,
} from '../../src/components/Rules/data/formalReleaseReader';
import type { RuleDataSourceSnapshot } from '../../src/components/Rules/data/formalDataSourceRuntime';

function expect(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const source: RuleDataSourceSnapshot = {
  sourceId: 'formal-test',
  label: 'Formal test source',
  readerKind: 'formal-release-v2',
  readerSchemaVersion: 'openriamap.formal-release-reader.v2',
  rootUrl: 'https://example.invalid',
  mediaRootUrl: 'https://example.invalid/media',
  transportId: 'direct:https://example.invalid',
  generation: 0,
};

const objects: Record<string, unknown> = {
  'current/worlds/_release-set.json': {
    schemaVersion: 'openriamap.current-release-set.v2',
    releaseId: 'release-1',
    formalVersion: 1,
    worlds: ['zth'],
  },
  'current/worlds/zth.json': {
    schemaVersion: 'openriamap.current-world.v2',
    worldId: 'zth',
    releaseId: 'release-1',
    formalVersion: 1,
    worldManifestKey: 'releases/release-1/manifests/worlds/zth.json',
    worldManifestSha256: 'a'.repeat(64),
  },
  'releases/release-1/manifests/worlds/zth.json': {
    schemaVersion: 'openriamap.world-release-manifest.v2',
    worldId: 'zth',
    releaseId: 'release-1',
    chunkCatalogKeys: ['releases/release-1/manifests/worlds/zth-chunk-catalog-001.json'],
    featureCount:2, chunkCount:2,
  },
  'releases/release-1/manifests/worlds/zth-chunk-catalog-001.json': {
    schemaVersion: 'openriamap.world-chunk-catalog.v2',
    worldId: 'zth',
    releaseId: 'release-1',
    chunks: [
      { key: 'releases/release-1/data-merge/zth/zth-chunk-001.json',sha256:'b'.repeat(64),byteLength:100,featureCount:1 },
      { key: 'releases/release-1/data-merge/zth/zth-chunk-002.json',sha256:'c'.repeat(64),byteLength:100,featureCount:1 },
    ],
  },
  'releases/release-1/data-merge/zth/zth-chunk-001.json': {
    schemaVersion: 'openriamap.world-merge-chunk.v2',
    worldId: 'zth',
    featureCount:1,
    features: [{ featureId: 'a', record: { ID: 'a', Class: 'STN' } }],
  },
  'releases/release-1/data-merge/zth/zth-chunk-002.json': {
    schemaVersion: 'openriamap.world-merge-chunk.v2',
    worldId: 'zth',
    featureCount:1,
    features: [{ featureId: 'b', record: { ID: 'b', Class: 'RMP' } }],
  },
};

const fetchJson: FormalReleaseFetchJson = async <T>(key) => {
  if (!(key in objects)) throw new Error(`unexpected object key: ${key}`);
  return objects[key] as T;
};

const release = await resolveFormalWorldRelease({ source, worldId: 'zth', fetchJson });
expect(release.releaseId === 'release-1', 'release id mismatch');
expect(release.formalVersion === 1, 'formal version mismatch');

const features = await loadFormalWorldFeatures({ source, release, fetchJson });
expect(features.length === 2 && features[0].ID === 'a' && features[1].ID === 'b', 'feature records were not unwrapped');

const dataset = await loadFormalWorldRuleDataset({ source, worldId: 'zth', fetchJson });
expect(dataset.releaseId === 'release-1', 'dataset release id mismatch');
expect(dataset.formalVersion === 1, 'dataset formal version mismatch');
expect(dataset.sourceId === 'formal-test', 'dataset source scope mismatch');
expect(dataset.readerSchemaVersion === source.readerSchemaVersion, 'dataset schema scope mismatch');

const mismatched = { ...objects, 'current/worlds/zth.json': { ...(objects['current/worlds/zth.json'] as object), releaseId: 'release-2' } };
const mismatchFetch: FormalReleaseFetchJson = async <T>(key) => mismatched[key] as T;
try {
  await resolveFormalWorldRelease({ source, worldId: 'zth', fetchJson: mismatchFetch });
  throw new Error('release mismatch unexpectedly passed');
} catch (error) {
  expect(error instanceof FormalReleaseReaderError && error.stage === 'world-pointer', 'release mismatch did not identify the pointer stage');
}

console.log('Formal release reader test: PASS');

const binding={worldId:'zth',authorityGroupId:'formal',worldVersion:1,bindingRevision:1,dataReleaseId:'release-1',worldManifestKey:'releases/release-1/manifests/worlds/zth.json',worldManifestSha256:'a'.repeat(64),contentSha256:'b'.repeat(64),operationId:'release-1',updatedAt:'2026-12-10T00:00:00Z'};
const modern:Record<string,unknown>={...objects,'current/worlds/_release-set.json':{schemaVersion:'openriamap.current-release-set.v3',releaseId:'release-1',formalVersion:1,publicationId:'release-1',publicationVersion:1,indexRevision:1,worlds:['zth'],worldBindings:[binding]},'releases/release-1/manifests/worlds/zth.json':{...(objects['releases/release-1/manifests/worlds/zth.json'] as object),schemaVersion:'openriamap.world-release-manifest.v3',runtime:{railwayModel:'rail-v2',minimumConfigurationContract:26,configurationSha256:'c'.repeat(64),readerProtocol:'openriamap.formal-release-reader.v4'}}};
const modernFetch:FormalReleaseFetchJson=async<T>(key)=>modern[key] as T;
try{await resolveFormalWorldRelease({source,worldId:'zth',fetchJson:modernFetch});throw Error('new data unexpectedly accepted without c26 model');}catch(error){expect(error instanceof FormalReleaseReaderError&&error.code==='configuration-model-mismatch','new model requires matching configured capability');}
setRuntimeConfiguration({contractRevision:26,application:{preferences:{railwayRoles:{model:{version:'rail-v2'}}}}} as unknown as ConfigPackageV3);
const migrated=await loadFormalWorldRuleDataset({source,worldId:'zth',fetchJson:modernFetch});expect(migrated.effectiveReaderProtocol==='openriamap.formal-release-reader.v4','new dataset must retain protocol proof');
await loadFormalWorldRuleDataset({source,worldId:'zth',fetchJson});
const staleFetch:FormalReleaseFetchJson=async<T>(key)=>key==='releases/release-1/data-merge/zth/zth-chunk-001.json'?{...(objects[key] as object),features:[{record:{ID:'OLD',Class:'RIL',Kind:'RLE'}}]} as T:fetchJson<T>(key);
try{await loadFormalWorldRuleDataset({source,worldId:'zth',fetchJson:staleFetch});throw Error('old rail model unexpectedly accepted');}catch(error){expect(error instanceof FormalReleaseReaderError&&error.code==='configuration-model-mismatch','legacy rail records must not be shown under rail-v2');}
const transitionFetch:FormalReleaseFetchJson=async<T>()=>({schemaVersion:'openriamap.current-release-set.transition.v1'}) as T;
try{await resolveFormalWorldRelease({source,worldId:'zth',fetchJson:transitionFetch});throw Error('transition unexpectedly accepted');}catch(error){expect(error instanceof FormalReleaseReaderError&&error.code==='configuration-data-transition','transition must block before a first frame');}
console.log('Paired model protocol, unchanged non-RIL bindings and transition first-frame gate: PASS');
