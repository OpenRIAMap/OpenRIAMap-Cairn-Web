import {webMessage} from '../i18n/web';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {ConfigPackageV3,SearchProfile,MountedFeatureRecord} from './types';
import {normalizeSearchProfile,readRecordPath} from './runtime';
import {findCompatibleSearchCandidates} from '../configRuntime/classificationReadScopes';
import {displaySearchTemplate,type V3SearchCandidate} from './workflowKernel';
export function FeatureSearchInput({ config, profile, records, value, onChange, placeholder, world, sourceId }: { config?:ConfigPackageV3; profile?: SearchProfile; records: MountedFeatureRecord[]; value: unknown; onChange: (value: unknown) => void; placeholder?: string; world?: string;sourceId?:string }) {
  const [query, setQuery] = useState('');
  const [settledQuery, setSettledQuery] = useState('');
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = window.setTimeout(() => setSettledQuery(query), profile?.debounceMs ?? 180); return () => window.clearTimeout(timer); }, [query, profile?.debounceMs]);
  const candidates = useMemo(() => findCompatibleSearchCandidates(profile?.excludeSourceId&&sourceId?records.filter(r=>String(r.ID)!==sourceId):records, profile, settledQuery, world ?? String((records[0] as MountedFeatureRecord | undefined)?.World ?? ''),config), [records, profile, settledQuery, world,config,sourceId]);
  const search = normalizeSearchProfile(profile);
  useEffect(()=>{if(open)return;const selected=search?records.find(record=>Object.is(readRecordPath(record,search.returnField??'ID'),value)):undefined;setQuery(selected?displaySearchTemplate(search?.displayTemplate??'{{ID}} ({{Name}})',selected):String(value??''));},[records,value,profile,open]);
  const choose=(candidate:V3SearchCandidate)=>{onChange(candidate.returned);setQuery(candidate.display);setOpen(false);};
  return <div ref={container} className="min-w-0 space-y-1" onBlur={event=>{if(!container.current?.contains(event.relatedTarget as Node|null))setOpen(false);}}><input role="combobox" aria-label={webMessage('web.FeatureSearchInput.b90358b1f80f')} aria-expanded={open&&Boolean(query)} className="w-full rounded border px-2 py-1 text-sm" value={query} onChange={event=>{setQuery(event.target.value);setOpen(true);onChange(undefined);}} onKeyDown={event=>{if(event.key==='Escape')setOpen(false);if(event.key==='Enter'&&open&&settledQuery===query&&candidates[0]){event.preventDefault();choose(candidates[0]);}}} placeholder={placeholder ?? '输入 ID 或 Name 搜索'} />
    {open && query && search ? <div role="listbox" className="max-h-32 min-w-0 overflow-y-auto overflow-x-hidden rounded border bg-white text-xs shadow-sm">{candidates.length ? candidates.map(candidate=><button role="option" aria-selected={false} type="button" key={`${candidate.id}-${String(candidate.returned)}`} className="block w-full whitespace-normal px-2 py-1 text-left [overflow-wrap:anywhere] hover:bg-blue-50" onClick={()=>choose(candidate)}>{candidate.display}</button>) : <p className="px-2 py-1 text-slate-500">{webMessage('web.FeatureSearchInput.a7b051b604a6')}</p>}</div> : null}
    <small className="block text-slate-500 [overflow-wrap:anywhere]">{webMessage('web.FeatureSearchInput.37b2905c38e6')}{String(value ?? '') || '（尚未选择）'}{webMessage('web.FeatureSearchInput.215f8cab6c40')}{search?.targetRole==='main'?webMessage('web.FeatureSearchInput.4240ad4b6b8b'):search ? `${search.target.class}${search.target.kind ? `/${search.target.kind}` : ''}` : webMessage('web.FeatureSearchInput.80a57e03f071')}</small></div>;
}

