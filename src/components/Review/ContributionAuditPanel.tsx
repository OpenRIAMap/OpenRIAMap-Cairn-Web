import {webMessage} from '../../i18n/web';
import {getRuntimeConfiguration} from '@/configRuntime/runtimeDataView';
import {getApplicationSettings,reviewEndpoint} from '@/core/project/applicationRuntime';
import {useAuditPriceDefaults} from '@/core/audit/useAuditPriceDefaults';
import type {ConfigPackageV3} from '@/configStudio/types';
import {ClassificationScopeEditor} from '@/configStudio/ClassificationScopeEditor';
import {classificationScopeProblems,type ClassificationScope} from '@/configStudio/classificationScope';
import {useEffect,useRef,useState} from 'react';
import {LogIn,X} from 'lucide-react';
import AppCard from '@/components/ui/AppCard';
import AppButton from '@/components/ui/AppButton';
import {normalizeAuditSelection,COUNT_KEYS,priceMicros,formatMicros} from '@/core/audit/contributionContract.mjs';
import {requestRiaContributionAudit,type AuditOperation,type AuditQueryResult,type AuditSummary} from './riaReviewSubmissionAdapter';
import {useReleaseAuditAccess} from './releaseAuditAccess';
import {openriamapGithubReviewAuth} from './openriamapReviewAuth';

const labels=['新增要素','非必填字段新增','必填字段编辑','非必填字段编辑'];
const input='rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900';
const numeric=['featuresCreated','optionalAdded','requiredEdited','optionalEdited','operations','deleted','unclassified','backfilled','geometryChanged','geometryAddedEstimate','geometryRemovedEstimate'] as const;
function mergeSummaries(summaries:AuditSummary[],features:number):AuditSummary{
  const combine=(rows:AuditSummary['total'][])=>{
    const base=Object.fromEntries(numeric.map(key=>[key,rows.reduce((n,row)=>n+Number(row[key]??0),0)]));
    return {...base,amount:formatMicros(rows.reduce((n,row)=>{const [whole,fraction='']=row.amount.split('.');return n+BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'));},0n))} as AuditSummary['total'];
  };
  const actors=[...new Set(summaries.flatMap(s=>s.actors.map(row=>row.actor)))].map(actor=>({actor,...combine(summaries.flatMap(s=>s.actors.filter(row=>row.actor===actor)))}));
  return {total:combine(summaries.map(s=>s.total)),actors,features};
}
export default function ContributionAuditPanel({onClose,showNativeClose=false,configuration,formal=true}:{onClose:()=>void;showNativeClose?:boolean;configuration?:ConfigPackageV3;formal?:boolean}){
  const {authorized,refresh}=useReleaseAuditAccess();
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const [dateFrom,setFrom]=useState(today.slice(0,8)+'01'),[dateTo,setTo]=useState(today);
  const [userId,setUserId]=useState(''),[scope,setScope]=useState<ClassificationScope>({rows:[]}),[dataset,setDataset]=useState('');
  const config=configuration??getRuntimeConfiguration(),directory=config?.lookupTables?.find(t=>t.id==='dataset-directory');
  const datasets=directory?.rows??[];
  const {prices,pending:pricesPending,notice:priceNotice,updatePrice}=useAuditPriceDefaults(config,formal);
  const [includeSystem,setSystem]=useState(false),[includeClassification,setClassification]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[summary,setSummary]=useState<AuditSummary|null>(null),[rows,setRows]=useState<AuditOperation[]>([]),[status,setStatus]=useState(''),[coverage,setCoverage]=useState<AuditQueryResult['coverage']|null>(null),[detail,setDetail]=useState<AuditOperation|null>(null);
  const generation=useRef(0),abort=useRef<AbortController|null>(null);
  const invalidate=()=>{generation.current++;abort.current?.abort();setBusy(false);setSummary(null);setRows([]);setStatus('');setCoverage(null);setDetail(null);setError('');};
  useEffect(()=>{if(authorized!==true)invalidate();return()=>{generation.current++;abort.current?.abort();};},[authorized]);
  const changed=(apply:()=>void)=>{invalidate();apply();};
  async function calculate(){
    const token=++generation.current;abort.current?.abort();const controller=new AbortController();abort.current=controller;
    setError('');setBusy(true);setSummary(null);setRows([]);setDetail(null);
    try{
      setStatus(webMessage('web.ContributionAuditPanel.9d86cd444c30'));
      if(!await refresh()||token!==generation.current)return;
      const problems=config?classificationScopeProblems(scope,config):[];if(problems.length)throw Error(problems.join('；'));
      const selection=normalizeAuditSelection({schemaVersion:'cairnmap.contribution-selection.v1',userId,classificationScope:scope,datasetValue:dataset});
      Object.values(prices).forEach(priceMicros);const queryEndpoint=reviewEndpoint('auditQuery');
      setStatus(webMessage('web.ContributionAuditPanel.01bbee666cad'));
      const summaries:AuditSummary[]=[],seen=new Set<string>(),preview:AuditOperation[]=[];let cursor:string|null=null,result:AuditQueryResult;
      do{
        result=await requestRiaContributionAudit('query',{dateFrom,dateTo,selection,prices:{...prices},includeSystem,includeClassification,...(cursor?{cursor}:{})},controller.signal,queryEndpoint);
        if(token!==generation.current)return;
        if(result.summary)summaries.push(result.summary);
        for(const row of result.items){seen.add(row.worldId+':'+row.featureId);if(preview.length<200)preview.push(row);}
        setSummary(mergeSummaries(summaries,seen.size));setRows([...preview]);setCoverage(result.coverage);cursor=result.nextCursor;
        setStatus(cursor?webMessage('web.ContributionAuditPanel.2b26d30b69bd'):result.complete?webMessage('web.ContributionAuditPanel.8cd2ba79fdad'):webMessage('web.ContributionAuditPanel.9f0bd873cccc'));
      }while(cursor);
    }catch(e){if(token===generation.current){setError((e as Error).message);setStatus(webMessage('web.ContributionAuditPanel.066ea58593fd'));void refresh();}}
    finally{if(token===generation.current)setBusy(false);}
  }
  return <AppCard data-draggable-proxy-close="true" className="cm-bounded-panel cm-audit-panel flex max-h-[76vh] w-[min(94vw,760px)] flex-col overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-xl">
    <button type="button" data-draggable-close className="sr-only" aria-label={webMessage('web.ContributionAuditPanel.3fd47edce45b')} onClick={onClose}/>
    <div className="shrink-0 border-b border-slate-200 bg-slate-50 px-5 py-4 pr-24"><h2 data-draggable-title className="text-xl font-bold">{webMessage('web.ContributionAuditPanel.e73d84773a07')}</h2><p className="mt-1 text-xs text-slate-500">{webMessage('web.ContributionAuditPanel.4cab938b9d99')}</p>{showNativeClose?<AppButton onClick={onClose} title={webMessage('web.ContributionAuditPanel.ca8f2f87e9a6')} className="absolute right-4 top-4 p-2"><X className="h-5 w-5"/></AppButton>:null}</div>
    <div data-audit-scroll className="min-h-0 overflow-auto overscroll-contain p-5" onWheel={event=>event.stopPropagation()}>
      {authorized===null?<p>{webMessage('web.ContributionAuditPanel.9d86cd444c30')}</p>:authorized===false?<div className="rounded border border-amber-200 bg-amber-50 p-4"><p>{webMessage('web.ContributionAuditPanel.285087f31173')}</p><AppButton className="mt-2 inline-flex items-center gap-2 underline" onClick={()=>void openriamapGithubReviewAuth.beginLogin().catch(e=>setError(e.message))}><LogIn className="h-4 w-4"/>{webMessage('web.ContributionAuditPanel.1e2df9c3075a')}</AppButton></div>:<>
        <div className="grid grid-cols-2 gap-3"><label className="text-sm">{webMessage('web.ContributionAuditPanel.1c8236aca436')}<input aria-label={webMessage('web.ContributionAuditPanel.1c8236aca436')} type="date" value={dateFrom} className={input+' mt-1 w-full'} onChange={e=>changed(()=>setFrom(e.target.value))}/></label><label className="text-sm">{webMessage('web.ContributionAuditPanel.853686de7e8a')}<input aria-label={webMessage('web.ContributionAuditPanel.853686de7e8a')} type="date" value={dateTo} className={input+' mt-1 w-full'} onChange={e=>changed(()=>setTo(e.target.value))}/></label></div>
        <fieldset className="mt-4 rounded border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold">{webMessage('web.ContributionAuditPanel.a98459f0e419')}</legend>
          <label className="grid gap-1 text-sm">{webMessage('web.ContributionAuditPanel.0fe5ee2cee4e')}<input aria-label={webMessage('web.ContributionAuditPanel.0fe5ee2cee4e')} value={userId} placeholder={webMessage('web.ContributionAuditPanel.35074ae06358')} className={input} onChange={e=>changed(()=>setUserId(e.target.value))}/></label>
          <div className="mt-3 text-sm"><p className="mb-2 font-medium">{webMessage('web.ContributionAuditPanel.26a8255340db')}{scope.rows.length?'':webMessage('web.ContributionAuditPanel.b8cc1eb80de4')}</p>{config?<ClassificationScopeEditor config={config} label={webMessage('web.ContributionAuditPanel.26a8255340db')} emptyDescription="未添加范围：不限分类" value={scope} onChange={next=>changed(()=>setScope(Array.isArray(next)?{rows:next.map((path,i)=>({id:String(i),condition:'include',path}))}:next))}/>:<p>{webMessage('web.ContributionAuditPanel.ef82b0f577e7')}</p>}</div>
          <label className="mt-3 grid gap-1 text-sm">{webMessage('web.ContributionAuditPanel.7daec7b1e07d')}<select aria-label={webMessage('web.ContributionAuditPanel.7daec7b1e07d')} value={dataset} className={input} onChange={e=>changed(()=>setDataset(e.target.value))}><option value="">{webMessage('web.ContributionAuditPanel.219e2de832d3')}</option>{dataset&&!datasets.some(row=>String(row.value)===dataset)?<option value={dataset}>{dataset}{webMessage('web.ContributionAuditPanel.69b703be4bf0')}</option>:null}{datasets.map(row=><option key={String(row.value)} value={String(row.value)}>{row.label[getApplicationSettings().preferences.language]||row.label.zh||String(row.value)} · {String(row.value)}</option>)}</select></label>{!datasets.length?<p className="mt-1 text-xs text-slate-500">{webMessage('web.ContributionAuditPanel.e2e6d3f1bfd8')}</p>:null}
        </fieldset>
        <fieldset className="mt-4 grid grid-cols-2 gap-3 rounded border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold">{webMessage('web.ContributionAuditPanel.f16a7f22de14')}</legend>{COUNT_KEYS.map((key,i)=><label key={key} className="text-sm">{labels[i]}{webMessage('web.ContributionAuditPanel.0f4371a7a9cf')}<input aria-label={labels[i]+'价格'} value={prices[key]??''} inputMode="decimal" placeholder={webMessage('web.ContributionAuditPanel.7f83922ba663')} className={input+' mt-1 w-full'} onChange={e=>changed(()=>updatePrice(key,e.target.value))}/></label>)}<label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={includeSystem} onChange={e=>changed(()=>setSystem(e.target.checked))}/>{webMessage('web.ContributionAuditPanel.8b63bc2518dc')}</label><label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={includeClassification} onChange={e=>changed(()=>setClassification(e.target.checked))}/>{webMessage('web.ContributionAuditPanel.ae62f2421cae')}</label></fieldset>
        <p role="status" className="mt-2 text-xs text-slate-500">{priceNotice}</p>
        <div className="mt-4 flex gap-2"><AppButton className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50" disabled={busy||pricesPending||!dateFrom||!dateTo} onClick={()=>void calculate()}>{busy?webMessage('web.ContributionAuditPanel.e1fa1bf0cd78'):webMessage('web.ContributionAuditPanel.e44976409a5d')}</AppButton>{busy?<AppButton className="rounded border px-4" onClick={invalidate}>{webMessage('web.ContributionAuditPanel.d2be45fdd9b6')}</AppButton>:null}</div>
        {status?<p role="status" className="mt-3 text-sm">{status}</p>:null}
        {summary?<section className="mt-4 rounded border border-slate-200 p-3"><h3 className="font-bold">{webMessage('web.ContributionAuditPanel.f73c11e8804d')}{summary.total.amount}</h3><div className="mt-2 grid grid-cols-2 gap-2 text-sm">{COUNT_KEYS.map((key,i)=><div key={key}>{labels[i]}：{summary.total[key as keyof typeof summary.total]} × {prices[key]||'0'} = {formatMicros(BigInt(Number(summary.total[key]??0))*priceMicros(prices[key]))}</div>)}</div><p className="mt-2 text-xs">{webMessage('web.ContributionAuditPanel.0fe346c73c92')}{summary.features}{webMessage('web.ContributionAuditPanel.4b1053939806')}{summary.total.operations}{webMessage('web.ContributionAuditPanel.74bc997dc9c1')}{summary.total.deleted}{webMessage('web.ContributionAuditPanel.ea1bc1184061')}{summary.total.backfilled}{webMessage('web.ContributionAuditPanel.7f6b9ef25f2c')}{summary.total.unclassified}</p><p className="mt-1 text-xs">{webMessage('web.ContributionAuditPanel.688674580529')}{summary.total.geometryChanged}{webMessage('web.ContributionAuditPanel.766199617226')}{summary.total.geometryAddedEstimate}{webMessage('web.ContributionAuditPanel.0c742070bd05')}{summary.total.geometryRemovedEstimate}{webMessage('web.ContributionAuditPanel.3cc8f10e45e3')}</p><div className="mt-2 overflow-auto"><table className="w-full text-left text-sm"><thead><tr><th>{webMessage('web.ContributionAuditPanel.756122ee6296')}</th>{labels.map(x=><th key={x}>{x}</th>)}<th>{webMessage('web.ContributionAuditPanel.919daa651e48')}</th></tr></thead><tbody>{summary.actors.map(row=><tr key={row.actor}><td>{row.actor}</td>{COUNT_KEYS.map(key=><td key={key}>{row[key as keyof typeof row]}</td>)}<td>{row.amount}</td></tr>)}</tbody></table></div></section>:null}
        {coverage?<p className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-xs">{coverage.enabled?webMessage('web.ContributionAuditPanel.af98e3907e7a')+coverage.enabledAt:webMessage('web.ContributionAuditPanel.00eaa436cfbc')}{webMessage('web.ContributionAuditPanel.106b166732db')}{coverage.pending.length}{webMessage('web.ContributionAuditPanel.c78588f23afd')}{coverage.unattributed}{webMessage('web.ContributionAuditPanel.d60f51edd82a')}</p>:null}
        {rows.length?<details className="mt-3 rounded border border-slate-200 p-3"><summary className="cursor-pointer text-sm font-semibold">{webMessage('web.ContributionAuditPanel.1ccf7194b59b')}</summary>{rows.map(row=><div key={row.operationId} className="mt-2 border-t py-2 text-xs"><span>{row.day} · {row.actor??'未归属'} · {row.worldId} · {row.featureId} · {row.kind} · {row.fields.length}{webMessage('web.ContributionAuditPanel.36b4805c4f32')}</span><AppButton className="ml-2 underline" onClick={()=>{const token=generation.current;void requestRiaContributionAudit('detail',{releaseId:row.releaseId,operationId:row.operationId}).then(result=>{if(token===generation.current)setDetail(result as unknown as AuditOperation);}).catch(e=>{if(token===generation.current)setError(e.message);})}}>{webMessage('web.ContributionAuditPanel.f2f70a8190f9')}</AppButton></div>)}</details>:null}
        {detail?<details open className="mt-3"><summary>{webMessage('web.ContributionAuditPanel.ae15645d0521')}</summary><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-50 p-3 text-xs">{JSON.stringify(detail,null,2)}</pre></details>:null}
      </>}
      {error?<p role="alert" className="mt-3 whitespace-pre-wrap rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>:null}
    </div>
  </AppCard>;
}
