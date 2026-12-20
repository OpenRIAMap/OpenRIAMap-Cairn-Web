import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  id: string;
  anchor: HTMLButtonElement;
  name: string;
  brief: string;
  itemId: string;
  onDismiss: () => void;
  onEnter: () => void;
  onLeave: () => void;
};

export default function TRPItemTooltip({ id, anchor, name, brief, itemId, onDismiss, onEnter, onLeave }: Props) {
  const tip = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = tip.current;
    const scrollArea = anchor.closest('table')?.parentElement;
    if (!panel || !scrollArea) return;

    const place = (event?: Event) => {
      if (event?.target === panel) return;
      const target = anchor.getBoundingClientRect();
      const area = scrollArea.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      if (!anchor.isConnected || target.width === 0 || target.height === 0 ||
          target.bottom <= 0 || target.top >= height ||
          target.right <= Math.max(0, area.left) || target.left >= Math.min(width, area.right)) {
        onDismiss();
        return;
      }

      const gap = 8;
      const edge = 8;
      panel.style.maxHeight = '';
      const panelWidth = panel.offsetWidth;
      const right = area.right + gap;
      const left = area.left - gap - panelWidth;
      let x = right;
      let y = target.top;
      if (right + panelWidth > width - edge) {
        if (left >= edge) {
          x = left;
        } else {
          // On narrow screens keep the other items on this row available.
          const row = anchor.closest('tr')?.getBoundingClientRect() ?? target;
          const below = height - row.bottom - gap - edge;
          const above = row.top - gap - edge;
          const placeBelow = below >= panel.offsetHeight || below >= above;
          panel.style.maxHeight = Math.max(32, placeBelow ? below : above) + 'px';
          x = target.left;
          y = placeBelow ? row.bottom + gap : row.top - gap - panel.offsetHeight;
        }
      }
      panel.style.left = Math.max(edge, Math.min(x, width - panelWidth - edge)) + 'px';
      panel.style.top = Math.max(edge, Math.min(y, height - panel.offsetHeight - edge)) + 'px';
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !anchor.contains(event.target) && !panel.contains(event.target)) onDismiss();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [anchor, name, brief, itemId, onDismiss]);

  // Stay in the owning window's layer, outside the card's scrolling content.
  const portalTarget = anchor.closest('.cm-floating-panel') ?? document.body;
  return createPortal(
    <div
      id={id}
      ref={tip}
      role="tooltip"
      className="fixed z-[2600] w-max max-w-[min(304px,calc(100vw-16px))] max-h-[calc(100dvh-16px)] overflow-y-auto rounded-md border border-gray-600 bg-gray-800 px-3 py-2 text-white shadow-lg [overflow-wrap:anywhere]"
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onWheel={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}
    >
      <p className="text-sm font-semibold">{name}</p>
      {brief && <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">{brief}</p>}
      {itemId && <p className="mt-1 border-t border-white/20 pt-1 font-mono text-[11px]">{itemId}</p>}
    </div>,
    portalTarget,
  );
}
