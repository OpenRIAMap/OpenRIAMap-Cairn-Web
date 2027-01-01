import { FieldDeck } from './FieldDeck';
import { StudioDesk, ChooseCategory, useDraftHistory } from './StudioDesk';
import { MapSamples, mountedExample } from './MapSamples';
import {RuleVisuals,RuleChooser,StudioMode} from './ModernStudio';
import {readInputBuffers,restoreInputBuffers} from './inputBufferStore';
import {shelf,resumeShelf} from './regionShelf';
import {checkpoint,flushWorkspace} from './workspaceController';
import {WorkspaceFiles} from './WorkspaceFiles';
import {detachedWorkspace} from './workspaceStorage';
import {isOfflineMode} from '../offline/mode';
import {webMessage} from '../i18n/web';
import {configurationSourceLabel} from '../configRuntime/formalConfiguration';
import {LazyDetails} from './LazyDetails';
import {TableDefinitionEditor} from './TableDefinitionEditor';
import { SelectSetting } from './SymbolFormControls';
import { changeC19Representation, repairPointBehavior, type RepresentationDrafts } from './renderRepresentationEditing';
import { C19LabelEditor } from './C19AppearanceEditor';
import { C19RuleLogicEditor } from './C19RuleLogicEditor';
import { DensityRegistry, RenderTemplateRegistry, type RegistryCreation } from './C19RegistryEditors';
import { assertRegistryRemovals, type RegistrySection } from './registryReferences';
import { clearUnsupportedLabelModifiers, logicExtensions, resolveLogicModules } from './c19Render';
import {locateWorkflowSetting} from './WorkflowFold';
import {canonicalizeWorkflow} from './V3WorkflowEditor';
import {pruneWorkflowAvailability} from './workflowEditing';
import {readFormalIdentity} from '../configRuntime/formalConfiguration';
import {FoldOrderControls} from './FoldOrderControls';
import {DiagnosticGroups} from './DiagnosticGroups';
import {pathDepth} from './runtime';
import {changeNodeInheritance} from './inheritanceTransition';
import {RuleInteractionEditor} from './RuleInteractionEditor';
import { declareNewIconCapability } from './pointSymbol';
import { PointSymbolEditor } from './PointSymbolEditor';
import { LabelAppearanceEditor } from './LabelAppearanceEditor';
import { RenderRuleTitle } from './RenderRuleTitle';
import { RuntimePreviewProvider, RulePreviewScope, ConnectedConfigRuntimePreview, PreviewNameSelector } from './RuntimePreviewContext';
import {GlobalPackageControls} from './GlobalPackageControls';
import {HelpLabel,HelpControl} from './SettingHelp';
import { mergeApplicationSection, applicationIdentityImpact } from '../core/project/applicationCommit';
import { GeneralRulesEditor, type GeneralDrafts, type RelatedSourceDraft } from './GeneralRulesEditor';
import type { ApplicationSection, ApplicationSettings } from '../core/project/applicationTypes';
import { LabelSourceEditor } from './LabelSourceEditor';
import { NodeFieldSettingsEditor } from './NodeFieldSettingsEditor';
import {ColorBindingEditor} from './ColorBindingEditor';
import { CategoryFileControls } from './CategoryFileControls';
import { CategoryDeletionDialog } from './CategoryDeletionDialog';
import { prepareCategoryDeletion, withCategoryDeletionIssues } from './categoryDeletion';
import { categoryDraftReport } from './categoryDraft';
import { ConfigDialog } from './ConfigDialog';
import { prepareCategoryImport, prepareClassTreeCommit, readCategoryArtifact, type CategoryImportResult, type CategoryArtifact } from './categoryArtifact';
import { persistStudioEditingSession as saveStudioEditingSession, stableConfigText } from './defaultConfigProvider';
import type { ClassTreeSession, StudioEditingSession } from './studioSession';
import {openAddedSetting,studioFoldKey,revealStudioSetting} from './folding';
import {HaloEditor} from './HaloEditor';
import {addC14ProfileDefaults} from './contractMigration';
import {CONTRACT_CAPABILITIES,formatContractRevision,formatConfigRevision,migrationMinimumRevision} from './contract';
import {migratePackageToContract} from './contractMigration';
import {MigrationNotices,type MigrationNoticeVisibility} from './MigrationNotices';
import {captureImportOriginal,downloadOriginal} from './migrationAttachment';
import {setMigrationAttachment} from './workspaceController';
import { r12PointStyle } from './r12Migration';
import { migrateConfigToR13 } from './r13Migration';
import { confirmPrefillCopies } from './prefillAudit';
import { migrateConfigToR9 } from './r9Migration';
import { getActiveConfigSnapshot, getStudioSessionSnapshot, readDurableActiveConfig, persistActiveConfig, restoreApplicationDefault } from './defaultConfigProvider';
import { LookupTablesWorkspace } from './LookupTablesWorkspace';
import { prepareLookupTableCommit, type LookupTableDraft } from './lookupTableTransaction';
import { TableOptionsEditor } from './TableOptionsEditor';
import { ModuleHelp } from './ModuleHelp';
import { GripOrderControls } from './GripOrderControls';
import { UnifiedRuleExtensions } from './UnifiedRuleExtensions';
import { CategoryPathPicker } from './CategoryPathPicker';
import { CategoryCreationPanel,type CategoryCreationDraft } from './CategoryCreationPanel';
import { NewRenderRulePanel } from './NewRenderRulePanel';
import { RenderFieldConditionsEditor } from './RenderFieldConditionsEditor';
import { renderRuleRange } from './renderRuleConditions';
import { editableGeometryProfile,prepareRenderRule } from './renderRuleTemplates';
import { FieldAdvancedSettings } from './FieldAdvancedSettings';
import { ExtraRuleSettings } from './ExtraRuleSettings';
import { InteractionShapeSettings, RuleInteractionSettings } from './InteractionShapeSettings';
import { CollisionMetricEditor } from './CollisionMetricEditor';
import { LabelPlacementSettings } from './LabelPlacementSettings';
import { NativeSymbolSettings } from './NativeSymbolSettings';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, FileUp, Maximize2, Minimize2, Plus, Save, SlidersHorizontal, X } from 'lucide-react';
import { readConfigPackageWithDiagnostics } from './package';
import {useWorkspaceSelector,shallowWorkspaceSelection} from './ConfigBootstrap';
import {getWorkspaceState,recordWorkspaceValidation,setImportedEditAudit,setImportedDiagnostic} from './workspaceController';
import {validateWorkspace} from './workspaceValidation';
import type {TemporaryDiagnostic} from './temporaryDiagnostic';
import { classificationPathKey, fieldScope, fieldShortKey, resolveEffectiveFields, resolveSelectableFields, resolveGeometryProfile, resolveRenderExtensions, validateConfigPackage } from './runtime';
import { ConfigRuntimePreview, PREVIEW_SCENARIOS, previewScenarioCompatible } from './ConfigRuntimePreview';
import { RenderRuleExtensionsEditor } from './RenderRuleExtensionsEditor';
import { createV32EngineDefaults, defaultRenderRule } from './v32Defaults';
import { V3CardEditor } from './V3CardEditor';
import { WorkflowWorkbench } from './WorkflowWorkbench';
import { canSwitchStudioTab, recoverPackageCandidate, type PackageCandidate, type FeatureDraftScope, type StudioTab } from './studioSession';
import { EngineSettingsWorkspace } from './EngineSettingsWorkspace';
import { prepareEngineCommit, splitLegacyEngineDraft, type EngineDraft } from './engineTransaction';
import { validateStudioModule } from './studioModuleValidation';
import type { WorkflowEditingSession } from './WorkflowWorkbench';
import type {
  CategoryNode,
  ClassificationPath,
  Condition,
  ConfigEngineSettings,
  ConfigPackageV3,
  ContextBinding,
  FieldDefinition,
  GeometryInteractionTriggers,
  GeometryKind,
  GeometryProfile,
  InteractionState,
  MountedFeatureRecord,
  PreviewScenario,
  RenderLabelVisualStyle,
  RenderRuleConditionalOverride,
  RenderStyle,
  ZoomPriorityRule,
} from './types';

const geometries: GeometryKind[] = ['Point', 'LineString', 'Polygon'];
const geometryLabel: Record<GeometryKind, string> = { Point: webMessage('web.ConfigStudio.08dddeac1319'), LineString: webMessage('web.ConfigStudio.83ee4811d833'), Polygon: webMessage('web.ConfigStudio.e0ce2334b50c') };
const labelFamilies: Array<{ value: RenderLabelVisualStyle['family']; label: string }> = [
  { value: 'gm-bw', label: webMessage('web.ConfigStudio.3efaeda2c878') },
  { value: 'gm-outline', label: webMessage('web.ConfigStudio.d0e3887d3b2f') },
  { value: 'gm-wtb', label: webMessage('web.ConfigStudio.78d957152d50') },
  { value: 'structure-label', label: webMessage('web.ConfigStudio.a12adc41e1af') },
  { value: 'bubble-dark', label: webMessage('web.ConfigStudio.10d13be65245') },
  { value: 'rle-line-color', label: webMessage('web.ConfigStudio.bc8230f0f417') },
  { value: 'rle-pill-color', label: webMessage('web.ConfigStudio.01d80c178306') },
];
const textOnlyFamilies = new Set<RenderLabelVisualStyle['family']>(['gm-bw', 'gm-outline', 'gm-wtb', 'structure-label']);
const interactionStates: InteractionState[] = ['hover', 'selected', 'searchResult', 'editing', 'deletionMarked'];
const interactionStateLabel: Record<InteractionState, string> = {
  hover: webMessage('web.ConfigStudio.e204cab5b84f'), selected: webMessage('web.ConfigStudio.45c21a9e1fe2'), searchResult: webMessage('web.ConfigStudio.88d72ece7cf7'), editing: webMessage('web.ConfigStudio.1c37372d7263'), deletionMarked: webMessage('web.ConfigStudio.bc32b6fb47b1'),
};
function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
function uid(prefix: string): string { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
function nodeLabel(node: CategoryNode): string {
  return (['class', 'kind', 'skind', 'skind2'] as const).filter((level) => Boolean(node.path[level])).map((level) => {
    const code = node.path[level] as string;
    const name = node.classificationLabels?.[level]?.zh;
    return name && name !== code ? `${code}（${name}）` : code;
  }).join(' / ');
}
function samePath(a: ClassificationPath, b: ClassificationPath): boolean { return classificationPathKey(a) === classificationPathKey(b); }
function readMountedRecords(): MountedFeatureRecord[] {
  try { return JSON.parse(sessionStorage.getItem('cairnmap-config-studio-mounted-records') ?? '[]') as MountedFeatureRecord[]; }
  catch { return []; }
}
function readLocalConfig(): ConfigPackageV3 { return getActiveConfigSnapshot(); }
function updateNode(config: ConfigPackageV3, nodeId: string, updater: (node: CategoryNode) => CategoryNode): ConfigPackageV3 {
  return { ...config, nodes: config.nodes.map((node) => node.nodeId === nodeId ? updater(node) : node) };
}
function allFieldKeys(config: ConfigPackageV3, path: ClassificationPath): string[] {
  return [...new Set(['ID', 'Name', 'World', 'Class', 'Kind', 'Skind', 'Skind2', ...resolveEffectiveFields(config, path).map((field) => field.key)])];
}

function defaultLabel(geometry: GeometryKind) {
  return clone(defaultRenderRule(geometry).label!);
}
function defaultStyle(geometry: GeometryKind) {
  return clone(defaultRenderRule(geometry).style!);
}

function NumberField({ label, value, onChange, min, max, step = 1, disabled = false }: {
  label: string; value: number | undefined; onChange: (value: number | undefined) => void; min?: number; max?: number; step?: number; disabled?: boolean;
}) {
  return <HelpLabel context="ConfigStudio" className="text-xs">{label}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" type="number" min={min} max={max} step={step} value={value ?? ''} onChange={(event) => onChange(event.target.value === '' ? undefined : Number(event.target.value))} /></HelpLabel>;
}

/** Keeps the requested numeric entry and visible 0–1 slider in one source of truth. */
function OpacityField({ label, value, onChange }: { label: string; value: number | undefined; onChange: (value: number) => void }) {
  const resolved = Math.min(1, Math.max(0, Number.isFinite(value) ? Number(value) : 1));
  return <HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{label}<span className="mt-1 grid min-w-0 grid-cols-1 min-[1600px]:grid-cols-[minmax(0,1fr)_4rem] items-center gap-2"><input className="w-full min-w-0" type="range" min="0" max="1" step="0.05" value={resolved} onChange={(event) => onChange(Number(event.target.value))} /><input className="w-full rounded border px-2 py-1" type="number" min="0" max="1" step="0.05" value={resolved} onChange={(event) => onChange(Math.min(1, Math.max(0, Number(event.target.value))))} /></span></HelpLabel>;
}

/** Field-conditioned branches are still inside one inclusive Zoom rule.  This
 * is deliberately a small, typed editor because V1 only uses them for a few
 * real branches (for example RLE direction and PLF connection state), not a
 * second parallel time line. */
function ConditionalOverridesEditor({ config, path, geometry, rule, onChange }: {
  config: ConfigPackageV3; path: ClassificationPath; geometry: GeometryKind; rule: ZoomPriorityRule; onChange: (next: ZoomPriorityRule) => void;
}) {
  const fields = allFieldKeys(config, path);
  const overrides = rule.conditionalOverrides ?? [];
  const representations = geometry === 'Polygon'
    ? [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['point', webMessage('web.ConfigStudio.22b60aa9ac81')], ['geometry', webMessage('web.ConfigStudio.fd4c3a8ed03f')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]]
    : geometry === 'LineString' ? [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['geometry', webMessage('web.ConfigStudio.fbfd841f15a9')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]]
      : [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['geometry', webMessage('web.ConfigStudio.f15088738c1e')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]];
  const patch = (index: number, next: RenderRuleConditionalOverride) => onChange({ ...rule, conditionalOverrides: overrides.map((item, current) => current === index ? next : item) });
  const add = () => {
    const baseLabel = rule.label ? clone(rule.label) : defaultLabel(geometry);
    const next: RenderRuleConditionalOverride = {
      id: uid('field-branch'),
      when: [{ kind: 'fieldEquals', field: fields[0] ?? 'Name', value: '' }],
      representation: rule.representation,
      label: { ...baseLabel, visible: false },
    };
    onChange({ ...rule, conditionalOverrides: [...overrides, next] });
  };
  const conditionFor = (kind: 'fieldEquals' | 'fieldIn' | 'fieldPresent', field: string, value = '', present = true): Condition => {
    if (kind === 'fieldIn') return { kind, field, values: value.split(',').map((item) => item.trim()).filter(Boolean) };
    if (kind === 'fieldPresent') return { kind, field, present };
    return { kind, field, value };
  };
  return <LazyDetails className="rounded border border-amber-200 bg-amber-50/40 p-2"><summary className="cursor-pointer text-sm font-medium">{webMessage('web.ConfigStudio.70759ce1c958')}</summary><p className="mt-1 text-xs text-slate-600">{webMessage('web.ConfigStudio.40b15093608f')}</p>
    <div className="mt-2 space-y-2">{overrides.map((override, index) => {
      const source = override.when[0] ?? { kind: 'fieldEquals' as const, field: fields[0] ?? 'Name', value: '' };
      const conditionKind = source.kind === 'fieldIn' || source.kind === 'fieldPresent' ? source.kind : 'fieldEquals';
      const sourceField = source.kind === 'always' || source.kind === 'zoomRange' || source.kind === 'bboxArea' ? fields[0] ?? 'Name' : source.field;
      const sourceValue = source.kind === 'fieldIn' ? source.values.join(', ') : source.kind === 'fieldEquals' ? source.value : '';
      const baseStyle = override.style;
      const branchLabel = override.label;
      const updateCondition = (kind: 'fieldEquals' | 'fieldIn' | 'fieldPresent' = conditionKind, field = sourceField, value = sourceValue, present = source.kind === 'fieldPresent' ? source.present : true) => patch(index, { ...override, when: [conditionFor(kind, field, value, present)] });
      return <article key={override.id} className="rounded border bg-white p-2"><div className="cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.16bb1d2b098c')}<select className="mt-1 w-full rounded border px-2 py-1" value={conditionKind} onChange={(event) => updateCondition(event.target.value as typeof conditionKind)}><option value="fieldEquals">{webMessage('web.ConfigStudio.343ae4cb448b')}</option><option value="fieldIn">{webMessage('web.ConfigStudio.01729546204e')}</option><option value="fieldPresent">{webMessage('web.ConfigStudio.e0142e036794')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.49ecd0e342d6')}<select className="mt-1 w-full rounded border px-2 py-1" value={sourceField} onChange={(event) => updateCondition(conditionKind, event.target.value)}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel>{conditionKind === 'fieldPresent' ? <HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={source.kind === 'fieldPresent' ? source.present : true} onChange={(event) => updateCondition(conditionKind, sourceField, '', event.target.checked)} />{webMessage('web.ConfigStudio.967972da1477')}</HelpLabel> : <HelpLabel context="ConfigStudio" className="text-xs">{conditionKind === 'fieldIn' ? webMessage('web.ConfigStudio.a519e09dd274') : webMessage('web.ConfigStudio.8c876267e7d1')}<input className="mt-1 w-full rounded border px-2 py-1" value={sourceValue} onChange={(event) => updateCondition(conditionKind, sourceField, event.target.value)} /></HelpLabel>}<button type="button" className="mt-5 text-xs text-rose-700" onClick={() => onChange({ ...rule, conditionalOverrides: overrides.filter((_, current) => current !== index) })}>{webMessage('web.ConfigStudio.75fabd08e130')}</button></div>
        <div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.2729878367ef')}<select className="mt-1 w-full rounded border px-2 py-1" value={override.representation ?? rule.representation ?? 'geometry'} onChange={(event) => patch(index, { ...override, representation: event.target.value as RenderRuleConditionalOverride['representation'] })}>{representations.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></HelpLabel><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={Boolean(baseStyle)} onChange={(event) => patch(index, { ...override, style: event.target.checked ? clone(rule.style ?? defaultStyle(geometry)) : undefined })} />{webMessage('web.ConfigStudio.62ff8b3189e7')}</HelpLabel><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={Boolean(branchLabel)} onChange={(event) => patch(index, { ...override, label: event.target.checked ? clone(rule.label ?? defaultLabel(geometry)) : undefined })} />{webMessage('web.ConfigStudio.74b4eaf8c7ea')}</HelpLabel></div>
        {baseStyle ? <div className="mt-2 rounded border border-slate-200 p-2"><div className="cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.35868db17873')} value={baseStyle.size} min={1} onChange={(value) => patch(index, { ...override, style: { ...baseStyle, size: value } })} /><NumberField label={webMessage('web.ConfigStudio.43e14f837aea')} value={baseStyle.weight} min={0} step={0.5} onChange={(value) => patch(index, { ...override, style: { ...baseStyle, weight: value } })} /><OpacityField label={webMessage('web.ConfigStudio.6a609ce68c0e')} value={baseStyle.strokeOpacity} onChange={(value) => patch(index, { ...override, style: { ...baseStyle, strokeOpacity: value } })} /><OpacityField label={webMessage('web.ConfigStudio.a2b505e644bc')} value={baseStyle.fillOpacity ?? 0.88} onChange={(value) => patch(index, { ...override, style: { ...baseStyle, fillOpacity: value } })} /></div><div className="mt-2 cm-flex-grid gap-2"><ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.ConfigStudio.c11b7ac41140')} value={baseStyle.stroke ?? { mode: 'fixed', color: '#334155' }} onChange={(stroke) => patch(index, { ...override, style: { ...baseStyle, stroke } })} /><ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.ConfigStudio.9166731eb692')} value={baseStyle.fill ?? { mode: 'fixed', color: '#334155' }} onChange={(fill) => patch(index, { ...override, style: { ...baseStyle, fill } })} /></div></div> : null}
        {branchLabel ? <div className="mt-2 cm-flex-grid gap-2 rounded border border-slate-200 p-2"><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={branchLabel.visible} onChange={(event) => patch(index, { ...override, label: { ...branchLabel, visible: event.target.checked } })} />{webMessage('web.ConfigStudio.207d44510e48')}</HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.c8ffbdf15754')}<select className="mt-1 w-full rounded border px-2 py-1" value={branchLabel.style?.family ?? 'gm-outline'} onChange={(event) => patch(index, { ...override, label: { ...branchLabel, style: { ...(branchLabel.style ?? { size: 14 }), family: event.target.value as RenderLabelVisualStyle['family'] } } })}>{labelFamilies.map((family) => <option key={family.value} value={family.value}>{family.label}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.07a8242b8993')} value={branchLabel.style?.size ?? 14} min={6} max={72} onChange={(value) => patch(index, { ...override, label: { ...branchLabel, style: { ...(branchLabel.style ?? { family: 'gm-outline' }), size: value ?? 14 } } })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.a488e93d69cc')}<select className="mt-1 w-full rounded border px-2 py-1" value={branchLabel.source ?? 'Name'} onChange={(event) => patch(index, { ...override, label: { ...branchLabel, source: event.target.value } })}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel></div> : null}
        <LazyDetails className="mt-2 rounded border p-2"><summary className="text-xs">{webMessage('web.ConfigStudio.c2f1c493e0d9')}</summary>{(() => {
          const branch: ZoomPriorityRule = { ...rule, ...override, when: rule.when, conditionalOverrides: undefined, extensions: override.extensions ?? {}, style: override.style ?? rule.style, label: override.label ?? rule.label };
          const update = (next: ZoomPriorityRule) => patch(index, { ...override, style: next.style, label: next.label, priority: next.priority, geometryStack: next.geometryStack, extensions: next.extensions });
          return <><NativeSymbolSettings rule={branch} onChange={update} allowOffsets={geometry === 'Point' || branch.representation === 'point'} /><LabelPlacementSettings rule={branch} onChange={update} allowDecoration={geometry === 'Point' && branch.style?.symbolVisibility !== 'withLabel'} /><CollisionMetricEditor rule={branch} onChange={update} fields={fields} /><UnifiedRuleExtensions config={config} path={path} fields={fields} geometry={geometry} rule={branch} onChange={update} /></>;
        })()}</LazyDetails>
      </article>;
    })}</div><button type="button" className="mt-2 inline-flex items-center gap-1 rounded border px-2 py-1 text-xs" onClick={add}><Plus className="h-3 w-3" />{webMessage('web.ConfigStudio.fbde6d651b4c')}</button>
  </LazyDetails>;
}

function RuleExtensionsEditor({ geometry, rule, onChange }: { geometry: GeometryKind; rule: ZoomPriorityRule; onChange: (rule: ZoomPriorityRule) => void }) {
  const ext = rule.extensions ?? {};
  const screen = ext.screenGate ?? { mode: 'inherit' as const };
  const labelText = ext.labelText ?? {};
  const density = ext.density ?? { mode: 'inherit' as const };
  const lineLabel = ext.lineLabel ?? { profile: 'inherit' as const };
  const anchorOptions = geometry === 'Point'
    ? [['inherit', webMessage('web.ConfigStudio.49f1e2b9d18b')], ['featureCenter', webMessage('web.ConfigStudio.95138122ba34')]]
    : geometry === 'LineString'
      ? [['inherit', webMessage('web.ConfigStudio.49f1e2b9d18b')], ['featureCenter', webMessage('web.ConfigStudio.95138122ba34')], ['lineCenter', webMessage('web.ConfigStudio.be1e3243a997')], ['lineCandidates', webMessage('web.ConfigStudio.361202965a0b')]]
      : [['inherit', webMessage('web.ConfigStudio.49f1e2b9d18b')], ['featureCenter', webMessage('web.ConfigStudio.95138122ba34')], ['interior', webMessage('web.ConfigStudio.b9d84b613056')], ['visibleInterior', webMessage('web.ConfigStudio.702e97c1f4ee')]];
  const anchorCandidates = ['C', 'N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW'] as const;
  const patch = (next: typeof ext) => onChange({ ...rule, extensions: next });
  return <LazyDetails className="rounded border border-indigo-200 bg-indigo-50/40 p-2"><summary className="cursor-pointer text-sm font-medium">{webMessage('web.ConfigStudio.9a5cae33369c')}</summary>
    <p className="mt-1 text-xs text-slate-600">{webMessage('web.ConfigStudio.94b687663ef0')}</p>
    <div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.36699b4b20cb')}<select className="mt-1 w-full rounded border px-2 py-1" value={screen.mode} onChange={(event) => patch({ ...ext, screenGate: { ...screen, mode: event.target.value as 'inherit' | 'override' } })}><option value="inherit">{webMessage('web.ConfigStudio.9de2aae7a0e8')}</option><option value="override">{webMessage('web.ConfigStudio.881053dff5bf')}</option></select></HelpLabel>
      {geometry === 'Polygon' ? <NumberField label={webMessage('web.ConfigStudio.78128c1fd807')} value={screen.minScreenAreaPx} min={0} disabled={screen.mode !== 'override'} onChange={(value) => patch({ ...ext, screenGate: { ...screen, minScreenAreaPx: value } })} /> : null}
      {geometry === 'LineString' ? <NumberField label={webMessage('web.ConfigStudio.cf29a5fb896f')} value={screen.minScreenLengthPx} min={0} disabled={screen.mode !== 'override'} onChange={(value) => patch({ ...ext, screenGate: { ...screen, minScreenLengthPx: value } })} /> : null}
      <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.5c3ea81e0419')}<select className="mt-1 w-full rounded border px-2 py-1" value={ext.pane ?? 'auto'} onChange={(event) => patch({ ...ext, pane: event.target.value as NonNullable<typeof ext.pane> })}><option value="auto">{webMessage('web.ConfigStudio.d2300ecc330f')}</option><option value="overlay">{webMessage('web.ConfigStudio.63a852d0fb74')}</option><option value="overlay-top">{webMessage('web.ConfigStudio.60daf67befdd')}</option><option value="point">{webMessage('web.ConfigStudio.d35af3345671')}</option><option value="point-top">{webMessage('web.ConfigStudio.da4087380e00')}</option></select></HelpLabel>
      <NumberField label={webMessage('web.ConfigStudio.f799bd13100f')} value={ext.hitTolerancePx} min={0} max={80} onChange={(value) => patch({ ...ext, hitTolerancePx: value })} />
    </div>
    <div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.6b6d06401b10')} value={labelText.maxChars??10} min={1} onChange={(value) => patch({ ...ext, labelText: { ...labelText, maxChars: value } })} />
      <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.0f3d0ae114bc')}<input className="ml-2" type="checkbox" checked={labelText.multiline!==false} onChange={(event) => patch({ ...ext, labelText: { ...labelText, multiline: event.target.checked } })} /></HelpLabel>
      <HelpLabel context="ConfigStudio" className="text-xs"><input type="checkbox" checked={labelText.adaptiveWrap??true} disabled={labelText.multiline===false} onChange={event=>patch({...ext,labelText:{...labelText,adaptiveWrap:event.target.checked}})}/>{webMessage('web.ConfigStudio.2973fa1e62c0')}</HelpLabel>
      <NumberField label={webMessage('web.ConfigStudio.a6711294efdc')} value={labelText.minCharsPerLine??5} min={0} disabled={labelText.multiline===false} onChange={value=>patch({...ext,labelText:{...labelText,minCharsPerLine:value}})}/>
      <HelpLabel context="ConfigStudio">{webMessage('web.ConfigStudio.e694514affea')}<select value={labelText.align??'left'} onChange={event=>patch({...ext,labelText:{...labelText,align:event.target.value as 'left'|'center'|'right'}})}><option value="left">{webMessage('web.ConfigStudio.2bd74486069f')}</option><option value="center">{webMessage('web.ConfigStudio.4cc3885c182e')}</option><option value="right">{webMessage('web.ConfigStudio.331c711e0660')}</option></select></HelpLabel>
      <NumberField label={webMessage('web.ConfigStudio.eda53a9cf5c1')} value={labelText.maxLines??3} min={1} disabled={labelText.multiline===false} onChange={(value) => patch({ ...ext, labelText: { ...labelText, maxLines: value } })} />
      <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.c7c60ae2b11b')}<input className="mt-1 w-full rounded border px-2 py-1" value={labelText.suffix ?? '...'} onChange={(event) => patch({ ...ext, labelText: { ...labelText, suffix: event.target.value } })} /></HelpLabel>
    </div>
    <div className="mt-2 rounded border border-indigo-100 bg-white p-2"><div className="cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.343515fda0df')}<select className="mt-1 w-full rounded border px-2 py-1" value={ext.anchor?.strategy ?? 'inherit'} onChange={(event) => patch({ ...ext, anchor: { ...ext.anchor, strategy: event.target.value as NonNullable<typeof ext.anchor>['strategy'] } })}>{anchorOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></HelpLabel>
      <HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={Boolean(ext.anchor?.preferViewportCenter)} onChange={(event) => patch({ ...ext, anchor: { ...ext.anchor, preferViewportCenter: event.target.checked } })} />{webMessage('web.ConfigStudio.905d308dd819')}</HelpLabel>
      <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.3d2afb86b8e6')}<select className="mt-1 w-full rounded border px-2 py-1" value={density.mode} onChange={(event) => patch({ ...ext, density: { ...density, mode: event.target.value as 'inherit' | 'override' } })}><option value="inherit">{webMessage('web.ConfigStudio.49f1e2b9d18b')}</option><option value="override">{webMessage('web.ConfigStudio.881053dff5bf')}</option></select></HelpLabel></div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs"><span>{webMessage('web.ConfigStudio.33fed6d739da')}</span>{anchorCandidates.map((candidate) => <HelpLabel context="ConfigStudio" key={candidate}><input type="checkbox" checked={Boolean(ext.anchor?.candidates?.includes(candidate))} onChange={(event) => { const next = new Set(ext.anchor?.candidates ?? []); if (event.target.checked) next.add(candidate); else next.delete(candidate); patch({ ...ext, anchor: { ...ext.anchor, candidates: [...next] } }); }} /> {candidate}</HelpLabel>)}</div>
      <div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.bbe12003b58c')} value={density.gridSizePx} min={1} disabled={density.mode !== 'override'} onChange={(value) => patch({ ...ext, density: { ...density, gridSizePx: value } })} /><NumberField label={webMessage('web.ConfigStudio.e0ea28e0e7f1')} value={density.maxLabelsPerGrid} min={1} disabled={density.mode !== 'override'} onChange={(value) => patch({ ...ext, density: { ...density, maxLabelsPerGrid: value } })} /><NumberField label={webMessage('web.ConfigStudio.aadf3c7091cd')} value={density.maxSymbolsPerGrid} min={1} disabled={density.mode !== 'override'} onChange={(value) => patch({ ...ext, density: { ...density, maxSymbolsPerGrid: value } })} /></div>
    </div>
    {geometry === 'LineString' ? <div className="mt-2 rounded border border-indigo-100 bg-white p-2"><div className="cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.65edf1ba12fe')}<select className="mt-1 w-full rounded border px-2 py-1" value={lineLabel.profile} onChange={(event) => patch({ ...ext, lineLabel: { ...lineLabel, profile: event.target.value as NonNullable<typeof ext.lineLabel>['profile'] } })}><option value="inherit">{webMessage('web.ConfigStudio.49f1e2b9d18b')}</option><option value="standard">{webMessage('web.ConfigStudio.6bea77acefb3')}</option><option value="network">{webMessage('web.ConfigStudio.97b31b5d63f5')}</option><option value="strict-on-line">{webMessage('web.ConfigStudio.d33b776dfd0b')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.55d4282cef55')}<select className="mt-1 w-full rounded border px-2 py-1" value={lineLabel.textMode ?? 'auto'} onChange={(event) => patch({ ...ext, lineLabel: { ...lineLabel, textMode: event.target.value as NonNullable<typeof lineLabel.textMode> } })}><option value="auto">{webMessage('web.ConfigStudio.7eb336e42cb5')}</option><option value="rotatedLabel">{webMessage('web.ConfigStudio.047678b46624')}</option><option value="textPath">{webMessage('web.ConfigStudio.98b19f87e973')}</option></select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.cec7ddef6579')} value={lineLabel.endpointPaddingRatio} min={0} step={0.01} onChange={(value) => patch({ ...ext, lineLabel: { ...lineLabel, endpointPaddingRatio: value } })} /></div><div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.2359e76e12a3')} value={lineLabel.endpointPaddingMinPx} min={0} onChange={(value) => patch({ ...ext, lineLabel: { ...lineLabel, endpointPaddingMinPx: value } })} /><NumberField label={webMessage('web.ConfigStudio.cfc983e3dcba')} value={lineLabel.maxTurnAngleDeg} min={0} max={180} onChange={(value) => patch({ ...ext, lineLabel: { ...lineLabel, maxTurnAngleDeg: value } })} /><NumberField label={webMessage('web.ConfigStudio.f6ece68d76dc')} value={lineLabel.minLengthPx} min={0} onChange={(value) => patch({ ...ext, lineLabel: { ...lineLabel, minLengthPx: value } })} /></div></div> : null}
  </LazyDetails>;
}
// Kept as a read-only compatibility reference while the complete editor lives
// in RenderRuleExtensionsEditor.  It helps old saved JSX snapshots remain
// explainable without becoming a second editable contract.
void RuleExtensionsEditor;

function LegacyRenderRuleEditor({ config, path, geometry, profile, onChange }: { config: ConfigPackageV3; path: ClassificationPath; geometry: GeometryKind; profile: GeometryProfile; onChange: (value: GeometryProfile) => void }) {
  const settingRoot='nodes/'+(config.nodes.find(node=>node.path===path)?.nodeId??config.nodes.find(node=>classificationPathKey(node.path)===classificationPathKey(path))?.nodeId)+'/geometryProfiles/'+geometry;
  const rules = profile.zoomPriority.rules;
  const fields = allFieldKeys(config, path);
  const update = (ruleId: string, patch: Partial<ZoomPriorityRule>) => onChange({ ...profile, zoomPriority: { rules: rules.map((rule) => rule.id === ruleId ? { ...rule, ...patch } : rule) } });
  const updateRule = (next: ZoomPriorityRule) => update(next.id, next);
  const append = () => {
    const last = rules[rules.length - 1] ?? defaultRenderRule(geometry);
    const min = Math.max(0, Number(last.minZoom ?? 0));
    const max = Math.min(8, Number(last.maxZoom ?? 8));
    // The intervals are inclusive.  Copying a 0–8 rule verbatim would make
    // the freshly added rule invalid until the author manually repairs both
    // ends, which is a particularly easy way to lose a draft after pressing
    // “添加渲染规则”. Split the previous final interval into two adjacent,
    // non-overlapping intervals instead. The copied visual settings remain
    // editable on the new half.
    if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) return;
    const split = Math.floor((min + max) / 2);
    const next = clone(last);
    next.id = uid('render');
    next.minZoom = split + 1;
    next.maxZoom = max;
    onChange({
      ...profile,
      zoomPriority: {
        rules: rules.map((rule) => rule.id === last.id ? { ...rule, maxZoom: split } : rule).concat(next),
      },
    });
  };
  const representationOptions = geometry === 'Polygon'
    ? [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['point', webMessage('web.ConfigStudio.22b60aa9ac81')], ['geometry', webMessage('web.ConfigStudio.fd4c3a8ed03f')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]]
    : geometry === 'LineString'
      ? [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['geometry', webMessage('web.ConfigStudio.fbfd841f15a9')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]]
      : [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['geometry', webMessage('web.ConfigStudio.f15088738c1e')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]];
  return <section className="space-y-3"><div><h4 className="font-semibold">{webMessage('web.ConfigStudio.d2006dfd6c8a')}</h4><p className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.7672d707e258')}</p></div>
    {rules.map((rule, index) => {
      const style = rule.style ?? defaultStyle(geometry);
      const label = rule.label ?? defaultLabel(geometry);
      const visual = label.style ?? defaultLabel(geometry).style!;
      const pointLike = geometry === 'Point' || rule.representation === 'point';
      const supportsFill = geometry !== 'LineString' || pointLike;
      const updateStyle = (patch: Partial<RenderStyle>) => update(rule.id, { style: { ...style, ...patch } });
      const updateLabel = (patch: Partial<typeof label>) => update(rule.id, { label: { ...label, ...patch } });
      const updateVisual = (patch: Partial<RenderLabelVisualStyle>) => updateLabel({ style: { ...visual, ...patch } });
      const metricKinds = geometry === 'Point' ? ['partCount', 'field'] : geometry === 'LineString' ? ['length', 'partCount', 'field'] : ['area', 'partCount', 'field'];
      return <LazyDetails key={rule.id} data-fold-key={`rule:${rule.id}`} data-setting-path={settingRoot+'/rules/'+rule.id} className="rounded border bg-slate-50 p-3"><summary className="cursor-pointer font-medium">{webMessage('web.ConfigStudio.039e4f1ef116')}{index + 1} · {rule.minZoom ?? 0}{webMessage('web.ConfigStudio.7ce52352227a')}{rule.maxZoom ?? 8}</summary><div className="mt-3 space-y-3">
        <div className="cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.9cf91eab4384')} value={rule.minZoom} min={0} max={8} onChange={(value) => update(rule.id, { minZoom: value })} /><span className="pt-6 text-sm">{webMessage('web.ConfigStudio.ca1eecec5563')}</span><NumberField label={webMessage('web.ConfigStudio.ab821309f4ef')} value={rule.maxZoom} min={0} max={8} onChange={(value) => update(rule.id, { maxZoom: value })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.fe4dd04022cc')}<select className="mt-1 w-full rounded border px-2 py-1" value={rule.representation ?? 'geometry'} onChange={(event) => update(rule.id, { representation: event.target.value as ZoomPriorityRule['representation'] })}>{representationOptions.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></HelpLabel>{rules.length > 1 ? <button type="button" className="mt-5 text-xs text-rose-700" onClick={() => onChange({ ...profile, zoomPriority: { rules: rules.filter((item) => item.id !== rule.id) } })}>{webMessage('web.ConfigStudio.2f9daa828907')}</button> : <span />}</div>
        {rule.representation !== 'hidden' ? <section className="rounded border bg-white p-2"><h5 className="font-medium">{webMessage('web.ConfigStudio.0dd8e40ab20f')}</h5><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.0dd8e40ab20f')}<select className="mt-1 w-full rounded border px-2 py-1" value={pointLike ? style.pointShape ?? 'circle' : style.dashPreset ?? 'solid'} onChange={(event) => updateStyle(pointLike ? { pointShape: event.target.value as RenderStyle['pointShape'] } : { dashPreset: event.target.value as RenderStyle['dashPreset'] })}>{pointLike ? [['circle', webMessage('web.ConfigStudio.30b3ccaf8699')], ['square', webMessage('web.ConfigStudio.2753766d18e2')], ['triangle', webMessage('web.ConfigStudio.4ebd4c277c16')], ['regular4', webMessage('web.ConfigStudio.3379dba0f10b')], ['regular5', webMessage('web.ConfigStudio.d664a7855c05')], ['regular6', webMessage('web.ConfigStudio.8d27753418ba')]].map(([value, name]) => <option key={value} value={value}>{name}</option>) : [['solid', webMessage('web.ConfigStudio.cada027120f1')], ['dash', webMessage('web.ConfigStudio.3978a356f89e')], ['dotDash', webMessage('web.ConfigStudio.4be0361c2b7b')], ['dotDotDash', webMessage('web.ConfigStudio.1af9699bd100')]].map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></HelpLabel>{pointLike ? <NumberField label={webMessage('web.ConfigStudio.50db7447b966')} value={style.size} min={1} onChange={(value) => updateStyle({ size: value })} /> : null}<NumberField label={webMessage('web.ConfigStudio.43e14f837aea')} value={style.weight} min={0} step={0.5} onChange={(value) => updateStyle({ weight: value })} />{geometry !== 'Point' ? <><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.bbac67188fb1')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.lineCap ?? 'round'} onChange={(event) => updateStyle({ lineCap: event.target.value as RenderStyle['lineCap'] })}><option value="round">{webMessage('web.ConfigStudio.82d06faea185')}</option><option value="butt">{webMessage('web.ConfigStudio.2527ecf9122b')}</option><option value="square">{webMessage('web.ConfigStudio.4a5ff677e1db')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.a133956ab207')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.lineJoin ?? 'round'} onChange={(event) => updateStyle({ lineJoin: event.target.value as RenderStyle['lineJoin'] })}><option value="round">{webMessage('web.ConfigStudio.82d06faea185')}</option><option value="miter">{webMessage('web.ConfigStudio.87e5b2dc0aea')}</option><option value="bevel">{webMessage('web.ConfigStudio.2a36884e2075')}</option></select></HelpLabel></> : null}</div><div className={`mt-2 grid gap-2 ${supportsFill ? 'lg:grid-cols-2' : ''}`}><ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.ConfigStudio.adcb8080365d')} value={style.stroke ?? { mode: 'fixed', color: '#334155' }} onChange={(stroke) => updateStyle({ stroke })} />{supportsFill ? <ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.ConfigStudio.c665c53f5d88')} value={style.fill ?? { mode: 'fixed', color: '#334155' }} onChange={(fill) => updateStyle({ fill })} /> : null}</div><div className="mt-2 cm-flex-grid gap-2"><OpacityField label={webMessage('web.ConfigStudio.6a609ce68c0e')} value={style.strokeOpacity} onChange={(value) => updateStyle({ strokeOpacity: value })} />{supportsFill ? <OpacityField label={webMessage('web.ConfigStudio.a2b505e644bc')} value={style.fillOpacity ?? (geometry === 'Polygon' ? 0.24 : 0.88)} onChange={(value) => updateStyle({ fillOpacity: value })} /> : null}</div>{pointLike ? <LazyDetails className="mt-2 rounded border border-slate-200 bg-slate-50 p-2"><summary className="cursor-pointer text-xs font-medium">{webMessage('web.ConfigStudio.385bcc0556de')}</summary><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={Boolean(style.icon)} onChange={(event) => updateStyle({ icon: event.target.checked ? { source: fields.find((field) => /icon|image|picture/i.test(field)) ?? fields[0] ?? 'iconUrl', size: [32, 32], anchor: [16, 16], fallback: 'circle' } : undefined })} />{webMessage('web.ConfigStudio.d68ebb3ebdd1')}</HelpLabel>{style.icon ? <><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.73c6b81270dd')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.icon.source} onChange={(event) => updateStyle({ icon: { ...style.icon!, source: event.target.value } })}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.9d5e3ce1d70c')} value={style.icon.size[0]} min={1} onChange={(value) => updateStyle({ icon: { ...style.icon!, size: [value ?? 32, style.icon!.size[1]] } })} /><NumberField label={webMessage('web.ConfigStudio.a1c3f16dd1cb')} value={style.icon.size[1]} min={1} onChange={(value) => updateStyle({ icon: { ...style.icon!, size: [style.icon!.size[0], value ?? 32] } })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.443d9220e1c5')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.icon.fallback} onChange={(event) => updateStyle({ icon: { ...style.icon!, fallback: event.target.value as typeof style.icon.fallback } })}><option value="circle">{webMessage('web.ConfigStudio.658512f0e629')}</option><option value="hide">{webMessage('web.ConfigStudio.145219e726b8')}</option></select></HelpLabel></> : null}</div>{style.icon ? <div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.64239ad65154')} value={style.icon.anchor[0]} onChange={(value) => updateStyle({ icon: { ...style.icon!, anchor: [value ?? 16, style.icon!.anchor[1]] } })} /><NumberField label={webMessage('web.ConfigStudio.d902af1bd363')} value={style.icon.anchor[1]} onChange={(value) => updateStyle({ icon: { ...style.icon!, anchor: [style.icon!.anchor[0], value ?? 16] } })} /></div> : null}</LazyDetails> : null}</section> : null}
        <section className="rounded border bg-white p-2"><h5 className="font-medium">{webMessage('web.ConfigStudio.0981db0c6c2d')}</h5><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 text-sm"><input type="checkbox" checked={label.visible} onChange={(event) => updateLabel({ visible: event.target.checked })} />{webMessage('web.ConfigStudio.207d44510e48')}</HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.c8ffbdf15754')}<select className="mt-1 w-full rounded border px-2 py-1" value={visual.family} onChange={(event) => updateVisual({ family: event.target.value as RenderLabelVisualStyle['family'], ...(textOnlyFamilies.has(event.target.value as RenderLabelVisualStyle['family']) ? {} : { modifiers: {} }) })}>{labelFamilies.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.50db7447b966')} value={visual.size} min={6} max={72} onChange={(value) => updateVisual({ size: value ?? 14 })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.a488e93d69cc')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.source ?? 'Name'} onChange={(event) => updateLabel({ source: event.target.value })}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel>{textOnlyFamilies.has(visual.family) ? <span className="flex flex-col gap-1 pt-1 text-xs"><HelpLabel context="ConfigStudio"><input type="checkbox" checked={Boolean(visual.modifiers?.italic)} onChange={(event) => updateVisual({ modifiers: { ...visual.modifiers, italic: event.target.checked } })} />{webMessage('web.ConfigStudio.c8511029a048')}</HelpLabel><HelpLabel context="ConfigStudio"><input type="checkbox" checked={Boolean(visual.modifiers?.underline)} onChange={(event) => updateVisual({ modifiers: { ...visual.modifiers, underline: event.target.checked } })} />{webMessage('web.ConfigStudio.3bde11f2b20b')}</HelpLabel></span> : <span className="pt-5 text-xs text-slate-400">{webMessage('web.ConfigStudio.88f135239cb4')}</span>}</div><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs md:col-span-2">{webMessage('web.ConfigStudio.cf875d84b266')}<input className="mt-1 w-full rounded border px-2 py-1" value={(label.fallbackSources ?? []).join(', ')} placeholder={webMessage('web.ConfigStudio.cf4990e6e3e4')} onChange={(event) => updateLabel({ fallbackSources: event.target.value.split(',').map((value) => value.trim()).filter(Boolean) })} /></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7e03931fe705')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.valueFormat ?? 'plain'} onChange={(event) => updateLabel({ valueFormat: event.target.value as NonNullable<typeof label.valueFormat> })}><option value="plain">{webMessage('web.ConfigStudio.354b28c85333')}</option><option value="floorLabel">{webMessage('web.ConfigStudio.d943e5cdcc11')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7748f1612f3a')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.placement ?? 'center'} onChange={(event) => updateLabel({ placement: event.target.value as NonNullable<typeof label.placement> })}>{labelPlacementOptions.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.e1a9a9783b11')} value={label.offsetX} onChange={(value) => updateLabel({ offsetX: value })} /><NumberField label={webMessage('web.ConfigStudio.3dafc17f64cc')} value={label.offsetY} onChange={(value) => updateLabel({ offsetY: value })} /></div><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.b81f9c19a280')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.fallbackValueFormats?.[(label.fallbackSources ?? [])[0] ?? ''] ?? 'plain'} disabled={!(label.fallbackSources ?? []).length} onChange={(event) => { const source = (label.fallbackSources ?? [])[0]; if (!source) return; updateLabel({ fallbackValueFormats: { ...label.fallbackValueFormats, [source]: event.target.value as 'plain' | 'floorLabel' } }); }}><option value="plain">{webMessage('web.ConfigStudio.354b28c85333')}</option><option value="floorLabel">{webMessage('web.ConfigStudio.d943e5cdcc11')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={Boolean(label.withDot)} onChange={(event) => updateLabel({ withDot: event.target.checked })} />{webMessage('web.ConfigStudio.22addc18460c')}</HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.8a477ec69a16')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.dotAnchorMode ?? 'anchorRight'} onChange={(event) => updateLabel({ dotAnchorMode: event.target.value as NonNullable<typeof label.dotAnchorMode> })}><option value="anchorRight">{webMessage('web.ConfigStudio.4fefd88703fe')}</option><option value="inline">{webMessage('web.ConfigStudio.8f641048b24e')}</option></select></HelpLabel><p className="pt-5 text-xs text-slate-500">{webMessage('web.ConfigStudio.0d131846999a')}</p></div>{visual.family === 'rle-line-color' || visual.family === 'rle-pill-color' ? <div className="mt-2"><ColorBindingEditor config={config} sourcePath={path} fields={fields} label={visual.family === 'rle-line-color' ? webMessage('web.ConfigStudio.09f2da658c8f') : webMessage('web.ConfigStudio.f005eafbafb0')} value={visual.color ?? { mode: 'fixed', color: '#2563eb' }} onChange={(color) => updateVisual({ color })} /></div> : null}</section>
        <section className="rounded border bg-white p-2"><h5 className="font-medium">{webMessage('web.ConfigStudio.ec4a545589a1')}</h5><p className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.a9b7874b1f2b')}</p><div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.18f7c4066f4a')} value={rule.geometryStack?.zLevel} min={0} max={9999} onChange={(value) => update(rule.id, { geometryStack: { ...rule.geometryStack, zLevel: value ?? 300 } })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7c1444e05462')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.collision.role} onChange={(event) => updateLabel({ collision: { ...label.collision, role: event.target.value as typeof label.collision.role } })}>{['ignore', 'soft', 'optional', 'important', 'required'].map((role) => <option key={role}>{role}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.bf2b6f762787')} value={label.collision.basePriority} onChange={(value) => updateLabel({ collision: { ...label.collision, basePriority: value ?? 0 } })} /><NumberField label={webMessage('web.ConfigStudio.142adc32503d')} value={rule.priority?.base} onChange={(value) => update(rule.id, { priority: { ...(rule.priority ?? { mode: 'replace' }), base: value } })} /></div><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7872e1d65378')}<select className="mt-1 w-full rounded border px-2 py-1" value={rule.priority?.metric?.kind ?? ''} onChange={(event) => { const kind = event.target.value; update(rule.id, { priority: { ...(rule.priority ?? { mode: 'replace' }), metric: kind ? { kind: kind as NonNullable<NonNullable<ZoomPriorityRule['priority']>['metric']>['kind'], multiplier: 1, rounding: 'floor' } : undefined } }); }}>{<option value="">{webMessage('web.ConfigStudio.519923c58619')}</option>}{metricKinds.map((kind) => <option key={kind} value={kind}>{kind === 'area' ? webMessage('web.ConfigStudio.5cf70b0cf922') : kind === 'length' ? webMessage('web.ConfigStudio.fcd53935fd79') : kind === 'partCount' ? webMessage('web.ConfigStudio.b22b4689b294') : webMessage('web.ConfigStudio.cfebebd08030')}</option>)}</select></HelpLabel>{rule.priority?.metric ? <><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.d68f27ac6d10')}<select className="mt-1 w-full rounded border px-2 py-1" value={rule.priority?.mode ?? 'replace'} onChange={(event) => updateRule({ ...rule, priority: { ...rule.priority!, mode: event.target.value as NonNullable<ZoomPriorityRule['priority']>['mode'] } })}><option value="replace">{webMessage('web.ConfigStudio.fd3a53ba3021')}</option><option value="add">{webMessage('web.ConfigStudio.4060283c4888')}</option></select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.205f148340dd')} value={rule.priority.metric.multiplier} onChange={(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, multiplier: value ?? 1 } } })} /><NumberField label={webMessage('web.ConfigStudio.369e872533e7')} value={rule.priority.metric.divisor} min={0.0001} onChange={(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, divisor: value } } })} />{rule.priority.metric.kind === 'field' ? <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.918d58677e8e')}<select className="mt-1 w-full rounded border px-2 py-1" value={rule.priority.metric.field ?? ''} onChange={(event) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, field: event.target.value } } })}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel> : null}</> : null}</div>{rule.priority?.metric ? <div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.aeb38c600a37')} value={rule.priority.metric.min} onChange={(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, min: value } } })} /><NumberField label={webMessage('web.ConfigStudio.e3693e5a7160')} value={rule.priority.metric.max} onChange={(value) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, max: value } } })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.8c05a1c40f62')}<select className="mt-1 w-full rounded border px-2 py-1" value={rule.priority.metric.rounding} onChange={(event) => updateRule({ ...rule, priority: { ...rule.priority!, metric: { ...rule.priority!.metric!, rounding: event.target.value as NonNullable<NonNullable<ZoomPriorityRule['priority']>['metric']>['rounding'] } } })}><option value="none">{webMessage('web.ConfigStudio.46291b35324b')}</option><option value="floor">{webMessage('web.ConfigStudio.2db59b7b2c50')}</option><option value="round">{webMessage('web.ConfigStudio.9c09e447599c')}</option><option value="ceil">{webMessage('web.ConfigStudio.2534ac6ed23d')}</option></select></HelpLabel></div> : null}</section>
        {pointLike ? <NativeSymbolSettings rule={rule} onChange={updateRule} /> : null}<LabelPlacementSettings rule={rule} onChange={updateRule} allowDecoration={geometry === 'Point' && style.symbolVisibility !== 'withLabel' && rule.representation !== 'labelOnly'} /><ConditionalOverridesEditor config={config} path={path} geometry={geometry} rule={rule} onChange={updateRule} />
        <RenderRuleExtensionsEditor geometry={geometry} rule={rule} onChange={updateRule} config={config} sourcePath={path} fields={fields} /><CollisionMetricEditor rule={rule} onChange={updateRule} fields={fields} /><ExtraRuleSettings rule={rule} onChange={updateRule}  config={config} geometry={geometry} /><RuleInteractionSettings rule={rule} baseline={(config.engine ?? createV32EngineDefaults()).interactionBaselines[geometry]} onChange={updateRule} />
      </div></LazyDetails>;
    })}
    <button type="button" className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-sm" onClick={append}><Plus className="h-4 w-4" />{webMessage('web.ConfigStudio.393ac6a7c433')}</button>
  </section>;
}

// The former component is retained only as a migration reference.  The
// author-facing editor below is deliberately structured around one inclusive
// Zoom rule at a time, so no global geometry/style values can silently leak
// between low- and high-zoom BUD/ROD/ISG states.
void LegacyRenderRuleEditor;

const labelPlacementOptions: Array<[string, string]> = [
  ['center', webMessage('web.ConfigStudio.260cca3889c2')], ['N', webMessage('web.ConfigStudio.3e9f8413bca1')], ['S', webMessage('web.ConfigStudio.b399f3748fa2')], ['E', webMessage('web.ConfigStudio.1cf1d4d0b24b')], ['W', webMessage('web.ConfigStudio.6a24b14f33c7')],
  ['NE', webMessage('web.ConfigStudio.ddf11974a72b')], ['NW', webMessage('web.ConfigStudio.fef304a69096')], ['SE', webMessage('web.ConfigStudio.eae5305a5c76')], ['SW', webMessage('web.ConfigStudio.8537c17b8e3e')],
  ['aboveLine', webMessage('web.ConfigStudio.cd4c04ad95ba')], ['belowLine', webMessage('web.ConfigStudio.02bc760117f1')], ['near', webMessage('web.ConfigStudio.8b84c359fab3')],
];

/** Native r5 rule authoring surface.  Every visual value lives in exactly one
 * inclusive logical Zoom interval.  Geometry interaction triggers use each c15 rule; historical contracts retain
 * the GeometryProfile, and common hover/selected/edit/delete styling stays
 * in the engine baseline, as agreed in the V3.2 contract. */
export function RenderRuleEditor({ config, path, geometry, profile, onChange, retainedStyles }: { config: ConfigPackageV3; path: ClassificationPath; geometry: GeometryKind; profile: GeometryProfile; onChange: (value: GeometryProfile) => void; retainedStyles?: RepresentationDrafts }) {
  const settingRoot='nodes/'+(config.nodes.find(node=>node.path===path)?.nodeId??config.nodes.find(node=>classificationPathKey(node.path)===classificationPathKey(path))?.nodeId)+'/geometryProfiles/'+geometry;
  const rules = profile.zoomPriority.rules;
  const fields = allFieldKeys(config, path);
  const representations: Array<[ZoomPriorityRule['representation'], string]> = geometry === 'Polygon'
    ? [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['point', webMessage('web.ConfigStudio.22b60aa9ac81')], ['geometry', webMessage('web.ConfigStudio.fd4c3a8ed03f')], ...(config.contractRevision>=19 ? [['geometryWithPoint',webMessage('web.ConfigStudio.6f166b95cafe')] as [ZoomPriorityRule['representation'],string]] : []), ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]]
    : geometry === 'LineString'
      ? [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['point', webMessage('web.ConfigStudio.be1e3243a997')], ['geometry', webMessage('web.ConfigStudio.fbfd841f15a9')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]]
      : [['hidden', webMessage('web.ConfigStudio.145219e726b8')], ['geometry', webMessage('web.ConfigStudio.f15088738c1e')], ['labelOnly', webMessage('web.ConfigStudio.70d0c8c9f022')]];
  const representationDrafts=useRef(new Map<string,RenderStyle>());
  const [modifierNotice,setModifierNotice]=useState('');
  const updateRule = (id: string, patch: Partial<ZoomPriorityRule>) => onChange({
    ...profile,
    zoomPriority: { rules: rules.map((rule) => {
      if (rule.id !== id) return rule;
      let merged = { ...rule, ...patch };
      if (config.contractRevision >= 19 && patch.representation !== undefined && patch.representation !== rule.representation) {
        if (repairPointBehavior(rule, geometry).problem) return rule;
        merged.style = changeC19Representation(rule, patch.representation, geometry, retainedStyles ?? representationDrafts.current, defaultStyle(geometry), defaultStyle('Point'));
      } else if(config.contractRevision>=12&&patch.representation!==undefined&&patch.representation!==rule.representation){
        const priorKind=geometry==='Point'||rule.representation==='point'?'point':rule.representation==='geometryWithPoint'?'composite':'path', nextKind=geometry==='Point'||patch.representation==='point'?'point':patch.representation==='geometryWithPoint'?'composite':'path';
        if(rule.style)representationDrafts.current.set(rule.id+':'+priorKind,structuredClone(rule.style));
        if(patch.representation==='hidden')merged.style=undefined;
        else {const prior=representationDrafts.current.get(rule.id+':'+nextKind); if(prior)merged.style=structuredClone(prior);else if(nextKind==='point')merged.style=r12PointStyle(rule.style??defaultStyle(geometry));else {const own=rule.style?.pointSymbol;merged.style=own?{...(own.kind==='shape'?own.shape:own.fallback)}:defaultStyle(geometry);}}
      }
      if(config.contractRevision>=14&&patch.representation!==undefined&&patch.representation!==rule.representation)merged=prepareRenderRule(merged,geometry,config.contractRevision);
      if(config.contractRevision>=19&&patch.logic&&merged.label){
        const result=clearUnsupportedLabelModifiers(geometry,merged.label,logicExtensions(resolveLogicModules(config,geometry,merged)));
        merged={...merged,label:result.label};
        if(result.cleared.length)setModifierNotice(webMessage('web.ConfigStudio.3b0922e8b405')+result.cleared.map(key=>({bold:'粗体',italic:'斜体',underline:'下划线'}[key])).join('、'));
      }
      if (config.contractRevision < 7) return merged;
      const { minZoom: _min, maxZoom: _max, minExclusive: _mi, maxExclusive: _ma, conditionalOverrides: _branches, ...body } = merged;
      const range = renderRuleRange(merged);
      return { ...body,...(config.contractRevision>=14&&merged.conditionalOverrides?{conditionalOverrides:merged.conditionalOverrides}:{}), when: { ...merged.when, zoom: { min: Object.prototype.hasOwnProperty.call(patch, 'minZoom') ? patch.minZoom! : range.min, max: Object.prototype.hasOwnProperty.call(patch, 'maxZoom') ? patch.maxZoom! : range.max } } };
    }) },
  });
  const replaceRule = (next: ZoomPriorityRule) => updateRule(next.id, next);
  const append = () => {
    const last = rules[rules.length - 1] ?? defaultRenderRule(geometry);
    const min = Math.max(0, Math.trunc(last.minZoom ?? 0));
    const max = Math.min(8, Math.trunc(last.maxZoom ?? 8));
    if (min >= max) return;
    const split = Math.floor((min + max) / 2);
    const copy = clone(last);
    copy.id = uid('render'); copy.minZoom = split + 1; copy.maxZoom = max;
    onChange({ ...profile, zoomPriority: { rules: rules.map((rule) => rule.id === last.id ? { ...rule, maxZoom: split } : rule).concat(copy) } });
  };
  return <section className="cm-panel space-y-3"><div><h4 className="font-semibold">{webMessage('web.ConfigStudio.d2006dfd6c8a')}</h4><p className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.af3988672990')}</p>{modifierNotice?<p role="status" className="text-xs text-amber-800">{modifierNotice}</p>:null}</div>
    <RuleChooser key={settingRoot} rules={rules} scope={config.projectId+'/'+settingRoot}/>
    {rules.map((storedRule, index) => {
      const range = renderRuleRange(storedRule);
      const rule = config.contractRevision >= 7 ? { ...storedRule, minZoom: range.min, maxZoom: range.max } : storedRule;
      const repair = config.contractRevision >= 19 ? repairPointBehavior(rule, geometry) : {};
      const style = rule.style ?? defaultStyle(geometry);
      const label = rule.label ?? defaultLabel(geometry);
      const visual = label.style ?? { family: 'gm-outline' as const, size: 14 };
      const pointLike = geometry === 'Point' || rule.representation === 'point';
      const supportsFill = pointLike || geometry === 'Polygon';
      const setStyle = (patch: Partial<RenderStyle>) => updateRule(rule.id, { style: { ...style, ...patch } });
      const setLabel = (patch: Partial<typeof label>) => updateRule(rule.id, { label: { ...label, ...patch } });
      return <RulePreviewScope key={rule.id} ruleId={rule.id} geometry={geometry}><LazyDetails data-fold-key={`rule:${rule.id}`} data-setting-path={settingRoot+'/rules/'+rule.id} className="cm-item cm-render-rule"><summary className="cursor-pointer font-medium"><RenderRuleTitle rule={rule} index={index} /></summary><div className="mt-3 space-y-3"><RuleVisuals path={path} geometry={geometry} id={rule.id}/>
        <section aria-label={webMessage('web.ConfigStudio.ae170ac0f7fa')} className="cm-subsection"><h5 className="text-sm font-medium">{webMessage('web.ConfigStudio.ae170ac0f7fa')}</h5><div className="cm-rule-range"><NumberField label={webMessage('web.ConfigStudio.9cf91eab4384')} value={rule.minZoom} min={0} max={8} onChange={(value) => updateRule(rule.id, { minZoom: value })} /><span className="cm-zoom-join text-sm">{webMessage('web.ConfigStudio.ca1eecec5563')}</span><NumberField label={webMessage('web.ConfigStudio.ab821309f4ef')} value={rule.maxZoom} min={0} max={8} onChange={(value) => updateRule(rule.id, { maxZoom: value })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.fe4dd04022cc')}<select className="mt-1 w-full rounded border px-2 py-1" value={rule.representation ?? 'geometry'} onChange={(event) => updateRule(rule.id, { representation: event.target.value as ZoomPriorityRule['representation'] })}>{representations.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></HelpLabel>{rules.length > 1 ? <button type="button" className="mt-5 text-xs text-rose-700" onClick={() => onChange({ ...profile, zoomPriority: { rules: rules.filter((item) => item.id !== rule.id) } })}>{webMessage('web.ConfigStudio.2f9daa828907')}</button> : <span />}</div>{config.contractRevision >= 7 ? <RenderFieldConditionsEditor config={config} path={path} value={rule.when?.fields} onChange={fields => replaceRule({ ...rule, when: { zoom: renderRuleRange(rule), ...(fields ? { fields } : {}) } })} /> : <ConditionalOverridesEditor config={config} path={path} geometry={geometry} rule={rule} onChange={replaceRule} />}</section>
        {repair.problem || repair.style ? <div role="alert" className="cm-subsection text-sm text-rose-800">
          <p>{repair.problem ?? '此规则含旧版切换遗留的顶层符号设置。修复后可重新核验并预览。'}</p>
          {repair.style ? <button type="button" className="mt-2 rounded border bg-white px-3 py-1" onClick={() => updateRule(rule.id, { style: repair.style })}>{webMessage('web.ConfigStudio.d9cb208b79db')}</button> : null}
        </div> : null}
        {config.contractRevision>=15?<RuleInteractionEditor geometry={geometry} profile={profile} rule={rule} onChange={replaceRule}/>:null}
        {rule.representation !== 'hidden' ? config.contractRevision >= 12 && pointLike ? <PointSymbolEditor config={config} path={path} fields={resolveSelectableFields(config,path)} geometry={geometry} ruleId={rule.id} value={style} onChange={style => updateRule(rule.id,{style})} /> : <section className="cm-subsection"><h5 className="font-medium">{rule.representation==='geometryWithPoint'?webMessage('web.ConfigStudio.40b2d00aab76'):webMessage('web.ConfigStudio.0dd8e40ab20f')}</h5><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.0dd8e40ab20f')}<select className="mt-1 w-full rounded border px-2 py-1" value={pointLike ? style.pointShape ?? 'circle' : style.dashPreset ?? 'solid'} onChange={(event) => setStyle(pointLike ? { pointShape: event.target.value as RenderStyle['pointShape'] } : { dashPreset: event.target.value as RenderStyle['dashPreset'] })}>{pointLike ? <><option value="circle">{webMessage('web.ConfigStudio.30b3ccaf8699')}</option><option value="square">{webMessage('web.ConfigStudio.2753766d18e2')}</option><option value="triangle">{webMessage('web.ConfigStudio.4ebd4c277c16')}</option><option value="regular4">{webMessage('web.ConfigStudio.3379dba0f10b')}</option><option value="regular5">{webMessage('web.ConfigStudio.d664a7855c05')}</option><option value="regular6">{webMessage('web.ConfigStudio.8d27753418ba')}</option></> : <><option value="solid">{webMessage('web.ConfigStudio.9ceb2a3dc40c')}</option><option value="dash">{webMessage('web.ConfigStudio.29ef2bed9bd4')}</option><option value="dotDash">{webMessage('web.ConfigStudio.4be0361c2b7b')}</option><option value="dotDotDash">{webMessage('web.ConfigStudio.1af9699bd100')}</option></>}</select></HelpLabel>{pointLike ? <NumberField label={webMessage('web.ConfigStudio.84518851d33f')} value={style.size} min={1} onChange={(value) => setStyle({ size: value })} /> : null}<NumberField label={webMessage('web.ConfigStudio.43e14f837aea')} value={style.weight} min={0} step={0.5} onChange={(value) => setStyle({ weight: value })} />{geometry !== 'Point' ? <><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.bbac67188fb1')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.lineCap ?? 'round'} onChange={(event) => setStyle({ lineCap: event.target.value as RenderStyle['lineCap'] })}><option value="round">{webMessage('web.ConfigStudio.82d06faea185')}</option><option value="butt">{webMessage('web.ConfigStudio.2527ecf9122b')}</option><option value="square">{webMessage('web.ConfigStudio.4a5ff677e1db')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.a133956ab207')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.lineJoin ?? 'round'} onChange={(event) => setStyle({ lineJoin: event.target.value as RenderStyle['lineJoin'] })}><option value="round">{webMessage('web.ConfigStudio.82d06faea185')}</option><option value="miter">{webMessage('web.ConfigStudio.87e5b2dc0aea')}</option><option value="bevel">{webMessage('web.ConfigStudio.2a36884e2075')}</option></select></HelpLabel></> : null}</div><div className="mt-2 cm-flex-grid gap-2"><ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.ConfigStudio.adcb8080365d')} value={style.stroke ?? { mode: 'fixed', color: '#334155' }} onChange={(stroke) => setStyle({ stroke })} />{supportsFill ? <ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.ConfigStudio.c665c53f5d88')} value={style.fill ?? { mode: 'fixed', color: '#334155' }} onChange={(fill) => setStyle({ fill })} /> : null}</div><div className="mt-2 cm-flex-grid gap-2"><OpacityField label={webMessage('web.ConfigStudio.6a609ce68c0e')} value={style.strokeOpacity} onChange={(value) => setStyle({ strokeOpacity: value })} />{supportsFill ? <OpacityField label={webMessage('web.ConfigStudio.a2b505e644bc')} value={style.fillOpacity ?? (geometry === 'Polygon' ? 0.24 : 0.88)} onChange={(value) => setStyle({ fillOpacity: value })} /> : null}</div>{!pointLike?<HaloEditor config={config} path={path} fields={fields} polygon={geometry==='Polygon'} value={style.halo} onChange={halo=>setStyle({halo})}/>:null}{pointLike ? <LazyDetails className="mt-2 rounded border border-slate-200 bg-slate-50 p-2"><summary className="cursor-pointer text-xs font-medium">{webMessage('web.ConfigStudio.385bcc0556de')}</summary><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-xs"><input type="checkbox" checked={Boolean(style.icon)} onChange={(event) => setStyle({ icon: event.target.checked ? { source: fields.find((field) => /icon|image|picture/i.test(field)) ?? fields[0] ?? 'iconUrl', size: [32, 32], anchor: [16, 16], fallback: 'circle' } : undefined })} />{webMessage('web.ConfigStudio.c591e42c7720')}</HelpLabel>{style.icon ? <><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.73c6b81270dd')}<select className="mt-1 w-full rounded border px-2 py-1" value={style.icon.source} onChange={(event) => setStyle({ icon: { ...style.icon!, source: event.target.value } })}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.927edf3653a6')} value={style.icon.size[0]} min={1} onChange={(value) => setStyle({ icon: { ...style.icon!, size: [value ?? 32, style.icon!.size[1]] } })} /><NumberField label={webMessage('web.ConfigStudio.4d442edfbd23')} value={style.icon.size[1]} min={1} onChange={(value) => setStyle({ icon: { ...style.icon!, size: [style.icon!.size[0], value ?? 32] } })} /></> : null}</div></LazyDetails> : null}{config.contractRevision>=19?<div className="cm-flex-grid gap-2"><SelectSetting label={webMessage('web.ConfigStudio.bbac67188fb1')} value={style.lineCap??'round'} choices={ [['round',webMessage('web.ConfigStudio.107a0f54d860')],['butt',webMessage('web.ConfigStudio.d10e4de92bde')],['square',webMessage('web.ConfigStudio.bdf230cbc515')]] } onChange={lineCap=>setStyle({lineCap})}/><SelectSetting label={webMessage('web.ConfigStudio.a133956ab207')} value={style.lineJoin??'round'} choices={ [['round',webMessage('web.ConfigStudio.22c4db09d8dc')],['miter',webMessage('web.ConfigStudio.2719727ee4f0')],['bevel',webMessage('web.ConfigStudio.80093525e6f2')]] } onChange={lineJoin=>setStyle({lineJoin})}/></div>:null}</section> : null}
        {config.contractRevision>=19&&rule.representation==='geometryWithPoint'&&style.midpoint?<section className="cm-subsection"><h5 className="font-medium">{webMessage('web.ConfigStudio.5f53a765e9f1')}</h5><PointSymbolEditor config={config} path={path} fields={resolveSelectableFields(config,path)} geometry={geometry} ruleId={rule.id+':midpoint'} value={style.midpoint} onChange={value=>value.pointSymbol&&setStyle({midpoint:{pointSymbol:value.pointSymbol}})} /></section>:null}
        {config.contractRevision>=19?<C19LabelEditor context={{config,path,fields:resolveSelectableFields(config,path)}} geometry={geometry} label={label} extensions={logicExtensions(resolveLogicModules(config,geometry,rule))} onChange={setLabel}/>: <section className="cm-subsection"><h5 className="font-medium">{webMessage('web.ConfigStudio.0981db0c6c2d')}</h5><div className="cm-flags mt-2"><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 pt-5 text-sm"><input type="checkbox" checked={label.visible} onChange={(event) => setLabel({ visible: event.target.checked })} />{webMessage('web.ConfigStudio.207d44510e48')}</HelpLabel></div><LabelAppearanceEditor config={config} path={path} fields={resolveSelectableFields(config,path)} value={visual} onChange={style => setLabel({style})} /><LabelSourceEditor label={label} fields={fields} onChange={setLabel} /><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.cf875d84b266')}<input className="mt-1 w-full rounded border px-2 py-1" value={(label.fallbackSources ?? []).join(', ')} placeholder={webMessage('web.ConfigStudio.cf4990e6e3e4')} onChange={(event) => setLabel({ fallbackSources: event.target.value.split(',').map((value) => value.trim()).filter(Boolean) })} /></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7e03931fe705')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.valueFormat ?? 'plain'} onChange={(event) => setLabel({ valueFormat: event.target.value as NonNullable<typeof label.valueFormat> })}><option value="plain">{webMessage('web.ConfigStudio.354b28c85333')}</option><option value="floorLabel">{webMessage('web.ConfigStudio.d943e5cdcc11')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7748f1612f3a')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.placement ?? (geometry === 'LineString' ? 'aboveLine' : 'center')} onChange={(event) => setLabel({ placement: event.target.value as NonNullable<typeof label.placement> })}>{labelPlacementOptions.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.e1a9a9783b11')} value={label.offsetX} onChange={(value) => setLabel({ offsetX: value })} /><NumberField label={webMessage('web.ConfigStudio.3dafc17f64cc')} value={label.offsetY} onChange={(value) => setLabel({ offsetY: value })} /></div><p className="mt-2 text-xs text-slate-500">{webMessage('web.ConfigStudio.59d603449d7f')}</p></section>}
        <section className="cm-subsection"><h5 className="font-medium">{webMessage('web.ConfigStudio.ec4a545589a1')}</h5><p className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.7ce3f6dc4388')}</p><div className="mt-2 cm-flex-grid gap-2"><NumberField label={webMessage('web.ConfigStudio.fd573ab0ba6d')} value={rule.geometryStack?.zLevel} min={0} max={9999} onChange={value => updateRule(rule.id, { geometryStack: { ...rule.geometryStack!, zLevel: value ?? 300 } })} /><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7c1444e05462')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.collision.role} onChange={e => setLabel({ collision: { ...label.collision, role: e.target.value as typeof label.collision.role } })}>{['ignore','soft','optional','important','required'].map(role => <option key={role}>{role}</option>)}</select></HelpLabel><NumberField label={webMessage('web.ConfigStudio.bdab8f0639bc')} value={label.collision.basePriority} onChange={value => setLabel({ collision: { ...label.collision, basePriority: value ?? 0 } })} /><NumberField label={webMessage('web.ConfigStudio.142adc32503d')} value={rule.priority?.base} onChange={value => updateRule(rule.id, { priority: { mode: 'add', ...rule.priority, base: value } })} /></div>{config.contractRevision>=19?<CollisionMetricEditor rule={rule} onChange={replaceRule} fields={fields}/>:null}</section>
        {config.contractRevision<19?<><NativeSymbolSettings rule={rule} onChange={replaceRule} allowOffsets={pointLike} /><LabelPlacementSettings rule={rule} onChange={replaceRule} allowDecoration={geometry === 'Point' && style.symbolVisibility !== 'withLabel' && rule.representation !== 'labelOnly'} /><CollisionMetricEditor rule={rule} onChange={replaceRule} fields={fields} /></>:null}

        {config.contractRevision >= 7 ? <GripOrderControls scope={`${classificationPathKey(path)}:${geometry}:rules`} index={index} count={rules.length} label={webMessage('web.ConfigStudio.1123245d1bed')} onMove={(from, to) => { const next = [...rules]; const [item] = next.splice(from, 1); next.splice(to, 0, item); onChange({ ...profile, zoomPriority: { rules: next } }); }} /> : null}
        {config.contractRevision>=19?<C19RuleLogicEditor config={config} path={path} fields={fields} geometry={geometry} rule={rule} onChange={replaceRule}/>:<><UnifiedRuleExtensions config={config} path={path} fields={fields} geometry={geometry} rule={rule} onChange={replaceRule} /><LazyDetails className="mt-2 rounded border p-2"><summary className="text-xs">{webMessage('web.ConfigStudio.f4f07f9a53d1')}<ModuleHelp title={webMessage('web.ConfigStudio.f4f07f9a53d1')} /></summary><p className="mt-1 text-xs">{webMessage('web.ConfigStudio.582127cc704e')}</p><pre className="mt-2 max-h-48 overflow-auto text-xs">{JSON.stringify({ global: config.engine?.renderDefaults?.[geometry] ?? {}, local: rule.extensions ?? {}, effective: resolveRenderExtensions(config, geometry, rule.extensions) },null,2)}</pre></LazyDetails></>}
      </div></LazyDetails></RulePreviewScope>;
    })}
    {config.contractRevision >= 7 ? <NewRenderRulePanel config={config} path={path} geometry={geometry} profile={profile} onAdd={rule => onChange({ ...profile, renderState:config.contractRevision>=9?'enabled':profile.renderState, zoomPriority: { rules: [...rules, rule] } })} /> : <button type="button" className="inline-flex items-center gap-1 rounded border bg-white px-3 py-1.5 text-sm" onClick={append}><Plus className="h-4 w-4" />{webMessage('web.ConfigStudio.0912020053cb')}</button>}
  </section>;
}

function GeometryEditor({ config, path, geometry, profile, onChange }: { config: ConfigPackageV3; path: ClassificationPath; geometry: GeometryKind; profile: GeometryProfile; onChange: (profile: GeometryProfile) => void }) {
  const [expanded, setExpanded] = useState(profile.enabled);
  const retainedStyles = useRef<RepresentationDrafts>(new Map());
  const triggers = profile.interaction?.triggers ?? {};
  const triggerLabels: Array<[keyof GeometryInteractionTriggers, string]> = geometry === 'Point'
    ? [['point', webMessage('web.ConfigStudio.dcaff0c54d4c')], ['label', webMessage('web.ConfigStudio.14c652decb40')]]
    : geometry === 'LineString' ? [['line', webMessage('web.ConfigStudio.dd7c5403068d')], ['label', webMessage('web.ConfigStudio.14c652decb40')]]
      : [['boundary', webMessage('web.ConfigStudio.888c821e70fc')], ['interior', webMessage('web.ConfigStudio.644cdf8dac99')], ['label', webMessage('web.ConfigStudio.14c652decb40')]];
  const toggle = (key: keyof GeometryInteractionTriggers, value: boolean) => onChange({ ...profile, interaction: { triggers: { ...triggers, [key]: value } } });
  return <article className="rounded-lg border bg-white"><header className="flex items-center gap-3 p-3"><button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setExpanded((value) => !value)}>{expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}<strong>{geometryLabel[geometry]}</strong><span className="text-xs text-slate-500">{profile.renderState==='unconfigured'?webMessage('web.ConfigStudio.066b0558644f'):''}{expanded ? webMessage('web.ConfigStudio.3c76422e0662') : webMessage('web.ConfigStudio.d8894cbeaf14')}</span></button><HelpLabel context="ConfigStudio" className="shrink-0 text-sm"><input type="checkbox" checked={profile.enabled} onChange={(event) => { onChange({ ...profile, enabled: event.target.checked }); if (event.target.checked) setExpanded(true); }} />{webMessage('web.ConfigStudio.c3ec0954ea1c')}</HelpLabel></header>{expanded ? <div className="space-y-3 border-t p-3">{config.contractRevision>=15?<section className="rounded border bg-slate-50 p-2"><h4 className="font-medium">{webMessage('web.ConfigStudio.8045abf9d32f')}</h4><HelpLabel context="ConfigStudio" className="mt-2 inline-flex items-center gap-1 text-sm"><input type="checkbox" checked={profile.allowMultipleParts} onChange={event=>onChange({...profile,allowMultipleParts:event.target.checked})}/>{webMessage('web.ConfigStudio.81a1940fabe3')}</HelpLabel></section>:<section className="rounded border bg-slate-50 p-2"><h4 className="font-medium">{webMessage('web.ConfigStudio.f480232d6a2e')}</h4><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1 text-sm"><input type="checkbox" checked={profile.allowMultipleParts} onChange={(event) => onChange({ ...profile, allowMultipleParts: event.target.checked })} />{webMessage('web.ConfigStudio.81a1940fabe3')}</HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.1821ae192b56')}<select disabled={!profile.allowMultipleParts} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={profile.anchor ?? 'featureBbox'} onChange={(event) => onChange({ ...profile, anchor: event.target.value as GeometryProfile['anchor'] })}><option value="featureBbox">{webMessage('web.ConfigStudio.00dd0639483f')}</option><option value="perPart">{webMessage('web.ConfigStudio.62c6938ebda9')}</option></select></HelpLabel><div className="flex flex-wrap gap-3 pt-5 text-xs">{triggerLabels.map(([key, text]) => <HelpLabel context="ConfigStudio" key={key}><input type="checkbox" checked={Boolean(triggers[key])} onChange={(event) => toggle(key, event.target.checked)} /> {text}</HelpLabel>)}</div></div></section>}<RenderRuleEditor config={config} path={path} geometry={geometry} profile={profile} onChange={onChange} retainedStyles={retainedStyles.current} /></div> : null}</article>;
}

export function LegacyFieldEditor({ config, node, onChange }: { config: ConfigPackageV3; node: CategoryNode; onChange: (node: CategoryNode) => void }) {
  const effective = resolveEffectiveFields(config, node.path);
  const local = new Set(node.fields.map((field) => field.fieldId));
  const add = () => onChange({ ...node, fields: [...node.fields, { fieldId: uid('field'), key: 'NewField', type: 'string', cardinality: 'single', input: 'text', labels: { zh: '新字段', en: 'New field' }, description: { zh: '', en: '' } }] });
  const update = (fieldId: string, patch: Partial<FieldDefinition>) => onChange({ ...node, fields: node.fields.map((field) => field.fieldId === fieldId ? { ...field, ...patch } : field) });
  const addOverride = (field: FieldDefinition) => onChange({ ...node, fields: [...node.fields, { ...clone(field), fieldId: uid('field-override'), overrideOf: field.key }] });
  return <section><div className="mb-2 flex items-center justify-between"><div><h3 className="font-semibold">{webMessage('web.ConfigStudio.3c183f6549ca')}</h3><p className="text-xs text-slate-500">{webMessage('web.ConfigStudio.87aab911d775')}</p></div><button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" onClick={add}><Plus className="h-4 w-4" />{webMessage('web.ConfigStudio.09dc8cd2d64e')}</button></div><div className="space-y-2">{effective.map((field) => {
    const isLocal = local.has(field.fieldId);
    const disabled = !isLocal;
    return <article key={field.fieldId} className="rounded border bg-white p-2"><div className="cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.2b018f9b1038')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.key} onChange={(event) => update(field.fieldId, { key: event.target.value })} /></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.df49776bfd52')}<select disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.type} onChange={(event) => update(field.fieldId, { type: event.target.value as FieldDefinition['type'] })}>{['string', 'number', 'boolean', 'enum', 'json', 'reference',...(config.contractRevision>=26?['nested']:[])].map((type) => <option key={type}>{type}</option>)}</select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.8971c481fdf3')}<select disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.cardinality} onChange={(event) => update(field.fieldId, { cardinality: event.target.value as FieldDefinition['cardinality'] })}><option value="single">{webMessage('web.ConfigStudio.d4e0a844b3bd')}</option><option value="multiple">{webMessage('web.ConfigStudio.ff7186a6f52c')}</option></select></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.fbde30090b4d')}<select disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.input} onChange={(event) => update(field.fieldId, { input: event.target.value as FieldDefinition['input'] })}>{['text', 'textarea', 'select', 'toggle', 'json', 'featureSearch', 'table',...(config.contractRevision>=26?['nested']:[])].map((input) => <option key={input}>{input}</option>)}</select></HelpLabel><HelpLabel context="ConfigStudio" className="pt-5 text-sm"><input disabled={disabled} type="checkbox" checked={Boolean(field.required)} onChange={(event) => update(field.fieldId, { required: event.target.checked })} />{webMessage('web.ConfigStudio.c36e90edc451')}</HelpLabel>{isLocal ? <button type="button" className="mt-5 text-xs text-rose-700" onClick={() => onChange({ ...node, fields: node.fields.filter((item) => item.fieldId !== field.fieldId) })}>{webMessage('web.ConfigStudio.2f9daa828907')}</button> : <button type="button" className="mt-5 text-xs text-blue-700" onClick={() => addOverride(field)}>{webMessage('web.ConfigStudio.4d8455181049')}</button>}</div><div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7dde74d9ba7e')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.labels.zh} onChange={(event) => update(field.fieldId, { labels: { ...field.labels, zh: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.f98f26071e1f')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.labels.en} onChange={(event) => update(field.fieldId, { labels: { ...field.labels, en: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.1d2823bcc69a')}<textarea disabled={disabled} className="mt-1 min-h-16 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.description.zh} onChange={(event) => update(field.fieldId, { description: { ...field.description, zh: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.fdca76d35fa6')}<textarea disabled={disabled} className="mt-1 min-h-16 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.description.en} onChange={(event) => update(field.fieldId, { description: { ...field.description, en: event.target.value } })} /></HelpLabel></div>{field.type === 'enum' ? <HelpLabel context="ConfigStudio" className="mt-2 block text-xs">{webMessage('web.ConfigStudio.1bf0939bb110')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={(field.options ?? []).map((option) => option.value).join(', ')} onChange={(event) => update(field.fieldId, { options: event.target.value.split(',').map((item) => item.trim()).filter(Boolean).map((value) => ({ value, label: { zh: value, en: '' } })) })} /></HelpLabel> : null}</article>;
  })}</div></section>;
}

/** Existing presets on an untyped parent remain editable without declaring a
 * geometry that would constrain differently typed descendants. */
function ParentGeometryPresets({config,node,onChange}:{config:ConfigPackageV3;node:CategoryNode;onChange:(geometry:GeometryKind,profile:GeometryProfile)=>void}) {
  const presets=geometries.filter(geometry=>node.geometryProfiles[geometry]);
  if(!presets.length)return <p className="mt-2 rounded border border-dashed p-3 text-sm text-slate-500">{webMessage('web.ConfigStudio.55cc3e2202fb')}</p>;
  return <div className="mt-2 space-y-2"><p className="text-sm text-slate-500">{webMessage('web.ConfigStudio.0f3055294441')}</p>{presets.map(geometry=><LazyDetails key={geometry} data-fold-key={'geometry-prefab:'+node.nodeId+':'+geometry} data-setting-path={'nodes/'+node.nodeId+'/geometryProfiles/'+geometry} className="cm-subsection"><summary>{geometryLabel[geometry]}{webMessage('web.ConfigStudio.b0512310954a')}</summary><GeometryEditor config={config} path={node.path} geometry={geometry} profile={node.geometryProfiles[geometry]!} onChange={profile=>onChange(geometry,profile)}/></LazyDetails>)}</div>;
}

function FieldCard({ inline=false, config, field, local, onUpdate, onDelete, onOverride, order, contractRevision=8 }: { inline?:boolean; order?:React.ReactNode;config:ConfigPackageV3; field: FieldDefinition; local: boolean; contractRevision?:number; onUpdate: (patch: Partial<FieldDefinition>) => void; onDelete: () => void; onOverride: () => void }) {
  const disabled = !local;
  const scope = fieldScope(field);
  const shortKey = fieldShortKey(field);
  const setShortKey = (next: string) => onUpdate({ key: scope === 'root' ? next : `${scope}.${next}`, scope });
  const body = <>
    <div className="cm-field-identity grid min-w-0 gap-2">{inline && <><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.7dde74d9ba7e')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.labels.zh} onChange={(event) => onUpdate({ labels: { ...field.labels, zh: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.f98f26071e1f')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.labels.en} onChange={(event) => onUpdate({ labels: { ...field.labels, en: event.target.value } })} /></HelpLabel></>}
      <HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.2b018f9b1038')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={shortKey} onChange={(event) => setShortKey(event.target.value)} /></HelpLabel>
      <HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.df49776bfd52')}<select disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.type} onChange={(event) => onUpdate({ type: event.target.value as FieldDefinition['type'],...(event.target.value==='nested'?{input:'nested',cardinality:'single',valueSchema:field.valueSchema??{type:'object',properties:{}}}:{}) })}>{['string', 'number', 'boolean', 'enum', 'json', 'reference',...(config.contractRevision>=26?['nested']:[])].map((type) => <option key={type} value={type}>{type}</option>)}</select></HelpLabel>
      <HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.8971c481fdf3')}<select disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.cardinality} onChange={(event) => onUpdate({ cardinality: event.target.value as FieldDefinition['cardinality'] })}><option value="single">{webMessage('web.ConfigStudio.d4e0a844b3bd')}</option><option value="multiple">{webMessage('web.ConfigStudio.ff7186a6f52c')}</option></select></HelpLabel>
      <HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.fbde30090b4d')}<select disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.input} onChange={(event) => onUpdate({ input: event.target.value as FieldDefinition['input'] })}>{['text', 'textarea', 'select', 'toggle', 'json', 'featureSearch', 'table',...(config.contractRevision>=26?['nested']:[])].map((input) => <option key={input} value={input}>{input}</option>)}</select></HelpLabel>
    </div>
    <div className="cm-field-actions cm-action-bar rounded bg-slate-50 px-2 py-1.5 text-sm">
      <HelpLabel context="ConfigStudio" className="inline-flex items-center gap-1"><input disabled={disabled} type="checkbox" checked={Boolean(field.required)} onChange={(event) => onUpdate({ required: event.target.checked })} />{webMessage('web.ConfigStudio.11da9dc44285')}</HelpLabel>
      {local ? <button type="button" className="ml-auto text-xs text-rose-700" onClick={onDelete}>{webMessage('web.ConfigStudio.2f9daa828907')}</button> : <button type="button" disabled={field.inheritance==='sealed'} className="ml-auto text-xs text-blue-700 disabled:text-slate-400" onClick={onOverride}>{field.inheritance==='sealed'?webMessage('web.ConfigStudio.6f394b165850'):webMessage('web.ConfigStudio.4d8455181049')}</button>}
    </div>
    <div className="mt-2 cm-flex-grid min-w-0 gap-2">{!inline && <><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.7dde74d9ba7e')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.labels.zh} onChange={(event) => onUpdate({ labels: { ...field.labels, zh: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.f98f26071e1f')}<input disabled={disabled} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.labels.en} onChange={(event) => onUpdate({ labels: { ...field.labels, en: event.target.value } })} /></HelpLabel></>}{inline ? <details className="sd-desc" data-fold-transient><summary>补充说明</summary><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.1d2823bcc69a')}<textarea disabled={disabled} className="mt-1 min-h-16 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.description.zh} onChange={(event) => onUpdate({ description: { ...field.description, zh: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.fdca76d35fa6')}<textarea disabled={disabled} className="mt-1 min-h-16 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.description.en} onChange={(event) => onUpdate({ description: { ...field.description, en: event.target.value } })} /></HelpLabel></details> : <><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.1d2823bcc69a')}<textarea disabled={disabled} className="mt-1 min-h-16 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.description.zh} onChange={(event) => onUpdate({ description: { ...field.description, zh: event.target.value } })} /></HelpLabel><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.fdca76d35fa6')}<textarea disabled={disabled} className="mt-1 min-h-16 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={field.description.en} onChange={(event) => onUpdate({ description: { ...field.description, en: event.target.value } })} /></HelpLabel></>}</div><TableOptionsEditor config={config} value={field} disabled={disabled} allowFieldBinding={false} onChange={owner=>onUpdate({options:owner.options,optionTable:owner.optionTable,optionsTableId:owner.optionsTableId,optionValueType:owner.optionValueType})} />{contractRevision>=21?<fieldset disabled={disabled}><HelpLabel context="ConfigStudio"><input type="checkbox" checked={field.format==='table'} onChange={e=>onUpdate(e.target.checked?{format:'table',input:'table',type:'json',cardinality:'single',table:field.table??{columns:[]}}:{format:'plain',input:'text',table:undefined})}/>{webMessage('web.ConfigStudio.3b1d2dde899f')}</HelpLabel>{field.format==='table'?<TableDefinitionEditor value={field.table} onChange={table=>onUpdate({table})}/>:null}</fieldset>:null}<FieldAdvancedSettings config={config} contractRevision={contractRevision} field={field} disabled={disabled} onChange={onUpdate} /></>;
  if(inline)return <section className="sd-card">
    <header><b>{field.labels.zh || field.key}</b><code>{local?'当前分类':'继承字段'}</code>{order}</header>
    {body}
  </section>;
  return <LazyDetails data-fold-key={`field:${field.fieldId}`} aria-label={webMessage('web.ConfigStudio.9263081cb583',{value0:String(field.key)})} className="cm-item cm-field-definition"><summary className="flex cursor-pointer items-center gap-2 font-medium">{field.key}{order}</summary>{body}</LazyDetails>;
}

function FieldEditor({ modern,identity,config, node, onChange }: { modern?:boolean;identity?:boolean; config: ConfigPackageV3; node: CategoryNode; onChange: (node: CategoryNode) => void }) {
  const effective = resolveEffectiveFields(config, node.path);
  const local = new Set(node.fields.map((field) => field.fieldId));
  const levels: Array<keyof ClassificationPath> = ['class', 'kind', 'skind', 'skind2'];
  const update = (fieldId: string, patch: Partial<FieldDefinition>) => onChange({ ...node, fields: node.fields.map((field) => field.fieldId === fieldId ? { ...field, ...patch } : field) });
  const updateClassificationLabel = (level: keyof ClassificationPath, language: 'zh' | 'en', value: string) => {
    const current = node.classificationLabels?.[level] ?? { zh: String(node.path[level] ?? ''), en: '' };
    onChange({
      ...node,
      classificationLabels: {
        ...node.classificationLabels,
        [level]: { ...current, [language]: value },
      },
    });
  };
  const add = (scope: 'root' | 'tags' | 'extensions') => {
    const base = 'NewField';
    const key = scope === 'root' ? base : `${scope}.${base}`;
    const fieldId=uid('field');openAddedSetting('field:'+fieldId);
    onChange({ ...node, fields: [...node.fields, { fieldId, key, scope, type: 'string', cardinality: 'single', input: 'text', labels: { zh: '新字段', en: '' }, description: { zh: '', en: '' } }] });
    return fieldId;
  };
  const visibleFields=effective.filter(field=>{
    const scope=fieldScope(field);
    return scope==='root'||(field.key!==scope&&field.key!==`${scope}.`);
  });
  const renderCard=(field:FieldDefinition)=>{
    const scope=fieldScope(field);
    const fields=visibleFields.filter(item=>fieldScope(item)===scope);
    const isLocal=local.has(field.fieldId);
        return <FieldCard inline={modern} order={<FoldOrderControls scope={'fields:'+node.nodeId+':'+scope} container={scope} id={field.fieldId} label={field.key} index={fields.filter(item=>local.has(item.fieldId)).findIndex(item=>item.fieldId===field.fieldId)} count={fields.filter(item=>local.has(item.fieldId)).length} disabled={!isLocal} onMove={move=>{const next=[...node.fields],from=next.findIndex(item=>item.fieldId===move.from);if(from<0)return;const [item]=next.splice(from,1),to=next.findIndex(item=>item.fieldId===move.to);if(to<0)return;next.splice(to+(move.after?1:0),0,item);onChange({...node,fields:next});}} onStep={offset=>{const group=fields.filter(item=>local.has(item.fieldId)),at=group.findIndex(item=>item.fieldId===field.fieldId),target=group[at+offset];if(!target)return;const next=[...node.fields],a=next.findIndex(item=>item.fieldId===field.fieldId),b=next.findIndex(item=>item.fieldId===target.fieldId);[next[a],next[b]]=[next[b],next[a]];onChange({...node,fields:next});}}/>} config={config} contractRevision={config.contractRevision} key={field.fieldId} field={field} local={isLocal} onUpdate={(patch) => update(field.fieldId, patch)} onDelete={() => onChange({ ...node, fields: node.fields.filter((item) => item.fieldId !== field.fieldId) })} onOverride={() => onChange({ ...node, fields: [...node.fields, { ...clone(field), fieldId: uid('field-override'), overrideOf: field.key }] })} />;
  };
  if(modern&&!identity)return <FieldDeck key={node.nodeId} fields={visibleFields} local={local} render={renderCard} add={add}/>;

  const renderScope = (scope: 'root' | 'tags' | 'extensions', title: string, detail: string) => {
    const fields = effective.filter((field) => fieldScope(field) === scope && !(scope !== 'root' && (field.key === scope || field.key === `${scope}.`)));
    return <section key={scope} aria-label={webMessage('web.ConfigStudio.ee305db82468',{value0:String(scope)})} className="cm-panel cm-field-group">
      <div className="cm-panel-heading">
        <div><h4 className="font-medium">{title}</h4><p className="text-xs text-slate-500">{detail}</p></div>
        <button type="button" className="inline-flex items-center gap-1 rounded border bg-white px-2 py-1 text-sm" onClick={() => add(scope)}><Plus className="h-4 w-4" />{webMessage('web.ConfigStudio.09dc8cd2d64e')}</button>
      </div>
      {fields.length ? <div className="mt-2 space-y-2">{fields.map(renderCard)


      }</div> : <p className="mt-2 text-xs text-slate-500">{webMessage('web.ConfigStudio.bbfca3c90104')}</p>}
    </section>;
  };
  return <section className="cm-panel">
    {!modern&&<div className="cm-panel-heading"><div><h3 className="font-semibold">{webMessage('web.ConfigStudio.d527465f1e93')}</h3><p className="text-xs text-slate-500">{webMessage('web.ConfigStudio.b1e2d6b68b12')}</p></div></div>}
    <section className="cm-subsection"><h4 className="font-medium">{webMessage('web.ConfigStudio.97d17c76512d')}</h4><p className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.07acd39722f8')}</p><div className="mt-2 space-y-3">{levels.filter((level) => Boolean(node.path[level])).map((level) => {
      const label = node.classificationLabels?.[level] ?? { zh: String(node.path[level] ?? ''), en: '' };
      return <div key={level} className="cm-flex-grid min-w-0 gap-2 rounded border bg-white p-2"><HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.e6f04ffbaa42')}<input disabled className="mt-1 w-full rounded border bg-slate-100 px-2 py-1" value={String(node.path[level] ?? '')} /></HelpLabel><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.7dde74d9ba7e')}<input disabled={level!==(['class','kind','skind','skind2'] as const)[pathDepth(node.path)-1]} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={label.zh} onChange={(event) => updateClassificationLabel(level, 'zh', event.target.value)} /></HelpLabel><HelpLabel context="ConfigStudio" className="min-w-0 text-xs">{webMessage('web.ConfigStudio.f98f26071e1f')}<input disabled={level!==(['class','kind','skind','skind2'] as const)[pathDepth(node.path)-1]} className="mt-1 w-full rounded border px-2 py-1 disabled:bg-slate-100" value={label.en} onChange={(event) => updateClassificationLabel(level, 'en', event.target.value)} /></HelpLabel></div>;
    })}</div></section>
    {!modern&&<div className="space-y-3">{renderScope('root', '顶级字段', '直接写入要素根对象。')}{renderScope('tags', 'tags（可选字段组）', '写入 tags.xxx；字段组本身不可删除。')}{renderScope('extensions', 'extensions（可选字段组）', '写入 extensions.xxx；字段组本身不可删除。')}</div>}
  </section>;
}

function EngineEditor({ engine, config, onChange, section }: { engine: ConfigEngineSettings; config: ConfigPackageV3; onChange: (next: ConfigEngineSettings) => void; section?: 'common'|'interaction' }) {
  const [geometry, setGeometry] = useState<GeometryKind>('Point');
  const baseline = engine.interactionBaselines[geometry];
  const updateState = (state: InteractionState, patch: Partial<typeof baseline[InteractionState]>) => onChange({ ...engine, interactionBaselines: { ...engine.interactionBaselines, [geometry]: { ...baseline, [state]: { ...baseline[state], ...patch } } } });
  const contextView = engine.contextView ?? { minZoom: 6, activationRadiusPx: 70, retainRadiusPx: 120 };
  return <LazyDetails className="cm-panel">
    <summary className="cursor-pointer font-medium">{section==='interaction'?webMessage('web.ConfigStudio.b292c30d1658'):webMessage('web.ConfigStudio.bc5f880d871b')}</summary>{section!=='interaction'?<>
    <div className="mt-1 flex flex-wrap items-center gap-2"><p className="mr-auto text-xs text-slate-600">{webMessage('web.ConfigStudio.40110b7a8d96')}</p></div>
    <div className="mt-2 cm-flex-grid gap-2">
      <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.c280d1fc09e9')}<input disabled className="mt-1 w-full rounded border bg-slate-100 px-2 py-1" value="World（活动世界自动赋值）" /></HelpLabel>
      <NumberField label={webMessage('web.ConfigStudio.4c651e0b7392')} value={engine.screenGateDefaults.polygonMinScreenAreaPx} min={0} onChange={(value) => onChange({ ...engine, screenGateDefaults: { ...engine.screenGateDefaults, polygonMinScreenAreaPx: value } })} />
      <NumberField label={webMessage('web.ConfigStudio.7e9662b75b5a')} value={engine.screenGateDefaults.lineMinScreenLengthPx} min={0} onChange={(value) => onChange({ ...engine, screenGateDefaults: { ...engine.screenGateDefaults, lineMinScreenLengthPx: value } })} />
    </div>
    <fieldset className="mt-3 rounded border bg-white p-2 text-xs"><legend>{webMessage('web.ConfigStudio.4e6c085233da')}</legend><div className="cm-flex-grid gap-2">{Object.entries(engine.paneDefaults).map(([key,value]) => <HelpLabel context="ConfigStudio" key={key}>{key}<input className="w-full rounded border px-2" value={value} onChange={event => onChange({ ...engine, paneDefaults: { ...engine.paneDefaults, [key]: event.target.value } })} /></HelpLabel>)}</div></fieldset>
    {!section?<LazyDetails className="cm-subsection"><summary className="text-xs">{geometryLabel[geometry]}{webMessage('web.ConfigStudio.39871d440c9e')}<ModuleHelp title={webMessage('web.ConfigStudio.956f984c0a04',{value0:String(geometryLabel[geometry])})} helpKey="全局扩展默认" /></summary><RenderRuleExtensionsEditor config={config} sourcePath={config.nodes.find(node => node.geometryType === geometry)?.path ?? { class: '' }} fields={['ID','Name']} geometry={geometry} rule={{ id: 'engine-default', extensions: engine.renderDefaults?.[geometry] }} onChange={rule => onChange({ ...engine, renderDefaults: { ...engine.renderDefaults, [geometry]: rule.extensions } })} /><ExtraRuleSettings rule={{ id: 'engine-default', extensions: engine.renderDefaults?.[geometry] }} onChange={rule => onChange({ ...engine, renderDefaults: { ...engine.renderDefaults, [geometry]: rule.extensions } })}  config={config} geometry={geometry} /></LazyDetails>:null}
    <div className="cm-subsection">
      <strong className="text-sm">{webMessage('web.ConfigStudio.27cd731c6bde')}</strong>
      <p className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.b6856c68e22c')}</p>
      <div className="mt-2 cm-flex-grid gap-2">
        {config.contractRevision<19?<NumberField label={webMessage('web.ConfigStudio.b12e1b769a3b')} value={contextView.minZoom} min={0} max={8} onChange={(value) => onChange({ ...engine, contextView: { ...contextView, minZoom: value ?? 6 } })} />:null}
        <NumberField label={webMessage('web.ConfigStudio.d67ffaf6e3f1')} value={contextView.activationRadiusPx} min={0} onChange={(value) => onChange({ ...engine, contextView: { ...contextView, activationRadiusPx: value ?? 0 } })} />
        <NumberField label={webMessage('web.ConfigStudio.d32631b907b8')} value={contextView.retainRadiusPx} min={0} onChange={(value) => onChange({ ...engine, contextView: { ...contextView, retainRadiusPx: value ?? 0 } })} />
      </div>
    </div>
    {section==='common'?<div className="cm-flex-grid gap-2">{geometries.map(type=><HelpLabel context="ConfigStudio" key={type}>{geometryLabel[type]}{webMessage('web.ConfigStudio.e65a686f9ee6')}<select value={engine.missingRenderRule?.[type]??'hidden'} onChange={e=>onChange({...engine,missingRenderRule:{...engine.missingRenderRule,[type]:e.target.value==='geometryOnly'?'geometryOnly':'hidden'}})}><option value="hidden">{webMessage('web.ConfigStudio.145219e726b8')}</option><option value="geometryOnly">{webMessage('web.ConfigStudio.c61d5b7c850c')}</option></select></HelpLabel>)}</div>:null}
    </>:null}{section!=='common'?<div className="cm-subsection">
      <div className="flex flex-wrap items-center gap-3">
        <strong className="text-sm">{webMessage('web.ConfigStudio.afc7dae88a6f')}</strong>
        <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.7a26192ab641')}<select className="ml-1 rounded border px-2 py-1" value={geometry} onChange={(event) => setGeometry(event.target.value as GeometryKind)}>{geometries.map((item) => <option key={item} value={item}>{geometryLabel[item]}</option>)}</select></HelpLabel>
        <NumberField label={webMessage('web.ConfigStudio.a506d13fe5c2')} value={baseline.hitTolerancePx} min={0} max={80} onChange={(value) => onChange({ ...engine, interactionBaselines: { ...engine.interactionBaselines, [geometry]: { ...baseline, hitTolerancePx: value ?? 0 } } })} />
      </div>
      <div className="mt-2 cm-flex-grid gap-2 2xl:grid-cols-5">
        {interactionStates.map((state) => <fieldset key={state} className="rounded border p-2">
          <legend className="px-1 text-xs">{interactionStateLabel[state]}</legend>
          <HelpLabel context="ConfigStudio" className="text-xs"><input type="checkbox" checked={baseline[state].enabled} onChange={(event) => updateState(state, { enabled: event.target.checked })} />{webMessage('web.ConfigStudio.c3ec0954ea1c')}</HelpLabel>
          <HelpLabel context="ConfigStudio" className="mt-1 block text-xs">{webMessage('web.ConfigStudio.d86fd32b7cfb')}<input className="mt-1 h-7 w-full" type="color" value={baseline[state].strokeColor} onChange={(event) => updateState(state, { strokeColor: event.target.value })} /></HelpLabel>
          <NumberField label={webMessage('web.ConfigStudio.43e14f837aea')} value={baseline[state].strokeWidth} min={0} step={0.5} onChange={(value) => updateState(state, { strokeWidth: value ?? 0 })} />
          <OpacityField label={webMessage('web.ConfigStudio.6a609ce68c0e')} value={baseline[state].strokeOpacity} onChange={(value) => updateState(state, { strokeOpacity: value })} />
          <HelpLabel context="ConfigStudio" className="mt-1 block text-xs">{webMessage('web.ConfigStudio.999d3fa8f543')}<input className="mt-1 h-7 w-full" type="color" value={baseline[state].fillColor ?? baseline[state].strokeColor} onChange={(event) => updateState(state, { fillColor: event.target.value })} /></HelpLabel>
          <OpacityField label={webMessage('web.ConfigStudio.a2b505e644bc')} value={baseline[state].fillOpacity} onChange={(value) => updateState(state, { fillOpacity: value })} />
          <NumberField label={webMessage('web.ConfigStudio.eb3a28faee75')} value={baseline[state].zIndexOffset} step={1} onChange={(value) => updateState(state, { zIndexOffset: value })} />
          <NumberField label={webMessage('web.ConfigStudio.bf2b6f762787')} value={baseline[state].labelPriority} step={1} onChange={(value) => updateState(state, { labelPriority: value })} />
          <HelpLabel context="ConfigStudio" className="mt-1 block text-xs"><input type="checkbox" checked={baseline[state].forceShowLabel !== false} onChange={(event) => updateState(state, { forceShowLabel: event.target.checked })} />{webMessage('web.ConfigStudio.35aa8855971d')}</HelpLabel>
          <InteractionShapeSettings visual={baseline[state]} onChange={patch => updateState(state, patch)} />
        </fieldset>)}
      </div>
    </div>:null}
  </LazyDetails>;
}

function ContextBindingsEditor({ config, selected, onChange }: { config: ConfigPackageV3; selected: CategoryNode; onChange: (next: ConfigPackageV3) => void }) {
  const bindings = config.contextBindings ?? [];
  const related = bindings.filter((binding) => samePath(binding.host.classification, selected.path) || samePath(binding.member.classification, selected.path));
  const endpointFields = (path: ClassificationPath) => allFieldKeys(config, path);
  const create = () => {
    const binding: ContextBinding = { id: uid('context'), label: { zh: '新的包含关系', en: 'New context binding' }, host: { classification: selected.path, referenceField: 'ID' }, member: { classification: { class: '' }, referenceField: '' }, enabled: false, profile: 'default' };
    onChange({ ...config, contextBindings: [...bindings, binding] });
  };
  const update = (id: string, patch: Partial<ContextBinding>) => onChange({ ...config, contextBindings: bindings.map((binding) => binding.id === id ? { ...binding, ...patch } : binding) });
  const selectEndpoint = (binding: ContextBinding, side: 'host' | 'member', nodeId: string) => {
    const node = config.nodes.find((item) => item.nodeId === nodeId);
    update(binding.id, { [side]: { classification: node?.path ?? { class: '' }, referenceField: '' } } as Partial<ContextBinding>);
  };
  return (
    <section className="rounded border p-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">{webMessage('web.ConfigStudio.f524fe2969c3')}</h3>
          <p className="text-xs text-slate-500">{webMessage('web.ConfigStudio.ac62b42e0519')}</p>
        </div>
        <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-sm" onClick={create}><Plus className="h-4 w-4" />{webMessage('web.ConfigStudio.f78eea036351')}</button>
      </div>
      {related.length ? (
        <div className="mt-2 space-y-2">
          {related.map((binding) => {
            const memberFields = endpointFields(binding.member.classification);
            return <div key={binding.id} className="rounded border bg-slate-50 p-2">
              <div className="flex flex-wrap items-center gap-2">
                <HelpControl context="ConfigStudio"><input className="min-w-40 flex-1 rounded border px-2 py-1 text-sm" value={binding.label.zh} onChange={(event) => update(binding.id, { label: { zh: event.target.value, en: binding.label.en } })} /></HelpControl>
                <HelpLabel context="ConfigStudio" className="text-xs"><input type="checkbox" checked={binding.enabled} onChange={(event) => update(binding.id, { enabled: event.target.checked })} />{webMessage('web.ConfigStudio.c3ec0954ea1c')}</HelpLabel>
                <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.53a0122cf108')}<select className="ml-1 rounded border px-2 py-1" value={binding.profile} onChange={(event) => update(binding.id, { profile: event.target.value as ContextBinding['profile'] })}><option value="default">{webMessage('web.ConfigStudio.fcb6575f67c0')}</option><option value="keep-host-context">{webMessage('web.ConfigStudio.082389b2168a')}</option><option value="show-active-member-only">{webMessage('web.ConfigStudio.5e526a48da79')}</option></select></HelpLabel>
                <button type="button" className="text-xs text-rose-700" onClick={() => onChange({ ...config, contextBindings: bindings.filter((item) => item.id !== binding.id) })}>{webMessage('web.ConfigStudio.2f9daa828907')}</button>
              </div>
              <div className="mt-2 cm-flex-grid gap-2">
                {(['host', 'member'] as const).map((side) => {
                  const endpoint = binding[side];
                  const current = config.nodes.find((node) => samePath(node.path, endpoint.classification));
                  return <fieldset key={side} className="rounded border bg-white p-2">
                    <legend className="px-1 text-xs">{side === 'host' ? webMessage('web.ConfigStudio.46b0b16e834d') : webMessage('web.ConfigStudio.8f65c56df625')}</legend>
                    <HelpLabel context="ConfigStudio" className="text-xs">{webMessage('web.ConfigStudio.515559957fd3')}<select className="mt-1 w-full rounded border px-2 py-1" value={current?.nodeId ?? ''} onChange={(event) => selectEndpoint(binding, side, event.target.value)}><option value="">{webMessage('web.ConfigStudio.99a15fab9abe')}</option>{config.nodes.map((node) => <option key={node.nodeId} value={node.nodeId}>{nodeLabel(node)}</option>)}</select></HelpLabel>
                    <HelpLabel context="ConfigStudio" className="mt-1 block text-xs">{webMessage('web.ConfigStudio.38ea8dbd845e')}<select className="mt-1 w-full rounded border px-2 py-1" value={endpoint.referenceField} onChange={(event) => update(binding.id, { [side]: { ...endpoint, referenceField: event.target.value } } as Partial<ContextBinding>)}><option value="">{webMessage('web.ConfigStudio.bf16ca53b4d3')}</option>{endpointFields(endpoint.classification).map((field) => <option key={field}>{field}</option>)}</select></HelpLabel>
                  </fieldset>;
                })}
              </div>
              <HelpLabel context="ConfigStudio" className="mt-2 block max-w-sm text-xs">{webMessage('web.ConfigStudio.340ab19a150c')}<select className="mt-1 w-full rounded border px-2 py-1" value={binding.memberSelectorField ?? ''} onChange={(event) => update(binding.id, { memberSelectorField: event.target.value || undefined })}><option value="">{webMessage('web.ConfigStudio.8ef6fc444b93')}</option>{memberFields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel>
            </div>;
          })}
        </div>
      ) : <p className="mt-2 text-sm text-slate-500">{webMessage('web.ConfigStudio.e89e211508b3')}</p>}
    </section>
  );
}

function Report({ config, records, report, onConfirm,onLocate }: { config: ConfigPackageV3; records: MountedFeatureRecord[]; report: ReturnType<typeof validateConfigPackage> | null;onConfirm?:(paths:string[])=>void;onLocate?:(path:string)=>void }) {
  if (!report) return <section className="sd-no-report shrink-0 border-t bg-white px-4 py-2 text-xs text-slate-500">{webMessage('web.ConfigStudio.bd0b713741e8')}</section>;
  return <LazyDetails data-fold-transient className="shrink-0 border-t bg-white px-4 py-2" open={!report.valid}><summary className={`cursor-pointer font-medium ${report.valid?'text-emerald-700':'text-rose-700'}`}>{report.valid?webMessage('web.ConfigStudio.401af7e54a25'):webMessage('web.ConfigStudio.7332e9fee1c2',{value0:String(report.issues.filter(issue=>issue.severity==='error').length)})}{webMessage('web.ConfigStudio.95eea60c9ebd')}{records.length}</summary><DiagnosticGroups language={config.application?.preferences.language} report={report} audit={getWorkspaceState().editAudit} onConfirm={onConfirm} onLocate={onLocate}/></LazyDetails>;
}

function WorkspaceCacheStatus(){
 const workspace=useWorkspaceSelector(value=>({savedAt:value.savedAt,modified:value.modified,writeError:value.writeError}),shallowWorkspaceSelection);
 return <p role="status" className="mt-1 text-xs text-slate-500">{webMessage('web.ConfigStudio.d4c7c4cbe671')}{workspace.savedAt?new Date(workspace.savedAt).toLocaleString():workspace.modified?webMessage('web.ConfigStudio.da7bbc5ee035'):webMessage('web.ConfigStudio.64fcde868dc2')}{workspace.writeError?webMessage('web.ConfigStudio.6b5a9822c0da'):''}</p>;
}

export function ConfigStudio({ onClose, mountedRecords, initialTab }: { onClose: () => void; mountedRecords?: MountedFeatureRecord[]; initialTab?: StudioTab }) {
  const workspace=useWorkspaceSelector(value=>({baselineIdentity:value.baselineIdentity,baselineSource:value.baselineSource,migrationOperation:value.migrationOperation,migration:value.migration,editAudit:value.editAudit,importedDiagnostic:value.importedDiagnostic}),shallowWorkspaceSelection);
  const [migrationVisibility,setMigrationVisibility]=useState<MigrationNoticeVisibility>('collapsed');
  const migrationOperationRef=useRef(workspace.migrationOperation);
  useEffect(()=>{if(migrationOperationRef.current!==workspace.migrationOperation){migrationOperationRef.current=workspace.migrationOperation;setMigrationVisibility('expanded');}},[workspace.migrationOperation]);
  const [importReview,setImportReview]=useState<{config:ConfigPackageV3;diagnostic?:TemporaryDiagnostic;recheckReason?:string}>(),[showImported,setShowImported]=useState(false),[autoRecheck,setAutoRecheck]=useState(false);
  const [activeTab, setActiveTab] = useState<StudioTab>(() => {
    const session=getStudioSessionSnapshot();
    if (session?.workflowSession?.draft||session?.workflowSession?.creation) return 'workflows';
    if (session?.activeTab) return session.activeTab;
    if(session?.lookupDraft||session?.engineDraft||session?.registryCreation||session?.draft||session?.tree||session?.editing)return 'features';
    if(Object.keys(session?.generalDrafts??{}).length)return 'general';
    return initialTab ?? (new URLSearchParams(window.location.search).get('tab') === 'workflows' ? 'workflows' : new URLSearchParams(window.location.search).get('tab') === 'general' ? 'general' : 'features');
  });
  const [workflowHasDraft, setWorkflowHasDraft] = useState(Boolean(getStudioSessionSnapshot()?.workflowSession?.draft||getStudioSessionSnapshot()?.workflowSession?.creation));
  const [savedConfig, setSavedConfig] = useState<ConfigPackageV3>(() => {
    const stored = readLocalConfig();
    return stored;
  });
  const [restoredSession]=useState(getStudioSessionSnapshot);
  const [restoredCandidate] = useState(() => recoverPackageCandidate(restoredSession));
  // Only the old, unscoped package draft is consumed by candidate recovery.
  // A modern candidate may itself contain an unfinished category edit.
  const restoredLegacyPackageDraft = Boolean(restoredCandidate && !restoredSession?.packageCandidate);
  const [packageCandidate, setPackageCandidate] = useState<PackageCandidate | null>(restoredCandidate);
  const [packageReport, setPackageReport] = useState<ReturnType<typeof validateConfigPackage> | null>(null);
  const [packageBusy, setPackageBusy] = useState(false);
  const [engineDraft, setEngineDraft] = useState<EngineDraft | null>(restoredSession?.engineDraft ?? null);
  const [registryCreation, setRegistryCreation] = useState<RegistryCreation | null>(restoredSession?.registryCreation ?? null);
  const [registrySelection, setRegistrySelection] = useState<Partial<Record<RegistrySection,string>>>(restoredSession?.registrySelection ?? {});
  const [diagnosticKey,setDiagnosticKey]=useState(0);
  const [workflowSession, setWorkflowSession] = useState<WorkflowEditingSession | null>(restoredSession?.workflowSession ?? null);
  const [detailsByTab,setDetailsByTab]=useState<Partial<Record<StudioTab,string[]>>>(()=>Object.fromEntries(Object.entries(restoredSession?.detailsByTab??{}).map(([tab,rows])=>[tab,rows.filter((v):v is string=>typeof v==='string')])) );
  const engineHasDraft = engineDraft !== null || registryCreation !== null;
  const setEngineSectionDraft=(value:EngineDraft|null)=>setEngineDraft(current=>{
    if(value||!current?.legacySource||!current.section)return value;
    const source=current.legacySource;
    const recovered=[...source.recovered??[],current.section];
    return recovered.includes('common')&&recovered.includes('interactionBaselines')?null:{...source,recovered};
  });
  const [lookupDraft,setLookupDraft]=useState<LookupTableDraft|null>(restoredSession?.lookupDraft??null);
  const lookupHasDraft=lookupDraft!==null;
  const [applicationImpact,setApplicationImpact]=useState<string[]>([]);
  const impactDecision=useRef<(accepted:boolean)=>void>();
  const finishImpact=(accepted:boolean)=>{impactDecision.current?.(accepted);impactDecision.current=undefined;setApplicationImpact([]);};
  const [generalDrafts,setGeneralDrafts]=useState<GeneralDrafts>(restoredSession?.generalDrafts??{});
  const generalHasDraft=Object.keys(generalDrafts).length>0;
  const [treeSession,setTreeSession]=useState<ClassTreeSession|null>(restoredSession?.tree??null);
  const [treeReport,setTreeReport]=useState<ReturnType<typeof validateConfigPackage>|null>(null);
  const [deletionPlan,setDeletionPlan]=useState<ReturnType<typeof prepareCategoryDeletion>|null>(null);
  const [importConflict,setImportConflict]=useState<{artifact:CategoryArtifact;result:CategoryImportResult}|null>(null);
  const [draftConfig, setDraftConfig] = useState<ConfigPackageV3 | null>(restoredLegacyPackageDraft ? null : restoredSession?.draft??null);
  const [draftScope, setDraftScope] = useState<FeatureDraftScope>('category');
  const [selectedId, setSelectedId] = useState(restoredSession?.selectedId??'');
  const [categoryCreation,setCategoryCreation]=useState<CategoryCreationDraft|null>(restoredSession?.categoryCreation??null);
  const [categoryHasDraft,setCategoryHasDraft]=useState(Boolean(restoredSession?.categoryCreation));
  const [editing, setEditing] = useState(restoredLegacyPackageDraft ? false : restoredSession?.editing??false);
  const [editorExpanded, setEditorExpanded] = useState(restoredSession?.editorExpanded??true);
  const [message, setMessage] = useState(() => { try { return sessionStorage.getItem('cairnmap-config-studio-recovery-issue') ?? '已加载本机编辑版本，与线上正式配置分别保存；可点击“恢复当前正式配置”同步。正式发布需通过全局核验和维护者身份确认。'; } catch { return '已加载本地编辑版本。'; } });
  const [report, setReport] = useState<ReturnType<typeof validateConfigPackage> | null>(null);
  const [scenario, setScenarioState] = useState<PreviewScenario>(restoredSession?.scenario??'singlePoint');
  const setScenario = (value: string) => setScenarioState(value as PreviewScenario);
  const uploadRef = useRef<HTMLInputElement>(null);
  const importController=useRef<AbortController>();
  const [importing,setImporting]=useState(false);
  const [importBusy,setImportBusy]=useState(false);
  useEffect(()=>()=>importController.current?.abort(),[]);
  const records = useMemo(() => mountedRecords ?? readMountedRecords(), [mountedRecords]);
  const workingConfig = packageCandidate?.config ?? savedConfig;
  const config = draftConfig ?? treeSession?.staged ?? workingConfig;
  const previewConfig = useMemo(() => engineDraft && (config.contractRevision<19||engineDraft.section) ? { ...config, engine: engineDraft.value } : config, [config, engineDraft]);
  const packageDraft = packageCandidate !== null;
  const featureHasDraft = Boolean(draftConfig || editing || categoryHasDraft || treeSession);
  const hasRegionDraft = Boolean(featureHasDraft || lookupHasDraft || engineHasDraft || generalHasDraft || workflowHasDraft || workflowSession?.draft || workflowSession?.creation || workflowSession?.availability);
  const locateDiagnostic=(path:string)=>{
    const globalPath = path.replace(/^config\//, '');
    if(modern&&globalPath.startsWith('application/')&&(!hasRegionDraft||activeTab==='general')){
      setActiveTab('general');
      requestAnimationFrame(()=>requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('cairn:application-section',{detail:globalPath.split('/')[1]}))));
      setMessage(path);return;
    }
    if (workingConfig.contractRevision >= 19 && /^(engine|lookupTables)(\/|$)/.test(globalPath)) {
      const [, field, id] = globalPath.split('/');
      const section = globalPath.startsWith('lookupTables') ? 'lookupTables'
        : field === 'renderTemplates' || field === 'densityGroups' || field === 'interactionBaselines' ? field : 'common';
      const ownsDraft = section === 'lookupTables' ? lookupHasDraft : engineDraft?.section === section;
      if (hasRegionDraft && (!ownsDraft || registryCreation)) {
        setMessage(webMessage('web.ConfigStudio.34c8e333413b')+path); return;
      }
      if (id && (section === 'renderTemplates' || section === 'densityGroups') && (engineDraft?.value ?? workingConfig.engine)?.[section]?.some(item=>item.id===id))
        setRegistrySelection(previous=>({...previous,[section]:id}));
      setActiveTab('features');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(modern)side('global');
        const panel = document.querySelector<HTMLDetailsElement>('details[data-fold-key="feature-global-settings"]');
        if (!panel) return;
        panel.open = true;
        const target = panel.querySelector<HTMLElement>(section === 'lookupTables' ? '[aria-label="对照表独立编辑区域"]' : `[data-engine-section="${section}"]`);
        if (section === 'lookupTables' && field) {
          window.dispatchEvent(new CustomEvent('cairn:lookup-table-error', { detail: field }));
          return;
        }
        if (section === 'common' || section === 'interactionBaselines') {
          const settings = target?.querySelector<HTMLDetailsElement>('fieldset > details');
          if (settings) settings.open = true;
        }
        target?.scrollIntoView({ block:'start' });
        const control = target?.querySelector<HTMLElement>('select:not(:disabled), input:not(:disabled)')
          ?? target?.querySelector<HTMLElement>('button:not(:disabled)');
        control?.focus({ preventScroll:true });
      }));
      return;
    }
    if(hasRegionDraft){locateWorkflowSetting(path);setMessage(webMessage('web.ConfigStudio.34c8e333413b')+path);return;}
    const workflowId=/^workflows\/([^/]+)/.exec(path)?.[1];
    if(workflowId){const workflow=workingConfig.workflows.find(value=>value.id===workflowId);if(!workflow)return;setWorkflowSession({selectedId:workflow.id,draft:canonicalizeWorkflow(clone(workflow),workingConfig),tables:[]});setDiagnosticKey(value=>value+1);setActiveTab('workflows');const control=workflow.steps.flatMap(step=>(step.controls??[]).map(control=>({step,control}))).find(({control})=>path==='workflows/'+workflowId+'/'+control.id||path.startsWith('workflows/'+workflowId+'/'+control.id+'/'));const location=control?'workflows/'+workflowId+'/steps/'+control.step.id+'/controls/'+control.control.id:path;requestAnimationFrame(()=>requestAnimationFrame(()=>locateWorkflowSetting(location)));return;}
    const nodeId=/^nodes\/([^/]+)/.exec(path)?.[1];if(nodeId&&workingConfig.nodes.some(node=>node.nodeId===nodeId)){setSelectedId(nodeId);setDraftConfig(clone(workingConfig));setDraftScope('category');setEditing(true);setActiveTab('features');setEditorExpanded(true);setMessage(webMessage('web.ConfigStudio.99a52cc7df72')+path);requestAnimationFrame(()=>requestAnimationFrame(()=>revealStudioSetting(path)));return;}
    setMessage(webMessage('web.ConfigStudio.6935aa601109')+path);
  };

  useEffect(()=>{if(hasRegionDraft)setPackageReport(null);},[hasRegionDraft]);
  useEffect(()=>setPackageReport(null),[packageCandidate?.config,records]);
  const editingSnapshot=useRef<StudioEditingSession|null>(null);
  editingSnapshot.current={draft:draftConfig,draftScope,tree:treeSession,selectedId,editing,baseline:savedConfig,generalDrafts,lookupDraft,engineDraft,packageCandidate,activeTab,workflowSession,editorExpanded,scenario,categoryCreation,registryCreation,registrySelection,detailsByTab};
  useEffect(()=>{void saveStudioEditingSession(editingSnapshot.current).catch(error=>setMessage(String(error)));},[savedConfig,draftConfig,draftScope,treeSession,selectedId,editing,generalDrafts,lookupDraft,engineDraft,packageCandidate,activeTab,workflowSession,editorExpanded,scenario,categoryCreation,registryCreation,registrySelection,detailsByTab]);
  useEffect(()=>{
    const root=document.querySelector('main.config-editor');if(!root)return;
    const details=()=>Array.from(root.querySelectorAll<HTMLDetailsElement>('details')).filter(item=>!item.closest('[data-fold-transient]'));
    const prefix=activeTab+':'+selectedId+':',globalPrefix='features:global:';
    const key=(item:HTMLDetailsElement)=>studioFoldKey(item,item.closest('[data-fold-key="feature-global-settings"]')?globalPrefix:prefix);
    const remembered=detailsByTab[activeTab];if(remembered)details().forEach(item=>{item.open=remembered.includes(key(item));});
    const changed=(event:Event)=>{
      if(!(event.target instanceof HTMLDetailsElement)||!root.contains(event.target)||event.target.closest('[data-fold-transient]'))return;
      setDetailsByTab(previous=>{
        const rendered=new Set(details().map(key));
        const opened=[...(previous[activeTab]??[]).filter(value=>!rendered.has(value)),...details().flatMap(item=>item.open?[key(item)]:[])];
        return stableConfigText(previous[activeTab])===stableConfigText(opened)?previous:{...previous,[activeTab]:opened};
      });
    };
    root.addEventListener('toggle',changed,true);return()=>root.removeEventListener('toggle',changed,true);
  },[activeTab,selectedId]);
  const stageCandidate = (next: ConfigPackageV3, area: string) => {
    if (!packageCandidate) throw Error(webMessage('web.ConfigStudio.25c5b03e8243'));
    setPackageCandidate({ ...packageCandidate, config: next });setPackageReport(null);setReport(null);
    setMessage(area+webMessage('web.ConfigStudio.9b3b91ec0275'));
  };
  const beginCandidate = (next: ConfigPackageV3, source: PackageCandidate['source']) => {
    setPackageCandidate({baseline:packageCandidate?.baseline??savedConfig,config:next,source});setPackageReport(null);setDraftConfig(null);setEditing(false);setActiveTab('features');setReport(null);
  };
  const selected = config.nodes.find((node) => node.nodeId === selectedId);
  const setConfig = (next: ConfigPackageV3 | ((current: ConfigPackageV3) => ConfigPackageV3)) => {
    const current = draftConfig ?? (treeSession?.staged??workingConfig);
    const resolved = typeof next === 'function' ? (next as (value: ConfigPackageV3) => ConfigPackageV3)(current) : next;
    if (!draftConfig) setDraftScope('category');
    const canonical={...resolved,nodes:resolved.nodes.map(node=>{if(current.nodes.includes(node)||resolved.contractRevision<14)return node;const profiles={...node.geometryProfiles};let changed=false;for(const [kind,profile]of Object.entries(profiles)){if(!profile)continue;const copy=clone(profile),changes:import('./contractMigration').MigrationChange[]=[];addC14ProfileDefaults(copy,kind as GeometryKind,changes);if(changes.length){profiles[kind as GeometryKind]=copy;changed=true;}}return changed?{...node,geometryProfiles:profiles}:node;})};
    const prepared=declareNewIconCapability(current,canonical);
    if(modern)featureHistory.push(current,prepared);
    setDraftConfig(prepared);
    setEditing(true);
    setReport(null);setTreeReport(null);
    return prepared;
  };
  // A preset can affect multiple rules. History only belongs to the exact draft it produced.
  const [appearanceHistory,trackAppearance]=useState<{before:ConfigPackageV3;after:ConfigPackageV3;at:ConfigPackageV3;redo:boolean}>();
  const visualEdit=(next:ConfigPackageV3)=>{
    if(composing.current||Object.keys(readInputBuffers()).length){setMessage('请先确认未完成的输入');return}
    const at=setConfig(next);
    trackAppearance({before:config,after:at,at,redo:false});
    view('稿');
  };
  const stepAppearance=()=>{
    const row=appearanceHistory;
    if(!row||row.at!==config||!editing||composing.current||Object.keys(readInputBuffers()).length)return;
    const at=setConfig(row.redo?row.after:row.before);
    trackAppearance({...row,at,redo:!row.redo});view('稿');
  };

  const interfaceKey='cairnmap.studio.ui.'+config.projectId;
  const [modern,setModern]=useState(()=>{try{return localStorage.getItem(interfaceKey)!=='classic'}catch{return true}});
  const [drawer,setDrawer]=useState(false),[step,setStep]=useState(1);
  const [simpleGround,grid]=useState(false);
  const [picking, setPicking]=useState(false), [confirmNode, askNode]=useState<CategoryNode>();
  const [samplePanel, samples]=useState(false), [sample, setSample]=useState<number>();
  const pendingSample=useRef<number>();
  const [mobile,menu]=useState(false),[collapsed,fold]=useState(false),[map,showMap]=useState(false);
  const [task,side]=useState<'tree'|'global'>();
  const [region,resizeRegion]=useState(()=>window.matchMedia('(max-width: 900px)').matches);
  const beforeCategory=useRef<{base:ConfigPackageV3;value:ConfigPackageV3;id:string}>();
  useEffect(()=>{
    const match=window.matchMedia('(max-width: 900px)');
    const resize=()=>{resizeRegion(match.matches);menu(false);showMap(false)};
    match.addEventListener('change',resize);
    return ()=>match.removeEventListener('change',resize);
  },[]);
  useEffect(()=>{showMap(false);side(undefined);menu(false)},[activeTab]);
  useEffect(()=>{
    if(!modern||(!drawer&&!mobile&&!task))return;
    const hide=(e:KeyboardEvent)=>{
      if(e.key==='Escape'&&!document.querySelector('[role=dialog]')){
        setDrawer(false);menu(false);side(undefined);
      }
    };
    window.addEventListener('keydown',hide);return()=>window.removeEventListener('keydown',hide);
  },[modern,drawer,mobile,task]);
  const featureHistory=useDraftHistory<ConfigPackageV3>(workingConfig,selectedId,at=>{
    setDraftConfig(at);setReport(null);setTreeReport(null);trackAppearance(undefined);view('稿');
  });
  const generalHistory=useDraftHistory<GeneralDrafts>(workingConfig,'general',at=>{
    setGeneralDrafts(at);setReport(null);
  });
  const flowHistory=useDraftHistory<WorkflowEditingSession|null>(workingConfig,workflowSession?.selectedId??'',at=>{
    setWorkflowSession(at);setDiagnosticKey(k=>k+1);setReport(null);
  });
  const generalChange=(next:GeneralDrafts)=>{
    if(modern)generalHistory.push(generalDrafts,next);
    setGeneralDrafts(next);setReport(null);
  };
  const flowChange=(s:WorkflowEditingSession|null)=>{
    if(stableConfigText(s)===stableConfigText(workflowSession))return;
    if(modern&&s?.selectedId===workflowSession?.selectedId&&s?.draft&&workflowSession?.draft){
      if(s.draft===workflowSession.draft && s.tables===workflowSession.tables && s.places===workflowSession.places)
        flowHistory.navigate(workflowSession,s);
      else flowHistory.push(workflowSession,s);
    }
    setWorkflowSession(s);setReport(null);
  };
  const draftControls=activeTab==='features'?featureHistory.controls(config,editing):
    activeTab==='general'?generalHistory.controls(generalDrafts,true):flowHistory.controls(workflowSession,!!workflowSession?.draft);
  const canHistory=()=>!composing.current&&!Object.keys(readInputBuffers()).length&&!importBusy&&!packageBusy&&!afterSave;
  const historyAction=(action?:()=>void)=>action&&(()=>{if(canHistory())action();else setMessage('请先确认未完成的输入或保存')});

  const [destination,offer]=useState<StudioTab>();
  const [afterSave,queueSwitch]=useState<{tab:StudioTab;origin:StudioTab;base:ConfigPackageV3}>();
  useEffect(()=>{
    if(!afterSave)return;
    if(activeTab!==afterSave.origin){queueSwitch(undefined);return}
    if(packageBusy||importBusy||hasRegionDraft||Object.keys(readInputBuffers()).length)return;
    queueSwitch(undefined);
    if(afterSave.base!==workingConfig)switchTab(afterSave.tab);
    else setMessage('未检测到本区保存，保留当前页');
  },[afterSave,activeTab,workingConfig,hasRegionDraft,packageBusy,importBusy]);
  const [original,remember]=useState(restoredSession?.baseline??savedConfig);
  const [compare,view]=useState<'稿'|'原'|'正式'>('稿');
  const [shelved,mark]=useState<StudioTab[]>([]);
  const [previewSource,chooseSource]=useState<ConfigPackageV3>();
  const composing=useRef(false);
  const scrollPanel=()=>document.querySelector<HTMLElement>('.cm-authoring-pane');
  const problems=()=>{
    const live=getWorkspaceState();
    return [hasRegionDraft&&'当前编辑尚未保存',importReview&&'导入预检尚未确认',shelved.length>0&&'有跨页暂存',packageDraft&&'有整包候选',
      (importBusy||importing||packageBusy||document.querySelector('[data-publish-active]'))&&'导入、保存或发布进行中',
      live.pendingJob&&'回读未完成',live.writeError,composing.current&&'正在组字',Object.keys(readInputBuffers()).length&&'输入尚未确认'].filter(Boolean);
  };
  const chooseInterface=async()=>{
    try{
     const issues=problems();
     if(issues.length){setMessage(issues.join(' · '));return}
     const generation=getWorkspaceState().generation;
     await flushWorkspace();
     if(problems().length||getWorkspaceState().generation!==generation||getWorkspaceState().hasDraft){setMessage('工作区已改变，请重新检查');return}
     localStorage.setItem(interfaceKey,modern?'classic':'modern');
     setModern(!modern);setDrawer(false);view('稿');
    }catch(error){setMessage(String(error))}
  };
  useEffect(()=>{
   let live=true;
   void (async()=>{
    for(const tab of ['features','general','workflows'] as const){
     if(await shelf(config,tab)&&live)mark(prev=>[...new Set([...prev,tab])]);
    }
    const old=await shelf(config,'original');
    if(live&&old&&old.session.baseline.contractRevision===config.contractRevision)remember(old.session.baseline);
   })().catch(err=>setMessage(String(err)));
   return ()=>{live=false};
  },[interfaceKey]);
  const keepOriginal=async(replace=false)=>{
    const prior=await shelf(config,'original');
    if(prior&&!replace&&prior.session.baseline.contractRevision===config.contractRevision)return;
    const session={...editingSnapshot.current!,baseline:savedConfig,draft:null,tree:null,workflowSession:null};
    await shelf(config,'original',{expected:prior?.token,value:{token:crypto.randomUUID(),session,raw:{},scroll:0,step}});
    remember(savedConfig);
  };
  useEffect(()=>{if(hasRegionDraft)void keepOriginal().catch(err=>setMessage(String(err)))},[hasRegionDraft]);
  const stashTab=async(next:StudioTab)=>{
    try{
     if(packageDraft||packageBusy||importBusy||composing.current||getWorkspaceState().pendingJob)throw Error('请先完成整包操作或输入');
     const session=editingSnapshot.current!;
     const value={session,token:crypto.randomUUID(),raw:readInputBuffers(),step,scroll:scrollPanel()?.scrollTop??0,focus:document.activeElement?.id};
     await shelf(config,activeTab,{value});
     mark(prev=>[...new Set([...prev,activeTab])]);
     if(editingSnapshot.current?.draft!==session.draft||JSON.stringify(editingSnapshot.current)!==JSON.stringify(session)||JSON.stringify(readInputBuffers())!==JSON.stringify(value.raw))throw Error('输入已变化，当前版本仍保留');
     setGeneralDrafts({});setCategoryCreation(null);setCategoryHasDraft(false);setRegistryCreation(null);
     setLookupDraft(null);setEngineDraft(null);setDraftConfig(null);setTreeSession(null);
     setWorkflowSession(null);setWorkflowHasDraft(false);setEditing(false);restoreInputBuffers({});
     offer(undefined);setActiveTab(next);setDrawer(false);setReport(null);
    }catch(err){setMessage(String(err))}
  };
  const restoreTab=async(tab:StudioTab,download=false)=>{
   try{
    const record=await shelf(config,tab);if(!record)return;
    if(download){
      const url=URL.createObjectURL(new Blob([JSON.stringify({record,current:savedConfig})],{type:'application/json'}));
      const el=document.createElement('a');el.href=url;el.download=tab+'-对照.json';el.click();setTimeout(()=>URL.revokeObjectURL(url),500);return;
    }
    if(hasRegionDraft||packageDraft||packageBusy||getWorkspaceState().pendingJob)throw Error('请先保存当前工作');
    const s=resumeShelf(record.session,savedConfig);
    await saveStudioEditingSession(s);await flushWorkspace();
    setActiveTab(tab);setDraftConfig(s.draft);setDraftScope(s.draftScope??'category');setSelectedId(s.selectedId);
    setWorkflowSession(s.workflowSession??null);setWorkflowHasDraft(Boolean(s.workflowSession?.draft));
    setTreeSession(s.tree);setEditing(s.editing);setGeneralDrafts(s.generalDrafts??{});
    setCategoryCreation(s.categoryCreation??null);setRegistryCreation(s.registryCreation??null);
    setLookupDraft(s.lookupDraft??null);setEngineDraft(s.engineDraft??null);setStep(record.step<0?1:record.step);
    if(tab==='features'&&s.draft)featureHistory.resume(s.draft,s.selectedId);
    if(tab==='workflows')flowHistory.resume(s.workflowSession??null,s.workflowSession?.selectedId??'');
    if(tab==='general')generalHistory.resume(s.generalDrafts??{},'general');
    restoreInputBuffers(record.raw);
    setDiagnosticKey(n=>n+1);setDrawer(false);setEditorExpanded(s.editorExpanded??false);
    requestAnimationFrame(()=>{scrollPanel()?.scrollTo(0,record.scroll);if(record.focus)document.getElementById(record.focus)?.focus()});
    await shelf(config,tab,{expected:record.token});mark(prev=>prev.filter(t=>t!==tab));
   }catch(err){setMessage(String(err))}
  };
  const displayConfig=!modern||compare==='稿'?previewConfig:compare==='原'?original:previewSource??previewConfig;
  const displayNode=displayConfig.nodes.find(n=>n.nodeId===selectedId);
  const example=useMemo(()=>modern && sample!==undefined ? mountedExample(records[sample],displayNode):undefined,
    [modern,records,sample,displayNode]);
  const switchTab = (next: StudioTab) => {
    if(modern){if(next===activeTab){setDrawer(false);return}if(hasRegionDraft||Object.keys(readInputBuffers()).length){queueSwitch(undefined);setDrawer(false);offer(next);return}setDrawer(false)}
    if (!canSwitchStudioTab(activeTab, next, { feature: lookupHasDraft || engineHasDraft || featureHasDraft, workflow: workflowHasDraft || Boolean(workflowSession?.draft||workflowSession?.creation||workflowSession?.availability), general:generalHasDraft })) {
      setMessage(webMessage('web.ConfigStudio.93a532583b29'));
      return;
    }
    setActiveTab(next);
    const target = new URL(window.location.href);
    target.searchParams.set('workspace', 'config-studio');
    target.searchParams.set('tab', next);
    window.history.replaceState(null, '', target);
  };
  const saveWorkflowPackage = async (next: ConfigPackageV3): Promise<boolean> => {
    next=pruneWorkflowAvailability(next);
    const changed = next.workflows.filter(w => stableConfigText(workingConfig.workflows.find(before => before.id === w.id)) !== stableConfigText(w));
    const nextReport = validateStudioModule(next, records, packageCandidate ? changed.map(w => 'workflows/'+w.id) : undefined);
    setReport(nextReport);
    if (!nextReport.valid) { setMessage(webMessage('web.ConfigStudio.cf758c13220d')); return false; }
    if (packageCandidate) { stageCandidate(next,'工作流'); return true; }
    try {setSavedConfig(await persistActiveConfig(next,true));setMessage(webMessage('web.ConfigStudio.2463c7e38047'));return true;}catch(error){setMessage(String(error));return false;}
  };
  const saveLookupTables = async (draft: LookupTableDraft): Promise<void> => {
    const durable = packageCandidate ? undefined : await readDurableActiveConfig();
    const next=prepareLookupTableCommit(durable?.config ?? workingConfig,draft);
    const result=validateStudioModule(next,records,packageCandidate?['lookupTables']:undefined);
    if(!result.valid)throw Error(result.issues.filter(issue=>issue.severity==='error').map(issue=>issue.path+'：'+issue.message).join('\n'));
    if(packageCandidate){stageCandidate(next,'对照表');return;}
    setSavedConfig(await persistActiveConfig(next,true,durable));setMessage(webMessage('web.ConfigStudio.6827823de9b7'));
  };
  const saveEngine = async (draft: EngineDraft): Promise<void> => {
    const durable = packageCandidate ? undefined : await readDurableActiveConfig();
    const current = durable?.config ?? workingConfig;
    assertRegistryRemovals(current, draft);
    const next=prepareEngineCommit(current,draft);
    const result=validateStudioModule(next,records,packageCandidate?['engine']:undefined);
    if(!result.valid)throw Error(result.issues.filter(issue=>issue.severity==='error').map(issue=>issue.path+'：'+issue.message).join('\n'));
    if(packageCandidate){stageCandidate(next,'全局引擎');return;}
    setSavedConfig(await persistActiveConfig(next,true,durable));setMessage(webMessage('web.ConfigStudio.b5f6a8dc8233'));
  };
  const saveGeneral=async(section:ApplicationSection,value:ApplicationSettings[ApplicationSection],baseline:string,relatedSources?:RelatedSourceDraft):Promise<boolean>=>{
    try{
      const durable = packageCandidate ? undefined : await readDurableActiveConfig();
      const base=durable?.config ?? workingConfig;
      if(base.contractRevision<10)throw Error(webMessage('web.ConfigStudio.72edaac0f433'));
      if(!base.application)throw Error(webMessage('web.ConfigStudio.ee7dd3838e87'));
      let nextApplication=mergeApplicationSection(base.application,section,value,baseline);
      if(relatedSources)nextApplication=mergeApplicationSection(nextApplication,'sources',relatedSources.value,relatedSources.baseline);
      const next={...base,application:nextApplication},result=validateStudioModule(next,records,packageCandidate?['application/'+section,...(relatedSources?['application/sources']:[])]:undefined);setReport(result);if(!result.valid){setMessage(webMessage('web.ConfigStudio.78f3d03e41a8'));return false;}
      const impact=applicationIdentityImpact(base.application,nextApplication);
      if(impact.length&&!await new Promise<boolean>(resolve=>{impactDecision.current=resolve;setApplicationImpact(impact);}))return false;
      if(packageCandidate){stageCandidate(next,'总体规则模块');return true;}
      setSavedConfig(await persistActiveConfig(next,true,durable));setMessage(webMessage('web.ConfigStudio.4d8b12ac8da3'));return true;
    }catch(error){setMessage(String(error));return false;}
  };
  const validatePackageCandidate = async () => {
    if(!packageCandidate||hasRegionDraft)return;
    try{const run=await validateWorkspace(packageCandidate.config,records,getWorkspaceState().generation,packageCandidate.baseline);recordWorkspaceValidation(run);setPackageReport(run.report);setReport(null);setMessage(run.report.valid?webMessage('web.ConfigStudio.cb8d2be9a903'):webMessage('web.ConfigStudio.886b23f860bc'));}catch(error){setMessage(String(error));}
  };
  const savePackageCandidate = async () => {
    if(!packageCandidate||hasRegionDraft||packageBusy)return;
    const next=withCategoryDeletionIssues(validateConfigPackage(packageCandidate.config,records),packageCandidate.baseline,packageCandidate.config,records);setPackageReport(next);if(!next.valid)return;
    if(!window.confirm(webMessage('web.ConfigStudio.2086751b83fb')))return;
    setPackageBusy(true);setMessage(webMessage('web.ConfigStudio.0949654981ea'));
    try{
      const durable=await readDurableActiveConfig();
      if(stableConfigText(durable.config)!==stableConfigText(packageCandidate.baseline))throw Error(webMessage('web.ConfigStudio.e0370d6732f1'));
      setSavedConfig(await persistActiveConfig(packageCandidate.config,false,durable));
      await saveStudioEditingSession(null);setPackageCandidate(null);setPackageReport(null);setSelectedId('');setReport(null);setMessage(webMessage('web.ConfigStudio.86138ac20142'));
    }catch(error){setMessage(String(error));}finally{setPackageBusy(false);}
  };
  const discardPackageCandidate = async () => {
    if(hasRegionDraft||packageBusy)return;
    await saveStudioEditingSession(null);setImportedEditAudit(undefined);setPackageCandidate(null);setPackageReport(null);setSelectedId('');setReport(null);setMessage(webMessage('web.ConfigStudio.64464ef3f4c6'));
  };
  const readSelected = () => {
    if (!selected) { setMessage(webMessage('web.ConfigStudio.3548034fafac')); return; }
    if(editing||categoryHasDraft)return; // A staged ordinary draft remains the source when another node is read.
    if (!draftConfig) { setDraftConfig(clone(treeSession?.staged??workingConfig)); setDraftScope('category'); }
    setEditing(true); setReport(null); setMessage(webMessage('web.ConfigStudio.050417c98d0f',{value0:String(nodeLabel(selected))}));
  };
  const validate = () => {
    const next = validateStudioModule(config, records, packageCandidate ? ['nodes/'+selectedId] : undefined);
    setReport(next); setMessage(next.valid ? webMessage('web.ConfigStudio.e13e34dcaf3d') : webMessage('web.ConfigStudio.fe91bb39d46e',{value0:String(next.issues.filter((item) => item.severity === 'error').length)}));
  };
  const stageCategoryNode = async () => {
    if(!draftConfig||!editing||treeSession)return;
    const next=validateStudioModule(config,records,packageCandidate?['nodes/'+selectedId]:undefined);setReport(next);
    if(!categoryDraftReport(next).valid){setMessage(webMessage('web.ConfigStudio.4e79872385ea'));return;}
    await saveStudioEditingSession({...editingSnapshot.current!,draft:config,editing:false});
    setEditing(false);setMessage(webMessage('web.ConfigStudio.f60832f75ede'));
  };
  const requestCategoryDeletion = () => {
    if(!selected||hasRegionDraft||treeSession)return;
    try{setDeletionPlan(prepareCategoryDeletion(workingConfig,selected.nodeId,records));}catch(error){setMessage(String(error));}
  };
  const confirmCategoryDeletion = () => {
    if(!deletionPlan||hasRegionDraft||treeSession)return;
    try{const next=prepareCategoryDeletion(workingConfig,deletionPlan.selectedId,records);beginCandidate(next.config,'editing');setSelectedId('');setDeletionPlan(null);setReport(next.report);setMessage(webMessage('web.ConfigStudio.2df53314bb4a'));}catch(error){setMessage(String(error));}
  };
  const deleteWorkflow = (id:string) => {
    if(hasRegionDraft)return;
    beginCandidate(pruneWorkflowAvailability({...workingConfig,workflows:workingConfig.workflows.filter(flow=>flow.id!==id)}),'editing');setWorkflowSession(null);setActiveTab('workflows');setMessage(webMessage('web.ConfigStudio.48589390a73e'));
  };
  const save = async () => {
    const next = validateStudioModule(config, records, packageCandidate ? ['nodes/'+selectedId] : undefined);
    setReport(next);
    if(treeSession){const localErrors=categoryDraftReport(next).issues.filter(issue=>issue.severity==='error'&&(issue.path.startsWith('nodes/'+selectedId)||issue.code==='native-contract-structure-invalid'));if(localErrors.length){setMessage(webMessage('web.ConfigStudio.edd87c119d05'));return;}const nextTree={...treeSession,staged:config};await saveStudioEditingSession({...editingSnapshot.current!,draft:null,tree:nextTree,selectedId,editing:false,baseline:savedConfig});setTreeSession(nextTree);setDraftConfig(null);setEditing(false);setTreeReport(null);setMessage(webMessage('web.ConfigStudio.bd091acb671f'));return;}
    if (!next.valid) { setMessage(webMessage('web.ConfigStudio.2b6c0feb1605')); return; }
    if(packageCandidate){stageCandidate(config,'分类');setDraftConfig(null);setEditing(false);return;}
    if (!window.confirm(webMessage('web.ConfigStudio.184d7e8fc779'))) return;
    try {setSavedConfig(await persistActiveConfig(config,true));await saveStudioEditingSession(null);setDraftConfig(null);setDraftScope('category');setEditing(false);setMessage(webMessage('web.ConfigStudio.1bdd89349295'));}catch(error){setMessage(String(error));}
  };
  const discard = async () => {await saveStudioEditingSession(packageCandidate||treeSession?{...editingSnapshot.current!,draft:null,tree:treeSession,selectedId,editing:false,baseline:savedConfig}:null);setDraftConfig(null);setDraftScope('category');setEditing(false);setReport(null);setMessage(webMessage('web.ConfigStudio.bb1bb145511f'));};
  const applyCategoryImport=(result:CategoryImportResult)=>{
    if(treeSession&&result.classCode!==treeSession.classCode){setMessage(webMessage('web.ConfigStudio.3dc6c6830acb'));return;}
    if(result.migration?.changes.some(change=>change.kind==='unresolved')){
      setMigrationAttachment({...getWorkspaceState().migration,report:result.migration});
      setMessage(webMessage('web.ConfigStudio.fa55129661ec'));
      return;
    }
    if(result.kind==='classTree'){
      const baseline=treeSession?.baseline??(workingConfig.contractRevision<9?migrateConfigToR9(workingConfig):workingConfig);
      setTreeSession({classCode:result.classCode,baseline,staged:result.config,changes:result.changes});setDraftConfig(null);setEditing(false);setTreeReport(result.report);
    }else{setDraftConfig(result.config);setDraftScope('category');setEditing(true);}
    if(result.migration)setMigrationAttachment({...getWorkspaceState().migration,report:result.migration},result.config);
    setSelectedId(result.selectedId);setEditorExpanded(false);setReport(result.report);setImportConflict(null);setMessage(result.kind==='classTree'?webMessage('web.ConfigStudio.bcbd36a76e5b'):webMessage('web.ConfigStudio.f5c88463240a'));
  };
  const importCategoryFile=async(file:File)=>{try{if(editing||categoryHasDraft||draftConfig)throw Error(webMessage('web.ConfigStudio.c31bac60df1e'));setMigrationAttachment({original:await captureImportOriginal(file)});const artifact=await readCategoryArtifact(file,config);if(treeSession&&artifact.payload.classCode!==treeSession.classCode)throw Error(webMessage('web.ConfigStudio.3dc6c6830acb'));const result=prepareCategoryImport(config,artifact);if(result.conflicts.length)setImportConflict({artifact,result});else applyCategoryImport(result);}catch(error){setMessage(String(error));}};
  const treePaths = () => treeSession ? [...treeSession.staged.nodes.filter(n=>n.path.class===treeSession.classCode).map(n=>'nodes/'+n.nodeId),'resources'] : [];
  const validateTree=async()=>{
    if(!treeSession)return;
    try{const live=packageCandidate?workingConfig:(await readDurableActiveConfig()).config,next=prepareClassTreeCommit(live,treeSession.baseline,treeSession.staged,treeSession.classCode),result=validateStudioModule(next,records,packageCandidate?treePaths():undefined);setTreeReport(result);setReport(result);setMessage(result.valid?webMessage('web.ConfigStudio.c4268deb0690'):webMessage('web.ConfigStudio.51edb6711964'));}catch(error){setTreeReport(null);setMessage(String(error));}
  };
  const saveTree=async()=>{
    if(!treeSession||editing||categoryHasDraft)return;
    try{const durable=packageCandidate?undefined:await readDurableActiveConfig(),next=prepareClassTreeCommit(durable?.config??workingConfig,treeSession.baseline,treeSession.staged,treeSession.classCode),result=validateStudioModule(next,records,packageCandidate?treePaths():undefined);setTreeReport(result);if(!result.valid)return;
      if(packageCandidate)stageCandidate(next,'Class 分类树');else setSavedConfig(await persistActiveConfig(next,true,durable));
      setTreeSession(null);setDraftConfig(null);setSelectedId('');setEditing(false);setReport(null);await saveStudioEditingSession(packageCandidate?{...editingSnapshot.current!,packageCandidate:{...packageCandidate,config:next},tree:null,draft:null,editing:false,selectedId:''}:null);
      if(!packageCandidate)setMessage(webMessage('web.ConfigStudio.8843ede1164c'));
    }catch(error){setMessage(String(error));}
  };
  const discardTree=async()=>{await saveStudioEditingSession(packageCandidate?{...editingSnapshot.current!,tree:null,draft:null,editing:false,selectedId:''}:null);setTreeSession(null);setDraftConfig(null);setSelectedId('');setEditing(false);setReport(null);setTreeReport(null);setMessage(webMessage('web.ConfigStudio.aa3556e94e5f'));};
  const importPackage = async (file?: File) => {
    if(treeSession){setMessage(webMessage('web.ConfigStudio.289de5def962'));return;}
    if (!file) return;
    if(hasRegionDraft||packageBusy){setMessage(webMessage('web.ConfigStudio.00302f138d67'));return;}
    if(importController.current)return;
    const controller=new AbortController();importController.current=controller;setImporting(true);setImportBusy(true);
    try {
      setMigrationAttachment({original:await captureImportOriginal(file)});
      const imported = await readConfigPackageWithDiagnostics(file,{signal:controller.signal,onProgress:setMessage});
      controller.signal.throwIfAborted();
      if(imported.editAudit){
        const current=detachedWorkspace||isOfflineMode()?undefined:await readFormalIdentity().catch(()=>undefined);
        controller.signal.throwIfAborted();
        if(!current)imported.recheckReason=webMessage('web.studio.localOnly');
        else if(imported.editAudit.baseline.configSha256!==current.configSha256)imported.recheckReason=`导入编辑稿的基线 r${imported.editAudit.baseline.revision} 与当前正式 r${current.revision} 不一致。请比较差异后确认，系统将重新全局核验；不会将其视为已经同步的正式配置。`;}
      if(imported.recheckReason)setImportReview(imported);else applyImportedPackage(imported,false);
    } catch (error) { setMessage(controller.signal.aborted?webMessage('web.ConfigStudio.3f8c4554a0ea'):error instanceof Error ? error.message : webMessage('web.ConfigStudio.6704a5946ea9')); }
    finally {importController.current=undefined;setImporting(false);setImportBusy(false);if(uploadRef.current)uploadRef.current.value='';}
  };
  const applyImportedPackage=(imported:{config:ConfigPackageV3;diagnostic?:TemporaryDiagnostic;editAudit?:import('./editAudit').EditAudit},recheck:boolean)=>{
    const migration=imported.config.contractRevision>=13&&imported.config.contractRevision<CONTRACT_CAPABILITIES.latest?migratePackageToContract(imported.config):undefined;
    const next=migration?.config??imported.config,importedReport=validateConfigPackage(next,records);
    setMigrationAttachment({...getWorkspaceState().migration,report:migration?.report??imported.diagnostic?.migration},next);
    if(migration?.report.changes.some(change=>change.kind==='unresolved')){
      setMessage(webMessage('web.ConfigStudio.fd13758be062'));
      return;
    }
    if(importedReport.issues.some(issue=>issue.code==='native-contract-structure-invalid')){setReport(importedReport);setMessage(webMessage('web.ConfigStudio.32f5b6ed96b6'));return;}
    beginCandidate(next,'import');setSelectedId('');setEditorExpanded(true);setImportedDiagnostic(imported.diagnostic);setImportedEditAudit(imported.editAudit,imported.config);setReport(importedReport);setAutoRecheck(recheck);
    setMessage(imported.diagnostic?webMessage('web.ConfigStudio.c0dff6d87b23'):webMessage('web.ConfigStudio.0b51d107053d'));
  };
  useEffect(()=>{if(autoRecheck&&packageCandidate&&!hasRegionDraft){setAutoRecheck(false);void validatePackageCandidate();}},[autoRecheck,packageCandidate,hasRegionDraft]);
  useEffect(()=>{const id=new URLSearchParams(location.search).get('labHandoff');if(!id)return;const key='cairnmap-config-lab-handoff:'+id,raw=sessionStorage.getItem(key);if(!raw)return;if(hasRegionDraft||packageDraft){setMessage(webMessage('web.ConfigStudio.f850b1f852ec'));return;}if(window.confirm(webMessage('web.ConfigStudio.ae85ed9bfc94')))try{const config=JSON.parse(raw) as ConfigPackageV3;applyImportedPackage({config},true);sessionStorage.removeItem(key);}catch(error){setMessage(String(error));}},[hasRegionDraft,packageDraft]);
  const inheritedGeometry = selected ? geometries.find((geometry) => Boolean(resolveGeometryProfile(config, selected.path, geometry)?.enabled)) : undefined;
  const parentPresets = !selected?.geometryType && geometries.some(geometry=>Boolean(selected?.geometryProfiles[geometry]));
  const geometry = parentPresets ? undefined : selected?.geometryType ?? inheritedGeometry;
  const effectiveProfile = selected && geometry ? resolveGeometryProfile(config, selected.path, geometry) : undefined;
  const profile = selected && geometry ? selected.geometryProfiles[geometry] ?? (effectiveProfile ? { ...clone(effectiveProfile), zoomPriority: { rules: effectiveProfile.zoomPriority.rules.map(rule => ({ ...clone(rule), id: `${selected.nodeId}-${rule.id}` })) } } : editableGeometryProfile(geometry, config.contractRevision)) : undefined;
  const compatibleScenarios = useMemo(()=>selected ? PREVIEW_SCENARIOS.filter((item) => previewScenarioCompatible(config, selected, item.id)) : [],[config,selected]);
  const activeScenario = compatibleScenarios.some((item) => item.id === scenario) ? scenario : compatibleScenarios[0]?.id;
  const updateSelected = (updater: (node: CategoryNode) => CategoryNode) => selected && setConfig((current) => updateNode(current, selected.nodeId, updater));

  const restoreFormalDefault = async () => {
    if (hasRegionDraft || packageDraft || packageBusy || importBusy) return;
    setPackageBusy(true);setMessage(webMessage('web.ConfigStudio.0296a7137fd5'));
    try { await restoreApplicationDefault();location.reload(); }
    catch (error) { setMessage(String(error)); }
    finally { setPackageBusy(false); }
  };
  const chooseNode=(node:CategoryNode,drop=false,chosenSample=confirmNode?pendingSample.current:undefined)=>{
    if(lookupHasDraft||engineHasDraft||categoryHasDraft||!canHistory()){
      setMessage('请先结束全局或新建编辑并确认未完成输入');setPicking(false);return;
    }
    if(node.nodeId!==selectedId&&editing&&!drop&&!confirmNode&&beforeCategory.current?.value!==config){
      pendingSample.current=chosenSample;askNode(node);setPicking(false);return;
    }
    if(!editing||node.nodeId!==selectedId){
      const initial=beforeCategory.current;
      const value=drop && initial?.base===workingConfig && initial.id===selectedId?initial.value:config;
      if(!value.nodes.some(n=>n.nodeId===node.nodeId)){setMessage('该分类在放弃更改后不存在');askNode(undefined);return}
      beforeCategory.current={id:node.nodeId,base:workingConfig,value};
      featureHistory.reset();setSelectedId(node.nodeId);setDraftConfig(value);setEditing(true);setDraftScope('category');
      setTreeReport(null);setReport(null);setStep(1);view('稿');
      if(previewScenarioCompatible(value,node,'mediumPolygon'))setScenario('mediumPolygon');
    }
    setSample(chosenSample);pendingSample.current=undefined;
    setEditorExpanded(false);setPicking(false);askNode(undefined);showMap(false);setDrawer(false);side(undefined);
    setMessage('当前编辑 · '+nodeLabel(node));
  };
  const keepAndOpen=()=>{
    if(!confirmNode)return;
    const next=validateStudioModule(config,records,packageCandidate?['nodes/'+selectedId]:undefined);
    if(categoryDraftReport(next).issues.some(i=>i.severity==='error'&&(!treeSession||i.path.startsWith('nodes/'+selectedId)))){
      setReport(next);setMessage('当前分类存在错误，已保留原稿，请先修正或暂存');askNode(undefined);return;
    }
    chooseNode(confirmNode);
  };
  const saveLocal=async()=>{
    try{
      if(composing.current||packageBusy||importBusy)throw Error('请先结束输入或导入');
      const snapshot=editingSnapshot.current;
      await saveStudioEditingSession(snapshot);await flushWorkspace();
      if(getWorkspaceState().writeError)throw Error(getWorkspaceState().writeError);
      setMessage('已暂存至本机工作区，尚未发布');
    }catch(err){setMessage(String(err))}
  };
  const checkCurrent=()=>{
    if(!canHistory()){setMessage('请先确认未完成输入或保存');return}
    const own=document.querySelector<HTMLButtonElement>('main.config-editor [data-studio-check]:not(:disabled)');
    if(activeTab!=='features'&&own){own.click();return}
    if(packageCandidate&&!hasRegionDraft){void validatePackageCandidate();return}
    if(activeTab!=='features'&&hasRegionDraft){setMessage('请在当前编辑区检查未完成的输入');return}
    validate();
  };
  const openAside=(area:'tree'|'global')=>{
    setDrawer(false);side(task===area?undefined:area);showMap(false);
    if(area==='global')requestAnimationFrame(()=>{
      const d=document.querySelector<HTMLDetailsElement>('[data-fold-key="feature-global-settings"]');
      if(d)d.open=true;
    });
  };
  return <StudioMode.Provider value={{modern,config,edit:visualEdit}}><RuntimePreviewProvider enabled={!example&&!editorExpanded&&activeTab==='features'} config={displayConfig} node={displayNode} scenario={activeScenario} onShow={() => setEditorExpanded(false)} resetKey={`${editing}:${activeTab}`}><main data-side={modern?task:undefined} data-folded={collapsed} data-mobile={mobile} data-map={map} data-grid={simpleGround}
      data-step={step} data-placeholder={!selected||!editing} data-ui={modern?"modern":"classic"} data-drawer={drawer?"open":"closed"} onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false}} data-buffer-scope={`${activeTab}:${selectedId}`} {...(packageBusy?{inert:''}:{})} aria-busy={packageBusy} className="config-editor cm-editor-design fixed inset-0 z-[3000] flex h-screen flex-col overflow-hidden bg-slate-100 text-slate-800">
    {modern&&<>
      <StudioDesk tab={activeTab} config={config} node={selected} dirty={hasRegionDraft}
        collapsed={collapsed} mobile={mobile} map={region?map:!editorExpanded} drawer={drawer} focus={editorExpanded} message={message}
        fold={()=>region?menu(!mobile):fold(!collapsed)} hide={()=>menu(false)}
        tools={()=>{side(undefined);setDrawer(!drawer)}} search={()=>{setPicking(true)}}
        check={checkCurrent} stash={()=>void saveLocal()}
        undo={historyAction(draftControls.undo)} redo={historyAction(draftControls.redo)}
        open={switchTab} settings={()=>openAside('global')} library={()=>openAside('tree')}
        sample={()=>samples(true)} shelves={shelved} restore={t=>void restoreTab(t)}
        toggleMap={()=>{if(region){setEditorExpanded(false);showMap(!map)}else setEditorExpanded(!editorExpanded)}}>
        {!!selected&&(editing||!!draftConfig&&!treeSession&&draftScope==='category')&&activeTab==='features'&&<>
          <button type="button" aria-label="保存分类" title="检查后保存" disabled={!report?.valid} onClick={()=>void save()}><Save/><span>保存分类</span></button>
          {editing&&!treeSession&&<button type="button" onClick={()=>void stageCategoryNode()}>完成当前编辑</button>}
          <button type="button" onClick={()=>{if(window.confirm('放弃全部尚未保存的分类修改？'))void discard()}}>放弃分类修改</button>
        </>}
        {appearanceHistory?.at===config&&editing&&<button type="button" onClick={stepAppearance}>{appearanceHistory.redo?'重做整批套件变更':'撤销整批套件变更'}</button>}
      </StudioDesk>
      {picking&&<ChooseCategory config={config} current={selected} locked={treeSession?.classCode}
        close={()=>setPicking(false)} accept={n=>chooseNode(n)}/>}
      {samplePanel&&<MapSamples records={records} config={config} locked={treeSession?.classCode} selected={sample}
        onClose={()=>samples(false)} onPick={i=>{
          const item=records[i];
          const key=classificationPathKey({class:item.Class!,kind:item.Kind,skind:item.SKind??item.Skind,skind2:item.SKind2??item.Skind2});
          const target=config.nodes.find(n=>classificationPathKey(n.path)===key);
          if(target){samples(false);chooseNode(target,false,i)}
        }}/>}
      {confirmNode&&<ConfigDialog open title="当前分类有未保存修改" onClose={()=>askNode(undefined)}>
        <p>切换到 {nodeLabel(confirmNode)}。保留会将修改留在同一份工作稿中。</p>
        <div className="sd-flex">
          <button type="button" onClick={()=>askNode(undefined)}>返回继续编辑</button>
          <button type="button" disabled={!beforeCategory.current||beforeCategory.current.base!==workingConfig||beforeCategory.current.id!==selectedId}
            title="仅限在本次会话中打开的分类" onClick={()=>chooseNode(confirmNode,true)}>放弃本次修改</button>
          <button type="button" className="sd-primary" onClick={keepAndOpen}>保留并切换</button>
        </div>
      </ConfigDialog>}
    </>}







{destination&&<div className="cm-tools" role="dialog"><strong>尚有未保存编辑</strong><button type="button" onClick={()=>void stashTab(destination)}>暂存并切换</button>
<button type="button" onClick={()=>{queueSwitch({tab:destination,origin:activeTab,base:workingConfig});offer(undefined);setDrawer(false);setMessage('请在本区确认保存，通过后自动切页')}}>保存本区后切换</button><button type="button" onClick={()=>offer(undefined)}>留在原处</button></div>}
    {afterSave&&<div className="cm-tools" role="status">请在当前区按原规则保存，所有编辑通过后自动切至{{general:'总体规则',features:'要素设计',workflows:'工作流'}[afterSave.tab]}。<button type="button" onClick={()=>queueSwitch(undefined)}>取消切换</button></div>}
<div className="cm-rail"><header className="cm-studio-header flex shrink-0 flex-wrap items-center gap-3 border-b bg-white px-5 py-3"><SlidersHorizontal className="h-5 w-5 text-violet-600" /><div className="cm-studio-title min-w-0 flex-1"><h1 className="font-bold">{webMessage('web.ConfigStudio.12c794ad3cf3')}</h1><p className="text-xs text-slate-500">{workingConfig.packageId}{webMessage('web.ConfigStudio.dab0200939d5')}{formatConfigRevision(workspace.baselineIdentity?.revision ?? workingConfig.revision)}{workspace.baselineSource ? `（${configurationSourceLabel(workspace.baselineSource)}）` : ''}{webMessage('web.ConfigStudio.2f5a57ddd540')}{workspace.editAudit?.checkpoints.slice(-1)[0]?.savedAt??'尚未保存检查点'}{webMessage('web.ConfigStudio.1566b0a48092')}{formatContractRevision(workingConfig.contractRevision)}{webMessage('web.ConfigStudio.08d86182451e')}</p><WorkspaceCacheStatus/><WorkspaceFiles/></div>{workingConfig.contractRevision<CONTRACT_CAPABILITIES.latest?<button type="button" className="rounded border px-3 py-1.5 text-sm" disabled={hasRegionDraft||packageBusy} onClick={()=>{try{const base=workingConfig.contractRevision<13?migrateConfigToR13(workingConfig).config:workingConfig;const next=migratePackageToContract({...base,revision:workingConfig.revision});setMigrationAttachment({...getWorkspaceState().migration,report:next.report},next.config,workingConfig);if(next.report.changes.some(change=>change.kind==='unresolved')){setMessage(webMessage('web.ConfigStudio.72f053230c61'));return;}beginCandidate(next.config,'migration');setSelectedId('');setEditorExpanded(true);setMessage('已建立 '+formatContractRevision(next.config.contractRevision)+webMessage('web.ConfigStudio.cc25cd573a79'));}catch(error){setMessage(String(error));}}}>{webMessage('web.ConfigStudio.48d3eae98222')}{formatContractRevision(CONTRACT_CAPABILITIES.latest)}{webMessage('web.ConfigStudio.51d8ce3cf644')}</button>:null}<button type="button" className="rounded border px-3 py-1.5 text-sm" disabled={hasRegionDraft||packageDraft||packageBusy} title={webMessage('web.ConfigStudio.6a6f9bfb25db')} onClick={()=>void restoreFormalDefault()}>{webMessage('web.ConfigStudio.18bcf5d8380e')}</button><button type="button" className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-sm" disabled={importBusy||hasRegionDraft||packageDraft||packageBusy} title={webMessage('web.ConfigStudio.83d383335605',{value0:String(formatContractRevision(migrationMinimumRevision())),value1:String(formatContractRevision(CONTRACT_CAPABILITIES.latest))})} onClick={() => uploadRef.current?.click()}><FileUp className="h-4 w-4" />{webMessage('web.ConfigStudio.94d19c713bb0')}</button><span className="hidden text-xs text-slate-500 2xl:inline">{webMessage('web.ConfigStudio.c01fdf29b269')}{formatContractRevision(migrationMinimumRevision())}{webMessage('web.ConfigStudio.238b9e8db71f')}{formatContractRevision(CONTRACT_CAPABILITIES.latest)}{webMessage('web.ConfigStudio.c447a184ce5b')}</span>{workspace.migration&&migrationVisibility==='closed'?<button type="button" className="rounded border px-3 py-1.5 text-sm" onClick={()=>setMigrationVisibility('expanded')}>{webMessage('web.ConfigStudio.9b6131177bff')}</button>:null}<GlobalPackageControls config={workingConfig} validationBaseline={packageCandidate?.baseline} records={records} hasDraft={importBusy||hasRegionDraft||packageBusy} formalBlocked={packageDraft} onValidated={run=>{if(packageCandidate)setPackageReport(run.report);else setReport(run.report);}} onSaved={setSavedConfig} onMessage={setMessage}/>{activeTab==='features'?<button type="button" className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-sm" disabled={!selected||activeTab!=='features'} onClick={() => setEditorExpanded((value) => !value)}>{editorExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}{editorExpanded ? webMessage('web.ConfigStudio.198270a592c0') : webMessage('web.ConfigStudio.1695f8ab334e')}</button>:null}<button type="button" className="rounded p-2 hover:bg-slate-100" onClick={() => { if(packageBusy||importBusy)return;onClose(); }} aria-label={webMessage('web.ConfigStudio.3fd47edce45b')}><X className="h-5 w-5" /></button><>{importing?<button type="button" className="rounded border px-3 py-1.5 text-sm" onClick={()=>importController.current?.abort()}>{webMessage('web.ConfigStudio.26bff7125c63')}</button>:null}</><input ref={uploadRef} className="hidden" type="file" accept=".zip,.json,application/zip,application/json" onChange={(event) => void importPackage(event.target.files?.[0])} /></header>
    <nav className="cm-studio-tabs flex shrink-0 flex-wrap gap-2 border-b bg-white px-5 py-2" aria-label={webMessage('web.ConfigStudio.d3416afcbc08')}><button type="button" role="tab" aria-selected={activeTab==='general'} className={`rounded border border-transparent px-4 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${activeTab==='general'?'bg-violet-600 text-white':'border-slate-200 bg-slate-100 hover:bg-slate-200'}`} onClick={()=>switchTab('general')}>{webMessage('web.ConfigStudio.a8c87d1ae39b')}</button><button type="button" role="tab" aria-selected={activeTab === 'features'} className={`rounded border border-transparent px-4 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${activeTab === 'features' ? 'bg-violet-600 text-white' : 'border-slate-200 bg-slate-100 hover:bg-slate-200'}`} onClick={() => switchTab('features')}>{webMessage('web.ConfigStudio.67ed034f904f')}</button><button type="button" role="tab" aria-selected={activeTab === 'workflows'} className={`rounded border border-transparent px-4 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${activeTab === 'workflows' ? 'bg-violet-600 text-white' : 'border-slate-200 bg-slate-100 hover:bg-slate-200'}`} onClick={() => switchTab('workflows')}>{webMessage('web.ConfigStudio.077fa6371576')}</button><span role="status" className="min-w-0 self-center text-xs text-slate-600">{message}</span></nav><button type="button" className="cm-switch" onClick={()=>void chooseInterface()}>{modern?'切换到经典界面':'切换到新版工作台'}</button>
{modern&&shelved.map(t=><div key={t}><button type="button" onClick={()=>void restoreTab(t)}>恢复{{features:'要素设计',general:'总体规则',workflows:'工作流'}[t]}暂存</button><button type="button" onClick={()=>void restoreTab(t,true)}>另存对照</button></div>)}</div>
    {workspace.importedDiagnostic?<div className="shrink-0 border-b bg-amber-50 px-5 py-2 text-xs">{webMessage('web.ConfigStudio.52c52842ca1e')}{workspace.importedDiagnostic.configuration.contractRevision} · {workspace.importedDiagnostic.exportedAt} · {workspace.importedDiagnostic.scope.mountedData?webMessage('web.ConfigStudio.61076c380f76'):webMessage('web.ConfigStudio.2679f9fe8a8c')}<button className="ml-2 rounded border bg-white px-2 py-1" onClick={()=>setShowImported(true)}>{webMessage('web.ConfigStudio.b539aed51027')}</button></div>:null}
    <ConfigDialog open={showImported} title={webMessage('web.ConfigStudio.eacc12140978')} onClose={()=>setShowImported(false)}><p className="text-sm">{webMessage('web.ConfigStudio.7d837d71ee4b')}</p>{workspace.importedDiagnostic?<DiagnosticGroups language={config.application?.preferences.language} report={workspace.importedDiagnostic.report}/>:null}</ConfigDialog>
    <ConfigDialog open={!!importReview} title={webMessage('web.ConfigStudio.54ddc1c60a4f')} onClose={()=>setImportReview(undefined)}><p>{importReview?.recheckReason}</p><p className="text-sm">{webMessage('web.ConfigStudio.f7b6b98d5d2f')}</p><button className="rounded bg-violet-600 px-3 py-2 text-white" onClick={()=>{if(importReview)applyImportedPackage(importReview,true);setImportReview(undefined);}}>{webMessage('web.ConfigStudio.48ac622fdc75')}</button></ConfigDialog>
    {packageCandidate ? <section aria-label={webMessage('web.ConfigStudio.3055269879f7')} className="flex shrink-0 flex-wrap items-center gap-3 border-b border-violet-200 bg-violet-50 px-5 py-3">
      <div className="min-w-0 flex-1 basis-64"><strong className="text-sm">{webMessage('web.ConfigStudio.2383a84580a6')}{packageCandidate.baseline.contractRevision}{packageCandidate.config.contractRevision !== packageCandidate.baseline.contractRevision ? ` → c${packageCandidate.config.contractRevision}` : ''}</strong><p className="text-xs text-slate-600">{webMessage('web.ConfigStudio.64b2022ec6eb')}{hasRegionDraft?webMessage('web.ConfigStudio.a8937b1775ff'):webMessage('web.ConfigStudio.256f8ef455dc')}</p></div>
      <button type="button" className="rounded border bg-white px-3 py-1.5 text-sm" disabled={hasRegionDraft||packageBusy} onClick={validatePackageCandidate}>{webMessage('web.ConfigStudio.fe2e30982926')}</button>
      <button type="button" className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 text-sm text-white disabled:bg-slate-300" disabled={hasRegionDraft||packageBusy||!packageReport?.valid} onClick={() => void savePackageCandidate()}><Save className="h-4 w-4" />{webMessage('web.ConfigStudio.37874cb30132')}</button>
      <button type="button" className="rounded border bg-white px-3 py-1.5 text-sm" disabled={hasRegionDraft||packageBusy} onClick={() => void discardPackageCandidate()}>{webMessage('web.ConfigStudio.8b5818b87df9')}</button>
    </section> : null}
    {activeTab==='general'?<div className="min-h-0 flex-1 overflow-hidden p-3"><GeneralRulesEditor config={workingConfig} isolated={packageDraft} drafts={generalDrafts} onDraftsChange={generalChange} onSave={saveGeneral} onValidate={()=>{if(packageCandidate){if(hasRegionDraft){setMessage(webMessage('web.ConfigStudio.ce45eebdf2ca'));return;}validatePackageCandidate();return;}const result=validateConfigPackage(savedConfig,records);setReport(result);setMessage(result.valid?webMessage('web.ConfigStudio.4467ca24155b'):webMessage('web.ConfigStudio.9af703dea9c6'));}}/></div>:activeTab === 'workflows' ? <div className="min-h-0 flex-1 overflow-hidden p-3"><WorkflowWorkbench key={diagnosticKey} config={workingConfig} isolated={packageDraft} initialSession={workflowSession} onSessionChange={flowChange} records={records} onChange={saveWorkflowPackage} onDelete={deleteWorkflow} onDraftStateChange={setWorkflowHasDraft} /></div> : <div className="cm-workspace-grid">{displayNode && !editorExpanded ? <section className="cm-validator-pane flex min-w-0 flex-col overflow-hidden rounded-xl border bg-white p-3"><div className="sd-preview-tools mb-2 flex shrink-0 flex-wrap items-start justify-between gap-2"><strong>{webMessage('web.ConfigStudio.d37575eb9a49')}</strong>{modern&&<div className="cm-steps">{(['原','稿','正式'] as const).map((v,i)=><button key={v} type="button" aria-pressed={v===compare} onClick={()=>{try{if(v==='正式'){const b=checkpoint().baselineConfig;if(!b)throw Error('当前工作区没有正式原件');chooseSource(b)}view(v)}catch(err){setMessage(String(err))}}}>{['原稿','当前试稿','正式基线'][i]}</button>)}<button type="button" disabled={hasRegionDraft||packageDraft} onClick={()=>void keepOriginal(true).catch(err=>setMessage(String(err)))}>更新原稿</button><button type="button" onClick={()=>samples(true)}>地图选样</button><button type="button" aria-pressed={simpleGround} onClick={()=>grid(!simpleGround)}>网格底图</button></div>}<div className="sd-options-hidden">{example?<div className="sd-flex sd-mounted"><span>选样 · {example.world} · {String(example.label)}</span>
        <button type="button" onClick={()=>setSample(undefined)}>切回模拟样例</button></div>:<><PreviewNameSelector />{activeScenario ? <HelpLabel context="ConfigStudio" className="grid min-w-0 flex-1 basis-40 gap-1 text-xs">{webMessage('web.ConfigStudio.d2ad768ba081')}<select className="w-full max-w-full rounded border px-2 py-1" value={activeScenario} onChange={(event) => setScenario(event.target.value)}>{compatibleScenarios.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></HelpLabel> : null}</>}</div></div>{selected && activeScenario ? <div className="cm-preview-frame min-w-0">{
        example&&displayNode?<ConfigRuntimePreview grid={simpleGround} key={compare} config={displayConfig} node={displayNode} scenario={activeScenario}
          position={example} fixture={example.fixture} onRuntimeError={error=>setMessage(error.message)}/>:
        <ConnectedConfigRuntimePreview grid={modern&&simpleGround} key={compare} config={displayConfig} node={displayNode} scenario={activeScenario} onRuntimeError={(error) => setMessage(webMessage('web.ConfigStudio.695fe2f01087',{value0:String(error.message)}))} />}</div> : <div className="flex h-full min-h-[300px] items-center justify-center rounded border border-dashed p-6 text-sm text-slate-500">{webMessage('web.ConfigStudio.255bd3e8a5df')}</div>}</section> : null}
      <section className={`cm-authoring-pane min-h-0 overflow-y-auto rounded-xl border bg-white p-4 ${editorExpanded ? 'col-span-full' : ''}`}><div className="sd-page-status mb-3 rounded border bg-slate-50 p-2 text-xs text-slate-700">{message}</div>{modern&&task&&<button type="button" className="sd-back" onClick={()=>side(undefined)}>返回编辑区</button>}
      <div className={modern?"sd-globals":"contents"}>{workingConfig.contractRevision>=19?<LazyDetails className="cm-panel space-y-2" data-fold-key="feature-global-settings">
        <summary className="cursor-pointer font-semibold">{webMessage('web.ConfigStudio.6590a176e3b9')}{lookupHasDraft||engineHasDraft?<span className="ml-2 text-xs font-normal text-amber-800">{webMessage('web.ConfigStudio.9cf8410a9f85')}</span>:null}</summary>
        <LookupTablesWorkspace config={workingConfig} isolated={packageDraft} draft={lookupDraft} onDraftChange={setLookupDraft} onSave={saveLookupTables} disabled={featureHasDraft||engineHasDraft} records={records} onLocate={locateDiagnostic}/>{([['renderTemplates',webMessage('web.ConfigStudio.250320f62837')],['densityGroups',webMessage('web.ConfigStudio.c68640697b34')],['common',webMessage('web.ConfigStudio.18a9d61deeb3')],['interactionBaselines',webMessage('web.ConfigStudio.afc7dae88a6f')]] as const).map(([section,title])=>(
          <EngineSettingsWorkspace key={section} section={section} title={title} config={workingConfig}
            draft={engineDraft?.section===section?engineDraft:null} onDraftChange={setEngineSectionDraft} onSave={saveEngine}
            disabled={featureHasDraft||lookupHasDraft||Boolean(engineDraft&&engineDraft.section!==section)||Boolean(registryCreation&&registryCreation.section!==section)}
            creating={registryCreation?.section===section} isolated={packageDraft} records={records} onLocate={locateDiagnostic}>
            {(engine,onChange)=>{
              if (!engine) return null;
              if (section==='common'||section==='interactionBaselines') return <EngineEditor config={{...workingConfig,engine}} engine={engine} onChange={onChange} section={section==='common'?'common':'interaction'}/>;
              const Registry = section==='renderTemplates' ? RenderTemplateRegistry : DensityRegistry;
              return <Registry engine={engine} config={workingConfig} onChange={onChange}
                selection={registrySelection[section]} onSelection={id=>setRegistrySelection(previous=>({...previous,[section]:id}))}
                creation={registryCreation} onCreation={setRegistryCreation}/>;
            }}
          </EngineSettingsWorkspace>
        ))}
    {engineDraft&&!engineDraft.section?<div role="alert" className="cm-subsection space-y-2">
      <p>{webMessage('web.ConfigStudio.b16dbef8f114')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border px-2" onClick={()=>void captureImportOriginal(new File([JSON.stringify(engineDraft,null,2)],'旧引擎草稿.json',{type:'application/json'})).then(downloadOriginal).catch(error=>setMessage(String(error)))}>{webMessage('web.ConfigStudio.64e18f4f5a22')}</button>
        {([['common',webMessage('web.ConfigStudio.18a9d61deeb3')],['interactionBaselines',webMessage('web.ConfigStudio.afc7dae88a6f')]] as const).map(([section,title])=><button type="button" key={section} className="rounded border px-2" disabled={engineDraft.recovered?.includes(section)} onClick={()=>{try{if(workingConfig.engine)setEngineDraft(splitLegacyEngineDraft(workingConfig.engine,engineDraft,section));}catch(error){setMessage(String(error));}}}>{webMessage('web.ConfigStudio.2f4d77182076')}{title}</button>)}
        <button type="button" className="rounded border px-2" onClick={()=>{if(window.confirm(webMessage('web.ConfigStudio.1cd66de52739')))setEngineDraft(null);}}>{webMessage('web.ConfigStudio.f2ab9fa76581')}</button>
      </div>
    </div>:null}</LazyDetails>:<><LookupTablesWorkspace config={workingConfig} isolated={packageDraft} draft={lookupDraft} onDraftChange={setLookupDraft} onSave={saveLookupTables} disabled={featureHasDraft||engineHasDraft} records={records}/><EngineSettingsWorkspace config={workingConfig} draft={engineDraft} onDraftChange={setEngineDraft} onSave={saveEngine} disabled={featureHasDraft||lookupHasDraft} isolated={packageDraft} records={records}>{(engine,onChange)=><EngineEditor config={{...workingConfig,engine:engine??createV32EngineDefaults()}} engine={engine??createV32EngineDefaults()} onChange={onChange}/>}</EngineSettingsWorkspace></>}</div><fieldset className="sd-feature" disabled={lookupHasDraft||engineHasDraft}><div className={treeSession?'rounded-lg border-2 border-violet-300 p-3':''} aria-label={treeSession?webMessage('web.ConfigStudio.4fcd8baf7abe'):webMessage('web.ConfigStudio.2d47bd304fcf')}>{treeSession?<section aria-label={webMessage('web.ConfigStudio.a4ce6a668740')} className="cm-panel mt-4 space-y-2 border-2 border-violet-400 bg-violet-50"><h2 className="font-semibold">{webMessage('web.ConfigStudio.a3fa69d3899d')}{treeSession.classCode}</h2><p className="text-xs">{webMessage('web.ConfigStudio.925e6ee9a4d1')}</p><div className="flex flex-wrap gap-2"><button type="button" disabled={editing||categoryHasDraft} className="rounded border bg-white px-3 py-1" onClick={validateTree}>{webMessage('web.ConfigStudio.2aca84189bfb')}</button><button type="button" disabled={editing||categoryHasDraft||!treeReport?.valid} className="rounded bg-violet-600 px-3 py-1 text-white disabled:bg-slate-300" onClick={()=>void saveTree()}>{webMessage('web.ConfigStudio.a5116bcfc234')}</button><button type="button" className="rounded border bg-white px-3 py-1" onClick={discardTree}>{webMessage('web.ConfigStudio.db14cdad9663')}</button></div><LazyDetails><summary>{webMessage('web.ConfigStudio.23b8dba42f41')}</summary>{treeSession.changes.map((item,index)=><p key={index} className="text-xs">{item}</p>)}</LazyDetails></section>:null}
        <section className="cm-panel sd-tree"><h2 className="mb-3 font-semibold">{webMessage('web.ConfigStudio.713f0de7c77c')}</h2>{!modern&&<CategoryPathPicker config={config} value={selected?.path??{class:''}} disabled={editing||categoryHasDraft} lockedClass={treeSession?.classCode} label={webMessage('web.ConfigStudio.182a0480aae8')} onChange={path=>{const node=config.nodes.find(item=>classificationPathKey(item.path)===classificationPathKey(path));setSelectedId(node?.nodeId??'');setEditorExpanded(!node);}}/>}<fieldset disabled={editing}><CategoryCreationPanel initialDraft={restoredSession?.categoryCreation} onSessionChange={setCategoryCreation} config={config} parent={selected} lockedClass={treeSession?.classCode} onDraftStateChange={setCategoryHasDraft} onCreate={(next,node)=>{setConfig(next);setDraftScope('category');setSelectedId(node.nodeId);setEditorExpanded(false);setCategoryHasDraft(false);setMessage(treeSession?webMessage('web.ConfigStudio.452b1d5c989e'):webMessage('web.ConfigStudio.a18412a3a6b6'));}}/></fieldset><CategoryFileControls config={treeSession?.staged??workingConfig} selectedId={selectedId} editing={editing||categoryHasDraft||Boolean(draftConfig)} onImport={file=>void importCategoryFile(file)}/><button type="button" disabled={!selected||hasRegionDraft||Boolean(treeSession)} className="mt-2 rounded border bg-white px-3 py-1.5 text-sm text-rose-700 disabled:text-slate-400" onClick={requestCategoryDeletion}>{webMessage('web.ConfigStudio.848b7c6bad20')}</button>{draftConfig&&!editing&&!treeSession?<section aria-label={webMessage('web.ConfigStudio.48a0b0325353')} className="cm-subsection mt-3 space-y-2"><p className="text-xs">{webMessage('web.ConfigStudio.e012d1ac49ed')}</p><div className="flex flex-wrap gap-2"><button type="button" className="rounded border bg-white px-3 py-1.5 text-sm" onClick={validate}>{webMessage('web.ConfigStudio.0e469f630d87')}</button><button type="button" disabled={!report?.valid} className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white disabled:bg-emerald-200" onClick={()=>void save()}>{webMessage('web.ConfigStudio.18a0252da8f2')}</button><button type="button" className="rounded border bg-white px-3 py-1.5 text-sm" onClick={()=>void discard()}>{webMessage('web.ConfigStudio.6f1c2d349339')}</button></div></section>:null}</section>
        {modern&&!editing&&<section className="sd-empty">
          <small>r{config.revision} / c{config.contractRevision}　·　{config.nodes.length} 个分类</small>
          <h2>{selected?nodeLabel(selected):'选择要编辑的分类'}</h2>
          <p>按名称或路径检索，也可以直接选择上级分类。试稿保存在本机工作区。</p>
          <div className="sd-flex">
            <button type="button" className="sd-primary" onClick={()=>{setPicking(true)}}>搜索或选择分类</button>
            {selected&&<button type="button" onClick={()=>chooseNode(selected)}>编辑此分类</button>}
            <button type="button" onClick={()=>samples(true)}>地图选样</button>
          </div>
        </section>}
        {!selected ? <section className="sd-unselected mt-4 rounded border border-dashed p-4"><p>{webMessage('web.ConfigStudio.1182b6f0bd11')}</p><div className="mt-2 flex gap-2"><button type="button" disabled={!editing} onClick={validate}>{webMessage('web.ConfigStudio.a4847ecee259')}</button><button type="button" disabled={!editing||!report?.valid} onClick={save}>{webMessage('web.ConfigStudio.a3030bf8f16d')}</button><button type="button" disabled={!editing} onClick={discard}>{webMessage('web.ConfigStudio.70403791a994')}</button></div></section> : <div className="sd-node mt-4 space-y-4"><section hidden={modern&&(!editing||step!==0)} className="rounded-lg border bg-slate-50 p-3"><div className="flex flex-wrap items-end gap-2">{!modern&&<button type="button" className="rounded border px-3 py-1.5 text-sm" onClick={readSelected}>{editing ? webMessage('web.ConfigStudio.8619edf48ad7') : webMessage('web.ConfigStudio.9eea7e137a79')}</button>}<button type="button" disabled={!editing} className="rounded border px-3 py-1.5 text-sm disabled:text-slate-300" onClick={validate}>{webMessage('web.ConfigStudio.c6e0be6585a6')}</button><button type="button" disabled={!editing || (treeSession?Boolean(report&&categoryDraftReport(report).issues.some(issue=>issue.severity==='error'&&issue.path.startsWith('nodes/'+selectedId)))||!report:!report?.valid)} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 text-sm text-white disabled:bg-emerald-200" onClick={save}><Save className="h-4 w-4" />{webMessage('web.ConfigStudio.a3030bf8f16d')}</button>{!treeSession?<button type="button" disabled={!editing} className="rounded border bg-white px-3 py-1.5 text-sm disabled:text-slate-300" onClick={()=>void stageCategoryNode()}>{webMessage('web.ConfigStudio.1e2caefac4ed')}</button>:null}<button type="button" disabled={!editing} className="rounded border px-3 py-1.5 text-sm disabled:text-slate-300" onClick={discard}>{webMessage('web.ConfigStudio.70403791a994')}</button></div><div className="mt-3 cm-flex-grid gap-2"><span className="rounded border bg-white px-2 py-1 text-sm">{webMessage('web.ConfigStudio.4acdc9d1515f')}{selected.path.class}</span><span className="rounded border bg-white px-2 py-1 text-sm">{webMessage('web.ConfigStudio.5ff823233971')}{selected.path.kind || '—'}</span><span className="rounded border bg-white px-2 py-1 text-sm">{webMessage('web.ConfigStudio.702263ec0098')}{selected.path.skind || '—'}</span><span className="rounded border bg-white px-2 py-1 text-sm">{webMessage('web.ConfigStudio.7f5955feab49')}{selected.path.skind2 || '—'}</span></div><div className="mt-3 flex flex-wrap items-center gap-4 rounded border bg-white p-2 text-sm"><strong>{webMessage('web.ConfigStudio.dfb27a5b0186')}</strong>{(config.contractRevision>=18?['fields','display','card','search'] as const:['fields','display','card'] as const).map((key) => <HelpLabel context="ConfigStudio" key={key}><input disabled={!editing||(config.contractRevision>=18&&key!=='fields'&&!selected.inheritDown?.fields)} type="checkbox" checked={selected.inheritDown?.[key] ?? (key!=='search')} onChange={(event) => {try{setConfig(changeNodeInheritance(config,selected.nodeId,key,event.target.checked));}catch(error){setMessage(String(error));}}} /> {key === 'fields' ? webMessage('web.ConfigStudio.49ecd0e342d6') : key === 'display' ? webMessage('web.ConfigStudio.e35e8f0b7bcb') : key==='search'?webMessage('web.ConfigStudio.b52b879cd1de'):webMessage('web.ConfigStudio.e00f1328a0e8')}</HelpLabel>)}</div></section>
          {editing ? <>{modern&&<div className="cm-steps sd-tabs">{['分类标识','字段设计','显示交互与层级','搜索控制','信息卡控制'].map((title,i)=><button key={title} type="button" aria-pressed={step===i} onClick={()=>setStep(i)}><small>{i+1}</small>{title}</button>)}</div>}
{modern&&step===0&&<><p>分类路径　{classificationPathKey(selected.path)}　·　{selected.nodeId}　请在上方分类树维护标识与包含关系。</p><FieldEditor modern identity config={config} node={selected} onChange={node=>setConfig(current=>updateNode(current,node.nodeId,()=>node))}/></>}
<div className="sd-fields" hidden={modern&&step!==1}><FieldEditor modern={modern} config={config} node={selected} onChange={(node) => setConfig((current) => updateNode(current, node.nodeId, () => node))} /></div><div hidden={modern&&step!==2}><section className="cm-panel"><h3 className="cm-panel-heading mb-2 font-semibold">{webMessage('web.ConfigStudio.f65833c6614e')}</h3><p className="mb-2 text-xs text-slate-500">{webMessage('web.ConfigStudio.978a236e95db')}</p><HelpLabel context="ConfigStudio" className="block max-w-sm text-sm">{webMessage('web.ConfigStudio.cd470ff29096')}<select className="ml-2 rounded border px-2 py-1" value={geometry ?? ''} onChange={(event) => { const next = event.target.value as GeometryKind; updateSelected((node) => ({ ...node, geometryType: next || undefined, geometryProfiles: next ? { [next]: node.geometryProfiles[next] ?? editableGeometryProfile(next, config.contractRevision) } : {} })); }}><option value="">{webMessage('web.ConfigStudio.9093acee459f')}</option>{geometries.map((item) => <option key={item} value={item}>{geometryLabel[item]}</option>)}</select></HelpLabel>{geometry && profile ? <div className="mt-2"><GeometryEditor key={selected.nodeId+geometry} config={config} path={selected.path} geometry={geometry} profile={profile} onChange={(next) => updateSelected((node) => ({ ...node, geometryType: geometry, geometryProfiles: { ...node.geometryProfiles, [geometry]: next } }))} /></div> : <ParentGeometryPresets config={config} node={selected} onChange={(kind,next)=>updateSelected(node=>({...node,geometryProfiles:{...node.geometryProfiles,[kind]:next}}))}/>} {config.contractRevision>=18?<NodeFieldSettingsEditor section="structure" config={config} node={selected} onChange={node=>setConfig(current=>updateNode(current,node.nodeId,()=>node))}/>:null}</section></div><div hidden={modern&&step!==3}>{config.contractRevision>=10?<NodeFieldSettingsEditor section={config.contractRevision>=18?'search':undefined} config={config} node={selected} onChange={node=>setConfig(current=>updateNode(current,node.nodeId,()=>node))}/>:<fieldset disabled={Boolean(treeSession)}><ContextBindingsEditor config={config} selected={selected} onChange={setConfig} /></fieldset>}</div><div hidden={modern&&step!==4}><V3CardEditor config={config} node={selected} onChange={(node) => setConfig((current) => updateNode(current, node.nodeId, () => node))} /></div></> : <p className="rounded border border-dashed p-5 text-sm text-slate-500">{webMessage('web.ConfigStudio.710e6baffce3')}</p>}</div>}</div></fieldset></section></div>}
    <CategoryDeletionDialog plan={deletionPlan} onClose={()=>setDeletionPlan(null)} onConfirm={confirmCategoryDeletion}/><ConfigDialog open={applicationImpact.length>0} title={webMessage('web.ConfigStudio.43019abd8f2e')} onClose={()=>finishImpact(false)}>{applicationImpact.map((message,index)=><p className="text-sm" key={index}>{message}</p>)}<button type="button" className="rounded border px-3 py-1" onClick={()=>finishImpact(false)}>{webMessage('web.ConfigStudio.fa316ddb6724')}</button><button type="button" className="ml-2 rounded bg-violet-600 px-3 py-1 text-white" aria-label={webMessage('web.ConfigStudio.485de228db72')} onClick={()=>finishImpact(true)}>{webMessage('web.ConfigStudio.60d584daa1b5')}</button></ConfigDialog><ConfigDialog open={Boolean(importConflict)} title={webMessage('web.ConfigStudio.844f0a37c640')} onClose={()=>setImportConflict(null)}>{importConflict?<><p className="text-sm">{webMessage('web.ConfigStudio.a81293b74b97')}</p>{importConflict.result.conflicts.map((item,index)=><p key={index} className="text-xs text-rose-700">{item}</p>)}<button type="button" className="rounded bg-violet-600 px-3 py-1 text-white" onClick={()=>{try{applyCategoryImport(prepareCategoryImport(config,importConflict.artifact,true));}catch(error){setMessage(String(error));}}}>{importConflict.result.conflicts.some(s=>s.includes('套件同 ID'))?'解决冲突并另存套件':webMessage('web.ConfigStudio.7bbe72338d4d')}</button>
{importConflict.result.conflicts.some(s=>s.includes('套件同 ID'))&&<button type="button" onClick={()=>{try{applyCategoryImport(prepareCategoryImport(config,importConflict.artifact,true,'local'))}catch(error){setMessage(String(error))}}}>按本地套件重算并解决冲突</button>}<button type="button" className="ml-2 rounded border px-3 py-1" onClick={()=>setImportConflict(null)}>{webMessage('web.ConfigStudio.26bff7125c63')}</button></>:null}</ConfigDialog><MigrationNotices visibility={migrationVisibility} onVisibilityChange={setMigrationVisibility} value={workspace.migration} onReport={report=>setMigrationAttachment({...workspace.migration,report})} onLocate={path=>{if(hasRegionDraft){setMessage(webMessage('web.ConfigStudio.5c1ed352cb53'));return;}const id=/nodes\/([^/]+)/.exec(path)?.[1];if(id){setSelectedId(id);setDraftConfig(clone(workingConfig));setDraftScope('category');setEditing(true);setActiveTab('features');setEditorExpanded(true);requestAnimationFrame(()=>requestAnimationFrame(()=>revealStudioSetting(path)));}else setMessage(path);}}/><Report onLocate={locateDiagnostic} config={config} records={records} report={packageReport??report} onConfirm={hasRegionDraft?undefined:paths=>{const next=confirmPrefillCopies(config,resolveEffectiveFields,paths);if(packageCandidate)stageCandidate(next,"预填副本确认");else beginCandidate(next,"editing");}} /></main></RuntimePreviewProvider></StudioMode.Provider>;
}

export default ConfigStudio;
