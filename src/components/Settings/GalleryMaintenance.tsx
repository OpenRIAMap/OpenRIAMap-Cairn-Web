import { useEffect, useRef, useState } from 'react';
import AppButton from '../ui/AppButton';
import { ConfigDialog } from '../../configStudio/ConfigDialog';
import { reviewEndpoint } from '../../core/project/applicationRuntime';
import { getProjectGallery, projectImageUrl, readProjectGallery, type GalleryImage, type ProjectGallery } from '../../configRuntime/projectGallery';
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
const labels: Record<string, string> = { uploading: '等待上传', checking: '预检中', validated: '预检通过', publishing: '发布中', published: '已生效', failed: '处理失败' };
export function GalleryMaintenance({ worldId }: {
    worldId: string;
}) {
    const [updatedAt,setUpdatedAt]=useState<string>(),[preview,setPreview]=useState<GalleryImage>();
    const [open, setOpen] = useState(false), [gallery, setGallery] = useState<ProjectGallery | undefined>(getProjectGallery);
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
        const response = await fetch('/api/configuration?purpose=map', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok || !result.projectAssets)
            throw Error('图库服务尚未启用。');
        setUpdatedAt(result.projectAssets.updatedAt??undefined);
        setGallery(result.projectAssets.gallery ? await readProjectGallery(result.projectAssets.gallery) : undefined);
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
                throw Error('请先添加图片或选择移除项。');
            const add: GalleryImage[] = [];
            for (const file of files) {
                if (!supportedLibraryFilename(file.name) || file.size < 1 || file.size > 4 * 1024 * 1024)
                    throw Error(file.name + ' 格式无效或超过 4 MiB。');
                const decoded = await createImageBitmap(file);
                if (!decoded.width || !decoded.height)
                    throw Error(file.name + ' 没有有效像素。');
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
                        throw Error('图片上传失败 ' + files[index].name + '，可重试本次预检。');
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
    return <details className="cm-settings-module"><summary className="cursor-pointer py-1 text-sm font-medium">图库维护</summary>
    <AppButton className="mt-2 rounded border px-3 py-2 text-sm" onClick={() => setOpen(true)}>打开图库</AppButton>
    <ConfigDialog open={open} title="图库维护" onClose={() => {setOpen(false);setPreview(undefined);}}>
      <p className="text-xs">更新时间 {updatedAt?new Date(updatedAt).toLocaleString():'—'}</p><p className="break-all text-xs">COS 生效版本 {gallery?.sha256 ?? '尚未建立图库基线'}</p>
      <AppButton className="rounded border px-3 py-1 text-sm" onClick={() => void reload().catch(error => setMessage(String(error)))}>重试读取图库</AppButton>
      <div className="grid max-h-64 grid-cols-2 gap-2 overflow-auto sm:grid-cols-3">
        {gallery?.images.map(image => <div className="rounded border p-2 text-xs" key={image.name}><button type="button" aria-label={'查看原图 '+image.name} onClick={()=>setPreview(image)}><img loading="lazy" src={projectImageUrl(imageLibraryUrl(image.name), gallery)} alt={image.name} className="mx-auto h-16 max-w-full object-contain"/></button><span className="block break-all">{image.name}</span><label><input type="checkbox" checked={remove.includes(image.name)} disabled={locked} onChange={event => { changed(); setRemove(event.target.checked ? [...remove, image.name] : remove.filter(name => name !== image.name)); }}/> 移除</label></div>)}
      </div>
      <label className="grid gap-1 text-sm">添加图片<input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif" disabled={locked} onChange={event => { changed(); setFiles(Array.from(event.target.files ?? [])); }}/></label>
      <p className="text-xs">每张最多 4 MiB，每次最多 30 张、合计 32 MiB。整库最多 256 张、合计 64 MiB。同名图片会替换当前版本。</p>
      <ul className="text-sm">{files.map((file, index) => <li className="flex items-center gap-2 break-all" key={file.name}><img src={previews[index]} alt="待提交图片" className="h-12 w-12 object-contain"/>{file.name} · {gallery?.images.some(image => image.name.toLowerCase() === file.name.toLowerCase()) ? '替换' : '添加'}</li>)}</ul>
      {job ? <div className="rounded border p-3 text-sm" role="status"><p>{labels[job.state] ?? job.state}</p><p className="break-all">{job.id}</p>{job.candidateSha256 ? <p className="break-all">候选图库 {job.candidateSha256}</p> : null}{job.error ? <p className="text-red-700">{job.error}</p> : null}</div> : null}
      {message ? <p role="alert" className="break-all text-sm text-amber-800">{message}</p> : null}
      <div className="flex flex-wrap gap-2"><AppButton className="rounded border px-3 py-2 text-sm disabled:opacity-50" disabled={locked || !files.length && !remove.length && !job || job?.state === 'published'} onClick={() => void precheck()}>预检</AppButton><AppButton className="rounded bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50" disabled={busy || job?.state !== 'validated'} onClick={() => setConfirm(true)}>发布到 COS</AppButton></div>
      {confirm ? <div className="space-y-2 rounded border p-3 text-sm"><p>确认本次图库变更，添加或替换 {job?.add.length} 张，移除 {job?.remove.length} 张。核验完成后生效。</p><div className="flex gap-2"><AppButton className="rounded border px-3 py-1" onClick={() => setConfirm(false)}>取消</AppButton><AppButton disabled={busy} className="rounded bg-blue-600 px-3 py-1 text-white" onClick={() => void publish()}>确认发布</AppButton></div></div> : null}
    </ConfigDialog><ConfigDialog open={!!preview} title={preview?.name??'图片'} onClose={()=>setPreview(undefined)}>{preview?<img src={projectImageUrl(imageLibraryUrl(preview.name),gallery)} alt={preview.name} className="max-h-[70vh] max-w-full object-contain"/>:null}</ConfigDialog>
  </details>;
}
