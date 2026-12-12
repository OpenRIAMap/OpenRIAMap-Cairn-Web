import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildC26RailConfiguration} from '../../src/configStudio/c26RailConfiguration';
import {validateConfigPackage} from '../../src/configStudio/runtime';
import {buildConfigPackageArchive,readableConfigText} from '../../src/configStudio/package';
const [input,directory]=process.argv.slice(2);
if(!input||!directory)throw Error('Usage: prepare-rail-c26-candidate.ts <source-config.json> <output-directory>');
const source=JSON.parse(await fs.readFile(input,'utf8')),result=buildC26RailConfiguration(source),report=validateConfigPackage(result.config);
await fs.mkdir(directory,{recursive:true});
await fs.writeFile(path.join(directory,'c26-rail-candidate.json'),readableConfigText(result.config));
await fs.writeFile(path.join(directory,'configuration-preflight.json'),JSON.stringify({sourceRevision:source.revision,candidateRevision:result.config.revision,migration:result.migration,report},null,2)+'\n');
if(!report.valid){console.error(JSON.stringify(report.issues.filter(i=>i.severity==='error').slice(0,40),null,2));throw Error('Configuration candidate failed preflight; no package emitted.');}
const zip=Buffer.from(await (await buildConfigPackageArchive(result.config,report)).arrayBuffer());
await fs.writeFile(path.join(directory,'c26-rail-candidate.config.zip'),zip);
await fs.writeFile(path.join(directory,'candidate-integrity.json'),JSON.stringify({sourceSha256:createHash('sha256').update(await fs.readFile(input)).digest('hex'),zipSha256:createHash('sha256').update(zip).digest('hex'),bytes:zip.length,revision:result.config.revision,contractRevision:26,activated:false},null,2)+'\n');
console.log(JSON.stringify({valid:report.valid,warnings:report.issues.filter(i=>i.severity==='warning').length,bytes:zip.length,activated:false}));
