import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fetchFormalDefaultConfig, readAuthoringMaterial } from '../../src/configStudio/formalDefault';
import { loadDefaultConfig } from '../../src/configStudio/defaultConfigProvider';
import { migrateConfigToR12 } from '../../src/configStudio/r12Migration';
import {migratePackageToC14} from '../../src/configStudio/contractMigration';
import { migrateConfigToR13 } from '../../src/configStudio/r13Migration';
import { hasStudioDraft, type StudioEditingSession } from '../../src/configStudio/studioSession';
import {projectConfigurationUrl,projectAssetsReadRoot,projectImageUrl,readProjectGallery,readVerifiedGalleryImage,verifyCachedProjectGallery} from '../../src/configRuntime/projectGallery';
import { getFormalConfiguration, type ConfigurationIdentity } from '../../src/configRuntime/formalConfiguration';

Object.assign(globalThis, { location: new URL('https://cmap.ria9.top/') });
const seed = JSON.parse(fs.readFileSync('src/configStudio/defaults/r11-r7.config.json', 'utf8'));
const originalFetch = globalThis.fetch;
let bytes: Buffer, pointer: ConfigurationIdentity, status = 200, changeAfterBody = false;
const requests: string[] = [];
function select(config: typeof seed) {
  bytes = Buffer.from(JSON.stringify(config));
  const hash = createHash('sha256').update(bytes).digest('hex');
  pointer = { releaseId: `test-${hash}`, packageId: config.packageId, projectId: config.projectId, revision: config.revision, contractRevision: config.contractRevision, configSha256: hash, manifestSha256: 'a'.repeat(64), configUrl: `/configuration/releases/${hash}/config.json` };
}
globalThis.fetch = async (input, options) => {
  const url = String(input);requests.push(url);
  assert(url.startsWith('/configuration/'), 'defaults must never call SCF, login, publication or the historical seed URL');
  assert(options?.signal, 'explicit reset requests have a timeout');
  if (url === '/configuration/current.json') {
    assert.equal(options.cache, 'no-store', 'formal identity must not silently reuse an offline browser copy');
    return new Response(JSON.stringify(pointer), { status });
  }
  assert.equal(url, pointer.configUrl);assert.equal(options.cache, 'force-cache');
  if (changeAfterBody) pointer = { ...pointer, releaseId: 'concurrent-publication' };
  return new Response(bytes);
};
try {
  for (const config of [seed, migrateConfigToR12(seed).config, migrateConfigToR13(seed).config, migratePackageToC14(migrateConfigToR13(seed).config).config]) {
    select(config);
    const loaded = await fetchFormalDefaultConfig();
    assert.equal(loaded.contractRevision, config.contractRevision);
    assert.equal(loaded.revision, config.revision);
  }
  select(migrateConfigToR13(seed).config);
  bytes = Buffer.from('corrupt');
  await assert.rejects(fetchFormalDefaultConfig, /摘要/);
  select(seed);pointer = { ...pointer, revision: seed.revision + 1 };
  await assert.rejects(fetchFormalDefaultConfig, /身份/);
  const invalid = structuredClone(seed);invalid.nodes.push(invalid.nodes[0]);select(invalid);
  await assert.rejects(fetchFormalDefaultConfig, /核验未通过/);
  select(seed);pointer = { ...pointer, configUrl: 'https://other.example/config.json' };
  await assert.rejects(fetchFormalDefaultConfig, /受控/);
  select(seed);changeAfterBody = true;
  await assert.rejects(fetchFormalDefaultConfig, /读取期间正式配置已更新/);changeAfterBody = false;
  select(seed);status = 503;
  await assert.rejects(loadDefaultConfig, /503/);
  select(migrateConfigToR13(seed).config);status = 200;
  assert.equal((await loadDefaultConfig()).contractRevision, 13, 'a failed default load is retryable');
  assert.equal(getFormalConfiguration(), undefined, 'reading the editor default must not activate or replace the map');
  const galleryBytes = fs.readFileSync('public/image-library-manifest.json');
  const galleryHash = createHash('sha256').update(galleryBytes).digest('hex');
  const imageBytes = fs.readFileSync('public/image-library/N4.png');
  const requestsForPair: string[] = [];
  let damaged = false;
  globalThis.fetch = async (input, options) => {
    const url = String(input);
    requestsForPair.push(url);
    assert.equal(options?.redirect, 'error');
    if (url.endsWith('/N4.png') || url.includes('/N4.png?v=')) return new Response(damaged ? new Uint8Array(imageBytes.length) : imageBytes);
    return new Response(damaged ? '{}' : galleryBytes);
  };
  const cosGallery = await readProjectGallery(galleryHash);
  const webGallery = await readProjectGallery(galleryHash, undefined, 'web');
  assert.equal(requestsForPair[0], projectAssetsReadRoot() + '/galleries/' + galleryHash + '.json');
  assert.equal(requestsForPair[1], '/image-library-manifest.json');
  assert.equal(projectConfigurationUrl(pointer.configSha256), projectAssetsReadRoot() + '/configuration/' + pointer.configSha256 + '.json');
  const image = webGallery.images.find(row => row.name === 'N4.png')!;
  assert.equal(projectImageUrl('/image-library/N4.png', cosGallery), projectAssetsReadRoot() + '/images/' + image.sha256 + '/N4.png');
  assert.equal(projectImageUrl('/image-library/N4.png', webGallery), '/image-library/N4.png?v=' + image.sha256);
  await verifyCachedProjectGallery(webGallery);
  const canonical = JSON.stringify({schemaVersion:'cairnmap.project-gallery.v1',images:cosGallery.images}) + '\n';
  await verifyCachedProjectGallery({sha256:createHash('sha256').update(canonical).digest('hex'),images:cosGallery.images});
  await assert.rejects(verifyCachedProjectGallery({...webGallery,images:[]}), /清单不一致/);
  assert.equal((await readVerifiedGalleryImage(image, webGallery)).size, image.byteLength);
  damaged = true;
  await assert.rejects(readVerifiedGalleryImage(image, webGallery), /摘要/);
  await assert.rejects(readProjectGallery(galleryHash, undefined, 'web'), /摘要/);

  const session: StudioEditingSession = { baseline: seed, draft: null, tree: null, selectedId: '', editing: false };
  assert.equal(hasStudioDraft(session), false);
  for (const field of ['draft', 'tree', 'editing', 'lookupDraft', 'engineDraft', 'packageCandidate', 'workflowSession', 'generalDrafts']) {
    assert.equal(hasStudioDraft({ ...session, [field]: field === 'generalDrafts' ? { preferences: {} } : field==='workflowSession'?{draft:{},tables:[],selectedId:''}:true } as StudioEditingSession), true, field);
  }
  console.log(`Studio formal defaults: contracts c11/c12/c13/c14, hashes, identity, controlled URLs, publication race, retry and all draft scopes passed (${requests.length} static requests; zero SCF calls).`);
  globalThis.fetch = async () => new Response(null, {status:204});
  await assert.rejects(() => readAuthoringMaterial({identity:{configSha256:'f'.repeat(64)},source:'web'} as Parameters<typeof readAuthoringMaterial>[0]), /完整包为空.*保留原工作区/);
} finally { globalThis.fetch = originalFetch; }
