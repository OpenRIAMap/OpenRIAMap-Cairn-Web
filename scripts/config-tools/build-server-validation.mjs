import { build } from 'esbuild';
import { resolve } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root=resolve(import.meta.dirname,'../..');
// Check both sides of the lightweight API. A type-only edge is invisible to esbuild.
async function verifyFoundation(configuration = false, data = false, workflow = false, display = false, navigation = false) {
  const ts = (await import('typescript')).default;
  const {dirname, relative, isAbsolute} = await import('node:path');
  const {runInNewContext} = await import('node:vm');
  const dir = resolve(root,configuration||data||workflow||display||navigation?'src/core':'src/core/foundation');
  const entry = resolve(dir,navigation?'navigation/index.ts':display?'display/index.ts':workflow?'workflow/index.ts':data?'data/index.ts':configuration?'configuration/index.ts':'index.ts');
  const out = resolve(dir,'.virtual');
  const within = (base,file) => {
    const path = relative(base,file);
    return !path.startsWith('..') && !isAbsolute(path);
  };
  const allowed=(base,file)=>navigation
    ? ['foundation','geometry','navigation','data'].some(part=>within(resolve(base,part),file))
    : display
    ? ['foundation','display'].some(part=>within(resolve(base,part),file))
    : workflow
    ? ['foundation','geometry','workflow'].some(part=>within(resolve(base,part),file)) || ['material.ts','material.d.ts','material'].some(name=>resolve(base,'configuration',name)===resolve(file)) || resolve(base,'configuration')===resolve(file)
    : data
    ? ['foundation','data','geometry'].some(part=>within(resolve(base,part),file))
    : configuration
    ? ['foundation','configuration'].some(part=>within(resolve(base,part),file))
    : within(base,file);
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
              (configuration||data||workflow||display||navigation) && within(resolve(base,'foundation'),file.fileName)&&!within(resolve(base,'foundation'),resolve(dirname(file.fileName),spec.text)))) {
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
      if (name === 'directoryExists') return resolve(file) === out || allowed(out,file);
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

const target=resolve(process.argv.slice(2).find(value=>!value.startsWith('--'))??resolve(root,'vendor/configuration-r11'));
const checking=process.argv.includes('--check');
const result=await build({absWorkingDir:root,entryPoints:[resolve(root,'scripts/config-tools/server-validation-entry.ts')],outfile:resolve(target,'r11-validation.mjs'),write:false,bundle:true,preserveSymlinks:true,format:'esm',platform:'node',target:'node20',packages:'bundle',alias:{'@':resolve(root,'src')},metafile:true,plugins:[{name:'no-browser-validator',setup(build){build.onResolve({filter:/^(react|react-dom|leaflet|zustand)(\/|$)/},args=>{throw Error(`Browser dependency in server validator: ${args.path} from ${args.importer}`);});}}]});
const files=Object.keys(result.metafile.inputs).sort(),sources={};
if(files.some(file=>/^(?:\.\.[\\/]|[A-Za-z]:|\/)/.test(file)))throw Error('Validation kernel includes an external workspace path; build must be reproducible from this repository.');
for(const file of files)sources[file.replaceAll('\\','/')]=createHash('sha256').update((await readFile(resolve(root,file),'utf8')).replaceAll('\r\n','\n')).digest('hex');
const body=Buffer.from(result.outputFiles[0].contents),manifest=Buffer.from(JSON.stringify({schemaVersion:'cairnmap.validation-kernel.v1',rulesVersion:'cairnmap-c27-production-5',sha256:createHash('sha256').update(body).digest('hex'),sourceTextEol:'LF',sources},null,2)+'\n');
if(checking){
  for(const [name,bytes] of [['r11-validation.mjs',body],['manifest.json',manifest]])if(!bytes.equals(await readFile(resolve(target,name))))throw Error('Validation kernel is stale: '+resolve(target,name));
}else{await mkdir(target,{recursive:true});await writeFile(resolve(target,'r11-validation.mjs'),body);await writeFile(resolve(target,'manifest.json'),manifest);}
console.log(`${checking?'Verified':'Built'} pure Node c11–c27 validator: ${files.length} inputs, ${body.length} bytes; no React/Leaflet/Zustand.`);
