import {webMessage} from '../../../i18n/web';
import {useEffect,useState} from 'react';
import {matchesSearchQuery} from '@/configStudio/searchMatch';
import AppButton from '@/components/ui/AppButton';

export type AssistFeatureOption={key:string;id:string;name:string;description:string};
export function AssistFeatureSearch({getOptions,onApply}:{getOptions:()=>AssistFeatureOption[];onApply:(key:string)=>boolean}){
  const [query,setQuery]=useState(''),[pending,setPending]=useState(''),[options,setOptions]=useState<AssistFeatureOption[]>([]),[error,setError]=useState('');
  useEffect(()=>{const timer=setTimeout(()=>{try{setOptions(getOptions().filter(option=>[option.id,option.name,option.description].some(value=>matchesSearchQuery(value,query,'contains'))).slice(0,50));setError('');}catch{setError(webMessage('web.AssistFeatureSearch.6776498072cc'));}},150);return()=>clearTimeout(timer);},[query,getOptions]);
  return <div className="space-y-2" onPointerDown={e=>e.stopPropagation()}>
    <label className="block text-xs">{webMessage('web.AssistFeatureSearch.1196d6d3874c')}<input aria-label={webMessage('web.AssistFeatureSearch.1196d6d3874c')} className="mt-1 w-full rounded border px-2 py-1" value={query} placeholder={webMessage('web.AssistFeatureSearch.d23cff4009fd')} onChange={e=>{setQuery(e.target.value);setPending('');}}/></label>
    <div className="max-h-44 overflow-auto rounded border" role="listbox" aria-label={webMessage('web.AssistFeatureSearch.84bb09194d9c')}>{options.map(option=><button type="button" role="option" aria-selected={pending===option.key} className={'block w-full border-b px-2 py-1 text-left text-xs '+(pending===option.key?'ring-2 ring-inset ring-blue-500':'')} key={option.key} onClick={()=>setPending(option.key)}>{option.id}（{option.name||'未命名'}）<small className="ml-2 opacity-70">{option.description}</small></button>)}{!options.length?<p className="p-2 text-xs">{webMessage('web.AssistFeatureSearch.9e0ee574a8b0')}</p>:null}</div>
    <AppButton type="button" disabled={!pending} className="rounded border px-3 py-1 text-sm" onClick={()=>{if(onApply(pending))setError('');else setError(webMessage('web.AssistFeatureSearch.fc63e5ea1f17'));}}>{webMessage('web.AssistFeatureSearch.63c73c4730f4')}</AppButton>
    {error?<p role="alert" className="text-xs text-red-500">{error}</p>:null}
  </div>;
}
