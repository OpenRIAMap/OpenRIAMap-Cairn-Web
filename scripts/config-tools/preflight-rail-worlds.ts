import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {planRailwayMigration} from '../../src/configStudio/railwayMigration';
const [sourceFile,targetFile,worldDirectory,outputDirectory,mappingFile]=process.argv.slice(2);
if(!outputDirectory)throw Error('Usage: preflight-rail-worlds.ts <source.json> <target.json> <readable-worlds> <output> [confirmed-mappings.json]');
const sourceBytes=await fs.readFile(sourceFile),targetBytes=await fs.readFile(targetFile),source=JSON.parse(sourceBytes.toString()),target=JSON.parse(targetBytes.toString()),mappings=mappingFile?JSON.parse(await fs.readFile(mappingFile,'utf8')):{};
const summaries=[],templates:Record<string,unknown>={};await fs.mkdir(outputDirectory,{recursive:true});
for(const file of (await fs.readdir(worldDirectory)).filter(file=>file.endsWith('.json')).sort()){
  const world=path.basename(file,'.json'),bytes=await fs.readFile(path.join(worldDirectory,file)),records=JSON.parse(bytes.toString()),result=planRailwayMigration(source,target,records,world,mappings[world]??{});
  summaries.push({world,ready:result.ready,sourceSha256:createHash('sha256').update(bytes).digest('hex'),features:records.length,changed:result.changes.length,issues:result.issues,changes:result.changes});templates[world]=result.mappingTemplate;
  await fs.writeFile(path.join(outputDirectory,world+'-proposal.json'),JSON.stringify(result.records,null,2)+'\n');
}
await fs.writeFile(path.join(outputDirectory,'preflight.json'),JSON.stringify({readOnly:true,activated:false,sourceConfigurationSha256:createHash('sha256').update(sourceBytes).digest('hex'),targetConfigurationSha256:createHash('sha256').update(targetBytes).digest('hex'),worlds:summaries},null,2)+'\n');
await fs.writeFile(path.join(outputDirectory,'mapping-template.json'),JSON.stringify(templates,null,2)+'\n');
console.log(JSON.stringify(summaries.map(({world,ready,features,changed,issues})=>({world,ready,features,changed,blockers:issues.length}))));
