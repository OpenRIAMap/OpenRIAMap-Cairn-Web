import AppButton from '../components/ui/AppButton';
import {Plus,Trash2} from 'lucide-react';
import {HelpLabel,HelpControl} from './SettingHelp';
import {useState} from 'react';
import type {ConfigPackageV3,InheritanceTarget,ValueSchema} from './types';
import {ClassificationScopeEditor} from './ClassificationScopeEditor';
import {scopeRows,resolveClassificationScope} from './classificationScope';
import {resolveSelectableFields} from './runtime';

export const emptyInheritanceTarget=():InheritanceTarget=>({targetScope:{rows:[]},matchField:'ID',displayField:'Name',fields:[]});
export function InheritanceTargetEditor({config,value,onChange,disabled=false}:{config:ConfigPackageV3;value:InheritanceTarget;onChange:(v:InheritanceTarget)=>void;disabled?:boolean}) {
  const sets=resolveClassificationScope(config,value.targetScope).map(p=>resolveSelectableFields(config,p));
  const fields=sets.length?sets[0].filter(f=>sets.every(set=>set.some(other=>other.key===f.key&&other.type===f.type&&other.cardinality===f.cardinality))):[];
  const chosen=new Set(value.fields);
  return <fieldset disabled={disabled} className="space-y-2" aria-label="继承目标声明">
    <ClassificationScopeEditor config={config} value={value.targetScope} onChange={targetScope=>onChange({...value,targetScope:{rows:scopeRows(targetScope)}})} label="继承目标分类范围"/>
    <HelpLabel context="NestedSchemaEditor" className="block">匹配字段<select aria-label="继承目标匹配字段" value={value.matchField} onChange={e=>onChange({...value,matchField:e.target.value})}>{[...new Set(['ID',...fields.filter(f=>f.cardinality==='single'&&['string','number','enum','reference'].includes(f.type)).map(f=>f.key)])].map(k=><option key={k}>{k}</option>)}</select></HelpLabel>
    <HelpLabel context="NestedSchemaEditor" className="block">搜索显示字段<select value={value.displayField??'Name'} onChange={e=>onChange({...value,displayField:e.target.value})}>{[...new Set(['Name',...fields.filter(f=>f.cardinality==='single').map(f=>f.key)])].map(k=><option key={k}>{k}</option>)}</select></HelpLabel>
    <HelpLabel context="NestedSchemaEditor" className="block"><input type="checkbox" checked={value.excludeSelf??false} onChange={e=>onChange({...value,excludeSelf:e.target.checked})}/>排除自身</HelpLabel>
    <p className="text-xs">保存原始标量，仅将选中的字段提供给虚拟继承视图。</p>
    <div className="grid max-h-56 gap-1 overflow-auto" aria-label="可继承字段">{fields.map(f=><HelpLabel context="NestedSchemaEditor" key={f.key} className="text-xs"><input type="checkbox" checked={chosen.has(f.key)} onChange={e=>onChange({...value,fields:e.target.checked?[...value.fields,f.key]:value.fields.filter(k=>k!==f.key)})}/>{f.labels.zh||f.key} · {f.key} · {f.type}{f.cardinality==='multiple'?'[]':''}</HelpLabel>)}</div>
    {value.fields.filter(k=>!fields.some(f=>f.key===k)).map(k=><p key={k} className="text-amber-700">待核对的投影路径：{k}<AppButton className="ml-2 border border-gray-300 bg-white px-2 py-1 text-gray-900 hover:bg-gray-100" onClick={()=>onChange({...value,fields:value.fields.filter(f=>f!==k)})}><Trash2 size={15}/>移除</AppButton></p>)}
  </fieldset>;
}

export function NestedSchemaEditor({config,value,onChange,disabled=false,depth=0}:{config:ConfigPackageV3;value:ValueSchema;onChange:(s:ValueSchema)=>void;disabled?:boolean;depth?:number}) {
  const [newKey,setNewKey]=useState('');
  if(depth>12)return <p role="alert">结构超过可编辑深度，请检查递归定义。</p>;
  const update=(patch:Partial<ValueSchema>)=>onChange({...value,...patch});
  const properties=value.properties??{};
  return <fieldset disabled={disabled} className="space-y-2" aria-label="嵌套体结构">
    <HelpLabel context="NestedSchemaEditor">结构类型<select aria-label="嵌套结构类型" value={value.type??'object'} onChange={e=>{
      const type=e.target.value as ValueSchema['type'];
      onChange({type,...(value.labels?{labels:value.labels}:{}),...(type==='array'?{items:{type:'object',properties:{}}}:type==='object'?{properties:{},required:[]}:{} )});
    }}>{['object','array','string','number','boolean'].map(type=><option key={type}>{type}</option>)}</select></HelpLabel>
    <HelpLabel context="NestedSchemaEditor" className="block">名称<input value={value.labels?.zh??''} onChange={e=>update({labels:{zh:e.target.value,en:value.labels?.en??''}})}/></HelpLabel>
    {value.type==='array'?<><div className="flex gap-2">{(['minItems','maxItems'] as const).map(k=><HelpLabel context="NestedSchemaEditor" key={k}>{k==='minItems'?'最少项数':'最多项数'}<input type="number" min="0" value={value[k]??''} onChange={e=>update({[k]:e.target.value===''?undefined:Number(e.target.value)})}/></HelpLabel>)}</div><details open><summary>数组项结构</summary><NestedSchemaEditor config={config} value={value.items??{type:'object',properties:{}}} onChange={items=>update({items})} depth={depth+1}/></details></>:null}
    {value.type==='object'?<>
      {Object.entries(properties).map(([key,child])=><details key={key} className="rounded border p-2"><summary>{child.labels?.zh||key} · {key}</summary>
        <HelpLabel context="NestedSchemaEditor" className="block">字段键<input defaultValue={key} onBlur={e=>{const next=e.target.value.trim();if(next===key)return;if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(next)||['__proto__','prototype','constructor'].includes(next)||Object.prototype.hasOwnProperty.call(properties,next)){e.target.value=key;return;}onChange({...value,properties:Object.fromEntries(Object.entries(properties).map(([k,v])=>[k===key?next:k,v])),required:value.required?.map(k=>k===key?next:k)});}}/></HelpLabel>
        <HelpLabel context="NestedSchemaEditor"><input type="checkbox" checked={value.required?.includes(key)??false} onChange={e=>update({required:e.target.checked?[...value.required??[],key]:(value.required??[]).filter(k=>k!==key)})}/>必填</HelpLabel>
        <AppButton className="my-2 border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" onClick={()=>update({properties:Object.fromEntries(Object.entries(properties).filter(([k])=>k!==key)),required:value.required?.filter(k=>k!==key)})}><Trash2 size={16}/>删除子字段</AppButton>
        <NestedSchemaEditor config={config} value={child} depth={depth+1} onChange={next=>update({properties:{...properties,[key]:next}})}/>
      </details>)}
      <div className="flex min-w-0 flex-wrap gap-2"><HelpControl context="NestedSchemaEditor"><input aria-label="新子字段键" value={newKey} onChange={e=>setNewKey(e.target.value)} placeholder="子字段键，例如 ID"/></HelpControl><AppButton className="border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" disabled={!/^[A-Za-z_][A-Za-z0-9_]*$/.test(newKey)||['__proto__','prototype','constructor'].includes(newKey)||Object.prototype.hasOwnProperty.call(properties,newKey)} onClick={()=>{update({properties:{...properties,[newKey]:{type:'string',labels:{zh:newKey,en:''}}}});setNewKey('');}}><Plus size={16}/>添加子字段</AppButton></div>
      <p className="text-xs">重命名或删除子字段后，请在全局核验中检查相关显示、胶囊、搜索和工作流路径。</p>
    </>:null}
    {value.type==='string'?<><HelpLabel context="NestedSchemaEditor"><input type="checkbox" checked={!!value.inheritanceTarget} onChange={e=>update({inheritanceTarget:e.target.checked?emptyInheritanceTarget():undefined})}/>继承目标格式</HelpLabel>{value.inheritanceTarget?<InheritanceTargetEditor config={config} value={value.inheritanceTarget} onChange={inheritanceTarget=>update({inheritanceTarget})}/>:null}</>:null}
    {value.type==='number'||value.type==='string'?<HelpLabel context="NestedSchemaEditor" className="block">允许值（逗号分隔，可留空）<input value={value.enum?.join(',')??''} onChange={e=>update({enum:e.target.value.trim()?e.target.value.split(',').map(s=>value.type==='number'?Number(s.trim()):s.trim()):undefined})}/></HelpLabel>:null}
  </fieldset>;
}
