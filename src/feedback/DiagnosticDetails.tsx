import {useState} from 'react';
import {currentDiagnostics} from './network';
import {text} from '../i18n/web';

export function DiagnosticDetails({message}:{message:string}){
  const [copied,setCopied]=useState('');
  const item=currentDiagnostics().reverse().find(row=>message.includes(row.id));
  if(!item)return null;
  const summary=JSON.stringify(item,null,2);
  return <details className="mt-2 text-xs">
    <summary className="cursor-pointer">{text(item.server?'diag.server':'diag.local')} · {item.id}</summary>
    <pre className="whitespace-pre-wrap break-all">{summary}</pre>
    <button type="button" className="rounded border px-2 py-1" onClick={()=>void navigator.clipboard?.writeText(summary)
      .then(()=>setCopied(item.id)).catch(()=>setCopied(''))}>{text(copied===item.id?'diag.copied':'diag.copy')}</button>
  </details>;
}
