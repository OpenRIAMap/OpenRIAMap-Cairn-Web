import {webMessage} from '../i18n/web';
import {ClassificationScopeEditor} from './ClassificationScopeEditor';
import {scopeCommonFields} from './runtime';
import {HelpLabel} from './SettingHelp';
import {ValueMapColorEditor} from './ValueMapColorEditor';
import type {ConfigPackageV3,ClassificationPath,RenderColorBinding} from './types';
import {classificationPathKey,resolveSelectableFields} from './runtime';
const samePath=(a:ClassificationPath,b:ClassificationPath)=>classificationPathKey(a)===classificationPathKey(b);
const allFieldKeys=(config:ConfigPackageV3,path:ClassificationPath)=>resolveSelectableFields(config,path).map(f=>f.key);
const nodeLabel=(node:ConfigPackageV3['nodes'][number])=>classificationPathKey(node.path)+' · '+(node.classificationLabels?.[node.path.skind2?'skind2':node.path.skind?'skind':node.path.kind?'kind':'class']?.zh||'');
export function ColorBindingEditor({ config, sourcePath: _sourcePath, fields, label, value, onChange, allowExternal = true }: {
  config: ConfigPackageV3; sourcePath: ClassificationPath; fields: string[]; label: string; value: RenderColorBinding; onChange: (next: RenderColorBinding) => void; allowExternal?: boolean;
}) {
  const mode = value.mode;
  const target = mode === 'external' ? value.target : undefined;
  const targetNode = target ? config.nodes.find((node) => samePath(node.path, target)) : undefined;
  const targetFields = value.mode==='external'&&value.targetScope?scopeCommonFields(config,value.targetScope).map(field=>field.key):targetNode ? allFieldKeys(config, targetNode.path) : [];
  return <fieldset className="rounded border bg-white p-2"><legend className="px-1 text-xs text-slate-600">{label}</legend>
    <div className="cm-flex-grid gap-2"><HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.2ee9066f2bc8')}<select className="mt-1 w-full rounded border px-2 py-1" value={mode} onChange={(event) => {
      const next = event.target.value as RenderColorBinding['mode'];
      if (next === 'fixed') onChange({ mode: 'fixed', color: '#334155' });
      else if(next==='valueMap')onChange({mode:'valueMap',field:fields[0]??'',entries:[],fallbackColor:'#334155'});
      else if (next === 'field') onChange({ mode: 'field', field: fields[0] ?? 'Name', fallbackColor: '#334155' });
      else if (next === 'relatedLine') onChange({ mode: 'relatedLine', strategy: 'featureRelation', fallbackColor: '#2563eb' });
      else onChange({ mode: 'external', target: { class: '' }, targetIdField: 'ID', targetColorField: '', fallbackColor: '#334155' });
    }}><option value="fixed">{webMessage('web.ColorBindingEditor.598af8ea38cf')}</option><option value="field">{webMessage('web.ColorBindingEditor.43ae07ccf2e3')}</option>{config.contractRevision>=9?<option value="valueMap">{webMessage('web.ColorBindingEditor.55c5b9085be0')}</option>:null}<option value="relatedLine">{webMessage('web.ColorBindingEditor.9566df9bd3c4')}</option>{allowExternal ? <option value="external">{webMessage('web.ColorBindingEditor.09fa8d822676')}</option> : null}</select></HelpLabel>
      {mode === 'fixed' ? <HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.070a8016fcc3')}<input className="mt-1 block h-8 w-full rounded border" type="color" value={value.color} onChange={(event) => onChange({ ...value, color: event.target.value })} /></HelpLabel> : null}
      {mode === 'field' ? <HelpLabel context="ColorBindingEditor" className="text-xs sm:col-span-2">{webMessage('web.ColorBindingEditor.ae1b0d3a77d6')}<select className="mt-1 w-full rounded border px-2 py-1" value={value.field} onChange={(event) => onChange({ ...value, field: event.target.value })}><option value="">{webMessage('web.ColorBindingEditor.bf16ca53b4d3')}</option>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel> : null}
    </div>
    {mode==='valueMap'?<ValueMapColorEditor fields={resolveSelectableFields(config,_sourcePath)} value={value} onChange={onChange}/>:null}
    {mode === 'relatedLine' ? <div className="mt-2 cm-flex-grid gap-2"><HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.bfac57c76877')}<select className="mt-1 w-full rounded border px-2 py-1" value={value.strategy} onChange={(event) => onChange({ ...value, strategy: event.target.value as typeof value.strategy })}><option value="featureRelation">{webMessage('web.ColorBindingEditor.aa150aa83c9f')}</option><option value="platformFirstLine">{webMessage('web.ColorBindingEditor.b18a4b93bc50')}</option><option value="stationFirstPlatform">{webMessage('web.ColorBindingEditor.df2b077678ce')}</option></select></HelpLabel><HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.dc1b2b1e7661')}<input className="mt-1 block h-8 w-full rounded border" type="color" value={value.fallbackColor ?? '#2563eb'} onChange={(event) => onChange({ ...value, fallbackColor: event.target.value })} /></HelpLabel><p className="md:col-span-2 text-xs text-slate-500">{webMessage('web.ColorBindingEditor.cac466ed6316')}</p></div> : null}
    {mode === 'external' ? <div className="mt-2 cm-flex-grid gap-2">{config.contractRevision>=18?<ClassificationScopeEditor config={config} label={webMessage('web.ColorBindingEditor.55e351481d97')} value={value.targetScope??(value.target.class?[value.target]:[])} onChange={next=>onChange({...value,target:{class:''},targetScope:Array.isArray(next)?{rows:next.map((path,index)=>({id:String(index),condition:'include',path}))}:next,targetColorField:''})}/>:<><HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.55e351481d97')}<select className="mt-1 w-full rounded border px-2 py-1" value={targetNode?.nodeId ?? ''} onChange={(event) => {
      const next = config.nodes.find((node) => node.nodeId === event.target.value);
      onChange({ ...value, target: next?.path ?? { class: '' }, targetColorField: '' });
    }}><option value="">{webMessage('web.ColorBindingEditor.99a15fab9abe')}</option>{config.nodes.map((node) => <option key={node.nodeId} value={node.nodeId}>{nodeLabel(node)}</option>)}</select></HelpLabel></>}
      <HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.012859954012')}<select className="mt-1 w-full rounded border px-2 py-1" value={value.targetIdField} onChange={(event) => onChange({ ...value, targetIdField: event.target.value })}>{fields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel>
      <HelpLabel context="ColorBindingEditor" className="text-xs">{webMessage('web.ColorBindingEditor.aaabd83f1cf2')}<select className="mt-1 w-full rounded border px-2 py-1" value={value.targetColorField} onChange={(event) => onChange({ ...value, targetColorField: event.target.value })}><option value="">{webMessage('web.ColorBindingEditor.bf16ca53b4d3')}</option>{targetFields.map((field) => <option key={field}>{field}</option>)}</select></HelpLabel>
    </div> : null}
    {mode==='field'&&config.contractRevision>=26?<HelpLabel context="ColorBindingEditor" className="mt-2 block text-xs">{webMessage('web.ColorBindingEditor.39af9140c11f')}<select aria-label={webMessage('web.ColorBindingEditor.65b94ed509bd')} value={value.fallbackField??''} onChange={e=>onChange({...value,fallbackField:e.target.value||undefined})}><option value="">{webMessage('web.ColorBindingEditor.f9462c7500bd')}</option>{fields.map(field=><option key={field}>{field}</option>)}</select></HelpLabel>:null}
    {mode === 'field' || mode === 'external' ? <HelpLabel context="ColorBindingEditor" className="mt-2 block text-xs">{webMessage('web.ColorBindingEditor.010e516fc5d6')}<input className="mt-1 block h-8 w-full rounded border" type="color" value={value.fallbackColor ?? '#334155'} onChange={event => onChange({ ...value, fallbackColor: event.target.value })} /></HelpLabel> : null}
  </fieldset>;
}
