import type { FitBoundsOptions } from 'leaflet';

// Keep the selected route and a focused leg in the same visible part of the map.
export function navigationPadding(container: HTMLElement, results?: HTMLElement | null): FitBoundsOptions {
  const panel = results?.closest('.cm-mobile-sheet, [data-panel-id="navigation"]');
  if (!panel || !results?.getClientRects().length) return {padding: [50, 50]};
  const view = container.getBoundingClientRect();
  const rect = panel.getBoundingClientRect();
  if (panel.classList.contains('cm-mobile-sheet')) {
    // The coordinate readout follows the sheet via a ResizeObserver. Its old
    // position can still be on screen when a result has just been mounted.
    const bottomInset = 52; // 18 px gap to the sheet, 21 px readout, 13 px breathing room
    const topInset = 68;
    const available = Math.max(0, rect.top - view.top);
    if (available < topInset + bottomInset + 16) return {padding: [16, 16]};
    return {paddingTopLeft: [16, topInset], paddingBottomRight: [64, view.bottom - rect.top + bottomInset]};
  }
  const left = Math.max(0, rect.left - view.left);
  const right = Math.max(0, view.right - rect.right);
  if (Math.max(left, right) < 160) return {padding: [50, 50]};
  return right >= left
    ? {paddingTopLeft: [Math.max(50, rect.right - view.left + 16), 80], paddingBottomRight: [50, 50]}
    : {paddingTopLeft: [50, 80], paddingBottomRight: [Math.max(50, view.right - rect.left + 16), 50]};
}
