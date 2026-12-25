import {webMessage} from '../i18n/web';
import {lazy,Suspense} from 'react';
import type {RichTextDocument} from './richText';
export {RichTextView,richTextRunStyle} from './RichTextView';
export {richTextFromDOM} from './richTextDom';
const Editor=lazy(()=>import('./RichTextEditor'));
export function RichTextEditor(props:{value:RichTextDocument;onChange:(value:RichTextDocument)=>void;label:string;documentId?:string}){
  return <Suspense fallback={<p role="status">{webMessage('web.RichTextComponents.8bd398af5c47')}</p>}><Editor {...props}/></Suspense>;
}
