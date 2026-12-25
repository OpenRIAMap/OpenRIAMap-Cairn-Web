import {webMessage} from '../i18n/web';
import {getCatalogueGallery,refreshImageLibrary} from './imageLibraryCatalogue';
import {VerifiedGalleryImage,useVerifiedGalleryImage} from '../configRuntime/VerifiedGalleryImage';
import { useEffect, useMemo, useState } from 'react';
import { libraryImages, subscribeImageLibrary } from './imageLibraryCatalogue';
import { ConfigDialog } from './ConfigDialog';
import { HelpLabel } from './SettingHelp';
import { imageLibraryFilename, type LibraryImage } from './imageLibrary';

const checkerboard = { backgroundImage: 'conic-gradient(#e2e8f0 25%,white 0 50%,#e2e8f0 0 75%,white 0)', backgroundSize: '16px 16px' };
const button = 'rounded border bg-white px-3 py-1 text-sm';
export default function ImageLibraryPicker({ url, onConfirm, onClose }: { url: string; onConfirm: (url: string) => void; onClose: () => void }) {
  const [catalogue, setCatalogue] = useState<LibraryImage[]>(libraryImages), [query, setQuery] = useState(''), [limit, setLimit] = useState(60);
  const [selected, setSelected] = useState(url), [decoded, setDecoded] = useState<{ url: string; width: number; height: number }>();
  const [problem, setProblem] = useState(''), [attempt, setAttempt] = useState(0);
  useEffect(() => subscribeImageLibrary(setCatalogue), []);
  useEffect(()=>{void refreshImageLibrary().catch(error=>setProblem(String(error)));},[]);
  const matches = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return catalogue.filter(image => tokens.every(token => image.name.toLowerCase().includes(token)));
  }, [catalogue, query]);
  const chosen = catalogue.find(image => image.url === selected);
  const gallery = getCatalogueGallery();
  const verified = useVerifiedGalleryImage(chosen?.url ?? '', gallery, true, attempt);
  useEffect(()=>{if(verified.error)setProblem(verified.error);},[verified.error]);
  useEffect(() => {
    setDecoded(undefined); setProblem('');
    if (!chosen || !verified.src) return;
    let alive = true;
    const image = new Image();
    const timer = window.setTimeout(() => { if (alive) setProblem('图片加载超时，请重试或选择其他图片。'); alive = false; }, 12000);
    image.onload = async () => {
      try {
        await image.decode();
        if (!image.naturalWidth || !image.naturalHeight) throw Error(webMessage('web.ImageLibraryPicker.e3c0a952df69'));
        if (alive) { setDecoded({ url: chosen.url, width: image.naturalWidth, height: image.naturalHeight }); setProblem(''); }
      } catch { if (alive) setProblem('图片无法解码，请重试或选择其他图片。'); }
      finally { window.clearTimeout(timer); }
    };
    image.onerror = () => { window.clearTimeout(timer); if (alive) setProblem('图片加载失败，请重试或选择其他图片。'); };
    image.src = verified.src;
    return () => { alive = false; window.clearTimeout(timer); image.onload = null; image.onerror = null; };
  }, [chosen?.url, verified.src, attempt]);
  return <ConfigDialog open title={webMessage('web.ImageLibraryPicker.92329a98bf7a')} onClose={onClose}>
    <HelpLabel context="ImageLibraryPicker" className="grid gap-1 text-sm">{webMessage('web.ImageLibraryPicker.9ae2b332ac3b')}<input autoFocus aria-label={webMessage('web.ImageLibraryPicker.0ca452459a40')} type="search" className="rounded border px-2 py-1" placeholder={webMessage('web.ImageLibraryPicker.cc529fb5c6fc')} value={query} onChange={event => { setQuery(event.target.value); setLimit(60); }} /></HelpLabel>
    <p className="text-xs text-slate-600">{webMessage('web.ImageLibraryPicker.2428420e407f')}{catalogue.length}{webMessage('web.ImageLibraryPicker.27c2b907a69f')}{matches.length}{webMessage('web.ImageLibraryPicker.604ac28c1342')}</p>
    <div className="grid max-h-[40vh] grid-cols-3 gap-2 overflow-auto sm:grid-cols-4" aria-label={webMessage('web.ImageLibraryPicker.bcf75c3df287')}>
      {matches.slice(0, limit).map(image => <button type="button" key={image.url} aria-label={webMessage('web.ImageLibraryPicker.c6b9c179eebe',{value0:String(image.name)})} aria-pressed={selected === image.url} className={`min-w-0 rounded border p-2 text-xs ${selected === image.url ? 'border-violet-500 bg-violet-50 ring-1 ring-violet-500' : 'bg-white'}`} onClick={() => setSelected(image.url)}>
        <span className="flex h-20 items-center justify-center rounded" style={checkerboard}><VerifiedGalleryImage defer url={image.url} gallery={gallery} alt="" className="max-h-16 max-w-full object-contain" /></span><span className="mt-1 block break-all">{image.name}</span>
      </button>)}
    </div>
    {!matches.length ? <p role="status" className="text-sm text-slate-600">{webMessage('web.ImageLibraryPicker.fa0c482d71ac')}</p> : null}
    {matches.length > limit ? <button type="button" className={button} onClick={() => setLimit(value => value + 60)}>{webMessage('web.ImageLibraryPicker.882643ca097c')}</button> : null}
    {selected && !chosen ? <p role="alert" className="text-sm text-amber-800">{webMessage('web.ImageLibraryPicker.23b4721c8539')}{imageLibraryFilename(selected) ?? selected}{webMessage('web.ImageLibraryPicker.5d5433d18a3b')}</p> : null}
    {chosen ? <div className="flex items-center gap-3 rounded border bg-slate-50 p-2"><span className="flex h-20 w-24 shrink-0 items-center justify-center rounded" style={checkerboard}><img src={verified.src} alt={webMessage('web.ImageLibraryPicker.638af896bb77')} className="max-h-20 max-w-full object-contain" /></span><p className="min-w-0 break-all text-sm">{chosen.name}<br />{decoded?.url === selected ? webMessage('web.ImageLibraryPicker.11db9d4e9fe4',{value0:String(decoded.width),value1:String(decoded.height)}) : webMessage('web.ImageLibraryPicker.0ecc16e7fa2c')}</p></div> : null}
    {problem ? <p role="alert" className="text-sm text-rose-700">{problem} <button type="button" className={button} onClick={() => setAttempt(value => value + 1)}>{webMessage('web.ImageLibraryPicker.a8add161eee9')}</button></p> : null}
    <div className="flex justify-end gap-2"><button type="button" className={button} onClick={onClose}>{webMessage('web.ImageLibraryPicker.2cd0f3be8738')}</button><button type="button" className="rounded bg-violet-600 px-3 py-1 text-sm text-white disabled:opacity-40" disabled={!chosen || decoded?.url !== selected || Boolean(problem)} onClick={() => onConfirm(selected)}>{webMessage('web.ImageLibraryPicker.2c8691449787')}</button></div>
  </ConfigDialog>;
}
