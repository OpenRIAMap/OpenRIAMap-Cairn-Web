/** Memory ownership and DOM ownership are separate: eviction must not break a live marker. */
const urls = new Map<string, { references: number; source?: string }>();
const images = new Map<HTMLImageElement, { url: string; src: string }>();
let observer: MutationObserver | undefined, queued = false;
export function createSymbolObjectUrl(blob: Blob, source?: string): string {
  const url = URL.createObjectURL(blob); urls.set(url, { references: 1, source }); return url;
}
export function releaseSymbolObjectUrl(url: string): void {
  const value = urls.get(url); if (value === undefined) return;
  if (value.references > 1) value.references--;
  else { urls.delete(url); URL.revokeObjectURL(url); }
}
function inspect() {
  queued = false;
  for (const [image, value] of images) {
    if (!image.isConnected || image.src !== value.src) { images.delete(image); releaseSymbolObjectUrl(value.url); }
  }
  if (!images.size) { observer?.disconnect(); observer = undefined; }
}
export function trackSymbolImage(image: HTMLImageElement, url: string): void {
  const src = url;
  url = url.split('#')[0];
  const previous = images.get(image);
  if (previous?.url === url) return;
  if (previous) { images.delete(image); releaseSymbolObjectUrl(previous.url); }
  if (!urls.has(url)) return;
  const value = urls.get(url)!; value.references++;
  if (value.source) image.dataset.mapSymbolSource = value.source;
  images.set(image, { url, src });
  if (!observer) {
    observer = new MutationObserver(() => { if (!queued) { queued = true; queueMicrotask(inspect); } });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  }
  // Leaflet attaches its newly created icon synchronously before this check.
  if (!queued) { queued = true; queueMicrotask(inspect); }
}
export const symbolObjectUrlStats = () => ({ urls: urls.size, imageReferences: images.size });
