import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import {authorize,digest,inventoryPath,statePath} from './core-trust.mjs';

const read=p=>fs.readFileSync(p,'utf8');
const fail=(why,p)=>{throw Error(why+': '+p)};
const studio=p=>p.startsWith('packages/studio-core/');
const forbidden=/^(?:window|localStorage|sessionStorage|document|navigator|indexedDB|globalThis|process|require|fetch|XMLHttpRequest|WebSocket|eval|Function)$/;
export function inspect(p,text,allowed,entries) {
  const file=ts.createSourceFile(p,text,ts.ScriptTarget.Latest,true);
  if(file.parseDiagnostics.length || file.referencedFiles.length || file.typeReferenceDirectives.length ||
    file.libReferenceDirectives.length || file.hasNoDefaultLib) fail('invalid or ambient reference',p);
  const edges=new Set();
  function edge(literal) {
    const spec=literal?.text;
    if(!spec || !/^\.{1,2}\//.test(spec) || spec.includes('\\')) fail('external dependency',p+' '+spec);
    const base=path.posix.join(path.posix.dirname(p),spec);
    const target=[base+'.ts',base+'/index.ts'].find(x=>allowed.has(x));
    if(!target || (!studio(p)&&studio(target))) fail('outside portable boundary',p+' -> '+spec);
    if(studio(p)&&!studio(target)&&!Object.values(entries).includes(target)) fail('private Core import',p+' -> '+spec);
    edges.add(target);
  }
  function visit(n) {
    if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)) { if(n.moduleSpecifier) edge(n.moduleSpecifier); }
    if(ts.isImportTypeNode(n)) edge(n.argument.literal);
    if(ts.isImportEqualsDeclaration(n)||ts.isModuleDeclaration(n)||
        (ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword))
      fail('dynamic or ambient dependency',p);
    if(ts.isIdentifier(n)&&forbidden.test(n.text)&&
        !(ts.isPropertyAccessExpression(n.parent)&&n.parent.name===n)&&
        !(ts.isPropertySignature(n.parent)&&n.parent.name===n)&&
        !(ts.isPropertyAssignment(n.parent)&&n.parent.name===n)) fail('host API '+n.text,p);
    if(ts.isStringLiteralLike(n)&&/https?:\/\/|github-cookie|openriamap[.]formal-release|openriamap-review|github-raw-compatible/i.test(n.text))
      fail('project binding',p);
    ts.forEachChild(n,visit);
  }
  visit(file);
  return [...edges];
}
export function validateGraph(list,source=read) {
  const allowed=new Set(list.inputs);
  if(allowed.size!==list.inputs.length || !allowed.size) fail('invalid source set','inputs');
  const graph=new Map();
  for(const p of allowed) {
    if(!/^(?:packages\/(?:core|studio-core)|src\/core)\/[a-zA-Z0-9_/.-]+\.ts$/.test(p) ||
       path.posix.normalize(p)!==p || /\/(?:audit|project)\/|browserStorage|environmentTypes|applicationTypes/.test(p))
      fail('unapproved path',p);
    graph.set(p,inspect(p,source(p),allowed,list.entries));
  }
  const seen=new Set();
  const visit=p=>{
    if(seen.has(p)) return;
    if(!graph.has(p)) fail('missing public entry',p);
    seen.add(p);
    for(const d of graph.get(p))visit(d);
  };
  Object.values(list.entries).forEach(visit);
  for(const p of allowed)if(!seen.has(p))fail('unreachable source',p);
  return graph;
}
export function check() {
  const state=JSON.parse(read(statePath)), raw=read(inventoryPath), list=JSON.parse(raw);
  authorize(state,process.env.GITHUB_REPOSITORY||state.repository,raw);
  for(const p of [...list.inputs,...Object.keys(list.bridges),statePath,inventoryPath]){
    if(fs.realpathSync(p)!==path.resolve(p))fail('redirected source',p);
  }
  for(const dir of ['packages/core','packages/studio-core','src/studioCore','src/core']){
    for(const name of fs.readdirSync(dir,{recursive:true})) {
      const p=dir+'/'+name.replaceAll('\\','/');
      if(fs.lstatSync(p).isSymbolicLink()) fail('linked source',p);
      if(!fs.statSync(p).isFile() || list.inputs.includes(p) || Object.hasOwn(list.bridges,p))continue;
      if(/^src\/core\/(?:audit|project)\//.test(p) ||
         /^src\/core\/(?:geometry\/(?:featureFocus|multipartEditorState)|dataSourceSelection\/browserStorage|foundation\/(?:environmentTypes|applicationTypes))\.ts$/.test(p)) continue;
      fail('unclassified source',p);
    }
  }
  for(const [p,target] of Object.entries(list.bridges)){
    let spec=path.posix.relative(path.posix.dirname(p),target.slice(0,-3));
    if(!spec.startsWith('.'))spec='./'+spec;
    const statement="export * from '"+spec+"';";
    const text=read(p).replaceAll('\r\n','\n').trim();
    if(!text.startsWith(statement)) fail('invalid legacy forwarder',p);
    if(Object.hasOwn(list.hostAdapters,p)){
      if(digest(read(p))!==list.hostAdapters[p])fail('unreviewed host adapter',p);
    }else if(text!==statement)fail('second implementation',p);
  }
  return {list,graph:validateGraph(list)};
}
