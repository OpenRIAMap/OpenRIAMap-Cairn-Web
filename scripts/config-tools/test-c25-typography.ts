import {validateConfigPackage} from '../../src/configStudio/runtime';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fullLabelWrapCandidates } from '../../src/components/Rules/rendering/label/adaptiveWrap';
import { displayCharacters } from '../../src/components/Rules/rendering/label/labelTextFormat';
import { migratePackageToContract } from '../../src/configStudio/contractMigration';
import { validateNativeStructure } from '../../src/configStudio/nativeContractValidation';
import type { ConfigPackageV3 } from '../../src/configStudio/types';

const raw='这是一个可以收窄显示的完整标签';
const candidates=fullLabelWrapCandidates(raw,{adaptiveWrap:true,maxChars:10,minCharsPerLine:5,maxLines:3});
assert(candidates.length>1);
for(const text of candidates){assert.equal(text.replace(/\n/g,''),raw);assert(text.split('\n').length<=3);}
assert.equal(candidates.at(-1)!.split('\n')[0].length,5);
assert.equal(fullLabelWrapCandidates(raw,{adaptiveWrap:false,minCharsPerLine:0,maxChars:25,maxLines:1}).length,0);
assert.deepEqual(fullLabelWrapCandidates(raw.repeat(3),{adaptiveWrap:true,maxChars:10,minCharsPerLine:5,maxLines:3}),[]);
const emoji='👨‍👩‍👧‍👦'.repeat(12);
for(const text of fullLabelWrapCandidates(emoji,{adaptiveWrap:true,maxChars:10,minCharsPerLine:5,maxLines:3}))assert.equal(displayCharacters(text.replace(/\n/g,'')).length,12);
const base=JSON.parse(fs.readFileSync('public/configuration/releases/a5e596f1d02169f0aeb4e8f74be4b9eb39de4f38924f1063434284b8457939c1/config.json','utf8')) as ConfigPackageV3;
const c24=migratePackageToContract(base,24).config,before=JSON.stringify(c24),migrated=migratePackageToContract(c24,25);
assert.equal(JSON.stringify(c24),before);
assert.equal(migrated.config.revision,c24.revision);
assert.equal(migrated.config.contractRevision,25);
assert.deepEqual(validateNativeStructure(migrated.config),[]);
assert.deepEqual(validateConfigPackage(migrated.config).issues.filter(row=>row.severity==='error'),[]);
assert(validateNativeStructure({...migrated.config,contractRevision:24}).some(row=>row.message.includes('c25')));
assert.equal(JSON.stringify(migratePackageToContract(migrated.config,25).config),JSON.stringify(migrated.config));
for(const template of migrated.config.engine!.renderTemplates??[]){
  const text=template.modules.text.labelText!;
  if(template.geometry==='LineString'&&template.modules.line.lineLabel?.mode==='strictOnLine')assert.deepEqual([text.maxChars,text.minCharsPerLine,text.maxLines,text.multiline,text.adaptiveWrap],[25,0,1,false,false]);
}
console.log('c25 typography: pass (full text, narrow wrapping, graphemes, no line wrapping for paths, contract migration, idempotence)');
