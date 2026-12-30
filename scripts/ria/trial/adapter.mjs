import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {posix,relative,sep} from 'node:path';
import {hash} from '../../ci/candidate/verify.mjs';
import {text} from './install.mjs';

const inventory = JSON.parse(text('.cairn/core-inputs.json'));
// These legacy RIA helpers have no complete public equivalent in rc.2.
// They remain Web inputs, independently pinned by the approved inventory.
// Do not fall back to a local implementation if a public export is missing.
const retained = new Set([
  'display/adaptiveWrap','display/labelDensity','display/labelPlacement',
  'display/labelPlacementCache','display/labelTextFormat','foundation/buttonVisualCatalog',
  'foundation/navigationTypes','foundation/types','geometry/multipartGeometry',
  'navigation/crossNetwork','navigation/navigationGeometry','navigation/parameters',
  'navigation/rail','navigation/railTurnouts','navigation/railwayModel','navigation/road',
  'navigation/selection','navigation/teleport','navigation/teleportAvailability',
  'navigation/teleportHubIndex','workflow/clone',
].map(name=>'src/core/'+name+'.ts'));

const privateSymbols = {
  // The public navigation entry exposes createNavigation. Only the RIA
  // combined-journey host uses this low-level graph constructor. Pin it to
  // the same Web input as the archive, never to an installed private path.
  'packages/core/navigation/route.ts':['journeyGraph'],
  'packages/core/navigation/build.ts':['point','reject'],
  'packages/core/configuration/material.ts':['copy'],
  'packages/core/configuration/dependencies.ts':['dependencies'],
  'packages/core/configuration/patches.ts':['compose'],
  'packages/studio-core/merge.ts':['mergeDocuments'],
  'src/core/foundation/context.ts':['createProjectLifetime'],
  'src/core/foundation/world.ts':['legacyWorldId'],
  'src/core/configuration/groups.ts':['same'],
};
retained.add('packages/core/display/displayPriority.ts');
retained.add('packages/core/foundation/workflowAvailability.ts');

export function routes(p) {
  if (retained.has(p)) return null;
  assert(inventory.inputs.includes(p),'unregistered Core path '+p);
  if (p===inventory.entries.format) return 'format';
  if (p.startsWith('packages/studio-core/')) return 'studio-core';
  return p.split('/')[2];
}

export function adapter(installation, used) {
  const {base,entries,payload} = installation;
  return {name:'ria-fixed-package',setup(builder) {
    // Web continues to resolve its own COS policy and host wrappers normally.
    builder.onLoad({filter:/\.ts$/,namespace:'file'},({path})=>{
      const local=relative(process.cwd(),path).split(sep).join('/');
      if (!inventory.inputs.includes(local)) return;
      const key=routes(local);
      used[local]=key || 'ria-retained';
      if (!key) return;
      assert(entries.has(key),'no public entry for '+local);
      const extra=privateSymbols[local];
      const legacy=extra ? 'export {'+extra.join(',')+'} from "legacy:'+local+'";' : '';
      return {contents:"export * from '@cairn-local/core/"+key+"';"+legacy,loader:'js'};
    });
    builder.onResolve({filter:/^legacy:/},({path})=>({namespace:'legacy',path:path.slice(7)}));
    builder.onLoad({filter:/.*/,namespace:'legacy'},({path})=>{
      assert(Object.hasOwn(privateSymbols,path));
      return {contents:text(path),loader:'ts',resolveDir:posix.dirname(process.cwd().replaceAll('\\','/')+'/'+path)};
    });
    builder.onResolve({filter:/^@cairn-local\/core\//},({path})=>{
      const key=path.slice('@cairn-local/core/'.length);
      assert(entries.has(key),'private package subpath '+path);
      return {namespace:'public-core',path:key};
    });
    // Named ESM facade lets esbuild reject an absent API even for CommonJS.
    builder.onLoad({filter:/.*/,namespace:'public-core'},({path})=>{
      const {symbols}=entries.get(path);
      const lines=symbols.map(s=>{
        assert(/^[A-Za-z_$][\w$]*$/.test(s));
        return 'export const '+s+'=api.'+s+';';
      });
      return {contents:["import * as api from 'npm-entry';",...lines].join('\n'),loader:'js'};
    });
    builder.onResolve({filter:/^npm-entry$/,namespace:'public-core'},({importer})=>({
      namespace:'fixed',path:relative(base,entries.get(importer).file).split(sep).join('/'),
    }));
    // Only code inside the installed archive can resolve its relative modules.
    // Use stable virtual names to keep temporary host paths out of the kernel.
    builder.onResolve({filter:/.*/,namespace:'fixed'},({path,importer})=>{
      assert(path.startsWith('.'),'unexpected package dependency '+path);
      const p=posix.join(posix.dirname(importer),path);
      const file=[p,p+'.js',p+'/index.js'].find(k=>Object.hasOwn(payload,k));
      assert(file,'unknown package input '+p);
      return {namespace:'fixed',path:file};
    });
    builder.onLoad({filter:/.*/,namespace:'fixed'},({path})=>{
      const contents=readFileSync(posix.join(base.replaceAll('\\','/'),path));
      assert.equal(hash(contents),payload[path]);
      return {contents,loader:'js'};
    });
  }};
}
export async function browser(installation, outDir) {
  const {build} = await import('vite');
  const used = {};
  const loaded = new Set();
  const name = path => path.replaceAll('\\','/');
  const marker = '?ria-legacy';
  await build({logLevel:'error',build:{outDir,emptyOutDir:false},plugins:[{
    name:'local-ria-fixed',enforce:'pre',
    load(id) {
      if (id.includes('?') || !id.endsWith('.ts')) return;
      const p = relative(process.cwd(),id).split(sep).join('/');
      if (!inventory.inputs.includes(p)) return;
      const key=routes(p);
      used[p]=key || 'ria-retained';
      if (!key) return;
      const entry=installation.entries.get(key);
      assert(entry,'no public export '+p);
      const source=['import * as api from '+JSON.stringify(name(entry.file))+';'];
      for (const s of entry.symbols) source.push('export const '+s+'=api.'+s+';');
      const extra=privateSymbols[p];
      if(extra) source.push('export {'+extra.join(',')+'} from '+JSON.stringify(name(id)+marker)+';');
      return source.join('\n');
    },
    moduleParsed({id}) {
      if(!id.includes('?') && id.startsWith(name(installation.base)+'/')) loaded.add(id);
    },
    onLog(_level,log) {
      if (log.code==='MISSING_EXPORT'||log.code==='UNRESOLVED_IMPORT') throw Error(log.message);
    },
  }]});
  const keys=[...new Set(Object.values(used))].filter(k=>k!=='ria-retained').sort();
  for(const k of keys) assert(loaded.has(name(installation.entries.get(k).file)),'entry not loaded: '+k);
  assert(keys.length,'no package consumption');
  return {keys,used,loaded:loaded.size};
}
