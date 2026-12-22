import {getProjectGallery,subscribeProjectGallery,projectLibraryImages,projectAssetsEnabled} from '../configRuntime/projectGallery';
import {readLatestVerifiedFormalConfiguration} from '../configRuntime/formalConfiguration';
import images from 'virtual:image-library';
import type { LibraryImage } from './imageLibrary';

let catalogueGallery=getProjectGallery();
export const getCatalogueGallery=()=>catalogueGallery;
export async function refreshImageLibrary(){
  if(!projectAssetsEnabled() || catalogueGallery) return;
  const value = await readLatestVerifiedFormalConfiguration();
  if (catalogueGallery || !value.gallery) return;
  catalogueGallery = value.gallery;
  libraryImages = projectLibraryImages(catalogueGallery);
  for (const listener of listeners) listener(libraryImages);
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
