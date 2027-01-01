import ts from 'typescript';
import {posix as path} from 'node:path';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

function* files(root){
  for(const item of readdirSync(root,{withFileTypes:true})){
    const name=root+'/'+item.name;
    assert(!item.isSymbolicLink(),name);
    if(item.isDirectory())yield* files(name);
    else if(/\.[cm]?[jt]sx?$/.test(name))yield name;
  }
}
export function checkImports(list){
  const entries=Object.keys(list.entries),seen=new Map(entries.map(k=>[k,0]));
  const inputs=new Set([...list.inputs,...Object.keys(list.bridges)]);
  const paths=new Set();
  for(const f of inputs){
    paths.add(f);
    paths.add(f.replace(/\.ts$/,''));
    if(f.endsWith('/index.ts'))paths.add(path.dirname(f));
  }
  assert.deepEqual(JSON.parse(readFileSync('package.json','utf8')).imports,
    Object.fromEntries(entries.map(k=>['#cairn/'+k,'./'+list.entries[k]])));
  const scan=[...files('src'),...files('api'),'scripts/ria/browse-compiler.ts',
    'scripts/config-tools/server-validation-entry.ts','scripts/config-tools/audit-production-data.ts',
    'scripts/config-tools/v1-workflow-reference.ts','scripts/config-tools/workflow-offline.ts',
    'scripts/runtime-capabilities-plugin.mjs','vite.config.ts'];
  for(const file of scan){
    if(inputs.has(file))continue;
    const code=readFileSync(file,'utf8');
    const source=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,false);
    function inspect(n){
      const call=ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||n.expression.text==='require');
      const spec=(ts.isImportDeclaration(n)||ts.isExportDeclaration(n))?n.moduleSpecifier:
        ts.isImportTypeNode(n)?n.argument.literal:
        ts.isModuleDeclaration(n)&&ts.isStringLiteral(n.name)?n.name:
        ts.isImportEqualsDeclaration(n)&&ts.isExternalModuleReference(n.moduleReference)?n.moduleReference.expression:
        call?n.arguments[0]:undefined;
      if(spec){
        assert(ts.isStringLiteralLike(spec),'non-static module path in '+file);
        const key=spec.text;
        if(key.startsWith('#cairn/')){
          const entry=key.slice(7);
          assert(seen.has(entry),file+': unknown Core entry '+key);
          seen.set(entry,seen.get(entry)+1);
        }else{
          const resolved=key.startsWith('.')?path.join(path.dirname(file),key):key.replace(/^@\//,'src/');
          assert(!paths.has(resolved.replace(/\.js$/,'.ts')) && !key.startsWith('@cairn-local/'),
            file+': bypassed an approved subpath '+key);
        }
      }
      ts.forEachChild(n,inspect);
    }
    inspect(source);
  }
  assert.equal(seen.size,9);
  return Object.fromEntries(seen);
}
