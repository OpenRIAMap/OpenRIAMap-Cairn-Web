import type { FitBoundsOptions } from 'leaflet';

// Keep the selected route and a focused leg in the same visible part of the map.
export function navigationPadding(container: HTMLElement, results?: HTMLElement | null): FitBoundsOptions {
  const panel = results?.closest('.cm-mobile-sheet, [data-panel-id="navigation"]');
  if (!panel || !results?.getClientRects().length) return {padding: [50, 50]};
  const view = container.getBoundingClientRect();
  const rect = panel.getBoundingClientRect();
  if (panel.classList.contains('cm-mobile-sheet')) {
    // Allow for the search box above and the tool buttons at the right.
    const available = Math.max(0, rect.top - view.top);
    if (available < 96) return {padding: [16, 16]};
    return {paddingTopLeft: [16, 68], paddingBottomRight: [64, view.bottom - rect.top + 12]};
  }
  const left = Math.max(0, rect.left - view.left);
  const right = Math.max(0, view.right - rect.right);
  if (Math.max(left, right) < 160) return {padding: [50, 50]};
  return right >= left
    ? {paddingTopLeft: [Math.max(50, rect.right - view.left + 16), 80], paddingBottomRight: [50, 50]}
    : {paddingTopLeft: [50, 80], paddingBottomRight: [Math.max(50, view.right - rect.left + 16), 50]};
}
