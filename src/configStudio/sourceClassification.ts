import type {ClassificationPath, ConfigPackageV3, MountedFeatureRecord} from './types';
import {readableClassification} from '../configRuntime/classificationCompatibility';

export const SOURCE_CLASSIFICATION_POLICY='cairnmap.classification-source-layout.v1';
const safe=/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
function code(value:unknown):string {
  if(value===undefined||value===null||value==='')return '';
  if(typeof value!=='string'||!safe.test(value))throw Error('source-classification-code-invalid');
  return value;
}
function alias(record:MountedFeatureRecord, first:string, second:string):string {
  const a=record[first],b=record[second];
  if(a!==undefined&&b!==undefined&&code(a)!==code(b))throw Error('source-classification-alias-conflict:'+first);
  return code(a??b);
}
/** Shared by browser export and the bundled Node validation kernel. */
export function resolveSourceClassification(config:ConfigPackageV3, record:MountedFeatureRecord, input?:{classCode:string;kindPath?:readonly string[]}) {
  if(!config?.nodes?.length)throw Error('source-classification-configuration-required');
  const raw:ClassificationPath={class:code(record.Class),kind:code(record.Kind)||undefined,skind:alias(record,'SKind','Skind')||undefined,skind2:alias(record,'SKind2','Skind2')||undefined};
  if(!raw.class||raw.skind&&!raw.kind||raw.skind2&&!raw.skind)throw Error('source-classification-level-gap');
  const path=readableClassification(config,raw);
  if(!path)throw Error('source-classification-unknown');
  const kindPath=[path.kind,path.skind,path.skind2].filter((v):v is string=>Boolean(v));
  const supplied=input?.kindPath??[];
  if(input&&(input.classCode!==path.class||!Array.isArray(supplied)||supplied.length>kindPath.length||supplied.some((v,i)=>v!==kindPath[i])))throw Error('source-classification-input-path-mismatch');
  return {classCode:path.class,kindPath,policy:SOURCE_CLASSIFICATION_POLICY};
}

export function sourceClassificationClasses(config:ConfigPackageV3):string[] {
  if(!config?.nodes?.length)throw Error('source-classification-configuration-required');
  return [...new Set(config.nodes.map(node=>code(node.path.class)))].sort();
}
