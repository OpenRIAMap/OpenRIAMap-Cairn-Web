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
    if(composing.current||current.editor.view.composing){setError('请先确认中文候选后再保存，当前输入已保留。');return;}
    try{
      const next=read(),errors=richTextProblems(next);setError(errors.join('；'));if(errors.length)return;
      current.dirty=false;current.accepted=JSON.stringify(next);current.base=next;
      if(current.legacyKey){writeInputBuffer(current.legacyKey);current.legacyKey=undefined;}
      writeInputBuffer(key.current);props.current.onChange(next);
    }catch(reason){setError(reason instanceof Error?reason.message:'正文暂无法保存，原文已保留。');}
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
    }catch{setError('恢复的正文缓冲无法解析，已保留原缓冲，请先检查草稿。');}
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
        if(event.clipboardData?.files.length){setNotice('本轮不支持图片或附件粘贴，正文保持。');return true;}
        const text=event.clipboardData?.getData('text/plain')??'',html=event.clipboardData?.getData('text/html')??'';
        if(!text&&!html){setNotice('剪贴板未提供可用文字，原正文和选区保持。');return true;}
        try{
          let pasted:RichTextDocument;
          if(richPasteRef.current&&html){
            const root=new DOMParser().parseFromString(html,'text/html').body;pasted=richTextFromDOM(root);
            setNotice('已仅保留文字和 c27 支持的基础格式；排版、图片及附件未导入。');
          }else pasted={paragraphs:text.replace(/\r\n?/g,'\n').split('\n').map(line=>({runs:[{text:line}]}))};
          const nodes=richTextToEditor(pasted).content??[],editor=current!.editor;
          if(!richPasteRef.current||!html){
            const marks=(editor.state.storedMarks??editor.state.selection.$from.marks()).map(mark=>mark.toJSON());
            for(const paragraph of nodes)for(const node of paragraph.content??[])node.marks=marks;
          }
          const tr=closeHistory(editor.state.tr).replaceSelection(Slice.maxOpen(Fragment.fromJSON(editor.schema,nodes)));
          const errors=richTextProblems(richTextFromEditor(tr.doc.toJSON(),current!.base));
          if(errors.length){setError(errors.join('；')+' 粘贴未应用，原正文已保留。');return true;}
          editor.view.dispatch(tr);return true;
        }catch{setError('粘贴内容无法安全转换，原正文已保留。');return true;}
      },
    }});
    const transaction=({transaction:tr}:{transaction:Transaction})=>{
      if(linkRef.current&&tr.docChanged)setLink({...linkRef.current,...mapLinkRange(linkRef.current,tr)});
      if(tr.docChanged){current!.dirty=true;try{writeInputBuffer(key.current,JSON.stringify(read()));}catch{setError('正文转换未完成，当前内容仍保留在编辑器中。');}}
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
  const safeAction=(action:(editor:Editor)=>void)=>{if(!entry.current)return;if(composing.current||entry.current.editor.view.composing){setError('请先确认中文候选后再操作，当前输入已保留。');return;}setError('');action(entry.current.editor);};
  const openLink=()=>safeAction(editor=>{const range=linkRange(editor);setLink({...range,address:range.href??'',display:range.text});});
  const format=(field:typeof textStyleFields[number],next:unknown)=>safeAction(editor=>{applyStyle(editor,{[field]:next});editor.view.focus();});
  const state=(field:typeof textStyleFields[number])=>ready&&entry.current?formatState(entry.current.editor,field):undefined;
  return <div className="cm-rich-text rounded border bg-white p-2" aria-label={label} data-rich-text-document={documentId}>
    <div role="toolbar" aria-label={`${label} 格式`} className="mb-2 flex flex-wrap items-center gap-2" onMouseDown={event=>{if((event.target as Element).closest('button'))event.preventDefault();}}>
      <HelpLabel context="RichTextEditor">字号 <ModuleHelp title="字号" text="对选区设置 8–72 CSS px 字号；没有选区时设置后续输入。混合表示选区字号不同，留空保持原值。"/><input type="number" min="8" max="72" step="any" list={sizeList} className="w-20 rounded border" aria-label={`${label} 字号`} value={size} placeholder={state('fontSize')==='mixed'?'混合':'默认'} onChange={event=>setSize(event.target.value)} onBlur={()=>{if(!size)return;const number=Number(size);if(!Number.isFinite(number)||number<8||number>72)setError('字号必须为 8–72px，原字号保持。');else format('fontSize',number);}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}}}/><datalist id={sizeList}>{[8,10,12,14,16,18,20,24,28,32,40,48,60,72].map(value=><option key={value} value={value}/>)}</datalist></HelpLabel>
      {(['bold','italic','underline'] as const).map((field,index)=><button type="button" key={field} aria-pressed={state(field)==='mixed'?'mixed':state(field)===true} className="rounded border px-2" disabled={!ready} onClick={()=>format(field,state(field)!==true)}>{['粗体','斜体','下划线'][index]}{state(field)==='mixed'?'（混合）':''}</button>)}
      <button type="button" className="rounded border px-2" onClick={()=>safeAction(editor=>{applyStyle(editor,Object.fromEntries(textStyleFields.map(field=>[field,null])));editor.view.focus();})}>清除文字格式</button>
      <HelpLabel context="RichTextEditor">颜色 <ModuleHelp title="颜色" text="设置选区或后续输入的文字颜色。默认颜色取消当前颜色覆写；混合表示选区包含多种颜色，不会改写未选中的正文。"/><input type="color" aria-label={`${label} 文字颜色`} value={typeof state('color')==='string'&&state('color')!=='mixed'?String(state('color')):'#000000'} onChange={event=>format('color',event.target.value)}/><span className="text-xs">{state('color')==='mixed'?'混合':String(state('color')??'默认')}</span></HelpLabel>
      <button type="button" className="rounded border px-2" onClick={()=>format('color',null)}>默认颜色</button>
      <button type="button" className="rounded border px-2" onClick={openLink}>链接</button>
      <button type="button" className="rounded border px-2" disabled={!ready||!entry.current?.editor.can().undo()} onClick={()=>safeAction(editor=>{editor.commands.undo();editor.view.focus();})}>撤销</button>
      <button type="button" className="rounded border px-2" disabled={!ready||!entry.current?.editor.can().redo()} onClick={()=>safeAction(editor=>{editor.commands.redo();editor.view.focus();})}>重做</button>
      <HelpLabel context="RichTextEditor" className="text-xs"><input type="checkbox" checked={richPaste} onChange={event=>setRichPaste(event.target.checked)}/>保留基础格式粘贴<ModuleHelp title="保留基础格式粘贴" text="默认只粘贴文字。主动开启后仅保留 c27 支持的字号、强调、颜色与安全链接，忽略图片、附件及复杂排版。"/></HelpLabel>
    </div>
    {legacy?<div role="status"><p>发现旧版公告正文缓冲，尚未归属到本公告，原缓冲已保留。</p><button type="button" onClick={()=>safeAction(editor=>{editor.commands.setContent(richTextToEditor(legacy));entry.current!.legacyKey=inputBufferKey(host.current!);entry.current!.dirty=true;writeInputBuffer(key.current,JSON.stringify(legacy));setLegacy(undefined);})}>恢复旧缓冲到此公告</button></div>:null}
    {link?<div role="dialog" aria-label="编辑链接" className="mb-2 rounded border p-3 space-y-2"><p>{link.mixed?'选区包含混合链接，仅对当前选区应用。':'编辑当前选区的链接。'}</p><HelpLabel context="RichTextEditor">显示文字<ModuleHelp title="显示文字" text="显示文字与链接地址分别编辑。只修改地址保留原文字格式；跨段落选区不能通过此框替换文字。"/><input aria-label="链接显示文字" value={link.display} disabled={link.text.includes('\n')} onChange={event=>setLink({...link,display:event.target.value})}/></HelpLabel><HelpLabel context="RichTextEditor">地址<ModuleHelp title="地址" text="链接只允许 HTTP、HTTPS 或 mailto，须包含协议且不能携带账号密码。确定后应用到原选区，取消保持原正文。"/><input aria-label="链接地址" value={link.address} onChange={event=>setLink({...link,address:event.target.value})}/></HelpLabel><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>{if(!safeRichTextLink(link.address)){setError('链接仅允许无凭据的 HTTP、HTTPS 或 mailto 地址，请补全协议。');return;}safeAction(editor=>{changeLink(editor,link,link.address,link.display||link.address);setLink(undefined);});}}>确定链接</button><button type="button" onClick={()=>safeAction(editor=>{changeLink(editor,link,null,link.text);setLink(undefined);})}>移除链接</button><button type="button" onClick={()=>{setLink(undefined);entry.current?.editor.view.focus();}}>取消</button>{safeRichTextLink(link.address)?<a href={link.address} target="_blank" rel="noopener noreferrer">打开链接</a>:null}</div></div>:null}
    <div ref={host} aria-label={`${label} 编辑容器`} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;setError('');}} onBlur={event=>{if(!event.currentTarget.parentElement?.contains(event.relatedTarget as Node))commit();}}/>
    {error?<p role="alert" className="text-sm text-rose-700">{error}</p>:null}{notice?<p role="status" className="text-xs">{notice}</p>:null}
  </div>;
}
