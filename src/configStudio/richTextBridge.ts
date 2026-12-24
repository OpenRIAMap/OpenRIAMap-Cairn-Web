import type {JSONContent} from '@tiptap/core';
import {emptyRichText,type RichTextDocument,type RichTextRun} from './richText';

export const textStyleFields = ['fontSize','bold','italic','underline','color'] as const;
const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,item])=>[key,canonical(item)])):value;
const equal=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));

/** Private editor nodes never become the persisted c27 format. */
export function richTextToEditor(value:RichTextDocument):JSONContent {
  return {type:'doc',content:value.paragraphs.map((paragraph,index)=>{
    const content:JSONContent[]=[];
    paragraph.runs.forEach((run,at)=>{
      const extra=Object.fromEntries(Object.entries(run).filter(([key])=>!['text','link',...textStyleFields].includes(key)));
      const style={...Object.fromEntries(textStyleFields.map(key=>[key,run[key]??null])),origin:`${index}:${at}`,original:extra};
      const marks:NonNullable<JSONContent['marks']>=[{type:'c27Style',attrs:style}];
      if(run.link)marks.unshift({type:'c27Link',attrs:{href:run.link}});
      run.text.split('\n').forEach((text,line)=>{
        if(line)content.push({type:'hardBreak',marks});
        if(text)content.push({type:'text',text,marks});
      });
    });
    return {type:'paragraph',attrs:{original:paragraph,baseline:JSON.stringify(content)},...(content.length?{content}:{})};
  })};
}

export function richTextFromEditor(doc:JSONContent,source:RichTextDocument=emptyRichText()):RichTextDocument {
  if(doc.type!=='doc')throw Error('无法读取编辑内容，原正文已保留。');
  return {...source,paragraphs:(doc.content??[]).map(paragraph=>{
    if(paragraph.type!=='paragraph')throw Error('正文包含不支持的段落类型，原文已保留。');
    if(paragraph.attrs?.original&&equal(paragraph.content??[],JSON.parse(paragraph.attrs.baseline??'[]')))return structuredClone(paragraph.attrs.original);
    const runs:RichTextRun[]=[];let previousOrigin:unknown;
    for(const node of paragraph.content??[]){
      if(!['text','hardBreak'].includes(node.type??''))throw Error('正文包含不支持的内容，原文已保留。');
      const style=node.marks?.find(mark=>mark.type==='c27Style')?.attrs??{};
      const run={...(style.original??{}),text:node.type==='hardBreak'?'\n':node.text??''} as RichTextRun;
      for(const key of [...textStyleFields,'link'] as const)delete run[key];
      for(const key of textStyleFields)if(style[key]!==null&&style[key]!==undefined)Object.assign(run,{[key]:style[key]});
      const link=node.marks?.find(mark=>mark.type==='c27Link')?.attrs?.href;
      if(link)run.link=link;
      const previous=runs[runs.length-1];
      if(previous&&previousOrigin===style.origin&&equal({...previous,text:''},{...run,text:''}))previous.text+=run.text;
      else runs.push(run);
      previousOrigin=style.origin;
    }
    return {...(paragraph.attrs?.original??{}),runs:runs.length?runs:[{text:''}]};
  })};
}
