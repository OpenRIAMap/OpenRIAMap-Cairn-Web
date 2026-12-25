import {webMessage} from '../i18n/web';
import {getProjectGallery, type ProjectGallery} from '../configRuntime/projectGallery';
import {VerifiedGalleryImage} from '../configRuntime/VerifiedGalleryImage';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import type { ImageReference, ImageSourceForm } from './types';
import { imageLibraryFilename } from './imageLibrary';
import { HelpLabel } from './SettingHelp';
import { symbolInput } from './SymbolFormControls';

type PickerProps = { url: string; onConfirm: (url: string) => void; onClose: () => void };
/** Selection intent is explicit; URL shape is never used to choose the mode. */
export function ImageReferenceEditor({ value, contractRevision, onChange }: { value: ImageReference; contractRevision: number; onChange: (value: ImageReference) => void }) {
  const drafts = useRef<Partial<Record<ImageSourceForm, string>>>({});
  const [Picker, setPicker] = useState<ComponentType<PickerProps>>(), [open, setOpen] = useState(false), [loading, setLoading] = useState(false);
  const [loadProblem, setLoadProblem] = useState(''), [resourceProblem, setResourceProblem] = useState(''),[previewGallery,setPreviewGallery]=useState<ProjectGallery | undefined>(getProjectGallery);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let alive = true, unsubscribe: (() => void) | undefined;
    setResourceProblem('');
    if (contractRevision >= 17 && value.sourceForm === 'library' && value.url) {
      import('./imageLibraryCatalogue').then(({ subscribeImageLibrary,getCatalogueGallery }) => {
        if (alive) unsubscribe = subscribeImageLibrary(catalogue => {setPreviewGallery(getCatalogueGallery());setResourceProblem(catalogue.some(image => image.url === value.url) ? '' : '图片不存在于当前图片库，原引用已保留；加载失败时使用全局回退。');});
      }).catch(error => { if (alive) setResourceProblem(`无法读取图片库列表：${String(error)}`); });
    }
    return () => { alive = false; unsubscribe?.(); };
  }, [contractRevision, value.sourceForm, value.url]);
  const choose = async () => {
    if (Picker) { setOpen(true); return; }
    setLoading(true); setLoadProblem('');
    try { const module = await import('./ImageLibraryPicker'); if (mounted.current) { setPicker(() => module.default); setOpen(true); } }
    catch (error) { if (mounted.current) setLoadProblem(`无法打开图片库，请重试：${String(error)}`); }
    finally { if (mounted.current) setLoading(false); }
  };
  const sourceForm = contractRevision >= 17 ? value.sourceForm : 'url';
  return <section className="space-y-2" aria-label={webMessage('web.ImageReferenceEditor.3409283f65b9')}>
    {contractRevision >= 17 ? <HelpLabel context="ImageReferenceEditor" className="text-xs">{webMessage('web.ImageReferenceEditor.e82a32d3ddb6')}<select aria-label={webMessage('web.ImageReferenceEditor.e82a32d3ddb6')} disabled={loading} className={symbolInput} value={sourceForm ?? ''} onChange={event => {
      if (sourceForm === 'url' || sourceForm === 'library') drafts.current[sourceForm] = value.url;
      const next = event.target.value as ImageSourceForm;
      onChange({ ...value, sourceForm: next, url: drafts.current[next] ?? '' });
    }}>
      {sourceForm !== 'url' && sourceForm !== 'library' ? <option value="">{webMessage('web.ImageReferenceEditor.67cfe1d1cead')}</option> : null}
      <option value="url">{webMessage('web.ImageReferenceEditor.e7a241debad5')}</option><option value="library">{webMessage('web.ImageReferenceEditor.92329a98bf7a')}</option>
    </select></HelpLabel> : <p className="text-xs text-slate-500">{webMessage('web.ImageReferenceEditor.853a4ee3de93')}</p>}
    {sourceForm === 'library' ? <>
      <button type="button" disabled={loading} className="flex w-full items-center gap-2 rounded border border-violet-300 bg-violet-50 px-3 py-2 text-sm text-violet-800 disabled:opacity-40" onClick={choose}>
        {value.url && imageLibraryFilename(value.url) ? <VerifiedGalleryImage url={value.url} gallery={previewGallery} alt="" className="h-9 w-9 shrink-0 object-contain" onError={() => setResourceProblem('图片加载失败，原引用已保留；使用全局回退。')} /> : null}
        <span className="min-w-0 break-all">{loading ? webMessage('web.ImageReferenceEditor.c1754445b4b1') : value.url ? webMessage('web.ImageReferenceEditor.0d8166584578',{value0:String(imageLibraryFilename(value.url) ?? value.url)}) : webMessage('web.ImageReferenceEditor.365de4623071')}</span>
      </button>
      {resourceProblem ? <p role="status" className="text-xs text-amber-800">{resourceProblem}</p> : null}
    </> : sourceForm === 'url' ? <HelpLabel context="ImageReferenceEditor" className="text-xs">{webMessage('web.ImageReferenceEditor.5146a7b2233c')}<input aria-label={webMessage('web.ImageReferenceEditor.5146a7b2233c')} className={symbolInput} value={value.url} placeholder={webMessage('web.ImageReferenceEditor.9ce9f7c96c88')} onChange={event => onChange({ ...value, url: event.target.value })} /></HelpLabel> : <p role="alert" className="text-xs text-rose-700">{webMessage('web.ImageReferenceEditor.4916e569328e')}</p>}
    {loadProblem ? <p role="alert" className="text-xs text-rose-700">{loadProblem} <button type="button" className="rounded border px-2 py-1" onClick={choose}>{webMessage('web.ImageReferenceEditor.f7bbd105c203')}</button></p> : null}
    {open && Picker ? <Picker url={value.url} onClose={() => setOpen(false)} onConfirm={url => { onChange({ ...value, sourceForm: 'library', url }); setOpen(false); }} /> : null}
  </section>;
}
