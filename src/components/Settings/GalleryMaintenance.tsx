import {webMessage} from '../../i18n/web';
import { useEffect, useRef, useState } from 'react';
import {Images} from 'lucide-react';
import {SettingsDisclosure,SettingsSection,settingsGroup} from './SettingsSection';
import AppButton from '../ui/AppButton';
import { ConfigDialog } from '../../configStudio/ConfigDialog';
import { reviewEndpoint } from '../../core/project/applicationRuntime';
import { getProjectGallery, subscribeProjectGallery, readProjectGallery, type GalleryImage, type ProjectGallery } from '../../configRuntime/projectGallery';
import {readAuthoritativeProjectAssets} from '../../configRuntime/formalConfiguration';
import {VerifiedGalleryImage} from '../../configRuntime/VerifiedGalleryImage';
import { imageLibraryUrl, supportedLibraryFilename } from '../../configStudio/imageLibrary';
type Job = {
    id: string;
    state: string;
    base: string | null;
    candidateSha256?: string;
    error?: string;
    report?: string[];
    add: GalleryImage[];
    remove: string[];
    uploads?: Array<{
        url: string;
        headers?: Record<string, string>;
    }>;
};
const labels: Record<string, string> = { get uploading(){return webMessage('web.GalleryMaintenance.09c31e898e5f');}, get checking(){return webMessage('web.GalleryMaintenance.2a45c01fdaaa');}, get validated(){return webMessage('web.GalleryMaintenance.21ca10056b70');}, get publishing(){return webMessage('web.GalleryMaintenance.b7a0e0aad12a');}, get published(){return webMessage('web.GalleryMaintenance.8d544e154955');}, get failed(){return webMessage('web.GalleryMaintenance.ae173945fb80');} };
export function GalleryMaintenance({ worldId }: {
    worldId: string;
}) {
    const [updatedAt,setUpdatedAt]=useState<string>(),[preview,setPreview]=useState<GalleryImage>();
    const [open, setOpen] = useState(false), [gallery, setGallery] = useState<ProjectGallery | undefined>(getProjectGallery);
    const [appliedGallery,setAppliedGallery]=useState(getProjectGallery);
    useEffect(()=>subscribeProjectGallery(()=>setAppliedGallery(getProjectGallery())),[]);
    const [files, setFiles] = useState<File[]>([]), [remove, setRemove] = useState<string[]>([]), [job, setJob] = useState<Job>(), [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [confirm, setConfirm] = useState(false);
    const [previews, setPreviews] = useState<string[]>([]);
    useEffect(() => { const urls = files.map(file => URL.createObjectURL(file)); setPreviews(urls); return () => urls.forEach(url => URL.revokeObjectURL(url)); }, [files]);
    const current = useRef<Job>(), generation = useRef(0);
    const key = 'cairn-project-gallery-job:' + worldId;
    async function command(request: Record<string, unknown>): Promise<Job> {
        const response = await fetch(reviewEndpoint('control', worldId), { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ operation: 'project-gallery', request }) });
        const result = await response.json();
        if (!response.ok)
            throw Error(result.error ?? '图库请求失败。');
        return result;
    }
    async function reload() {
        const {assets} = await readAuthoritativeProjectAssets();
        if (!assets) throw Error(webMessage('web.GalleryMaintenance.627e10fe6069'));
        setUpdatedAt(assets.updatedAt ?? undefined);
        setGallery(assets.gallery ? await readProjectGallery(assets.gallery) : undefined);
    }
    function remember(value: Job) { current.current = value; setJob(value); try {
        sessionStorage.setItem(key, value.id);
    }
    catch { /* Optional task bookmark. */ } }
    function changed() { generation.current++; current.current = undefined; setJob(undefined); setConfirm(false); setMessage(''); try {
        sessionStorage.removeItem(key);
    }
    catch { /* Optional task bookmark. */ } }
    useEffect(() => {
        if (!open)
            return;
        let active = true, timer: ReturnType<typeof setTimeout>;
        const poll = async () => {
            try {
                if (!current.current) {
                    const id = sessionStorage.getItem(key);
                    if (id)
                        remember(await command({ action: 'inspect', id }));
                }
                if (current.current) {
                    const next = await command({ action: 'inspect', id: current.current.id });
                    if (active) {
                        remember(next);
                        if (next.state === 'published')
                            await reload();
                    }
                }
            }
            catch (error) {
                if (active)
                    setMessage(String(error));
            }
            finally {
                if (active)
                    timer = setTimeout(poll, 5000);
            }
        };
        void reload().catch(error => setMessage(String(error)));
        void poll();
        return () => { active = false; clearTimeout(timer); };
    }, [open, worldId]);
    async function precheck() {
        if (busy)
            return;
        setBusy(true);
        setMessage('');
        const epoch = generation.current;
        try {
            if (!files.length && current.current) {
                remember(await command({ action: 'precheck', id: current.current.id }));
                return;
            }
            if (!files.length && !remove.length)
                throw Error(webMessage('web.GalleryMaintenance.73a4fcd35232'));
            const add: GalleryImage[] = [];
            for (const file of files) {
                if (!supportedLibraryFilename(file.name) || file.size < 1 || file.size > 4 * 1024 * 1024)
                    throw Error(file.name + webMessage('web.GalleryMaintenance.5d51357f6cd0'));
                const decoded = await createImageBitmap(file);
                if (!decoded.width || !decoded.height)
                    throw Error(file.name + webMessage('web.GalleryMaintenance.1a77eeb13bfb'));
                decoded.close();
                const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))).map(v => v.toString(16).padStart(2, '0')).join('');
                add.push({ name: file.name, sha256: hash, byteLength: file.size, contentType: file.type });
            }
            const id = current.current?.id ?? 'gallery-' + crypto.randomUUID();
            let next = await command({ action: 'begin', id, add, remove });
            remember(next);
            if (next.state === 'uploading')
                for (const [index, upload] of (next.uploads ?? []).entries()) {
                    if (epoch !== generation.current)
                        return;
                    const response = await fetch(upload.url, { method: 'PUT', headers: upload.headers ?? { 'content-type': add[index].contentType }, body: files[index] });
                    if (!response.ok)
                        throw Error('图片上传失败 ' + files[index].name + webMessage('web.GalleryMaintenance.3927b120e830'));
                }
            next = await command({ action: 'precheck', id });
            if (epoch === generation.current)
                remember(next);
        }
        catch (error) {
            setMessage(String(error));
        }
        finally {
            setBusy(false);
        }
    }
    async function publish() {
        if (!job || busy)
            return;
        setBusy(true);
        setMessage('');
        try {
            remember(await command({ action: 'publish', id: job.id }));
            setConfirm(false);
        }
        catch (error) {
            setMessage(String(error));
        }
        finally {
            setBusy(false);
        }
    }
    const locked = busy || ['checking', 'publishing'].includes(job?.state ?? '');
    const removeChoice = (image: GalleryImage) => <label><input type="checkbox" checked={remove.includes(image.name)} disabled={locked} onChange={event => { changed(); setRemove(event.target.checked ? [...remove, image.name] : remove.filter(name => name !== image.name)); }}/>{webMessage('web.GalleryMaintenance.a537bd2cb81c')}</label>;
    const displayed = appliedGallery?.source === 'web' ? appliedGallery : gallery;
    const isWeb = displayed?.source === 'web';
    return <SettingsDisclosure title={webMessage('web.GalleryMaintenance.65775b59f354')} icon={Images}>
    <SettingsSection title={webMessage('web.GalleryMaintenance.65775b59f354')} icon={Images}><AppButton className="rounded border px-3 py-2 text-sm" onClick={() => setOpen(true)}>{webMessage('web.GalleryMaintenance.4454789ed8f0')}</AppButton></SettingsSection>
    <ConfigDialog open={open} title={webMessage('web.GalleryMaintenance.65775b59f354')} onClose={() => {setOpen(false);setPreview(undefined);}} className="cm-settings-disclosures">
      <div className={settingsGroup}><p className="text-xs">{webMessage('web.GalleryMaintenance.f44a8080e81f')}{updatedAt?new Date(updatedAt).toLocaleString():'—'}</p><p className="break-all text-xs">{webMessage('web.GalleryMaintenance.2c35f0528c13')}{gallery?.sha256 ?? '尚未建立图库基线'}</p>
      <AppButton className="rounded border px-3 py-1 text-sm" onClick={() => void reload().catch(error => setMessage(String(error)))}>{webMessage('web.GalleryMaintenance.76309d3897df')}</AppButton></div>
      {isWeb ? <p className="text-xs">{webMessage('web.GalleryMaintenance.b8e861334b75')}{displayed.sha256}{webMessage('web.GalleryMaintenance.63c6a634f2c0')}</p> : null}
      <div className="grid max-h-64 grid-cols-2 gap-2 overflow-auto sm:grid-cols-3">
        {displayed?.images.map(image => <div className="rounded border p-2 text-xs" key={image.name}><button type="button" aria-label={webMessage('web.GalleryMaintenance.cd9f3bce59f2')+image.name} onClick={()=>setPreview(image)}><VerifiedGalleryImage defer gallery={displayed} url={imageLibraryUrl(image.name)} alt={image.name} className="mx-auto h-16 max-w-full object-contain"/></button><span className="block break-all">{image.name}</span>{!isWeb ? removeChoice(image) : null}</div>)}
      </div>
      {isWeb && gallery ? <details><summary>{webMessage('web.GalleryMaintenance.3580be329882')}</summary><div className="mt-2 grid max-h-48 gap-2 overflow-auto">{gallery.images.map(image => <div key={image.name}>{image.name} {removeChoice(image)}</div>)}</div></details> : null}
      <div className={settingsGroup}>
      <label className="grid gap-1 text-sm">{webMessage('web.GalleryMaintenance.9f0d4e4656ee')}<input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif" disabled={locked} onChange={event => { changed(); setFiles(Array.from(event.target.files ?? [])); }}/></label>
      <p className="text-xs">{webMessage('web.GalleryMaintenance.78ac8f67f6f8')}</p>
      <ul className="text-sm">{files.map((file, index) => <li className="flex items-center gap-2 break-all" key={file.name}><img src={previews[index]} alt={webMessage('web.GalleryMaintenance.697344290a9a')} className="h-12 w-12 object-contain"/>{file.name} · {gallery?.images.some(image => image.name.toLowerCase() === file.name.toLowerCase()) ? webMessage('web.GalleryMaintenance.131b13aa2659') : webMessage('web.GalleryMaintenance.7a8a11ead507')}</li>)}</ul>
      {job ? <div className="rounded border p-3 text-sm" role="status"><p>{labels[job.state] ?? job.state}</p><p className="break-all">{job.id}</p>{job.candidateSha256 ? <p className="break-all">{webMessage('web.GalleryMaintenance.d20f0e2fca4e')}{job.candidateSha256}</p> : null}{job.error ? <p className="text-red-700">{job.error}</p> : null}</div> : null}
      {message ? <p role="alert" className="break-all text-sm text-amber-800">{message}</p> : null}
      <div className="flex flex-wrap gap-2"><AppButton className="rounded border px-3 py-2 text-sm disabled:opacity-50" disabled={locked || !files.length && !remove.length && !job || job?.state === 'published'} onClick={() => void precheck()}>{webMessage('web.GalleryMaintenance.3b5e1040d982')}</AppButton><AppButton className="rounded bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50" disabled={busy || job?.state !== 'validated'} onClick={() => setConfirm(true)}>{webMessage('web.GalleryMaintenance.5f7c75a77f23')}</AppButton></div>
      {confirm ? <div className="space-y-2 rounded border p-3 text-sm"><p>{webMessage('web.GalleryMaintenance.d2e027829160')}{job?.add.length}{webMessage('web.GalleryMaintenance.fe6e96bffc1a')}{job?.remove.length}{webMessage('web.GalleryMaintenance.1f75fa64d512')}</p><div className="flex gap-2"><AppButton className="rounded border px-3 py-1" onClick={() => setConfirm(false)}>{webMessage('web.GalleryMaintenance.2cd0f3be8738')}</AppButton><AppButton disabled={busy} className="rounded bg-blue-600 px-3 py-1 text-white" onClick={() => void publish()}>{webMessage('web.GalleryMaintenance.c8f73143f3b8')}</AppButton></div></div> : null}
      </div>
    </ConfigDialog><ConfigDialog open={!!preview} title={preview?.name??'图片'} onClose={()=>setPreview(undefined)}>{preview?<VerifiedGalleryImage gallery={displayed} url={imageLibraryUrl(preview.name)} alt={preview.name} className="max-h-[70vh] max-w-full object-contain"/>:null}</ConfigDialog>
  </SettingsDisclosure>;
}
