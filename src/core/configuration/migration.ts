import {CONTRACT_CAPABILITIES,formatContractRevision} from '../foundation/contract';

/** The host supplies the material-specific transforms and validates each intermediate form. */
export function planMigration<T extends {from:number;to:number;kinds:readonly string[]}>(source:number,target:number,kind:string,steps:readonly T[],known:readonly number[]=CONTRACT_CAPABILITIES.native):T[]{
  if(!known.includes(source)||!known.includes(target))throw Error(`未知契约：${formatContractRevision(source)} → ${formatContractRevision(target)}。`);
  if(source>target)throw Error('不支持契约降级，请先明确升级当前工作稿。');
  if(source<Math.max(CONTRACT_CAPABILITIES.migration.baseline,target-CONTRACT_CAPABILITIES.migration.previousVersions))throw Error('来源超出自动迁移窗口；请使用受支持的完整包历史迁移工具。');
  const result:T[]=[];
  for(let version=source;version<target;version++){
    const matches=steps.filter(step=>step.from===version&&step.to===version+1&&step.kinds.includes(kind));
    if(matches.length!==1)throw Error(`缺少或重复的 ${formatContractRevision(version)} → ${formatContractRevision(version+1)} ${kind} 迁移步骤。`);
    result.push(matches[0]);
  }
  return result;
}
