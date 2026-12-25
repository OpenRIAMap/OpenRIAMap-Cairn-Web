import {webMessage} from '../i18n/web';
import {DiagnosticGroups} from './DiagnosticGroups';
import { useState } from 'react';
import type { ConfigPackageV3, ConfigValidationReport, MountedFeatureRecord } from './types';
import { LookupTablesEditor } from './LookupTablesEditor';
import { lookupDraftSignature, prepareLookupTableCommit, type LookupTableDraft } from './lookupTableTransaction';
import { validateStudioModule } from './studioModuleValidation';
import { ModuleHelp } from './ModuleHelp';

export function LookupTablesWorkspace({ config, draft, onDraftChange, onSave, disabled, records, isolated = false, onLocate }: {
  config: ConfigPackageV3; draft: LookupTableDraft | null; onDraftChange: (value: LookupTableDraft | null) => void;
  onSave: (value: LookupTableDraft) => Promise<void>; disabled: boolean; records: MountedFeatureRecord[]; isolated?: boolean; onLocate?: (path: string) => void;
}) {
  const [report, setReport] = useState<ConfigValidationReport | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const change = (next: ConfigPackageV3) => {
    const baseline = draft?.baseline ?? config;
    onDraftChange(lookupDraftSignature(next) === lookupDraftSignature(baseline) ? null : { baseline, value: next });
    setReport(null); setError('');
  };
  const locate=(result:ConfigValidationReport)=>{const path=result.issues.flatMap(i=>[i.path,...i.relatedPaths??[]]).find(p=>p.startsWith('lookupTables/'));if(path)window.dispatchEvent(new CustomEvent('cairn:lookup-table-error',{detail:path.split('/')[1]}));};
  const validate = () => {
    if (!draft) return;
    try { const result=validateStudioModule(prepareLookupTableCommit(config, draft), records, isolated ? ['lookupTables'] : undefined);setReport(result);locate(result);setError(''); }
    catch (reason) { setError(String(reason)); setReport(null); }
  };
  return <section aria-label={webMessage('web.LookupTablesWorkspace.57a448fd63a6')} className="mb-3 min-w-0 rounded-lg border-2 border-slate-200 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{webMessage('web.LookupTablesWorkspace.8017bd7e4249')}<ModuleHelp title={webMessage('web.LookupTablesWorkspace.8017bd7e4249')} text={webMessage('web.LookupTablesWorkspace.7a379f89f305')}/></h2>
      <div className="flex flex-wrap gap-2 text-xs"><button type="button" className="rounded border px-2 py-1" disabled={!draft || busy} onClick={validate}>{webMessage('web.LookupTablesWorkspace.02386e127836')}</button>
        <button type="button" className="rounded border bg-emerald-600 px-2 py-1 text-white disabled:bg-slate-300" disabled={!draft || disabled || busy} onClick={async () => {
          if (!draft) return; setBusy(true); setError('');
          try { const result = validateStudioModule(prepareLookupTableCommit(config, draft), records, isolated ? ['lookupTables'] : undefined); setReport(result); locate(result); if (!result.valid) return; await onSave(draft); onDraftChange(null); setReport(null); }
          catch (reason) { setError(String(reason)); } finally { setBusy(false); }
        }}>{webMessage('web.LookupTablesWorkspace.0c6099956853')}</button>
        <button type="button" className="rounded border px-2 py-1" disabled={!draft || busy} onClick={() => { onDraftChange(null); setReport(null); setError(''); }}>{webMessage('web.LookupTablesWorkspace.cbf3097e367e')}</button></div>
    </div>
    <p role="status" className="my-2 text-xs text-slate-600">{disabled ? webMessage('web.LookupTablesWorkspace.aeba1685fe8b') : busy ? webMessage('web.LookupTablesWorkspace.272f2393376e') : !draft ? webMessage('web.LookupTablesWorkspace.fc8b00a9bbd5') : report?.valid ? webMessage('web.LookupTablesWorkspace.44e1f46f384b') : webMessage('web.LookupTablesWorkspace.a4ec8c0cbf88')}{isolated ? webMessage('web.LookupTablesWorkspace.e6d1e6a4e1f3') : ''}</p>
    <fieldset disabled={disabled || busy}><LookupTablesEditor config={draft?.value ?? config} onChange={change}/></fieldset>
    {error ? <p role="alert" className="text-xs text-rose-700">{error}</p> : null}
    {report ? <div aria-label={webMessage('web.LookupTablesWorkspace.814a2c013ba9')} className="text-xs"><DiagnosticGroups language={config.application?.preferences.language} report={report} onLocate={onLocate}/></div> : null}
  </section>;
}
