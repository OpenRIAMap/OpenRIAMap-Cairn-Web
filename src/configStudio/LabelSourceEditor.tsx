import {webMessage} from '../i18n/web';
import {HelpLabel} from './SettingHelp';
import { useRef, useState } from 'react';
import type { RenderLabelStyle } from './types';
import { evaluateLabelTemplate, parseLabelTemplate } from './labelTemplate';

export function LabelSourceEditor({label,fields,onChange}:{label:RenderLabelStyle;fields:string[];onChange:(patch:Partial<RenderLabelStyle>)=>void}){
  const input=useRef<HTMLTextAreaElement>(null),[sample,setSample]=useState<Record<string,string>>({});
  let paths:string[]=[],error='',preview='';
  if(label.sourceMode==='combined')try{const tokens=parseLabelTemplate(label.template??'');paths=[...new Set(tokens.filter(token=>token.kind==='field').map(token=>token.value))];preview=evaluateLabelTemplate(tokens,path=>sample[path])??'（主组合为空，将使用回退来源）';}catch(value){error=(value as Error).message;}
  const insert=(path:string)=>{const element=input.current,start=element?.selectionStart??label.template?.length??0,end=element?.selectionEnd??start,current=label.template??'';onChange({template:current.slice(0,start)+'"'+path+'"'+current.slice(end)});element?.focus();};
  return <section className="cm-subsection cm-label-source space-y-2" aria-label={webMessage('web.LabelSourceEditor.1f34271e9b35')}>
    <HelpLabel context="LabelSourceEditor" className="block text-xs">{webMessage('web.LabelSourceEditor.a488e93d69cc')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.sourceMode??'single'} onChange={event=>onChange({sourceMode:event.target.value as 'single'|'combined'})}><option value="single">{webMessage('web.LabelSourceEditor.83bfade098e8')}</option><option value="combined">{webMessage('web.LabelSourceEditor.4ef4310beb2c')}</option></select></HelpLabel>
    {label.sourceMode!=='combined'?<HelpLabel context="LabelSourceEditor" className="block text-xs">{webMessage('web.LabelSourceEditor.918a29965d79')}<select className="mt-1 w-full rounded border px-2 py-1" value={label.source??''} onChange={event=>onChange({source:event.target.value||undefined})}><option value="">{webMessage('web.LabelSourceEditor.936a3a473127')}</option>{fields.map(field=><option key={field}>{field}</option>)}</select></HelpLabel>:<>
      <HelpLabel context="LabelSourceEditor" className="block text-xs">{webMessage('web.LabelSourceEditor.a8b884f8adc8')}<textarea ref={input} className="mt-1 w-full rounded border px-2 py-1 font-mono" value={label.template??''} onChange={event=>onChange({template:event.target.value})} placeholder={'"bureau""line"'} /></HelpLabel>
      <p className="text-xs text-slate-600">{webMessage('web.LabelSourceEditor.86885f77c672')}</p>
      <div className="flex flex-wrap gap-1">{fields.map(field=><button type="button" className="rounded border px-2 py-1 text-xs" key={field} onDoubleClick={()=>insert(field)}>{field}</button>)}</div>
      {error?<p role="alert" className="text-xs text-red-700">{error}</p>:<details><summary className="text-xs">{webMessage('web.LabelSourceEditor.5298658611b4')}</summary><div className="cm-flex-grid gap-2">{paths.map(path=><HelpLabel context="LabelSourceEditor" className="text-xs" key={path}>{path}<input className="mt-1 w-full rounded border px-2 py-1" value={sample[path]??''} onChange={event=>setSample({...sample,[path]:event.target.value})}/></HelpLabel>)}</div><output className="block break-words rounded bg-slate-50 p-2 text-sm">{preview}</output></details>}
    </>}
  </section>;
}
