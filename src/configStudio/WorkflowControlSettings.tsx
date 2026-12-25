import {webMessage} from '../i18n/web';
import {HelpLabel} from './SettingHelp';
import type { WorkflowControl, WorkflowGroupField } from './types';
import { WorkflowValueConditionEditor } from './WorkflowValueConditionEditor';

type Settings = WorkflowControl | WorkflowGroupField;
export function WorkflowControlSettings({ value, onChange }: { value: Settings; onChange: (next: Settings) => void }) {
  const patch = (next: Partial<Settings>) => onChange({ ...value, ...next } as Settings);
  const structured = value.kind === 'json' || value.kind === 'group' || value.kind==='table';
  const defaultText = value.defaultValue === undefined ? '' : structured && typeof value.defaultValue !== 'string' ? JSON.stringify(value.defaultValue) : String(value.defaultValue);
  const setDefault = (text: string) => {
    let next: unknown = text;
    if ((value.kind === 'number'||value.kind==='select'&&value.optionValueType==='number') && text.trim() && Number.isFinite(Number(text))) next = Number(text);
    else if ((value.kind === 'toggle'||value.kind==='select'&&value.optionValueType==='boolean') && (text === 'true' || text === 'false')) next = text === 'true';
    else if (structured) { try { next = JSON.parse(text); } catch { /* Invalid editable text remains visible and fails validation. */ } }
    patch({ defaultValue: next });
  };
  return <details className="cm-subsection cm-workflow-settings"><summary>{webMessage('web.WorkflowControlSettings.14380575a85e')}</summary><div className="cm-flags mb-3"><HelpLabel context="WorkflowControlSettings"><input type="checkbox" checked={Boolean(value.required)} onChange={event => patch({ required: event.target.checked })} />{webMessage('web.WorkflowControlSettings.c36e90edc451')}</HelpLabel></div><div className="cm-flex-grid cm-aligned-fields min-w-0 gap-2">
    
    <HelpLabel context="WorkflowControlSettings"><input type="checkbox" checked={value.defaultValue !== undefined} onChange={event => patch({ defaultValue: event.target.checked ? value.kind === 'toggle' ? false : ['group','table'].includes(value.kind) ? [] : '' : undefined })} />{webMessage('web.WorkflowControlSettings.4673902f3660')}<input aria-label={webMessage('web.WorkflowControlSettings.00946d34d041')} disabled={value.defaultValue === undefined} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={defaultText} onChange={event => setDefault(event.target.value)} /></HelpLabel>
    <HelpLabel context="WorkflowControlSettings">{webMessage('web.WorkflowControlSettings.728f0eb0b314')}<input className="mt-1 w-full rounded border px-2 py-1" value={value.label.en} onChange={event => patch({ label: { ...value.label, en: event.target.value } })} /></HelpLabel>
    <HelpLabel context="WorkflowControlSettings">{webMessage('web.WorkflowControlSettings.240c8782c798')}<input className="mt-1 w-full rounded border px-2 py-1" value={value.placeholder ?? ''} onChange={event => patch({ placeholder: event.target.value })} /></HelpLabel>
    {value.kind === 'textarea' || value.kind === 'json' ? <HelpLabel context="WorkflowControlSettings">{webMessage('web.WorkflowControlSettings.079dd51fe903')}<input type="number" min={1} className="mt-1 w-full rounded border px-2 py-1" value={value.rows ?? 3} onChange={event => patch({ rows: Number(event.target.value) })} /></HelpLabel> : null}
    <HelpLabel context="WorkflowControlSettings">{webMessage('web.WorkflowControlSettings.ea8000d20109')}<select aria-label={webMessage('web.WorkflowControlSettings.c72a47381dca')} className="mt-1 w-full rounded border" value={value.fieldFormat??'plain'} onChange={event=>patch({fieldFormat:event.target.value as Settings['fieldFormat']})}><option value="plain">{webMessage('web.WorkflowControlSettings.a316626850ef')}</option><option value="externalLink">{webMessage('web.WorkflowControlSettings.957dabc65ae3')}</option><option value="boolean">{webMessage('web.WorkflowControlSettings.fc3d753be491')}</option><option value="json">{webMessage('web.WorkflowControlSettings.da8471470cea')}</option><option value="date">{webMessage('web.WorkflowControlSettings.70d0c1b33626')}</option></select></HelpLabel>
    {value.kind==='select'&&!value.optionTable&&!value.optionsFieldRef&&!value.optionsTableId?<HelpLabel context="WorkflowControlSettings">{webMessage('web.WorkflowControlSettings.9e3ef5ddc460')}<select className="mt-1 w-full rounded border" value={value.optionValueType??'string'} onChange={event=>patch({optionValueType:event.target.value as Settings['optionValueType']})}><option value="string">{webMessage('web.WorkflowControlSettings.dd81861811e5')}</option><option value="number">{webMessage('web.WorkflowControlSettings.c16ec9274e9d')}</option><option value="boolean">{webMessage('web.WorkflowControlSettings.8e607148f445')}</option></select></HelpLabel>:null}
    {!['number','toggle','json','group','table','dataset','runtimeValue','classificationPicker','tagsExtensions'].includes(value.kind) ? <HelpLabel context="WorkflowControlSettings">{webMessage('web.WorkflowControlSettings.65015718f67b')}<select className="mt-1 w-full rounded border px-2 py-1" value={value.valueNormalization ?? 'none'} onChange={event => onChange({ ...value, valueNormalization: event.target.value as WorkflowControl['valueNormalization'] })}><option value="none">{webMessage('web.WorkflowControlSettings.6d25d19c461b')}</option><option value="trim">{webMessage('web.WorkflowControlSettings.bd8b04ab1637')}</option><option value="abbr">{webMessage('web.WorkflowControlSettings.f2f1f46a7968')}</option><option value="number">{webMessage('web.WorkflowControlSettings.c5500a58e0c5')}</option></select></HelpLabel> : null}
    
  </div>{'id' in value ? <WorkflowValueConditionEditor value={value.when} onChange={when => onChange({ ...value, when })} /> : null}</details>;
}
