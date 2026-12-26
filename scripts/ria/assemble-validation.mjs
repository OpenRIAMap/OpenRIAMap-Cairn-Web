// The RIA build owns adoption. Consumers verify a candidate and never repair it.
import { build, version } from 'esbuild';
import { createHash } from 'node:crypto';
import { isBuiltin } from 'node:module';
import { readFile, mkdir, writeFile, realpath } from 'node:fs/promises';
import { relative, resolve, isAbsolute, sep, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '../..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const json = obj => Buffer.from(JSON.stringify(obj, null, 2) + '\n');
const lf = text => text.replaceAll('\r\n', '\n');
const normalized = async path => lf(await readFile(resolve(root, path), 'utf8'));
const auditPath = 'src/core/audit/contributionContract.mjs';
const entry = 'scripts/config-tools/server-validation-entry.ts';
const specPath = 'scripts/ria/validation.lock.json';
const fail = message => { throw Error('RIA validation: ' + message); };

async function source(path) {
  const file = resolve(root, path);
  const local = relative(root, await realpath(file));
  if (local.split(sep).includes('..') || isAbsolute(local) || local.split(sep).join('/') !== path)
    fail('input outside the pinned source tree: ' + path);
  return normalized(path);
}

export async function assemble() {
  const lockText = await normalized(specPath);
  const lock = JSON.parse(lockText);
  if (lock.projectId !== 'openriamap-ria' || lock.esbuild !== version ||
      !/^[0-9a-f]{40}$/.test(lock.sourceCommit) || digest(await normalized('package-lock.json')) !== lock.lockSha256)
    fail('unverified project, internal snapshot or toolchain');

  // Inject these four inputs into the existing RIA entry instead of looking up
  // a live project, the current configuration, or a user's local overrides.
  const inputs = new Map();
  for (const [key, pin] of Object.entries(lock.projectInputs)) {
    const body = await readFile(resolve(root, pin.path));
    if (digest(body) !== pin.sha256) fail('project input mismatch: ' + key);
    inputs.set(resolve(root, pin.path), body);
  }
  const result = await build({
    absWorkingDir: root, entryPoints: [entry], outfile: 'r11-validation.mjs',
    write: false, bundle: true, preserveSymlinks: true, format: 'esm',
    platform: 'node', target: 'node20', packages: 'bundle',
    alias: { '@': resolve(root, 'src') }, metafile: true,
    plugins: [{ name: 'ria-inputs', setup(builder) {
      builder.onResolve({ filter: /^(react|react-dom|leaflet|zustand)(\/|$)/ }, ({path}) => fail('browser dependency ' + path));
      builder.onLoad({ filter: /\.json$/ }, ({path}) => {
        if (inputs.has(path)) return { contents: inputs.get(path), loader: 'json' };
      });
    }}],
  });
  const outputs = Object.values(result.metafile.outputs);
  if (outputs.length !== 1 || result.warnings.length || outputs[0].imports.some(x => !isBuiltin(x.path)))
    fail('unresolved dependency or unexpected output');
  const sources = {};
  for (const name of Object.keys(result.metafile.inputs).sort()) {
    const path = name.replaceAll('\\', '/');
    sources[path] = digest(await source(path));
  }
  if (inputs.size !== 4 || Object.values(lock.projectInputs).some(pin => sources[pin.path] !== pin.sha256))
    fail('project inputs missing from graph');
  const core = Object.fromEntries(Object.entries(sources).filter(([p]) => p.startsWith('src/core/')));
  const coreSha256 = digest(json(core));
  const body = Buffer.from(result.outputFiles[0].contents);
  const manifest = json({ schemaVersion:'cairnmap.validation-kernel.v1', rulesVersion:lock.rulesVersion,
    sha256:digest(body), sourceTextEol:'LF', sources });
  if (coreSha256 !== lock.coreSha256 || digest(manifest) !== lock.manifestSha256)
    fail('candidate differs from the RIA adoption lock: ' + digest(manifest));
  const audit = Buffer.from(await source(auditPath));
  if (digest(audit) !== sources[auditPath]) fail('unbound contribution audit');
  const auditManifest = json({ schemaVersion:'ria-contribution-audit-source.v1', rulesVersion:lock.auditRulesVersion,
    source:'OpenRIAMap-Cairn-Web/' + auditPath, sha256:digest(audit) });
  if (digest(auditManifest) !== lock.auditManifestSha256) fail('audit manifest mismatch');

  // A separate release record avoids including the manifest's hash in itself.
  const release = json({
    schemaVersion:'ria.validation-release.v1', projectId:lock.projectId,
    core:{ kind:'internal-web', sourceCommit:lock.sourceCommit, inputs:core, sha256:coreSha256 },
    projectInputs:lock.projectInputs,
    build:{ entry, lockSha256:lock.lockSha256, adoptionSha256:digest(lockText),
      assemblerSha256:digest(await normalized('scripts/ria/assemble-validation.mjs')),
      esbuild:version, target:'node20', inputCount:Object.keys(sources).length },
    validator:{ rulesVersion:lock.rulesVersion, sha256:digest(body), manifestSha256:digest(manifest) },
    audit:{ rulesVersion:lock.auditRulesVersion, sha256:digest(audit), manifestSha256:digest(auditManifest) },
  });
  return new Map([
    ['configuration-r11/r11-validation.mjs',body], ['configuration-r11/manifest.json',manifest],
    ['contribution-audit/contributionContract.mjs',audit], ['contribution-audit/manifest.json',auditManifest],
    ['ria-validation.json',release],
  ]);
}

export async function checkWeb() {
  const files = await assemble();
  for (const [key, data] of files) {
    if (key === 'contribution-audit/manifest.json') continue; // Bound in the release, no second Web audit source.
    const path = key.startsWith('contribution-audit/') ? auditPath : 'vendor/' + key;
    if (!data.equals(await readFile(resolve(root, path)))) fail('consumer mismatch: ' + path);
  }
  const {rulesVersion} = await import('../../vendor/configuration-r11/r11-validation.mjs');
  const {AUDIT_RULES_VERSION} = await import('../../src/core/audit/contributionContract.mjs');
  const release = JSON.parse(files.get('ria-validation.json'));
  if (rulesVersion !== release.validator.rulesVersion || AUDIT_RULES_VERSION !== release.audit.rulesVersion)
    fail('rule identity mismatch');
  console.log('RIA Web verified', rulesVersion, release.build.inputCount, digest(files.get('ria-validation.json')));
}

async function main(args) {
  if (args.length === 1 && args[0] === '--check') return checkWeb();
  if (args.length !== 2 || args[0] !== '--out' || !args[1]) fail('expected --check or --out <new-directory>');
  const files = await assemble();
  const target = resolve(args[1]);
  await mkdir(target); // Exclusive. Existing candidates, including vendor, must never be overwritten.
  for (const [key, data] of files) {
    const path = resolve(target, key);
    await mkdir(dirname(path), {recursive:true});
    await writeFile(path, data, {flag:'wx'});
  }
  console.log('RIA candidate', target, digest(files.get('ria-validation.json')));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await main(process.argv.slice(2));
