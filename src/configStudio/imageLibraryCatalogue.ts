import {getProjectGallery,subscribeProjectGallery,projectLibraryImages,readProjectGallery,projectAssetsEnabled,projectImageUrl} from '../configRuntime/projectGallery';
import images from 'virtual:image-library';
import type { LibraryImage } from './imageLibrary';

let catalogueGallery=getProjectGallery();
export const catalogueImageUrl=(url:string)=>projectImageUrl(url,catalogueGallery);
export async function refreshImageLibrary(){
  if(!projectAssetsEnabled())return;
  const response=await fetch("/api/configuration?purpose=map",{cache:"no-store"});
  const body=await response.json();if(response.ok&&body.projectAssets?.mode==='web'&&!body.projectAssets.gallery)return;
  if(!response.ok||!body.projectAssets?.gallery)throw Error("正式图库尚未就绪。");
  catalogueGallery=await readProjectGallery(body.projectAssets.gallery);libraryImages=projectLibraryImages(catalogueGallery);for(const listener of listeners)listener(libraryImages);
}
export let libraryImages: LibraryImage[] = getProjectGallery()?projectLibraryImages(getProjectGallery()!):images;
const listeners = new Set<(images: LibraryImage[]) => void>();
export function subscribeImageLibrary(listener: (images: LibraryImage[]) => void): () => void {
  listeners.add(listener); listener(libraryImages);
  return () => { listeners.delete(listener); };
}
import.meta.hot?.on('image-library:changed', (next: LibraryImage[]) => {
  libraryImages = next;
  for (const listener of listeners) listener(next);
});

subscribeProjectGallery(()=>{const gallery=getProjectGallery();catalogueGallery=gallery;libraryImages=gallery?projectLibraryImages(gallery):images;for(const listener of listeners)listener(libraryImages);});
