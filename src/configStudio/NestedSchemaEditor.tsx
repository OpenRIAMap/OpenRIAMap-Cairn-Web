import {webMessage} from '../i18n/web';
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
  return <fieldset disabled={disabled} className="space-y-2" aria-label={webMessage('web.NestedSchemaEditor.a1ed9c42277a')}>
    <ClassificationScopeEditor config={config} value={value.targetScope} onChange={targetScope=>onChange({...value,targetScope:{rows:scopeRows(targetScope)}})} label={webMessage('web.NestedSchemaEditor.6d5f566346e9')}/>
    <HelpLabel context="NestedSchemaEditor" className="block">{webMessage('web.NestedSchemaEditor.55fde6c2daae')}<select aria-label={webMessage('web.NestedSchemaEditor.ef9ce8b4f423')} value={value.matchField} onChange={e=>onChange({...value,matchField:e.target.value})}>{[...new Set(['ID',...fields.filter(f=>f.cardinality==='single'&&['string','number','enum','reference'].includes(f.type)).map(f=>f.key)])].map(k=><option key={k}>{k}</option>)}</select></HelpLabel>
    <HelpLabel context="NestedSchemaEditor" className="block">{webMessage('web.NestedSchemaEditor.a88ad8a91844')}<select value={value.displayField??'Name'} onChange={e=>onChange({...value,displayField:e.target.value})}>{[...new Set(['Name',...fields.filter(f=>f.cardinality==='single').map(f=>f.key)])].map(k=><option key={k}>{k}</option>)}</select></HelpLabel>
    <HelpLabel context="NestedSchemaEditor" className="block"><input type="checkbox" checked={value.excludeSelf??false} onChange={e=>onChange({...value,excludeSelf:e.target.checked})}/>{webMessage('web.NestedSchemaEditor.a3058fec0696')}</HelpLabel>
    <p className="text-xs">{webMessage('web.NestedSchemaEditor.2b79c989ddc7')}</p>
    <div className="grid max-h-56 gap-1 overflow-auto" aria-label={webMessage('web.NestedSchemaEditor.40307f5f7ffb')}>{fields.map(f=><HelpLabel context="NestedSchemaEditor" key={f.key} className="text-xs"><input type="checkbox" checked={chosen.has(f.key)} onChange={e=>onChange({...value,fields:e.target.checked?[...value.fields,f.key]:value.fields.filter(k=>k!==f.key)})}/>{f.labels.zh||f.key} · {f.key} · {f.type}{f.cardinality==='multiple'?'[]':''}</HelpLabel>)}</div>
    {value.fields.filter(k=>!fields.some(f=>f.key===k)).map(k=><p key={k} className="text-amber-700">{webMessage('web.NestedSchemaEditor.85232f3c0747')}{k}<AppButton className="ml-2 border border-gray-300 bg-white px-2 py-1 text-gray-900 hover:bg-gray-100" onClick={()=>onChange({...value,fields:value.fields.filter(f=>f!==k)})}><Trash2 size={15}/>{webMessage('web.NestedSchemaEditor.6135d4159e89')}</AppButton></p>)}
  </fieldset>;
}

export function NestedSchemaEditor({config,value,onChange,disabled=false,depth=0}:{config:ConfigPackageV3;value:ValueSchema;onChange:(s:ValueSchema)=>void;disabled?:boolean;depth?:number}) {
  const [newKey,setNewKey]=useState('');
  if(depth>12)return <p role="alert">{webMessage('web.NestedSchemaEditor.9b25b66f706b')}</p>;
  const update=(patch:Partial<ValueSchema>)=>onChange({...value,...patch});
  const properties=value.properties??{};
  return <fieldset disabled={disabled} className="space-y-2" aria-label={webMessage('web.NestedSchemaEditor.a34c638fbc98')}>
    <HelpLabel context="NestedSchemaEditor">{webMessage('web.NestedSchemaEditor.ad363b999e00')}<select aria-label={webMessage('web.NestedSchemaEditor.378315e5159e')} value={value.type??'object'} onChange={e=>{
      const type=e.target.value as ValueSchema['type'];
      onChange({type,...(value.labels?{labels:value.labels}:{}),...(type==='array'?{items:{type:'object',properties:{}}}:type==='object'?{properties:{},required:[]}:{} )});
    }}>{['object','array','string','number','boolean'].map(type=><option key={type}>{type}</option>)}</select></HelpLabel>
    <HelpLabel context="NestedSchemaEditor" className="block">{webMessage('web.NestedSchemaEditor.d44e9b3d3b31')}<input value={value.labels?.zh??''} onChange={e=>update({labels:{zh:e.target.value,en:value.labels?.en??''}})}/></HelpLabel>
    {value.type==='array'?<><div className="flex gap-2">{(['minItems','maxItems'] as const).map(k=><HelpLabel context="NestedSchemaEditor" key={k}>{k==='minItems'?webMessage('web.NestedSchemaEditor.f108d6bae490'):webMessage('web.NestedSchemaEditor.e4f2951bcf19')}<input type="number" min="0" value={value[k]??''} onChange={e=>update({[k]:e.target.value===''?undefined:Number(e.target.value)})}/></HelpLabel>)}</div><details open><summary>{webMessage('web.NestedSchemaEditor.fec800da21d0')}</summary><NestedSchemaEditor config={config} value={value.items??{type:'object',properties:{}}} onChange={items=>update({items})} depth={depth+1}/></details></>:null}
    {value.type==='object'?<>
      {Object.entries(properties).map(([key,child])=><details key={key} className="rounded border p-2"><summary>{child.labels?.zh||key} · {key}</summary>
        <HelpLabel context="NestedSchemaEditor" className="block">{webMessage('web.NestedSchemaEditor.61b0cc641a84')}<input defaultValue={key} onBlur={e=>{const next=e.target.value.trim();if(next===key)return;if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(next)||['__proto__','prototype','constructor'].includes(next)||Object.prototype.hasOwnProperty.call(properties,next)){e.target.value=key;return;}onChange({...value,properties:Object.fromEntries(Object.entries(properties).map(([k,v])=>[k===key?next:k,v])),required:value.required?.map(k=>k===key?next:k)});}}/></HelpLabel>
        <HelpLabel context="NestedSchemaEditor"><input type="checkbox" checked={value.required?.includes(key)??false} onChange={e=>update({required:e.target.checked?[...value.required??[],key]:(value.required??[]).filter(k=>k!==key)})}/>{webMessage('web.NestedSchemaEditor.11da9dc44285')}</HelpLabel>
        <AppButton className="my-2 border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" onClick={()=>update({properties:Object.fromEntries(Object.entries(properties).filter(([k])=>k!==key)),required:value.required?.filter(k=>k!==key)})}><Trash2 size={16}/>{webMessage('web.NestedSchemaEditor.1710faa4891e')}</AppButton>
        <NestedSchemaEditor config={config} value={child} depth={depth+1} onChange={next=>update({properties:{...properties,[key]:next}})}/>
      </details>)}
      <div className="flex min-w-0 flex-wrap gap-2"><HelpControl context="NestedSchemaEditor"><input aria-label={webMessage('web.NestedSchemaEditor.f0db94b309bd')} value={newKey} onChange={e=>setNewKey(e.target.value)} placeholder={webMessage('web.NestedSchemaEditor.72bff812f274')}/></HelpControl><AppButton className="border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" disabled={!/^[A-Za-z_][A-Za-z0-9_]*$/.test(newKey)||['__proto__','prototype','constructor'].includes(newKey)||Object.prototype.hasOwnProperty.call(properties,newKey)} onClick={()=>{update({properties:{...properties,[newKey]:{type:'string',labels:{zh:newKey,en:''}}}});setNewKey('');}}><Plus size={16}/>{webMessage('web.NestedSchemaEditor.f7c6ab50fc23')}</AppButton></div>
      <p className="text-xs">{webMessage('web.NestedSchemaEditor.716d129095bf')}</p>
    </>:null}
    {value.type==='string'?<><HelpLabel context="NestedSchemaEditor"><input type="checkbox" checked={!!value.inheritanceTarget} onChange={e=>update({inheritanceTarget:e.target.checked?emptyInheritanceTarget():undefined})}/>{webMessage('web.NestedSchemaEditor.827cad959142')}</HelpLabel>{value.inheritanceTarget?<InheritanceTargetEditor config={config} value={value.inheritanceTarget} onChange={inheritanceTarget=>update({inheritanceTarget})}/>:null}</>:null}
    {value.type==='number'||value.type==='string'?<HelpLabel context="NestedSchemaEditor" className="block">{webMessage('web.NestedSchemaEditor.f1322f54b79a')}<input value={value.enum?.join(',')??''} onChange={e=>update({enum:e.target.value.trim()?e.target.value.split(',').map(s=>value.type==='number'?Number(s.trim()):s.trim()):undefined})}/></HelpLabel>:null}
  </fieldset>;
}
