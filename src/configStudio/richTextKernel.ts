import {Editor,Mark,Extension,type JSONContent} from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import HardBreak from '@tiptap/extension-hard-break';
import {UndoRedo} from '@tiptap/extensions';
import {TextSelection,type Transaction} from '@tiptap/pm/state';
import {closeHistory} from '@tiptap/pm/history';
import type {Mark as PMMark} from '@tiptap/pm/model';
import {safeRichTextLink,type RichTextRun} from './richText';
import {textStyleFields} from './richTextBridge';
import {richTextRunStyle} from './RichTextView';

const Style=Mark.create({
  name:'c27Style',
  addAttributes:()=>Object.fromEntries([...textStyleFields,'origin','original'].map(key=>[key,{default:null,rendered:false}])),
  renderHTML({mark}){
    const css=richTextRunStyle(mark.attrs as RichTextRun);
    const style=Object.entries(css).filter(([,v])=>v!==undefined).map(([key,v])=>`${key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}:${v}`).join(';');
    return ['span',{style,'data-c27-underline':mark.attrs.underline===false?'false':undefined},0];
  },
});
const Link=Mark.create({name:'c27Link',priority:1000,inclusive:false,addAttributes:()=>({href:{default:null}}),renderHTML:({HTMLAttributes})=>['a',{...HTMLAttributes,title:HTMLAttributes.href},0]});
const C27Paragraph=Paragraph.extend({addAttributes:()=>({original:{default:null,rendered:false},baseline:{default:null,rendered:false}})});
const C27Keys=Extension.create({name:'c27Keys',addKeyboardShortcuts(){return {'Mod-b':()=>applyStyle(this.editor,{bold:formatState(this.editor,'bold')!==true}),'Mod-i':()=>applyStyle(this.editor,{italic:formatState(this.editor,'italic')!==true}),'Mod-u':()=>applyStyle(this.editor,{underline:formatState(this.editor,'underline')!==true})};}});
export function createRichTextKernel(content:JSONContent){return new Editor({element:null,extensions:[Document,C27Paragraph,Text,HardBreak,Style,Link,UndoRedo,C27Keys],content,enableInputRules:false,enablePasteRules:false,injectCSS:false,parseOptions:{preserveWhitespace:'full'}});}

function marksAt(editor:Editor){const {selection,storedMarks}=editor.state;return storedMarks??selection.$from.marks();}
export function formatState(editor:Editor,key:typeof textStyleFields[number]):unknown {
  const values:unknown[]=[];
  const read=(marks:readonly PMMark[])=>{
    const attrs=marks.find(mark=>mark.type.name==='c27Style')?.attrs??{};
    const link=marks.some(mark=>mark.type.name==='c27Link');
    values.push(key==='underline'?attrs.underline??link:key==='bold'||key==='italic'?attrs[key]??false:attrs[key]??(key==='color'&&link?'#2563eb':undefined));
  };
  if(editor.state.selection.empty)read(marksAt(editor));
  else editor.state.doc.nodesBetween(editor.state.selection.from,editor.state.selection.to,node=>{if(node.isInline)read(node.marks);});
  return values.every(value=>value===values[0])?values[0]:'mixed';
}
export function applyStyle(editor:Editor,patch:Partial<Record<typeof textStyleFields[number],unknown>>):boolean {
  const {state}=editor,{from,to,empty}=state.selection,type=state.schema.marks.c27Style;
  const updated=(marks:readonly PMMark[])=>type.create({...marks.find(mark=>mark.type===type)?.attrs,...patch});
  const tr=closeHistory(state.tr);
  if(empty)tr.setStoredMarks(type.removeFromSet(marksAt(editor)).concat(updated(marksAt(editor))));
  else state.doc.nodesBetween(from,to,(node,pos)=>{if(node.isInline){const start=Math.max(from,pos),end=Math.min(to,pos+node.nodeSize);if(end>start)tr.removeMark(start,end,type).addMark(start,end,updated(node.marks));}});
  editor.view.dispatch(tr);return true;
}

export function linkRange(editor:Editor):{from:number;to:number;href?:string;text:string;mixed:boolean} {
  let {from,to,empty,$from}=editor.state.selection;
  if(empty){
    const parent=$from.parent,base=$from.start();let pos=0;
    for(const child of parent.content.content){
      const mark=child.marks.find(mark=>mark.type.name==='c27Link');
      if(mark&&$from.parentOffset>=pos&&$from.parentOffset<=pos+child.nodeSize){
        from=base+pos;to=from+child.nodeSize;
        // Adjacent differently styled spans of the same link form one link.
        parent.forEach((sibling,at)=>{if(sibling.marks.some(m=>m.type.name==='c27Link'&&m.attrs.href===mark.attrs.href)){if(base+at+ sibling.nodeSize===from)from=base+at;if(base+at===to)to=base+at+sibling.nodeSize;}});
        break;
      }pos+=child.nodeSize;
    }
  }
  const links=new Set<string|undefined>();editor.state.doc.nodesBetween(from,to,node=>{if(node.isInline)links.add(node.marks.find(mark=>mark.type.name==='c27Link')?.attrs.href);});
  return {from,to,href:links.size===1?[...links][0]:undefined,text:editor.state.doc.textBetween(from,to,'\n','\n'),mixed:links.size>1};
}
export function changeLink(editor:Editor,range:{from:number;to:number;text:string},href:string|null,text:string){
  if(href!==null&&!safeRichTextLink(href))throw Error('链接仅允许无凭据的 HTTP、HTTPS 或 mailto 地址，请补全协议。');
  const type=editor.state.schema.marks.c27Link;let tr=closeHistory(editor.state.tr);
  if(text!==range.text){
    if(range.text.includes('\n'))throw Error('跨段落链接只支持修改地址，文字请在正文编辑。');
    const marks=type.removeFromSet(editor.state.doc.resolve(range.from).marks());
    const replacement=text||href||range.text;
    tr=tr.replaceWith(range.from,range.to,editor.state.schema.text(replacement,href?[...marks,type.create({href})]:marks));
    tr=tr.setSelection(TextSelection.create(tr.doc,range.from,range.from+replacement.length));
  }else if(href)tr.addMark(range.from,range.to,type.create({href}));
  else tr.removeMark(range.from,range.to,type);
  if(!href)tr.removeStoredMark(type);
  editor.view.dispatch(tr);editor.view.focus();
}

/** Map a link dialog's target through edits; never retain absolute DOM Ranges. */
export function mapLinkRange(range:{from:number;to:number},tr:Transaction){return {...range,from:tr.mapping.map(range.from),to:tr.mapping.map(range.to,-1)};}
