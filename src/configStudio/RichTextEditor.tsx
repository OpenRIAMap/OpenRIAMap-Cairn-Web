import {webMessage} from '../i18n/web';
import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {Fragment,Slice} from '@tiptap/pm/model';
import {closeHistory} from '@tiptap/pm/history';
import {registerConfigInput} from './BufferedControl';
import {HelpLabel} from './SettingHelp';
import {ModuleHelp} from './ModuleHelp';
import {inputBufferKey,readInputBuffer,writeInputBuffer} from './inputBufferStore';
import {richTextToEditor,richTextFromEditor,textStyleFields} from './richTextBridge';
import {applyStyle,changeLink,createRichTextKernel,formatState,linkRange,mapLinkRange} from './richTextKernel';
import {richTextFromDOM} from './richTextDom';
import {richTextProblems,safeRichTextLink,type RichTextDocument} from './richText';
import type {Editor} from '@tiptap/core';
import {EditorState,type Transaction} from '@tiptap/pm/state';
import './richTextEditor.css';

type Entry={editor:Editor;base:RichTextDocument;accepted:string;dirty:boolean;scopes:Set<string>;legacyKey?:string};
// In-memory editor history is separate from the existing recoverable c27 buffer.
const sessions=new Map<string,Entry>();
if(typeof window!=='undefined')window.addEventListener('cairn:discard-input-buffers',event=>{
  const scope=(event as CustomEvent<string>).detail;
  for(const [key,current] of sessions)if([...current.scopes].some(value=>value.startsWith(scope))){current.dirty=false;sessions.delete(key);writeInputBuffer(key);if(current.legacyKey)writeInputBuffer(current.legacyKey);}
});
type LinkDialog=ReturnType<typeof linkRange>&{address:string;display:string};

export default function RichTextEditor({value,onChange,label,documentId=label}:{value:RichTextDocument;onChange:(value:RichTextDocument)=>void;label:string;documentId?:string}){
  const host=useRef<HTMLDivElement>(null),entry=useRef<Entry>(),key=useRef(''),props=useRef({value,onChange}),composing=useRef(false);
  props.current={value,onChange};
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[ready,setReady]=useState(false),[,redraw]=useState(0);
  const [size,setSize]=useState(''),[link,setLink]=useState<LinkDialog>(),linkRef=useRef<LinkDialog>(),[richPaste,setRichPaste]=useState(false);
  linkRef.current=link;
  const [legacy,setLegacy]=useState<RichTextDocument>();
  const sizeList=useId();
  const read=()=>richTextFromEditor(entry.current!.editor.getJSON(),entry.current!.base);
  const commit=()=>{
    const current=entry.current;if(!current?.dirty)return;
    if(composing.current||current.editor.view.composing){setError(webMessage('web.RichTextEditor.2de09dc164de'));return;}
    try{
      const next=read(),errors=richTextProblems(next);setError(errors.join('；'));if(errors.length)return;
      current.dirty=false;current.accepted=JSON.stringify(next);current.base=next;
      if(current.legacyKey){writeInputBuffer(current.legacyKey);current.legacyKey=undefined;}
      writeInputBuffer(key.current);props.current.onChange(next);
    }catch(reason){setError(reason instanceof Error?reason.message:webMessage('web.RichTextEditor.b2f46e5efb1b'));}
  };
  useLayoutEffect(()=>{
    if(!host.current)return;
    setLink(undefined);
    const previousKey=inputBufferKey(host.current);key.current=`rich-text|${documentId}`;
    let initial=value,buffered=false;
    const raw=readInputBuffer(key.current),old=readInputBuffer(previousKey);
    try{
      if(raw){initial=JSON.parse(raw);buffered=true;}
      else if(old){const saved=JSON.parse(old) as RichTextDocument;if(documentId.includes(':announcement:'))setLegacy(saved);else{initial=saved;buffered=true;}}
    }catch{setError(webMessage('web.RichTextEditor.65034ed8684e'));}
    let current=sessions.get(key.current);
    if(current&&current.accepted!==JSON.stringify(value)&&!current.dirty){current.editor.destroy();sessions.delete(key.current);current=undefined;}
    if(!current){current={editor:createRichTextKernel(richTextToEditor(initial)),base:initial,accepted:JSON.stringify(value),dirty:buffered,scopes:new Set(),...(old&&!raw&&buffered?{legacyKey:previousKey}:{})};sessions.set(key.current,current);}
    current.scopes.add(previousKey);
    entry.current=current;current.editor.mount(host.current);
    current.editor.setOptions({editorProps:{
      attributes:{role:'textbox','aria-label':`${label} 正文`,'aria-multiline':'true',class:'cm-rich-editor min-h-36 rounded border p-3 outline-violet-500'},
      handleClick:(_view,_pos,event)=>{if((event.target as Element).closest('a')){event.preventDefault();return true;}return false;},
      handleKeyDown:(_view,event)=>{
        if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openLink();return true;}return false;
      },
      handlePaste:(_view,event)=>{
        event.preventDefault();
        if(event.clipboardData?.files.length){setNotice(webMessage('web.RichTextEditor.ccdec7e4aefc'));return true;}
        const text=event.clipboardData?.getData('text/plain')??'',html=event.clipboardData?.getData('text/html')??'';
        if(!text&&!html){setNotice(webMessage('web.RichTextEditor.18bd529f0a2f'));return true;}
        try{
          let pasted:RichTextDocument;
          if(richPasteRef.current&&html){
            const root=new DOMParser().parseFromString(html,'text/html').body;pasted=richTextFromDOM(root);
            setNotice(webMessage('web.RichTextEditor.d09ee1f58a91'));
          }else pasted={paragraphs:text.replace(/\r\n?/g,'\n').split('\n').map(line=>({runs:[{text:line}]}))};
          const nodes=richTextToEditor(pasted).content??[],editor=current!.editor;
          if(!richPasteRef.current||!html){
            const marks=(editor.state.storedMarks??editor.state.selection.$from.marks()).map(mark=>mark.toJSON());
            for(const paragraph of nodes)for(const node of paragraph.content??[])node.marks=marks;
          }
          const tr=closeHistory(editor.state.tr).replaceSelection(Slice.maxOpen(Fragment.fromJSON(editor.schema,nodes)));
          const errors=richTextProblems(richTextFromEditor(tr.doc.toJSON(),current!.base));
          if(errors.length){setError(errors.join('；')+webMessage('web.RichTextEditor.d440b95a4e75'));return true;}
          editor.view.dispatch(tr);return true;
        }catch{setError(webMessage('web.RichTextEditor.8cb323a4812f'));return true;}
      },
    }});
    const transaction=({transaction:tr}:{transaction:Transaction})=>{
      if(linkRef.current&&tr.docChanged)setLink({...linkRef.current,...mapLinkRange(linkRef.current,tr)});
      if(tr.docChanged){current!.dirty=true;try{writeInputBuffer(key.current,JSON.stringify(read()));}catch{setError(webMessage('web.RichTextEditor.55e81d9961e7'));}}
      const font=formatState(current!.editor,'fontSize');setSize(font==='mixed'?'':String(font??''));redraw(count=>count+1);
    };
    current.editor.on('transaction',transaction);
    const unregister=registerConfigInput({commit:()=>commit(),settle:()=>!current!.dirty});
    setReady(true);
    transaction({transaction:current.editor.state.tr});
    return()=>{setReady(false);unregister();current!.editor.off('transaction',transaction);current!.editor.unmount();if(sessions.get(key.current)!==current)current!.editor.destroy();entry.current=undefined;};
  },[documentId]);
  // Parent save echoes and normal re-renders must not reset the editing history.
  useEffect(()=>{
    const current=entry.current;if(!current||current.dirty||composing.current||current.accepted===JSON.stringify(value))return;
    // An explicit external replacement is a new editing baseline. Save echoes
    // return above; only this path resets history, without staging a user edit.
    current.editor.view.updateState(EditorState.create({schema:current.editor.schema,doc:current.editor.schema.nodeFromJSON(richTextToEditor(value)),plugins:current.editor.state.plugins}));
    current.base=value;current.accepted=JSON.stringify(value);setLink(undefined);const font=formatState(current.editor,'fontSize');setSize(font==='mixed'?'':String(font??''));redraw(count=>count+1);
  },[value]);
  const richPasteRef=useRef(false);richPasteRef.current=richPaste;
  const safeAction=(action:(editor:Editor)=>void)=>{if(!entry.current)return;if(composing.current||entry.current.editor.view.composing){setError(webMessage('web.RichTextEditor.039ff22d7c1f'));return;}setError('');action(entry.current.editor);};
  const openLink=()=>safeAction(editor=>{const range=linkRange(editor);setLink({...range,address:range.href??'',display:range.text});});
  const format=(field:typeof textStyleFields[number],next:unknown)=>safeAction(editor=>{applyStyle(editor,{[field]:next});editor.view.focus();});
  const state=(field:typeof textStyleFields[number])=>ready&&entry.current?formatState(entry.current.editor,field):undefined;
  return <div className="cm-rich-text rounded border bg-white p-2" aria-label={label} data-rich-text-document={documentId}>
    <div role="toolbar" aria-label={webMessage('web.RichTextEditor.743a0a5be43c',{value0:String(label)})} className="mb-2 flex flex-wrap items-center gap-2" onMouseDown={event=>{if((event.target as Element).closest('button'))event.preventDefault();}}>
      <HelpLabel context="RichTextEditor">{webMessage('web.RichTextEditor.da546fa38441')}<ModuleHelp title={webMessage('web.RichTextEditor.f71561b5af0a')} text={webMessage('web.RichTextEditor.2ba8e3f4a599')}/><input type="number" min="8" max="72" step="any" list={sizeList} className="w-20 rounded border" aria-label={webMessage('web.RichTextEditor.fb43dc8e376d',{value0:String(label)})} value={size} placeholder={state('fontSize')==='mixed'?webMessage('web.RichTextEditor.1b76c104f489'):webMessage('web.RichTextEditor.844b8cc8dff7')} onChange={event=>setSize(event.target.value)} onBlur={()=>{if(!size)return;const number=Number(size);if(!Number.isFinite(number)||number<8||number>72)setError(webMessage('web.RichTextEditor.c1cf41932a57'));else format('fontSize',number);}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/><datalist id={sizeList}>{[8,10,12,14,16,18,20,24,28,32,40,48,60,72].map(value=><option key={value} value={value}/>)}</datalist></HelpLabel>
      {(['bold','italic','underline'] as const).map((field,index)=><button type="button" key={field} aria-pressed={state(field)==='mixed'?'mixed':state(field)===true} className="rounded border px-2" disabled={!ready} onClick={()=>format(field,state(field)!==true)}>{['粗体','斜体','下划线'][index]}{state(field)==='mixed'?webMessage('web.RichTextEditor.6b16cb22256e'):''}</button>)}
      <button type="button" className="rounded border px-2" onClick={()=>safeAction(editor=>{applyStyle(editor,Object.fromEntries(textStyleFields.map(field=>[field,null])));editor.view.focus();})}>{webMessage('web.RichTextEditor.fc399ff46526')}</button>
      <HelpLabel context="RichTextEditor">{webMessage('web.RichTextEditor.4b8b25735e9b')}<ModuleHelp title={webMessage('web.RichTextEditor.070a8016fcc3')} text={webMessage('web.RichTextEditor.ed2808d0b557')}/><input type="color" aria-label={webMessage('web.RichTextEditor.90ebdc7705a1',{value0:String(label)})} value={typeof state('color')==='string'&&state('color')!=='mixed'?String(state('color')):'#000000'} onChange={event=>format('color',event.target.value)}/><span className="text-xs">{state('color')==='mixed'?webMessage('web.RichTextEditor.1b76c104f489'):String(state('color')??'默认')}</span></HelpLabel>
      <button type="button" className="rounded border px-2" onClick={()=>format('color',null)}>{webMessage('web.RichTextEditor.af76608af89e')}</button>
      <button type="button" className="rounded border px-2" onClick={openLink}>{webMessage('web.RichTextEditor.305378ddd2b8')}</button>
      <button type="button" className="rounded border px-2" disabled={!ready||!entry.current?.editor.can().undo()} onClick={()=>safeAction(editor=>{editor.commands.undo();editor.view.focus();})}>{webMessage('web.RichTextEditor.926a50b98ece')}</button>
      <button type="button" className="rounded border px-2" disabled={!ready||!entry.current?.editor.can().redo()} onClick={()=>safeAction(editor=>{editor.commands.redo();editor.view.focus();})}>{webMessage('web.RichTextEditor.03717b6f1070')}</button>
      <HelpLabel context="RichTextEditor" className="text-xs"><input type="checkbox" checked={richPaste} onChange={event=>setRichPaste(event.target.checked)}/>{webMessage('web.RichTextEditor.96f0d6356072')}<ModuleHelp title={webMessage('web.RichTextEditor.96f0d6356072')} text={webMessage('web.RichTextEditor.7082690cfb5d')}/></HelpLabel>
    </div>
    {legacy?<div role="status"><p>{webMessage('web.RichTextEditor.3d4ea04b7c62')}</p><button type="button" onClick={()=>safeAction(editor=>{editor.commands.setContent(richTextToEditor(legacy));entry.current!.legacyKey=inputBufferKey(host.current!);entry.current!.dirty=true;writeInputBuffer(key.current,JSON.stringify(legacy));setLegacy(undefined);})}>{webMessage('web.RichTextEditor.a80b1a41de99')}</button></div>:null}
    {link?<div role="dialog" aria-label={webMessage('web.RichTextEditor.be95adab2bea')} className="mb-2 rounded border p-3 space-y-2"><p>{link.mixed?webMessage('web.RichTextEditor.3df3c63f48b1'):webMessage('web.RichTextEditor.22e49f55f079')}</p><HelpLabel context="RichTextEditor">{webMessage('web.RichTextEditor.a9a3cff8046a')}<ModuleHelp title={webMessage('web.RichTextEditor.a9a3cff8046a')} text={webMessage('web.RichTextEditor.5db205a88179')}/><input aria-label={webMessage('web.RichTextEditor.a6edf83039b3')} value={link.display} disabled={link.text.includes('\n')} onChange={event=>setLink({...link,display:event.target.value})}/></HelpLabel><HelpLabel context="RichTextEditor">{webMessage('web.RichTextEditor.37aac5b4e639')}<ModuleHelp title={webMessage('web.RichTextEditor.37aac5b4e639')} text={webMessage('web.RichTextEditor.9bb506a8ca34')}/><input aria-label={webMessage('web.RichTextEditor.b72d10923029')} value={link.address} onChange={event=>setLink({...link,address:event.target.value})}/></HelpLabel><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>{if(!safeRichTextLink(link.address)){setError(webMessage('web.RichTextEditor.266d5fc493de'));return;}safeAction(editor=>{changeLink(editor,link,link.address,link.display||link.address);setLink(undefined);});}}>{webMessage('web.RichTextEditor.741e843d27c4')}</button><button type="button" onClick={()=>safeAction(editor=>{changeLink(editor,link,null,link.text);setLink(undefined);})}>{webMessage('web.RichTextEditor.59d7e9820d96')}</button><button type="button" onClick={()=>{setLink(undefined);entry.current?.editor.view.focus();}}>{webMessage('web.RichTextEditor.2cd0f3be8738')}</button>{safeRichTextLink(link.address)?<a href={link.address} target="_blank" rel="noopener noreferrer">{webMessage('web.RichTextEditor.a2639495cb4d')}</a>:null}</div></div>:null}
    <div ref={host} aria-label={webMessage('web.RichTextEditor.5cb84782117c',{value0:String(label)})} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;setError('');}} onBlur={event=>{if(!event.currentTarget.parentElement?.contains(event.relatedTarget as Node))commit();}}/>
    {error?<p role="alert" className="text-sm text-rose-700">{error}</p>:null}{notice?<p role="status" className="text-xs">{notice}</p>:null}
  </div>;
}
