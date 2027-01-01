import { affectedWorlds, availableAfter, type Availability } from './studioTransaction';
import { isQuickMappingWorkflow } from './workflowEditing';
import { ConfigDialog } from './ConfigDialog';
import {useModern,Zones} from './ModernStudio';
import {webMessage} from '../i18n/web';
import {DiagnosticGroups} from './DiagnosticGroups';
import {editVersionName} from './editAudit';
import {WorkflowAvailabilityEditor} from './WorkflowAvailabilityEditor';
import {locateWorkflowSetting,workflowRowIdentities,restoreWorkflowRows} from './WorkflowFold';
import {HelpControl} from './SettingHelp';
import {NewWorkflowDialog,type WorkflowCreationDraft} from './NewWorkflowDialog';
import {captureImportOriginal} from './migrationAttachment';
import {getWorkspaceState,setMigrationAttachment} from './workspaceController';
import {buildWorkflowArtifact,prepareWorkflowArtifactImport,type WorkflowArtifact} from './workflowArtifact';
import { Download, FileUp, FolderOpen, Plus, Save, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ConfigPackageV3, ConfigValidationReport, MountedFeatureRecord, LookupTable, WorkflowDefinition } from './types';
import {confirmPrefillCopies} from './prefillAudit';
import { validateConfigPackage, validateWorkflowDefinition, resolveEffectiveFields } from './runtime';
import { canonicalizeWorkflow, V3WorkflowEditor } from './V3WorkflowEditor';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export type WorkflowEditingSession = { selectedId: string; draft: WorkflowDefinition|null; tables: LookupTable[]; creation?:WorkflowCreationDraft; availability?:Record<string,string[]>;places?:Availability;zone?:number;rowKeys?:Record<string,string> };

export interface WorkflowWorkbenchProps {
  config: ConfigPackageV3;
  /** Called only after a workflow has passed its own validation and is saved. */
  onChange: (config: ConfigPackageV3) => boolean | void | Promise<boolean | void>;
  onDraftStateChange?: (active: boolean) => void;
  onDelete?: (id:string) => void;
  records?: MountedFeatureRecord[];
  isolated?: boolean;
  initialSession?: WorkflowEditingSession | null;
  onSessionChange?: (session: WorkflowEditingSession | null) => void;
}

function downloadArtifact(artifact: WorkflowArtifact,config:ConfigPackageV3): void {
  const blob = new Blob([JSON.stringify(artifact, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${artifact.workflow.id}-${editVersionName(config,getWorkspaceState().editAudit?.checkpoints.slice(-1)[0]?.savedAt)}.cairn-workflow-v3.json`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function WorkflowWorkbench({ config, onChange, onDraftStateChange, records = [], isolated = false, initialSession, onSessionChange, onDelete }: WorkflowWorkbenchProps) {
  const modern=useModern(),[scope,filter]=useState(0),[keyword,search]=useState('');
  const refs=new Set(config.workflows.flatMap(f=>f.external?.roleBindings?.flatMap(b=>[b.captureWorkflowId])??[]));
  const [availability,setAvailability]=useState(initialSession?.availability);
  const [places,assign]=useState(initialSession?.places);
  const [zone,focusZone]=useState(initialSession?.zone??0);
  const [directory,inspect]=useState('');
  const show=directory?config.application?.worlds.find(w=>w.id===directory):undefined;

  const [availabilityError,setAvailabilityError]=useState('');
  const [selectedId, setSelectedId] = useState(initialSession?.selectedId ?? config.workflows[0]?.id ?? '');
  const [draftTables,setDraftTables]=useState<LookupTable[]>(initialSession?.tables ?? []);
  const draftConfig=useMemo(()=>draftTables.length?{...config,lookupTables:[...config.lookupTables??[],...draftTables]}:config,[config,draftTables]);
  const [creating,setCreating]=useState(Boolean(initialSession?.creation));
  const [creation,setCreation]=useState<WorkflowCreationDraft|undefined>(initialSession?.creation);
  const [draft, setDraft] = useState<WorkflowDefinition | null>(()=>restoreWorkflowRows(initialSession?.draft??null,initialSession?.rowKeys));
  const [report, setReport] = useState<ConfigValidationReport | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const selected = useMemo(() => config.workflows.find((workflow) => workflow.id === selectedId), [config.workflows, selectedId]);

  useEffect(() => { onDraftStateChange?.(draft !== null || creating || !!availability); }, [draft, creating, availability, onDraftStateChange]);
  useEffect(() => { onSessionChange?.({ selectedId, draft, availability,...(modern?{zone,places}:{}), rowKeys:draft?workflowRowIdentities(draft):undefined,tables: draftTables,...(creating&&creation?{creation}:{}) }); }, [selectedId, draft, availability, draftTables, creating, creation, zone, places, modern, onSessionChange]);

  useEffect(() => {
    if (selectedId && config.workflows.some((workflow) => workflow.id === selectedId)) return;
    setSelectedId(config.workflows[0]?.id ?? '');
  }, [config.workflows, selectedId]);

  const confirmDiscardDraft = (purpose: string): boolean => !draft || window.confirm(webMessage('web.WorkflowWorkbench.c7f09485f25d',{value0:String(purpose)}));
  const clearDraft = () => { assign(undefined);focusZone(0);setDraftTables([]);setDraft(null); setReport(null); };


  const jump=(id:string)=>{
    const item=config.workflows.find(w=>w.id===id);
    if(!item||availability||creating||!confirmDiscardDraft('定位工作流'))return;
    setSelectedId(id);assign(undefined);focusZone(0);
    setDraftTables([]);setDraft(canonicalizeWorkflow(clone(item),config));
    setReport(null);inspect('');
  };
  const load = () => {
    if (!selected || !confirmDiscardDraft('读取已保存工作流')) return;
    if(modern){setDraftTables([]);assign(undefined);focusZone(0)}
    setDraft(canonicalizeWorkflow(clone(selected), config));
    setReport(null);
  };
  const create = () => {
    if (!confirmDiscardDraft('新建工作流')) return;
    setCreating(true);
  };
  const validate = () => {
    if (!draft) return;
    setReport(validateWorkflowDefinition(canonicalizeWorkflow(draft, draftConfig), draftConfig));
  };
  const save = async () => {
    if (!draft) return;
    const next = canonicalizeWorkflow(draft, draftConfig);
    const nextReport = validateWorkflowDefinition(next, draftConfig);
    setReport(nextReport);
    if (!nextReport.valid) return;
    const existing = config.workflows.find((workflow) => workflow.id === next.id);
    const after=modern?availableAfter(config,next,places):undefined;
    const touched=modern?affectedWorlds(config,next,places):[];
    if(modern&&!window.confirm('保存 '+next.label.zh+'？涉及世界 · '+(touched.map(w=>w.label.zh||w.id).join('、')||'无')+'。世界入口与此稿一并校验。'))return;
    if (!modern && existing && !window.confirm(webMessage('web.WorkflowWorkbench.a693877e2d0c',{value0:String(existing.label.zh)}))) return;
    const nextPackage = {
      ...draftConfig,
      ...(after&&config.application?{application:{...config.application,workflowAvailability:after}}:{}),
      workflows: existing
        ? config.workflows.map((workflow) => workflow.id === next.id ? next : workflow)
        : [...config.workflows, next],
    };
    const packageReport = validateConfigPackage(nextPackage, records);
    setReport(packageReport);
    if ((!isolated && !packageReport.valid) || await onChange(nextPackage) === false) return;
    setReport(isolated ? nextReport : packageReport);
    setSelectedId(next.id);assign(undefined);focusZone(0);
    setDraft(null);setDraftTables([]);
  };
  const exportDraft = () => {
    if (!draft) return;
    try{downloadArtifact(buildWorkflowArtifact(draftConfig,canonicalizeWorkflow(draft,draftConfig)),draftConfig);}catch(error){setReport(validateWorkflowDefinition(draft,draftConfig));window.alert(String(error));}
  };
  const importFile = async (file: File) => {
    try {
      if(!confirmDiscardDraft('导入工作流设计稿'))return;
      setMigrationAttachment({original:await captureImportOriginal(file)});
      const raw=JSON.parse(await file.text());
      const imported=prepareWorkflowArtifactImport(config,raw);
      if(imported.migration)setMigrationAttachment({...getWorkspaceState().migration,report:imported.migration},imported.workflow);
      assign(undefined);focusZone(0);
      setDraftTables(imported.tables);
      setDraft(canonicalizeWorkflow(imported.workflow,{...config,lookupTables:[...config.lookupTables??[],...imported.tables]}));
      setSelectedId('');
      setReport(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : webMessage('web.WorkflowWorkbench.5134a3266221'));
    }
  };

  return <section aria-label={webMessage('web.WorkflowWorkbench.02bbd7a15109')} className="wd-workbench cm-authoring-pane h-full max-h-full min-h-0 overflow-y-auto overscroll-contain rounded-xl border bg-white p-4">
    {show&&<ConfigDialog open title={'入口顺序 · '+(show.label.zh||show.id)} onClose={()=>inspect('')}>
      <p>当前工作稿中的入口顺序。可在世界入口清单中单独排序。</p>
      {((draft?availableAfter(config,draft,places):config.application?.workflowAvailability)?.[show.id]??[]).map((id,i)=>
        <div key={id} className="wd-row">
          <span>{i+1}　{config.workflows.find(w=>w.id===id)?.label.zh||id}</span>
          {draft?.id===id?<b>当前</b>:<button type="button" onClick={()=>jump(id)}>定位工作流</button>}
        </div>)}
    </ConfigDialog>}

    {config.contractRevision>=18?<section className="cm-panel mb-4" data-world-directory="" aria-label={webMessage('web.WorkflowWorkbench.bc00e1ff590b')}><header className="flex flex-wrap gap-2"><h3 className="mr-auto font-semibold">{webMessage('web.WorkflowWorkbench.2ea28864a973')}</h3>
      {modern&&config.application?.worlds.map(w=><button key={w.id} type="button" disabled={!!availability||creating}
        className="wd-pointer" onClick={()=>inspect(w.id)}>{w.label.zh||w.id}</button>)}<button className="rounded border px-2" disabled={!!availability||!!draft||creating} onClick={()=>setAvailability(structuredClone(config.application?.workflowAvailability??{}))}>{webMessage('web.WorkflowWorkbench.f0d74a436526')}</button><button className="rounded border px-2" disabled={!availability} onClick={async()=>{try{const next={...config,application:{...config.application!,workflowAvailability:availability}},report=validateConfigPackage(next,records);if(!report.valid)throw Error(report.issues.filter(issue=>issue.severity==='error').map(issue=>issue.message).join('；'));if(await onChange(next)!==false)setAvailability(undefined);}catch(error){setAvailabilityError(String(error));}}}>{webMessage('web.WorkflowWorkbench.228666bfbdf7')}</button><button className="rounded border px-2" disabled={!availability} onClick={()=>{setAvailability(undefined);setAvailabilityError('');}}>{webMessage('web.WorkflowWorkbench.70403791a994')}</button></header>{availability?<WorkflowAvailabilityEditor config={config} value={availability} onChange={setAvailability}/>:null}{availabilityError?<p role="alert" className="text-rose-700">{availabilityError}</p>:null}</section>:null}
    {creating?<NewWorkflowDialog config={config} initialDraft={creation} onStateChange={setCreation} onClose={()=>{setCreating(false);setCreation(undefined);}} onCreate={(next,report)=>{assign(undefined);focusZone(0);setDraftTables([]);setSelectedId('');setDraft(canonicalizeWorkflow(next,config));setReport(report??null);setCreating(false);}}/>:null}
    <input ref={fileRef} className="hidden" type="file" accept="application/json,.json" onChange={(event) => {
      const file = event.target.files?.[0];
      if (file) void importFile(file);
      event.currentTarget.value = '';
    }} />
    {modern&&<><Zones labels={['全部','便捷','角色引用','组装式','外部式']} value={scope} change={v=>filter(Math.max(0,v))}/>
      <HelpControl context="WorkflowWorkbench"><input data-live-filter="true" type="search" placeholder="按名称或 ID 检索工作流" aria-label="检索工作流" value={keyword} onChange={e=>search(e.target.value)}/></HelpControl></>}
    <fieldset disabled={modern&&!!availability} className="cm-workflow-toolbar cm-action-bar">
      <h2 className="mr-auto text-lg font-semibold">{webMessage('web.WorkflowWorkbench.077fa6371576')}</h2>
      <HelpControl context="WorkflowWorkbench"><select aria-label={webMessage('web.WorkflowWorkbench.fc2ded6a0e4d')} className="max-w-xs rounded border px-2 py-1" value={selectedId} onChange={(event) => {
        if (!confirmDiscardDraft('切换工作流')) return;
        setSelectedId(event.target.value);
        clearDraft();
      }}>
        <option value="">{webMessage('web.WorkflowWorkbench.a9f52d843081')}</option>
        {config.workflows.filter(f=>!modern||f.id===selectedId||((!scope||scope===-1||scope===1&&isQuickMappingWorkflow(f)||scope===2&&refs.has(f.id)||scope===3&&f.mode==='composed'||scope===4&&f.mode==='external')&&(f.id+' '+f.label.zh+' '+f.label.en).toLowerCase().includes(keyword.toLowerCase()))).map((workflow) => <option key={workflow.id} value={workflow.id}>{workflow.label.zh}（{workflow.id}）</option>)}
      </select></HelpControl>
      <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" disabled={!selected} onClick={load}><FolderOpen className="h-4 w-4" />{webMessage('web.WorkflowWorkbench.534cb3fa8fbf')}</button>
      <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" onClick={create}><Plus className="h-4 w-4" />{webMessage('web.WorkflowWorkbench.50ef2f4cf6a4')}</button>
      <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" disabled={!draft} data-studio-check="" onClick={validate}><ShieldCheck className="h-4 w-4" />{webMessage('web.WorkflowWorkbench.c6e0be6585a6')}</button>
      <button type="button" className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-sm text-white disabled:opacity-40" disabled={!draft} onClick={save}><Save className="h-4 w-4" />{webMessage('web.WorkflowWorkbench.a3030bf8f16d')}</button>
      <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" disabled={!draft} onClick={exportDraft}><Download className="h-4 w-4" />{webMessage('web.WorkflowWorkbench.76420433f22d')}</button>
      <button type="button" className="rounded border px-2 py-1 text-sm disabled:opacity-40" disabled={!draft} onClick={() => { if (confirmDiscardDraft('放弃编辑')) clearDraft(); }}>{webMessage('web.WorkflowWorkbench.70403791a994')}</button>
      <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" onClick={() => fileRef.current?.click()}><FileUp className="h-4 w-4" />{webMessage('web.WorkflowWorkbench.576d81bb0631')}</button>
      {onDelete?<button type="button" className="rounded border px-2 py-1 text-sm text-rose-700 disabled:text-slate-400" disabled={!selected||Boolean(draft)||creating} onClick={()=>{if(selected&&window.confirm(webMessage('web.WorkflowWorkbench.cf74db2d25e0',{value0:String(selected.label.zh)})))onDelete(selected.id);}}>{webMessage('web.WorkflowWorkbench.b895a0f0fb94')}</button>:null}
    </fieldset>
    <p className="mt-2 text-sm text-slate-500">{webMessage('web.WorkflowWorkbench.0c6f9e9c0e74')}{isolated ? webMessage('web.WorkflowWorkbench.2228fec2fff1') : ''}</p>
    {report ? <section className={`mt-3 rounded border p-3 text-sm ${report.valid ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
      <strong>{report.valid ? webMessage('web.WorkflowWorkbench.183320063dab') : webMessage('web.WorkflowWorkbench.587deaa5e57b',{value0:String(report.issues.length)})}</strong>
      {report.issues.length || report.designNotes?.length ? <DiagnosticGroups language={config.application?.preferences.language} report={report} onLocate={locateWorkflowSetting} onConfirm={draft?paths=>{const next=confirmPrefillCopies({...draftConfig,workflows:[draft]},resolveEffectiveFields,paths);setDraft(next.workflows[0]);setReport(null);}:undefined}/> : null}
    </section> : null}
    {draft
      ? <div className="mt-4"><V3WorkflowEditor key={draft.id} places={places} changeWorlds={v=>{assign(v);setReport(null)}} initialZone={zone} onZone={focusZone} locate={jump} directory={inspect} config={draftConfig} workflow={draft} records={records} onChange={(next) => { setDraft(next); setReport(null); }} /></div>
      : <div className="mt-4 rounded border border-dashed p-6 text-sm text-slate-500">{webMessage('web.WorkflowWorkbench.b4f58646743c')}</div>}
  </section>;
}

export default WorkflowWorkbench;
