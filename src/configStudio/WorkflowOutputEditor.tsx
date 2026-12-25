import {webMessage} from '../i18n/web';
import {GripOrderControls} from './GripOrderControls';
import {WorkflowFold} from './WorkflowFold';
import {openAddedSetting} from './folding';
import {workflowOutputFieldCatalog} from './workflowClassificationGroup';
import {HelpLabel} from './SettingHelp';
import { resolveWorkflowFields } from './fieldReuse';
import { WorkflowExpressionEditor } from './WorkflowExpressionEditor';
import { Plus } from 'lucide-react';
import { WorkflowValueConditionEditor } from './WorkflowValueConditionEditor';
import { useMemo } from 'react';
import type { ConfigPackageV3, WorkflowAssignment, WorkflowDefinition, WorkflowOutput } from './types';
import { validateWorkflowDefinition } from './runtime';
import { evaluateV3Expression, normalizeV3WorkflowSlots, workflowOutputSystem, type V3WorkflowValueMap } from './V3WorkflowRunner';
import { WORKFLOW_SYSTEM_TOKENS, workflowDerivedPointTokens } from './workflowExpression';

const uid = () => `assignment-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function AssignmentRow({ value, outputId, index, targets, tokens, tokenInfo, system, slots, errors, onChange, onDelete, onCopy, order }: {
  value: WorkflowAssignment; outputId:string; index: number; targets: Array<{key:string;label:string}>; tokens: string[]; tokenInfo:Array<{token:string;label:string;type?:string}>; system: V3WorkflowValueMap; slots: V3WorkflowValueMap; errors: string[];
  onChange: (next: WorkflowAssignment) => void; onDelete: () => void; onCopy: () => void; order:React.ReactNode;
}) {
  const expression = (next: string) => onChange({ ...value, expression: next });
  let preview = '';
  try { const result = evaluateV3Expression(value.expression, slots, system); preview = result === undefined ? '（尚未填写）' : JSON.stringify(result); }
  catch (error) { preview = error instanceof Error ? error.message : '表达式无效'; }
  return <WorkflowFold order={order} title={(value.target||"未选择字段")+" ← "+value.expression} foldKey={"assignment:"+value.id} path={'outputs/'+outputId+'/assignments/'+value.id}><article className="cm-item cm-assignment">
    <header className="cm-item-heading"><strong>{webMessage('web.WorkflowOutputEditor.3f367a9eefa3')}{index+1}</strong><small>{webMessage('web.WorkflowOutputEditor.20998b625983')}<code>{value.target||'未选择字段'}</code></small></header>
    <div className="flex min-w-0 items-start gap-2">

      <div className="cm-flex-grid min-w-0 flex-1 gap-2">
        <HelpLabel context="WorkflowOutputEditor" className="grid min-w-0 gap-1 text-xs">{webMessage('web.WorkflowOutputEditor.1734f1825d8c')}<input aria-label={webMessage('web.WorkflowOutputEditor.d74d0e9ac379',{value0:String(index + 1)})} list={`targets-${value.id}`} className="min-w-0 rounded border px-2 py-1" value={value.target} onChange={(event) => onChange({ ...value, target: event.target.value })} placeholder={webMessage('web.WorkflowOutputEditor.365a8f3502ba')} /><datalist id={`targets-${value.id}`}>{targets.map((target) => <option key={target.key} value={target.key}>{target.label}</option>)}</datalist></HelpLabel>
        <HelpLabel context="WorkflowOutputEditor" className="grid min-w-0 gap-1 text-xs">{webMessage('web.WorkflowOutputEditor.9f8b7a0d20d6')}<textarea aria-label={webMessage('web.WorkflowOutputEditor.dc3435cbf4f7',{value0:String(index + 1)})} className="min-h-10 min-w-0 resize-y rounded border px-2 py-1 font-mono" rows={1} value={value.expression} onChange={(event) => expression(event.target.value)} placeholder={webMessage('web.WorkflowOutputEditor.a4ead2adf889')} /></HelpLabel>
      </div>
    </div>
    <WorkflowExpressionEditor value={value.expression} onChange={expression} tokens={tokenInfo} slots={slots} system={system} target={value.target}/>
    <div className="mt-2 flex min-w-0 flex-wrap items-start gap-2 text-xs"><code className="min-w-0 flex-1 break-all">{value.target || '（未选择目标）'} ← {preview}</code><button type="button" className="shrink-0 rounded border px-2 py-1" onClick={onCopy}>{webMessage('web.WorkflowOutputEditor.d2d69b0abb1a')}</button><button type="button" className="shrink-0 rounded border px-2 py-1 text-rose-700" onClick={onDelete}>{webMessage('web.WorkflowOutputEditor.8ed1bd088188')}</button></div>
    <WorkflowValueConditionEditor value={value.when} tokens={tokens} onChange={when => onChange({ ...value, when })} />
    {errors.length ? <ul role="alert" className="mt-2 space-y-1 text-xs text-rose-700">{errors.map((error, i) => <li key={i}>{error}</li>)}</ul> : null}
  </article></WorkflowFold>;
}

export function WorkflowOutputEditor({ config, workflow, output, slots, world, onChange }: { config: ConfigPackageV3; workflow: WorkflowDefinition; output: WorkflowOutput; slots: V3WorkflowValueMap; world?: string; onChange: (next: WorkflowOutput) => void }) {
  const targets = workflowOutputFieldCatalog(config, output).map(({field,variants,total}) => ({key:field.key,label:field.labels.zh+` · 字段覆盖 ${variants.length}/${total} 类`}));
  workflow=resolveWorkflowFields(config,workflow);
  const controlSlots = workflow.steps.flatMap((step) => step.controls ?? []).flatMap((control) => control.slot ? [control.slot] : []);
  const tokens = [...new Set([...controlSlots, ...workflowDerivedPointTokens(workflow), ...WORKFLOW_SYSTEM_TOKENS, ...workflow.outputs.flatMap((_, index) => WORKFLOW_SYSTEM_TOKENS.map((token) => `${token}_${index + 1}`))])];
  const tokenInfo=tokens.map(token=>{const control=workflow.steps.flatMap(step=>step.controls??[]).find(item=>item.slot===token);return {token,label:control?.label.zh??({World:'活动世界',WorldPrefix:'世界前缀',Creator:'填写人',Class:'主分类',Kind:'分类',Skind:'子分类',Skind2:'末级分类',ID:'要素 ID'} as Record<string,string>)[token]??token,type:control?.optionValueType??control?.kind};});
  slots = normalizeV3WorkflowSlots(workflow, slots);
  const system = workflowOutputSystem(workflow, slots, { world,config }, output.id);
  const issues = useMemo(() => validateWorkflowDefinition(workflow, config).issues, [workflow, config]);
  const set = (assignments: WorkflowAssignment[]) => onChange({ ...output, assignments });
  return <details data-fold-key={'assembly:'+output.id} className="cm-subsection min-w-0"><summary className="cursor-pointer font-medium">{webMessage('web.WorkflowOutputEditor.ac146aa7bff0')}{output.assignments.length}{webMessage('web.WorkflowOutputEditor.05198195b9c1')}</summary><div className="mt-3 space-y-2">{output.assignments.map((row, index) => <AssignmentRow key={row.id} outputId={output.id} value={row} index={index} targets={targets} tokens={tokens} tokenInfo={tokenInfo} slots={slots} system={system} errors={issues.filter((issue) => issue.path === `workflows/${workflow.id}/outputs/${output.id}/assignments/${row.id}`).map((issue) => issue.message)} onChange={(next) => set(output.assignments.map((item) => item.id === row.id ? next : item))} onDelete={() => set(output.assignments.filter((item) => item.id !== row.id))} onCopy={() => { const next = [...output.assignments]; const copy={ ...row, id: uid() };next.splice(index + 1, 0,copy); set(next);openAddedSetting('workflow:'+workflow.id+':assignment:'+copy.id); }} order={<GripOrderControls scope={"assignments:"+output.id} index={index} count={output.assignments.length} onMove={(from,to)=>{const rows=[...output.assignments],[item]=rows.splice(from,1);rows.splice(to,0,item);set(rows);}}/>} />)}<button type="button" className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-sm" onClick={() => {const row={id:uid(),target:'',expression:''};set([...output.assignments,row]);openAddedSetting('workflow:'+workflow.id+':assignment:'+row.id);}}><Plus className="h-4 w-4" />{webMessage('web.WorkflowOutputEditor.ae85b5410bfa')}</button></div></details>;
}
