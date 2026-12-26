/** Offline file entry. Read JSON on stdin and emit a single JSON result. No upload or host writes. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {readJson} from '../../src/core/configuration/material';
import {createContext} from '../../src/core/foundation/context';
import {createWorkflow,type Input,type Task} from '../../src/core/workflow';
import {riaWorkflowRules} from '../../src/hosts/ria/workflow';
import type {ConfigPackageV3} from '../../src/core/foundation/types';

const requestBody=readJson(readFileSync(0,'utf8'));
const local=process.argv[2]==='--local'?requestBody as {configText:string;requests:unknown}:undefined;
const current=JSON.parse(readFileSync('public/configuration/current.json','utf8'));
const bytes=local?Buffer.from(local.configText):readFileSync('public'+current.configUrl);
const configSha256=createHash('sha256').update(bytes).digest('hex');
if(!local&&configSha256!==current.configSha256)throw Error('CONFIG_MISMATCH');
const config=readJson(bytes.toString('utf8')) as ConfigPackageV3;
const operations=['workflow.describe','workflow.evaluate','workflow.complete'];
function run({task,input,operation}:{task:Task;input:Input;operation:'describe'|'evaluate'|'complete'}){
  const created=createContext({projectId:config.projectId,environmentId:'offline',locale:task.locale,
    hostApiVersion:'1.0.0',selection:operations},{clock:{now:()=>Date.parse(task.evaluationTime)},
    worlds:config.application!.worlds,supportedOperations:operations});
  if(created.status!=='ok')return created;
  const context=created.value;
  try{
    const api=createWorkflow({context,contextRef:configSha256,worldId:task.worldId},config,riaWorkflowRules(config));
    if(operation==='describe')return api.describe(task.flowRef,task.intent);
    if(operation==='evaluate')return api.evaluate(task,input);
    if(operation==='complete')return api.complete(task,input);
    throw Error('OPERATION_UNSUPPORTED');
  }finally{context.dispose();}
}
const request=(local?local.requests:requestBody) as Parameters<typeof run>[0]|Parameters<typeof run>[0][];
process.stdout.write(JSON.stringify(Array.isArray(request)?request.map(run):run(request))+'\n');
