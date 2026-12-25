import {webMessage} from '../i18n/web';
import {DiagnosticGroups} from './DiagnosticGroups';
import { useState, type ReactNode } from 'react';
import { ModuleHelp } from './ModuleHelp';
import { prepareEngineCommit, type EngineDraft, type EngineSection } from './engineTransaction';
import { stableConfigText } from '../configRuntime/configurationFingerprint';
import { C19_GEOMETRIES, LOGIC_MODULES, LOGIC_MODULE_NAMES } from './c19Render';
import { classificationPathKey, resolveGeometryProfile } from './runtime';
import { validateStudioModule } from './studioModuleValidation';
import type { ConfigEngineSettings, ConfigPackageV3, ConfigValidationReport, MountedFeatureRecord } from './types';

export function EngineSettingsWorkspace({ config, draft, onDraftChange, onSave, disabled, isolated, records, children, title, section, creating, onLocate }: {
  config: ConfigPackageV3; draft: EngineDraft | null; onDraftChange: (draft: EngineDraft | null) => void;
  onSave: (draft: EngineDraft) => Promise<void>; disabled: boolean; isolated: boolean;
  records: MountedFeatureRecord[];
  title?: string;
  section?: EngineSection;
  creating?: boolean;
  onLocate?: (path: string) => void;
  children: (engine: ConfigEngineSettings | undefined, onChange: (value: ConfigEngineSettings) => void) => ReactNode;
}) {
  const [report, setReport] = useState<ConfigValidationReport | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const impact=draft?.section==='renderTemplates'?config.nodes.flatMap(node=>C19_GEOMETRIES.flatMap(geometry=>
    (resolveGeometryProfile(config,node.path,geometry)?.zoomPriority.rules??[]).flatMap(rule=>{
      const id=rule.logic?.templateId;
      if(!id)return [];
      const before=draft.baseline?.renderTemplates?.find(item=>item.id===id)?.modules;
      const after=draft.value.renderTemplates?.find(item=>item.id===id)?.modules;
      const changed=LOGIC_MODULES.filter(key=>!rule.logic?.overrides[key]&&stableConfigText(before?.[key])!==stableConfigText(after?.[key]));
      return changed.length?[{path:classificationPathKey(node.path),id:rule.id,zoom:rule.when?.zoom,changed}]:[];
    })
  )):[];
  const validate = () => {
    if (!draft || creating) return;
    try { const result = validateStudioModule(prepareEngineCommit(config, draft), records, isolated ? ['engine'] : undefined); setReport(result); setError(''); return result; }
    catch (reason) { setError(String(reason)); setReport(null); }
  };
  return <section data-engine-section={section} aria-label={webMessage('web.EngineSettingsWorkspace.3bcc1ed19e0c')} className="mb-3 min-w-0 rounded-lg border-2 border-slate-200 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">{title??'V3.2 全局引擎默认值'}<ModuleHelp title={webMessage('web.EngineSettingsWorkspace.0fd2cf5711f9')} text={webMessage('web.EngineSettingsWorkspace.1159ff70b7cd')} /></h2>
      <div className="flex flex-wrap gap-2 text-xs">
        <button type="button" className="rounded border px-2 py-1" disabled={!draft || disabled || busy || creating} onClick={validate}>{title?webMessage('web.EngineSettingsWorkspace.c6e0be6585a6'):webMessage('web.EngineSettingsWorkspace.9d039537e083')}</button>
        <button type="button" className="rounded border bg-emerald-600 px-2 py-1 text-white disabled:bg-slate-300" disabled={!draft || disabled || busy || creating} onClick={async () => {
          if (!draft || !validate()?.valid) return;
          if(impact.length&&!window.confirm(webMessage('web.EngineSettingsWorkspace.a06810a21ea3',{value0:String(impact.length)})))return;
          setBusy(true);
          try { await onSave(draft); onDraftChange(null); setReport(null); }
          catch (reason) { setError(String(reason)); }
          finally { setBusy(false); }
        }}>{title?webMessage('web.EngineSettingsWorkspace.a3030bf8f16d'):webMessage('web.EngineSettingsWorkspace.65d7057b29ea')}</button>
        <button type="button" className="rounded border px-2 py-1" disabled={!draft || busy || creating} onClick={() => { onDraftChange(null); setReport(null); setError(''); }}>{title?webMessage('web.EngineSettingsWorkspace.70403791a994'):webMessage('web.EngineSettingsWorkspace.1dbb416d2a1d')}</button>
      </div>
    </div>
    <p role="status" className="my-2 text-xs text-slate-600">{disabled ? webMessage('web.EngineSettingsWorkspace.102be65ceef0') : busy ? webMessage('web.EngineSettingsWorkspace.c8998004951b') : creating ? webMessage('web.EngineSettingsWorkspace.d736f89eb92c') : !draft ? webMessage('web.EngineSettingsWorkspace.fc8b00a9bbd5') : report?.valid ? webMessage('web.EngineSettingsWorkspace.44e1f46f384b') : webMessage('web.EngineSettingsWorkspace.84ee7634270e')}{isolated ? webMessage('web.EngineSettingsWorkspace.e6d1e6a4e1f3') : ''}</p>
    <fieldset disabled={disabled || busy}>{children(draft?.value ?? config.engine, value => { const baseline = draft?.baseline ?? config.engine; onDraftChange(stableConfigText(value) === stableConfigText(baseline) ? null : { baseline, value, section, legacySource:draft?.legacySource }); setReport(null); setError(''); })}</fieldset>
    {draft?.section==='renderTemplates'?<details open className="cm-subsection my-2 text-xs">
      <summary>{webMessage('web.EngineSettingsWorkspace.6ed70611de3d')}{impact.length}{webMessage('web.EngineSettingsWorkspace.283dd8b957a5')}</summary>
      {impact.map(row=><p key={row.path+row.id}>{row.path}{webMessage('web.EngineSettingsWorkspace.35e95dd3e50d')}{row.zoom?.min}–{row.zoom?.max} · {row.changed.map(key=>LOGIC_MODULE_NAMES[key]).join('、')}</p>)}
    </details>:null}
    {error ? <p role="alert" className="text-xs text-rose-700">{error}</p> : null}
    {report ? <div aria-label={webMessage('web.EngineSettingsWorkspace.c916fa22c401')} className="text-xs"><DiagnosticGroups language={config.application?.preferences.language} report={report} onLocate={onLocate}/></div> : null}
  </section>;
}
