import { imageLibraryFilename, imageLibraryUrl, supportedLibraryFilename } from '../configStudio/imageLibrary';
export type GalleryImage = {
    name: string;
    sha256: string;
    byteLength: number;
    contentType: string;
};
export type ProjectGallery = {
    sha256: string;
    images: GalleryImage[];
};
export type ProjectMap = {
    mode: 'cos' | 'web';
    gallery: string;
};
const digest = /^[a-f0-9]{64}$/;
let active: ProjectGallery | undefined;
const listeners = new Set<() => void>();
export const projectAssetsEnabled = () => import.meta.env?.VITE_CAIRN_PROJECT_ASSETS_ENABLED === 'true';
export const getProjectGallery = () => active;
export function subscribeProjectGallery(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function activateProjectGallery(gallery: ProjectGallery | undefined) { active = gallery; for (const listener of listeners)
    listener(); }
export function projectConfigurationUrl(hash: string) {
    if (!digest.test(hash))
        throw Error('正式配置摘要无效。');
    return '/project-assets/configuration/' + hash + '.json';
}
export async function readProjectGallery(hash: string, signal?: AbortSignal): Promise<ProjectGallery> {
    if (!digest.test(hash))
        throw Error('图库版本摘要无效。');
    const response = await fetch('/project-assets/galleries/' + hash + '.json', { cache: 'force-cache', signal: signal ?? AbortSignal.timeout(18000) });
    if (!response.ok)
        throw Error(`图库清单读取失败（${response.status}）。`);
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 256 * 1024)
        throw Error('图库清单超过大小限制。');
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(v => v.toString(16).padStart(2, '0')).join('');
    if (actual !== hash)
        throw Error('图库清单摘要不一致。');
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (value.schemaVersion !== 'cairnmap.project-gallery.v1' || !Array.isArray(value.images) || value.images.length > 256)
        throw Error('图库清单格式无效。');
    const names = new Set<string>();
    for (const image of value.images) {
        if (!supportedLibraryFilename(image.name) || !digest.test(image.sha256) || !Number.isSafeInteger(image.byteLength) || image.byteLength < 1 || image.byteLength > 4 * 1024 * 1024 || typeof image.contentType !== 'string' || names.has(image.name.toLowerCase()))
            throw Error('图库图片记录无效。');
        names.add(image.name.toLowerCase());
    }
    return { sha256: hash, images: value.images };
}
export function projectImageUrl(url: string, gallery = active): string {
    const name = imageLibraryFilename(url);
    if (!name || !gallery)
        return url;
    const image = gallery.images.find(row => row.name.toLowerCase() === name.toLowerCase());
    // An absent image uses the existing missing-resource fallback without serving a stale static image.
    return image ? '/project-assets/images/' + image.sha256 + '/' + encodeURIComponent(image.name) : '/project-assets/missing/' + encodeURIComponent(name);
}
export const projectLibraryImages = (gallery: ProjectGallery) => gallery.images.map(image => ({ name: image.name, url: imageLibraryUrl(image.name) }));
export async function verifyCachedProjectGallery(gallery: ProjectGallery | undefined) {
    if (!gallery)
        return;
    const bytes = new TextEncoder().encode(JSON.stringify({ schemaVersion: 'cairnmap.project-gallery.v1', images: gallery.images }) + '\n');
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(v => v.toString(16).padStart(2, '0')).join('');
    if (!digest.test(gallery.sha256) || actual !== gallery.sha256)
        throw Error('本地图库清单摘要不一致，请联网重新缓存。');
}

/** Fixed library references are known before feature data is loaded. */
export async function verifyFixedGalleryImages(configuration:unknown,gallery:ProjectGallery):Promise<string[]>{
    const names=new Set<string>();
    const collect=(value:unknown)=>{
        if(typeof value==='string'){const name=imageLibraryFilename(value);if(name)names.add(name.toLowerCase());}
        else if(value&&typeof value==='object')for(const child of Object.values(value))collect(child);
    };
    collect(configuration);
    const files=[...names].map(name=>{
        const image=gallery.images.find(row=>row.name.toLowerCase()===name);
        if(!image)throw Error('启动所需图库图片未列入清单：'+name);
        return image;
    });
    const failures:string[]=[];
    for(let index=0;index<files.length;index+=4)await Promise.all(files.slice(index,index+4).map(async image=>{
      try{
        const response=await fetch(projectImageUrl(imageLibraryUrl(image.name),gallery),{cache:'force-cache',signal:AbortSignal.timeout(15000)});
        if(!response.ok)throw Error('启动所需图库图片读取失败：'+image.name);
        const bytes=await response.arrayBuffer();
        if(bytes.byteLength!==image.byteLength)throw Error('启动所需图库图片大小不一致：'+image.name);
        const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
        if(actual!==image.sha256)throw Error('启动所需图库图片摘要不一致：'+image.name);
        const decoded=await createImageBitmap(new Blob([bytes],{type:image.contentType}));
        if(!decoded.width||!decoded.height)throw Error('启动所需图库图片无法解码：'+image.name);
        decoded.close();
      }catch(error){failures.push(String(error));}
    }));
    return failures;
}
