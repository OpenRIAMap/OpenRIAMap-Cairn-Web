import {webMessage} from '../../../i18n/web';
import { DraggablePanel } from '@/components/DraggablePanel/DraggablePanel';
import AppCard from '@/components/ui/AppCard';
import AppButton from '@/components/ui/AppButton';
import { Crosshair, X } from 'lucide-react';
import type { DeletePanelItem } from './DeleteFeatureSelectionPanel';

export default function DeleteFeaturePickPanel(props: {
  open: boolean;
  active: boolean;
  candidate: DeletePanelItem | null;
  onCancel: () => void;
  onConfirm: (item: DeletePanelItem) => void;
}) {
  const { open, active, candidate, onCancel, onConfirm } = props;
  if (!open) return null;

  return (
    <DraggablePanel id="delete-feature-pick-panel" defaultPosition={{ x: 1120, y: 220 }} zIndex={1920}>
      <AppCard className="w-[360px] max-w-[90vw] overflow-hidden border">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div className="font-bold text-gray-800">{webMessage('web.DeleteFeaturePickPanel.d210124e8bdc')}</div>
          <AppButton onClick={onCancel} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded" type="button" data-draggable-close aria-label={webMessage('web.DeleteFeaturePickPanel.3fd47edce45b')} title={webMessage('web.DeleteFeaturePickPanel.3fd47edce45b')}><X className="w-4 h-4" /></AppButton>
        </div>
        <div className="space-y-3 p-4 text-sm text-gray-700">
          <div className="rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700">
            <Crosshair className="inline-block w-3 h-3 mr-1" />
            {active ? webMessage('web.DeleteFeaturePickPanel.e5bc27063a3f') : webMessage('web.DeleteFeaturePickPanel.66b177878846')}
          </div>
          <div className="rounded border bg-gray-50 p-3">
            <div className="mb-2 font-bold text-gray-800">{webMessage('web.DeleteFeaturePickPanel.f062aa395e15')}</div>
            {!candidate ? (
              <div className="text-gray-400">{webMessage('web.DeleteFeaturePickPanel.675f56c0d4cc')}</div>
            ) : (
              <div className="space-y-1">
                <div>{candidate.Name ? `${candidate.Name} (${candidate.ID})` : candidate.ID}</div>
                <div className="text-xs text-gray-500">{webMessage('web.DeleteFeaturePickPanel.4acdc9d1515f')}{candidate.className || '-'}</div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <AppButton className="flex-1 bg-gray-200 text-gray-800 px-3 py-2 rounded-lg" onClick={onCancel} type="button">{webMessage('web.DeleteFeaturePickPanel.2cd0f3be8738')}</AppButton>
            <AppButton className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg disabled:opacity-50" onClick={() => candidate && onConfirm(candidate)} type="button" disabled={!candidate}>{webMessage('web.DeleteFeaturePickPanel.36f33adaf094')}</AppButton>
          </div>
        </div>
      </AppCard>
    </DraggablePanel>
  );
}
