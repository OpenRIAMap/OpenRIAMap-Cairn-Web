import {webMessage} from '../../i18n/web';
import { useEffect } from 'react';
import { Download, Loader2, PackageOpen, XCircle } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';
import AppCard from '@/components/ui/AppCard';
import { useFeatureModuleStore, type FeatureModuleKey } from '@/store/featureModuleStore';

export default function FeatureModuleLoadDialog({onCancel}:{onCancel?:(moduleKey:FeatureModuleKey)=>void}={}) {
  const dialog = useFeatureModuleStore((state) => state.dialog);
  const confirmDialogAndLoad = useFeatureModuleStore((state) => state.confirmDialogAndLoad);
  const dismissDialog = useFeatureModuleStore((state) => state.dismissDialog);
  const cancel=()=>{if(dialog.loading)return;dismissDialog();if(dialog.moduleKey)onCancel?.(dialog.moduleKey);};

  useEffect(() => {
    if (!dialog.isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !dialog.loading) cancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog.isOpen, dialog.loading, dialog.moduleKey, dismissDialog, onCancel]);

  if (!dialog.isOpen || !dialog.moduleKey) return null;

  return (
    <div className="fixed inset-0 z-[12000] flex items-center justify-center bg-gray-950/45 px-4 py-6 backdrop-blur-[1px]">
      <div className="absolute inset-0" onClick={cancel} />
      <AppCard role="dialog" aria-modal="true" aria-labelledby="feature-module-dialog-title" className="cm-modal-frame relative w-full max-w-md rounded-3xl border border-white/70 bg-white shadow-[0_24px_64px_rgba(15,23,42,0.22)]">
        <div className="cm-modal-header flex items-start gap-4 px-6 pt-6 pb-4">
          <div className="mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            {dialog.loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <PackageOpen className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="feature-module-dialog-title" className="text-lg font-semibold text-slate-900">{dialog.title}</h2>
          </div>
        </div>

        <div className="cm-modal-body px-6">
        <p className="text-sm leading-6 text-slate-600">{dialog.description}</p>
        {dialog.error ? (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-start gap-2">
              <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span className="min-w-0 whitespace-pre-wrap">{dialog.error}</span>
            </div>
          </div>
        ) : null}
        </div>

        <div className="cm-modal-actions flex items-center justify-end gap-3 p-6">
          <AppButton
            className="h-11 min-w-[92px] border border-slate-200 bg-white px-4 text-sm text-slate-700 hover:bg-slate-50"
            onClick={cancel}
            disabled={dialog.loading}
          >{webMessage('web.FeatureModuleLoadDialog.2cd0f3be8738')}</AppButton>
          <AppButton
            className="h-11 min-w-[132px] bg-blue-600 px-4 text-sm text-white hover:bg-blue-700"
            onClick={() => void confirmDialogAndLoad()}
            disabled={dialog.loading}
          >
            {dialog.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>{dialog.loading ? webMessage('web.FeatureModuleLoadDialog.d04fcbda737f') : dialog.error ? webMessage('web.FeatureModuleLoadDialog.7ef3df173660') : webMessage('web.FeatureModuleLoadDialog.74096cb2762a')}</span>
          </AppButton>
        </div>
      </AppCard>
    </div>
  );
}
