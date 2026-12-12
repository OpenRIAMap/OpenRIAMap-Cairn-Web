import {HelpLabel} from './SettingHelp';
import type {CapsuleCollection,ConfigPackageV3} from './types';
import {ClassificationScopeEditor} from './ClassificationScopeEditor';
import {scopeRows} from './classificationScope';
export const defaultCapsuleCollection=(source:string):CapsuleCollection=>({sources:source?[source]:[],sourceMode:'inherited',collection:'values',nameField:'Name',colorField:'color',deduplicate:'first',missing:'hide',clickable:false});
export function CapsuleCollectionEditor({config,value,onChange,fields}:{config:ConfigPackageV3;value:CapsuleCollection;onChange:(value:CapsuleCollection)=>void;fields:string[]}) {
  const update=(v:Partial<CapsuleCollection>)=>onChange({...value,...v});
  return <section aria-label="集合胶囊设置" className="space-y-2 rounded border p-2">
    <HelpLabel context="CapsuleCollectionEditor" className="block">读取方式<select value={value.sourceMode} onChange={e=>update({sourceMode:e.target.value as CapsuleCollection['sourceMode']})}><option value="raw">原始值</option><option value="inherited">继承虚拟视图</option></select></HelpLabel>
    <HelpLabel context="CapsuleCollectionEditor" className="block">集合来源（每行一个路径）<textarea aria-label="胶囊集合来源" value={value.sources.join('\n')} onChange={e=>update({sources:e.target.value.split('\n').map(s=>s.trim()).filter(Boolean)})} rows={3}/></HelpLabel>
    <p className="text-xs">可用字段：{fields.join('、')}。数组可用 [*]，如 lines[*].ID。</p>
    <HelpLabel context="CapsuleCollectionEditor" className="block">集合形态<select value={value.collection} onChange={e=>update({collection:e.target.value as CapsuleCollection['collection'],...(e.target.value==='terminalTargets'?{terminalScope:value.terminalScope??{rows:[]}}:{})})}><option value="values">来源集合项</option><option value="terminalTargets">已声明继承中的末端目标</option></select></HelpLabel>
    {value.collection==='terminalTargets'?<ClassificationScopeEditor config={config} label="末端目标范围" value={value.terminalScope??{rows:[]}} onChange={scope=>update({terminalScope:{rows:scopeRows(scope)}})}/>:null}
    <HelpLabel context="CapsuleCollectionEditor" className="block">项内名称路径<input value={value.nameField} onChange={e=>update({nameField:e.target.value})}/></HelpLabel>
    <HelpLabel context="CapsuleCollectionEditor" className="block">项内颜色路径<input value={value.colorField} onChange={e=>update({colorField:e.target.value})}/></HelpLabel>
    <HelpLabel context="CapsuleCollectionEditor" className="block">按最终文字去重<select value={value.deduplicate} onChange={e=>update({deduplicate:e.target.value as CapsuleCollection['deduplicate']})}><option value="none">不去重</option><option value="first">保留首次</option><option value="last">保留末次</option></select></HelpLabel>
    <HelpLabel context="CapsuleCollectionEditor" className="block">缺少名称或有效颜色时<select value={value.missing} onChange={e=>update({missing:e.target.value as CapsuleCollection['missing']})}><option value="hide">隐藏该项</option><option value="fallback">使用显式回退</option></select></HelpLabel>
    {value.missing==='fallback'?<><HelpLabel context="CapsuleCollectionEditor" className="block">回退文字<input value={value.fallbackText??''} onChange={e=>update({fallbackText:e.target.value})}/></HelpLabel><HelpLabel context="CapsuleCollectionEditor" className="block">回退颜色<input value={value.fallbackColor??''} onChange={e=>update({fallbackColor:e.target.value||undefined})} placeholder="#64748b"/></HelpLabel></>:null}
    <HelpLabel context="CapsuleCollectionEditor"><input type="checkbox" checked={value.clickable??false} onChange={e=>update({clickable:e.target.checked})}/>允许跳转到明确的目标要素</HelpLabel>
  </section>;
}
