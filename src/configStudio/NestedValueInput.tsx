import {webMessage} from '../i18n/web';
import {WorkflowToggleInput} from './WorkflowToggleInput';
import {useId,useRef} from 'react';
import type {ConfigPackageV3,ValueSchema,MountedFeatureRecord,SearchProfile} from './types';
import {FeatureSearchInput} from './FeatureSearchInput';
import AppButton from '../components/ui/AppButton';
import {Plus,Trash2} from 'lucide-react';

const seed=(schema:ValueSchema):unknown=>schema.defaultValue!==undefined?structuredClone(schema.defaultValue):schema.type==='array'?[]:schema.type==='object'?{}:undefined;
export function NestedValueInput({config,schema,value,onChange,records,world,path='value',depth=0,sourceId}:{config:ConfigPackageV3;schema:ValueSchema;value:unknown;onChange:(v:unknown)=>void;records:MountedFeatureRecord[];world?:string;path?:string;depth?:number;sourceId?:string}) {
  const id=useId(),counter=useRef(0),keys=useRef<string[]>([]);
  if(depth>24)return <p role="alert">{webMessage('web.NestedValueInput.a6955ccbf846')}</p>;
  if(schema.type==='array') {
    const list=Array.isArray(value)?value:[],item=schema.items??{type:'string'};
    while(keys.current.length<list.length)keys.current.push(id+'-'+counter.current++);
    return <div className="space-y-2" aria-label={schema.labels?.zh||path}>
      {list.map((v,index)=><div key={keys.current[index]} className="rounded border p-2"><NestedValueInput config={config} schema={item} value={v} onChange={next=>onChange(list.map((r,i)=>i===index?next:r))} records={records} world={world} path={`${path}[${index}]`} depth={depth+1} sourceId={sourceId}/><AppButton className="mt-2 border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" disabled={list.length<=(schema.minItems??0)} onClick={()=>{keys.current.splice(index,1);onChange(list.filter((_,i)=>i!==index));}}><Trash2 size={16}/>{webMessage('web.NestedValueInput.fd8a5f4c890a')}{index+1}{webMessage('web.NestedValueInput.f9d529eacdf3')}</AppButton></div>)}
      <AppButton className="border border-gray-300 bg-white px-3 py-2 text-gray-900 hover:bg-gray-100" disabled={schema.maxItems!==undefined&&list.length>=schema.maxItems} onClick={()=>{keys.current.push(id+'-'+counter.current++);onChange([...list,seed(item)]);}}><Plus size={16}/>{webMessage('web.NestedValueInput.2e68a28b1f5c')}</AppButton>
      <small className="block">{list.length}{webMessage('web.NestedValueInput.f9d529eacdf3')}{schema.minItems!==undefined?webMessage('web.NestedValueInput.8a482360b195',{value0:String(schema.minItems)}):''}{schema.maxItems!==undefined?webMessage('web.NestedValueInput.39ed00cfa869',{value0:String(schema.maxItems)}):''}</small>
    </div>;
  }
  if(schema.type==='object') {
    const row=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
    return <div className="grid gap-2" aria-label={schema.labels?.zh||path}>{Object.entries(schema.properties??{}).map(([key,child])=><div key={key} className="block text-sm"><span>{child.labels?.zh||key}{schema.required?.includes(key)?' *':''}</span><NestedValueInput config={config} schema={child} value={row[key]} onChange={next=>{const result={...row};if(next===undefined)delete result[key];else result[key]=next;onChange(result);}} records={records} world={world} path={path+'.'+key} depth={depth+1} sourceId={sourceId}/></div>)}</div>;
  }
  if(schema.inheritanceTarget) {
    const target=schema.inheritanceTarget;
    const first=target.targetScope.rows.find(r=>r.condition==='include')?.path??{class:''};
    const profile:SearchProfile={target:first,scope:target.targetScope,excludeSourceId:target.excludeSelf,queryFields:[...new Set([target.matchField,target.displayField??'Name'])],returnField:target.matchField,displayTemplate:`{{${target.displayField??'Name'}}} ({{${target.matchField}}})`,matcher:'contains',minQueryLength:1,maxResults:30,debounceMs:180,cacheScope:'world'};
    return <FeatureSearchInput config={config} profile={profile} records={records} value={value} onChange={onChange} world={world} sourceId={sourceId}/>;
  }
  if(schema.type==='boolean'&&schema.input==='toggle')return <WorkflowToggleInput value={value} onChange={onChange}/>;
  if(schema.type==='boolean')return <select aria-label={path} value={value===true?'true':value===false?'false':''} onChange={e=>onChange(e.target.value===''?undefined:e.target.value==='true')}><option value="">{webMessage('web.NestedValueInput.2f5f1d6fbfb0')}</option><option value="true">{webMessage('web.NestedValueInput.b5141d3d19e9')}</option><option value="false">{webMessage('web.NestedValueInput.0c70665b6eb6')}</option></select>;
  if(schema.enum)return <select aria-label={path} value={value===undefined?'':String(value)} onChange={e=>onChange(e.target.value===''?undefined:schema.type==='number'?Number(e.target.value):e.target.value)}><option value="">{webMessage('web.NestedValueInput.da590a8fe3ce')}</option>{schema.enum.map(v=><option key={String(v)} value={String(v)}>{String(v)}</option>)}</select>;
  const common={className:'w-full rounded border px-2 py-1 text-sm','aria-label':path,value:value===undefined?'':String(value),onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>onChange(schema.type==='number'?e.target.value===''?undefined:Number(e.target.value):e.target.value)};
  return schema.input==='textarea'?<textarea {...common} rows={3}/>:<input {...common} type={schema.type==='number'?'number':'text'}/>;
}
