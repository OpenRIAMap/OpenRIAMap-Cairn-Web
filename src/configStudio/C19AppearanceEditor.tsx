import {webMessage} from '../i18n/web';
import type { ReactNode } from 'react';
import { LabelAppearanceEditor } from './LabelAppearanceEditor';
import { LabelSourceEditor } from './LabelSourceEditor';
import { HelpLabel } from './SettingHelp';
import { MappingPreviewButton, useMappingPreview, usePreviewRowKeys } from './RuntimePreviewContext';
import { MappingValue, SelectSetting, SymbolFieldSelect, type SymbolEditorContext } from './SymbolFormControls';
import { defaultSymbolBehavior, labelModifierCapabilities } from './c19Render';
import type { AppearanceMapping, GeometryKind, RenderLabelAppearance, RenderLabelStyle, RenderRuleExtensions, SymbolBehavior } from './types';

export function SymbolBehaviorEditor({ value, onChange }: { value?: SymbolBehavior; onChange:(value:SymbolBehavior)=>void }) {
  const behavior = value ?? defaultSymbolBehavior();
  return <fieldset className="cm-subsection"><legend>{webMessage('web.C19AppearanceEditor.0f3ef1da128c')}</legend><div className="cm-flex-grid gap-2">
    {(['x','y'] as const).map(axis=><HelpLabel context="NativeSymbolSettings" key={axis}>{webMessage('web.C19AppearanceEditor.344eced25676')}{axis.toUpperCase()}{webMessage('web.C19AppearanceEditor.c39af1ea75c1')}<input type="number" step="any" value={behavior.offsetPx[axis]} onChange={e=>onChange({...behavior,offsetPx:{...behavior.offsetPx,[axis]:Number(e.target.value)}})}/></HelpLabel>)}
    <SelectSetting label={webMessage('web.C19AppearanceEditor.a77df00d2bdf')} value={behavior.anchor} choices={ [['geometry',webMessage('web.C19AppearanceEditor.9bc964cfa232')],['label',webMessage('web.C19AppearanceEditor.644b8c1c50c2')]] } onChange={anchor=>onChange({...behavior,anchor})}/>
    <SelectSetting label={webMessage('web.C19AppearanceEditor.3fff01e7c459')} value={behavior.visibility} choices={ [['independent',webMessage('web.C19AppearanceEditor.05cdb30a5483')],['withLabel',webMessage('web.C19AppearanceEditor.3be12158fbb6')]] } onChange={visibility=>onChange({...behavior,visibility})}/>
  </div></fieldset>;
}

export function AppearanceRows<T>({ fields, value, onChange, create, render }: Pick<SymbolEditorContext,'fields'> & {
  value: AppearanceMapping<T>; onChange:(value:AppearanceMapping<T>)=>void; create:()=>T;
  render:(item:T,onChange:(item:T)=>void)=>ReactNode;
}) {
  const field = fields.find(item=>item.key===value.field);
  const keys = usePreviewRowKeys(value.entries);
  const preview = useMappingPreview(value.entries.map((row,index)=>({id:keys[index],pins:[{field:value.field,value:row.value}]})));
  const replace = (index:number,row:AppearanceMapping<T>['entries'][number])=>onChange({...value,entries:value.entries.map((current,i)=>i===index?row:current)});
  return <div className="space-y-2">
    <SymbolFieldSelect label={webMessage('web.C19AppearanceEditor.f7d2e9ebdc09')} fields={fields} value={value.field} onChange={key=>onChange({field:key,entries:[]})}/>
    {value.entries.map((row,index)=><fieldset className="cm-subsection space-y-2" key={keys[index]}>
      <legend>{webMessage('web.C19AppearanceEditor.f9320f89cfbd')}{index+1}</legend>
      <div className="flex flex-wrap items-end gap-2"><MappingValue field={field} value={row.value} onChange={savedValue=>replace(index,{...row,value:savedValue})}/>
        <MappingPreviewButton preview={preview} row={keys[index]} index={index}/>
        <button type="button" className="text-rose-700" onClick={()=>onChange({...value,entries:value.entries.filter((_,i)=>i!==index)})}>{webMessage('web.C19AppearanceEditor.2f9daa828907')}</button></div>
      {render(row.item,item=>replace(index,{...row,item}))}
    </fieldset>)}
    <button type="button" className="rounded border px-2 py-1" disabled={!field} onClick={()=>{
      const type=field?.optionValueType??field?.type;
      onChange({...value,entries:[...value.entries,{value:type==='number'?0:type==='boolean'?false:'',item:create()}]});
    }}>{webMessage('web.C19AppearanceEditor.99049e59a6e8')}</button>
  </div>;
}

function LabelEffect({ context, geometry, extensions, appearance, collision, onChange }: {
  context:SymbolEditorContext; geometry:GeometryKind; extensions?:RenderRuleExtensions; appearance:RenderLabelAppearance;
  collision:RenderLabelStyle['collision']; onChange:(appearance:RenderLabelAppearance)=>void;
}) {
  const visual=appearance.style??{family:'gm-outline' as const,size:14};
  const allowed=labelModifierCapabilities(geometry,appearance,extensions);
  const patch=(values:Partial<RenderLabelAppearance>)=>onChange({...appearance,...values});
  const changeStyle=(style:typeof visual)=>{
    const support=labelModifierCapabilities(geometry,{...appearance,style},extensions);
    patch({style:{...style,modifiers:{bold:support.bold&&Boolean(style.modifiers?.bold),italic:support.italic&&Boolean(style.modifiers?.italic),underline:support.underline&&Boolean(style.modifiers?.underline)}}});
  };
  return <div className="space-y-2">
    <LabelAppearanceEditor {...context} value={visual} onChange={changeStyle} capabilities={allowed}/>
    {Object.values(allowed).includes(false)?<p className="text-xs text-slate-600">{webMessage('web.C19AppearanceEditor.f1f1d0afdb6c')}</p>:null}
    <LabelSourceEditor label={{...appearance,collision}} fields={context.fields.map(field=>field.key)} onChange={patch}/>
    <div className="cm-flex-grid gap-2">
      <HelpLabel context="C19AppearanceEditor">{webMessage('web.C19AppearanceEditor.cf875d84b266')}<input value={appearance.fallbackSources?.join(', ')??''} onChange={e=>patch({fallbackSources:e.target.value.split(',').map(value=>value.trim()).filter(Boolean)})}/></HelpLabel>
      <SelectSetting label={webMessage('web.C19AppearanceEditor.7e03931fe705')} value={appearance.valueFormat??'plain'} choices={ [['plain',webMessage('web.C19AppearanceEditor.354b28c85333')],['floorLabel',webMessage('web.C19AppearanceEditor.d943e5cdcc11')]] } onChange={valueFormat=>patch({valueFormat})}/>
      <SelectSetting label={webMessage('web.C19AppearanceEditor.7748f1612f3a')} value={appearance.placement??(geometry==='LineString'?'aboveLine':'center')} choices={ [['center',webMessage('web.C19AppearanceEditor.260cca3889c2')],['N',webMessage('web.C19AppearanceEditor.db5ba671d244')],['S',webMessage('web.C19AppearanceEditor.13c12b064b63')],['E',webMessage('web.C19AppearanceEditor.14ab1f2bce0a')],['W',webMessage('web.C19AppearanceEditor.e2e0c454e5d5')],['NE',webMessage('web.C19AppearanceEditor.ddf11974a72b')],['NW',webMessage('web.C19AppearanceEditor.fef304a69096')],['SE',webMessage('web.C19AppearanceEditor.eae5305a5c76')],['SW',webMessage('web.C19AppearanceEditor.8537c17b8e3e')],['aboveLine',webMessage('web.C19AppearanceEditor.b8232e800e45')],['belowLine',webMessage('web.C19AppearanceEditor.cb406856d087')],['near',webMessage('web.C19AppearanceEditor.263fa7d8fffd')]] } onChange={placement=>patch({placement})}/>
      {(['offsetX','offsetY'] as const).map(key=><HelpLabel context="C19AppearanceEditor" key={key}>{key==='offsetX'?'X':'Y'}{webMessage('web.C19AppearanceEditor.c39af1ea75c1')}<input type="number" step="any" value={appearance[key]??''} onChange={e=>patch({[key]:e.target.value===''?undefined:Number(e.target.value)})}/></HelpLabel>)}
      <SelectSetting label={webMessage('web.C19AppearanceEditor.63909a367805')} value={appearance.candidatePlacement??'relativeToPlacement'} choices={ [['relativeToPlacement',webMessage('web.C19AppearanceEditor.1a176d8353a2')],['aroundAnchor',webMessage('web.C19AppearanceEditor.fb1e4779dc5b')]] } onChange={candidatePlacement=>patch({candidatePlacement})}/>
      {geometry==='Point'?<><HelpLabel context="C19AppearanceEditor"><input type="checkbox" checked={Boolean(appearance.withDot)} onChange={e=>patch({withDot:e.target.checked})}/>{webMessage('web.C19AppearanceEditor.1fb79a94d6e6')}</HelpLabel>
        {appearance.withDot?<SelectSetting label={webMessage('web.C19AppearanceEditor.9b2bb5952ca8')} value={appearance.dotAnchorMode??'inline'} choices={ [['inline',webMessage('web.C19AppearanceEditor.99f159015eb1')],['anchorRight',webMessage('web.C19AppearanceEditor.0cf4ee7ab172')]] } onChange={dotAnchorMode=>patch({dotAnchorMode})}/>:null}</>:null}
    </div>
  </div>;
}

export function C19LabelEditor({ context, geometry, extensions, label, onChange }: {
  context:SymbolEditorContext; geometry:GeometryKind; extensions?:RenderRuleExtensions; label:RenderLabelStyle; onChange:(label:RenderLabelStyle)=>void;
}) {
  const { collision, mapping, mode, ...fallback } = label;
  const effect=(appearance:RenderLabelAppearance,change:(appearance:RenderLabelAppearance)=>void)=>
    <LabelEffect context={context} geometry={geometry} extensions={extensions} appearance={appearance} collision={collision} onChange={change}/>;
  return <section className="cm-subsection space-y-3"><h5 className="font-medium">{webMessage('web.C19AppearanceEditor.0981db0c6c2d')}</h5>
    <HelpLabel context="C19AppearanceEditor"><input type="checkbox" checked={label.visible} onChange={e=>onChange({...label,visible:e.target.checked})}/>{webMessage('web.C19AppearanceEditor.207d44510e48')}</HelpLabel>
    {label.visible?<><SelectSetting label={webMessage('web.C19AppearanceEditor.e6526eea3d00')} value={mode??'fixed'} choices={ [['fixed',webMessage('web.C19AppearanceEditor.d4b3f49cd2e4')],['valueMap',webMessage('web.C19AppearanceEditor.49bd22bf5649')]] } onChange={mode=>onChange({...label,mode,mapping:mode==='valueMap'?{field:'',entries:[]}:undefined})}/>
      {mapping?<AppearanceRows fields={context.fields} value={mapping} onChange={value=>onChange({...label,mapping:value})}
        create={()=>structuredClone(fallback)} render={(item,change)=><><HelpLabel context="C19AppearanceEditor"><input type="checkbox" checked={item.visible} onChange={e=>change({...item,visible:e.target.checked})}/>{webMessage('web.C19AppearanceEditor.50adc1e72748')}</HelpLabel>{item.visible?effect(item,change):null}</>}/>:null}
      {mapping?<h6 className="font-medium">{webMessage('web.C19AppearanceEditor.da89615f01da')}</h6>:null}
      {effect(fallback,appearance=>onChange({...appearance,collision,mode:mode??'fixed',mapping}))}
    </>:null}
  </section>;
}
