import {webMessage} from '../i18n/web';
import {measuredFetch,diagnosticError,readBinaryResponse} from '../feedback/network';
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
    source?: ProjectAssetSource;
    manifestText?: string;
};
export type ProjectAssetSource = 'cos' | 'web';
export type ProjectMap = {
    mode: ProjectAssetSource;
    gallery: string | null;
    updatedAt?: string | null;
};
const digest = /^[a-f0-9]{64}$/;
let active: ProjectGallery | undefined;
const listeners = new Set<() => void>();
export const projectAssetsEnabled = () => import.meta.env?.VITE_CAIRN_PROJECT_ASSETS_ENABLED === 'true';
export const getProjectGallery = () => active;
export function subscribeProjectGallery(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function activateProjectGallery(gallery: ProjectGallery | undefined, deferred?:Array<()=>void>) {
    active = gallery;
    for (const listener of listeners) {
        if(deferred) deferred.push(listener);
        else listener();
    }
}
export function projectAssetsReadRoot(): string {
    const binding = import.meta.env?.VITE_CAIRN_PROJECT_ASSETS_READ_BASE_URL
        || 'https://openriamap-cairn-data-1433163128.cos.ap-shanghai.myqcloud.com/project-assets';
    const url = new URL(binding);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname.replace(/\/$/, '') !== '/project-assets') {
        throw Error(webMessage('web.projectGallery.cfdd3889bf9a'));
    }
    return url.origin + '/project-assets';
}

export function projectConfigurationUrl(hash: string) {
    if (!digest.test(hash))
        throw Error(webMessage('web.projectGallery.94616b5bfd59'));
    return projectAssetsReadRoot() + '/configuration/' + hash + '.json';
}
export async function readProjectGallery(hash: string, signal?: AbortSignal, source: ProjectAssetSource = 'cos'): Promise<ProjectGallery> {
    if (!digest.test(hash))
        throw Error(webMessage('web.projectGallery.cd261229061c'));
    const timeout = AbortSignal.timeout(18000);
    const url = source === 'web' ? '/image-library-manifest.json' : projectAssetsReadRoot() + '/galleries/' + hash + '.json';
    const response = await measuredFetch('gallery',()=>fetch(url, {
        cache: source === 'web' ? 'no-store' : 'force-cache',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        redirect: 'error',
    }),false,signal);
    if (!response.ok)
        throw diagnosticError('gallery',response);
    const bytes = await readBinaryResponse(response,'gallery');
    if (bytes.byteLength > 256 * 1024)
        throw Error(webMessage('web.projectGallery.56dbc9333b6b'));
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(v => v.toString(16).padStart(2, '0')).join('');
    if (actual !== hash)
        throw diagnosticError('gallery',response,null,false,'integrity');
    const manifestText = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    const value = JSON.parse(manifestText);
    if (value.schemaVersion !== 'cairnmap.project-gallery.v1' || !Array.isArray(value.images) || value.images.length > 256)
        throw Error(webMessage('web.projectGallery.58664b0a7092'));
    const names = new Set<string>();
    for (const image of value.images) {
        if (!image || typeof image.name !== 'string' || !supportedLibraryFilename(image.name) || !digest.test(image.sha256) || !Number.isSafeInteger(image.byteLength) || image.byteLength < 1 || image.byteLength > 4 * 1024 * 1024 || typeof image.contentType !== 'string' || names.has(image.name.toLowerCase()))
            throw Error(webMessage('web.projectGallery.5037cee1eabe'));
        names.add(image.name.toLowerCase());
    }
    if (value.images.reduce((total: number, image: GalleryImage) => total + image.byteLength, 0) > 64 * 1024 * 1024)
        throw Error(webMessage('web.projectGallery.3d5d94463608'));
    return { sha256: hash, images: value.images, source, manifestText };
}
export function resolveProjectImage(url: string, gallery = active) {
    const name = imageLibraryFilename(url);
    if (!name || !gallery) return { url };
    const image = gallery.images.find(row => row.name.toLowerCase() === name.toLowerCase());
    if (!image) return { url: '/project-assets/missing/' + encodeURIComponent(name), missing: true };
    const filename = encodeURIComponent(image.name);
    const legacyUrl = '/project-assets/images/' + image.sha256 + '/' + filename;
    const resolved = gallery.source === 'web' ? '/image-library/' + filename + '?v=' + image.sha256
        : gallery.source === 'cos' ? projectAssetsReadRoot() + '/images/' + image.sha256 + '/' + filename
        : legacyUrl;
    return { url: resolved, image, legacyUrl };
}
export function projectImageUrl(url: string, gallery = active): string {
    return resolveProjectImage(url, gallery).url;
}

export async function readVerifiedGalleryImage(image: GalleryImage, gallery: ProjectGallery, signal?: AbortSignal): Promise<Blob> {
    const url = projectImageUrl(imageLibraryUrl(image.name), gallery);
    const timeout = AbortSignal.timeout(15000);
    const response = await measuredFetch('gallery',()=>fetch(url, {cache: 'force-cache', signal: signal ? AbortSignal.any([signal, timeout]) : timeout, redirect: 'error'}),false,signal);
    if (!response.ok) throw diagnosticError('gallery',response);
    if (Number(response.headers.get('content-length')) > image.byteLength) throw Error(webMessage('web.projectGallery.eff641339472') + image.name);
    const bytes = await readBinaryResponse(response,'gallery');
    if (bytes.byteLength !== image.byteLength) throw Error(webMessage('web.projectGallery.eff641339472') + image.name);
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    const actual = Array.from(new Uint8Array(hash), v => v.toString(16).padStart(2, '0')).join('');
    if (actual !== image.sha256) throw diagnosticError('gallery',response,null,false,'integrity');
    return new Blob([bytes], {type: image.contentType});
}
export const projectLibraryImages = (gallery: ProjectGallery) => gallery.images.map(image => ({ name: image.name, url: imageLibraryUrl(image.name) }));
export async function verifyCachedProjectGallery(gallery: ProjectGallery | undefined) {
    if (!gallery)
        return;
    if (gallery.source !== undefined && gallery.source !== 'cos' && gallery.source !== 'web')
        throw Error(webMessage('web.projectGallery.d2f3d5eec9de'));
    const text = gallery.manifestText ?? JSON.stringify({ schemaVersion: 'cairnmap.project-gallery.v1', images: gallery.images }) + '\n';
    const bytes = new TextEncoder().encode(text);
    if (bytes.byteLength > 256 * 1024) throw Error(webMessage('web.projectGallery.a536f9f70479'));
    const manifest = JSON.parse(text);
    if (manifest?.schemaVersion !== 'cairnmap.project-gallery.v1' ||
        JSON.stringify(manifest.images) !== JSON.stringify(gallery.images)) throw Error(webMessage('web.projectGallery.abd99807637a'));
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(v => v.toString(16).padStart(2, '0')).join('');
    if (!digest.test(gallery.sha256) || actual !== gallery.sha256)
        throw Error(webMessage('web.projectGallery.4913e8e4975c'));
}

/** Fixed library references are known before feature data is loaded. */
export function fixedGalleryImages(configuration: unknown, gallery: ProjectGallery): GalleryImage[] {
    const names=new Set<string>();
    const collect=(value:unknown)=>{
        if(typeof value==='string'){const name=imageLibraryFilename(value);if(name)names.add(name.toLowerCase());}
        else if(value&&typeof value==='object')for(const child of Object.values(value))collect(child);
    };
    collect(configuration);
    return [...names].map(name=>{
        const image=gallery.images.find(row=>row.name.toLowerCase()===name);
        if(!image)throw Error(webMessage('web.projectGallery.8e2e2181b666')+name);
        return image;
    });
}

export async function verifyFixedGalleryImages(files: GalleryImage[], gallery: ProjectGallery, signal?: AbortSignal): Promise<string[]> {
    const failures:string[]=[];
    for(let index=0;index<files.length;index+=4)await Promise.all(files.slice(index,index+4).map(async image=>{
      try{
        signal?.throwIfAborted();
        const decoded=await createImageBitmap(await readVerifiedGalleryImage(image,gallery,signal));
        if(!decoded.width||!decoded.height)throw Error(webMessage('web.projectGallery.67eb183af51a')+image.name);
        decoded.close();
      }catch(error){failures.push(String(error));}
    }));
    signal?.throwIfAborted();
    return failures;
}
