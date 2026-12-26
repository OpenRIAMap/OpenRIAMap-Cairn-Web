import {createPortal} from 'react-dom';
import {useRef,useState} from 'react';
import {webMessage} from '../i18n/web';
import {checkpoint} from './workspaceController';
import {detachedWorkspace,installWorkspaceCopy,readOriginalCheckpoint} from './workspaceStorage';
import {portableCopy,restorePortable} from '../hosts/ria/studioFiles';

/** Saving a file never publishes it. A link opens only after the new local copy has been read. */
export function WorkspaceFiles(){
  const [message,setMessage]=useState(''),[href,setHref]=useState(''),[busy,setBusy]=useState(false);
  const file=useRef<HTMLInputElement>(null);
  const run=async(operation:()=>Promise<void>)=>{
    setBusy(true);setHref('');setMessage('');
    try{await operation();}catch(error){setMessage(String(error));}finally{setBusy(false);}
  };
  async function download(original=false){
    const source=original?await readOriginalCheckpoint():checkpoint();
    if(!source){setMessage(webMessage('web.studio.noBackup'));return;}
    const packet=await portableCopy(source,crypto.randomUUID());
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(packet)],{type:'application/json'}));
    link.download='studio-'+packet.manifest.workspaceId+'.workspace.json';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    setMessage(webMessage('web.studio.savedCopy'));
  }
  async function restore(input:File){
    const copy=await restorePortable(await input.text());
    const id=await installWorkspaceCopy(copy);
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('workspace','config-studio');url.searchParams.set('studioCopy',id);
    setHref(url.toString());setMessage(webMessage('web.studio.localOnly'));
  }
  return <details className="mt-1 text-xs text-slate-700" data-studio-files="">
    <summary className="cursor-pointer">{webMessage('web.studio.files')}</summary>
    <p>{webMessage('web.studio.copyHint')}</p>
    <div className="my-1 flex flex-wrap gap-2">
      <button type="button" className="rounded border px-2 py-1" disabled={busy} onClick={()=>void run(()=>download())}>{webMessage('web.studio.export')}</button>
      {!detachedWorkspace?<button type="button" className="rounded border px-2 py-1" disabled={busy} onClick={()=>void run(()=>download(true))}>{webMessage('web.studio.original')}</button>:null}
      <button type="button" className="rounded border px-2 py-1" disabled={busy} onClick={()=>file.current?.click()}>{webMessage('web.studio.import')}</button>
      {createPortal(<input data-studio-import="" ref={file} type="file" hidden accept=".json" onChange={event=>{
        const input=event.currentTarget.files?.[0];event.currentTarget.value='';
        if(input)void run(()=>restore(input));
      }}/>,document.body)}
    </div>
    {message?<p role="status">{message}</p>:null}
    {href?<a className="font-semibold underline" target="_blank" rel="noopener" href={href}>{webMessage('web.studio.open')}</a>:null}
  </details>;
}
