import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkWeb } from '../ria/assemble-validation.mjs';
const root=resolve(import.meta.dirname,'../..');
// Check both sides of the lightweight API. A type-only edge is invisible to esbuild.
async function verifyFoundation(configuration = false, data = false, workflow = false, display = false, navigation = false) {
  const ts = (await import('typescript')).default;
  const {dirname, relative, isAbsolute} = await import('node:path');
  const {runInNewContext} = await import('node:vm');
  const dir = root;
  const entry = resolve(dir,'packages/core',navigation?'navigation/index.ts':display?'display/index.ts':workflow?'workflow/index.ts':data?'data/index.ts':configuration?'configuration/index.ts':'foundation/index.ts');
  const out = resolve(dir,'.virtual');
  const within = (base,file) => {
    const path = relative(base,file);
    return !path.startsWith('..') && !isAbsolute(path);
  };
  // Keep the same dependency budgets across the package and retained Web input roots.
  // A loose folder match would accidentally allow adapters and duplicate implementations.
  const inputs = new Set(JSON.parse(readFileSync(resolve(root,'.cairn/core-inputs.json'),'utf8')).inputs);
  const logical = (base,file) => {
    const raw = relative(base,file).replaceAll('\\','/').replace(/\.d\.ts$/,'.ts');
    const name = [raw,raw+'.ts',raw+'/index.ts'].find(p=>inputs.has(p));
    return name?.replace(/^(?:src|packages)\/core\//,'') ?? '';
  };
  const domains = navigation ? ['foundation','geometry','navigation','data']
    : display ? ['foundation','display'] : workflow ? ['foundation','geometry','workflow']
    : data ? ['foundation','data','geometry'] : configuration ? ['foundation','configuration'] : ['foundation'];
  const allowed = (base,file) => {
    const name = logical(base,file);
    return domains.includes(name.split('/')[0]) || (workflow && name==='configuration/material.ts');
  };
  const declarations = new Map();
  const options = {
    types:[], lib:['lib.es2022.d.ts'], strict:true, noEmitOnError:true,
    target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.ESNext, moduleResolution:ts.ModuleResolutionKind.Bundler,
    rootDir:dir, outDir:out, declaration:true, emitDeclarationOnly:true,
  };
  function check(program, base) {
    const issues = ts.getPreEmitDiagnostics(program);
    if (issues.length) throw Error(ts.formatDiagnostics(issues, {
      getCanonicalFileName:file => file, getCurrentDirectory:() => root, getNewLine:() => '\n',
    }));
    const files = program.getSourceFiles().filter(file => !program.isSourceFileDefaultLibrary(file));
    for (const file of files) {
      if (!allowed(base,file.fileName)) throw Error('Foundation dependency outside entry: '+file.fileName);
      function visit(node) {
        if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
            ['require','eval','Function'].includes(node.expression.getText(file)))) {
          throw Error('Dynamic loader in foundation: '+file.fileName);
        }
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isImportTypeNode(node)) {
          const spec = ts.isImportTypeNode(node) ? node.argument.literal : node.moduleSpecifier;
          if (spec && (!spec.text?.startsWith('.') || !allowed(base,resolve(dirname(file.fileName),spec.text))||
              logical(base,file.fileName).startsWith('foundation/')&&!logical(base,resolve(dirname(file.fileName),spec.text)).startsWith('foundation/'))) {
            throw Error('Nonlocal foundation import: '+spec.getText(file));
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(file);
    }
    return files.length;
  }
  const source = ts.createProgram([entry],options);
  const count = check(source,dir);
  const emitted = source.emit(undefined,(file,text) => declarations.set(resolve(file),text));
  if (emitted.emitSkipped || !declarations.size) throw Error('No public declarations');
  const isolated = {...options,rootDir:out,outDir:undefined,emitDeclarationOnly:false,noEmit:true};
  const host = ts.createCompilerHost(isolated);
  for (const name of ['readFile','fileExists','directoryExists']) {
    const original = host[name];
    host[name] = file => {
      if (!within(out,file)) return original(file);
      if (name === 'directoryExists') return [...declarations.keys()].some(key=>within(file,key));
      return name === 'readFile' ? declarations.get(resolve(file)) : declarations.has(resolve(file));
    };
  }
  const declarationCount = check(ts.createProgram([...declarations.keys()],isolated,host),out);
  const bundle = await build({absWorkingDir:root,entryPoints:[entry],write:false,bundle:true,metafile:true,
    platform:'neutral',format:'iife',globalName:'foundation',target:'es2022'});
  const paths = Object.keys(bundle.metafile.inputs).sort();
  if (paths.some(path => !allowed(dir,resolve(root,path))) || Object.values(bundle.metafile.outputs).some(o=>o.imports.length)) {
    throw Error('External dependency in foundation bundle');
  }
  const api = runInNewContext(bundle.outputFiles[0].text+'\nfoundation',Object.create(null),{timeout:5000});
  if (navigation ? typeof api.createNavigation!=='function' : display ? typeof api.createDisplay!=='function' : workflow ? typeof api.createWorkflow!=='function'||typeof api.createExternal!=='function' : data ? typeof api.createViews!=='function'||typeof api.createReader!=='function' : configuration ? typeof api.createConfigurationRuntime!=='function' : typeof api.createContext !== 'function' || api.worldPoint(['x','z'],[-2.5,4]).x !== -2.5) throw Error('Isolated import failed');
  console.log((navigation?'Navigation':display?'Display':workflow?'Workflow':data?'Data':configuration?'Configuration':'Foundation')+' (ES2022, no DOM): '+JSON.stringify({count,declarationCount,paths,bytes:bundle.outputFiles[0].contents.length}));
}
await verifyFoundation();
await verifyFoundation(true);
await verifyFoundation(false,true);
await verifyFoundation(false,false,true);
await verifyFoundation(false,false,false,true);
await verifyFoundation(false,false,false,false,true);

// Keep production prebuild self-contained. Only the RIA task creates new candidates.
if (process.argv.length !== 3 || process.argv[2] !== '--check')
  throw Error('Use npm run ria:assemble -- --out <new-directory> for a new immutable RIA candidate');
await checkWeb();
