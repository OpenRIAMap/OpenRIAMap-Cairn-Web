import {webMessage} from '../../../i18n/web';
import {isOfflineMode} from '../../../offline/mode';
import {prefillUser,rememberSessionUser} from '@/store/userPrefill';
import { useEffect, useRef, useState } from 'react';
import AppCard from '@/components/ui/AppCard';
import BlockingFullscreenModal from '@/components/Common/BlockingFullscreenModal';
import AppButton from '@/components/ui/AppButton';
import { relayDraftShowsMeta, relayDraftStatusLabel, type RelayPackageDraft } from '@/components/Mapping/core/relayPackageDraft';
import { formatConfigRevision, formatContractRevision } from '@/configStudio/contract';
import type { ConfigPackageV3 } from '@/configStudio/types';
import { X } from 'lucide-react';
import type {MetadataIssue} from '@/core/audit/contributionContract.mjs';

export default function RelayPackageExportPanel(props: {
  open: boolean;
  draft: RelayPackageDraft;
  configuration?: Pick<ConfigPackageV3, 'revision' | 'contractRevision'>;
  featureCount: number;
  contentVersion?:string;
  onClose: () => void;
  onExport: (operator: string, note: string, confirmedReplacements?:string) => Promise<{ blob: Blob; filename: string }>;
  /** Optional application binding. Core export UI never chooses a provider. */
  onUploadToReview?: (input: { blob: Blob; filename: string; operator: string; note: string }) => Promise<{ submissionId: string; revisionId: string }>;
}) {
  const { open, draft, configuration, featureCount, onClose, onExport, onUploadToReview: suppliedUpload } = props;
  const onUploadToReview=isOfflineMode()?undefined:suppliedUpload;
  const [operator, setOperator] = useState(()=>prefillUser(draft.meta.operator??''));
  const [note, setNote] = useState(draft.meta.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issues,setIssues]=useState<MetadataIssue[]>([]);
  const [replacement,setReplacement]=useState<{token:string;rows:Array<{worldId:string;classCode:string;featureId:string;oid:unknown;name?:string}>}|null>(null);
  const [reportLimit,setReportLimit]=useState(100);
  const generation=useRef(0);
  const [preparedPackage, setPreparedPackage] = useState<{ blob: Blob; filename: string } | null>(null);
  const [uploadResult, setUploadResult] = useState<{ submissionId: string; revisionId: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setOperator(prefillUser(draft.meta.operator??''));
    setNote(draft.meta.note ?? '');
    setBusy(false);
    setError(null);
    setIssues([]);
    setPreparedPackage(null);
    setUploadResult(null);
  }, [open]);
  useEffect(()=>{generation.current++;setReplacement(null);setPreparedPackage(null);setUploadResult(null);setIssues([]);setError(null);},[props.contentVersion,operator,note,open]);

  const pictureCount = Object.values(draft.picturesById).reduce((sum, list) => sum + list.filter((x) => !x.deleted).length, 0);
  const showDraftMeta = relayDraftShowsMeta(draft.meta.draftStatus);
  const readyMessage = preparedPackage ? webMessage('web.RelayPackageExportPanel.2a8251de264f',{value0:String(preparedPackage.filename)}) : '';

  if (!open) return null;

  const triggerDownload = () => {
    if (!preparedPackage) return;
    const url = URL.createObjectURL(preparedPackage.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = preparedPackage.filename;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
  };

  return (
    <BlockingFullscreenModal open={open}>
      <AppCard className="cm-modal-frame w-[640px] max-w-[92vw] border" role="dialog" aria-modal="true" aria-label={webMessage('web.RelayPackageExportPanel.f20c537f71e3')}>
        <div className="cm-modal-header flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-bold text-gray-800">{webMessage('web.RelayPackageExportPanel.f20c537f71e3')}</h3>
          <AppButton onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded" type="button">
            <X className="w-4 h-4" />
          </AppButton>
        </div>

        <div className="cm-modal-body p-4 space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1">{webMessage('web.RelayPackageExportPanel.0d0e1a86b3aa')}</label>
            <input value={operator} onChange={(e) => { setOperator(e.target.value);rememberSessionUser(e.target.value); setPreparedPackage(null); setError(null); }} className="w-full border rounded px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1">{webMessage('web.RelayPackageExportPanel.daede9881787')}</label>
            <textarea value={note} onChange={(e) => { setNote(e.target.value); setPreparedPackage(null); setError(null); }} className="w-full border rounded px-3 py-2 text-sm" rows={4} />
          </div>

          <div className="rounded border bg-gray-50 p-3 text-sm space-y-1">
            <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.6181ed6f9734')}</span>{relayDraftStatusLabel(draft.meta.draftStatus)}</div>
            {showDraftMeta ? <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.77d7badec324')}</span>{draft.meta.operator || '-'}</div> : null}
            {showDraftMeta ? <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.c2296fb7e7db')}</span>{draft.meta.note || '-'}</div> : null}
            {showDraftMeta ? <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.9121c6d40f59')}</span>{draft.meta.packageVersion ?? '-'}</div> : null}
            <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.11a957162895')}</span>{featureCount}</div>
            <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.34a19c11c4b5')}</span>{pictureCount}</div>
            <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.5b0d75cacf67')}</span>{draft.deleteMarks.length}</div>
            <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.2d7d560bf21a')}</span>{configuration ? webMessage('web.RelayPackageExportPanel.f2a1aa602bc9',{value0:String(formatConfigRevision(configuration.revision)),value1:String(formatContractRevision(configuration.contractRevision))}) : webMessage('web.RelayPackageExportPanel.aba12d6997a3')}</div>
            <div><span className="font-bold">{webMessage('web.RelayPackageExportPanel.ccc10870c6e4')}</span>{draft.meta.updatedAt}</div>
          </div>

          {replacement?<div className="rounded border bg-gray-50 p-3 text-sm" role="status">
            <p>{webMessage('web.RelayPackageExportPanel.42dd03ef5f2c')}</p>
            {replacement.rows.map(row=><div key={String(row.oid)}>{row.name} · {row.worldId} / {row.classCode} / {row.featureId} / {String(row.oid)}</div>)}
          </div>:null}
          {error ? <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
          {issues.length ? <div className="rounded border border-red-200 p-3 text-sm" role="alert">
            <p className="font-semibold">{new Set(issues.map(row=>row.worldId+':'+row.featureId)).size}{webMessage('web.RelayPackageExportPanel.7fc5d26c01e2')}{issues.length}{webMessage('web.RelayPackageExportPanel.b6306eedc530')}</p>
            <div className="max-h-52 overflow-auto">{issues.slice(0,reportLimit).map((row,index)=><div key={index} className="border-b py-2"><div>{row.worldId} · {row.classCode} · {row.featureId} · {row.field}</div><div>{row.message}</div><code className="break-all text-xs">{row.code} · {row.path}{webMessage('web.RelayPackageExportPanel.51cc2bcf96bc')}{JSON.stringify(row.value)}</code></div>)}</div>
            {reportLimit<issues.length?<AppButton className="mr-3 underline" onClick={()=>setReportLimit(n=>n+100)}>{webMessage('web.RelayPackageExportPanel.4c5d7655f65f')}</AppButton>:null}
            <AppButton className="underline" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({valid:false,issues},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='标准包元数据校验报告.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>{webMessage('web.RelayPackageExportPanel.5c8814357d4c')}</AppButton>
          </div>:null}
          {preparedPackage ? <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{readyMessage}</div> : null}
          {uploadResult ? <div className="rounded border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">{webMessage('web.RelayPackageExportPanel.db493c708c58')}{uploadResult.submissionId}{webMessage('web.RelayPackageExportPanel.d6333561f410')}{uploadResult.revisionId}）</div> : null}

        </div>
          <div className="cm-modal-actions flex gap-2 border-t p-4">
            <AppButton className="flex-1 bg-gray-200 text-gray-800 px-3 py-2 rounded-lg" onClick={onClose} type="button" disabled={busy}>{webMessage('web.RelayPackageExportPanel.2cd0f3be8738')}</AppButton>
            {preparedPackage ? (
              <>
                <AppButton
                  className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg"
                  onClick={() => {
                    setPreparedPackage(null);
                    setError(null);
                  }}
                  type="button"
                  disabled={busy}
                >{webMessage('web.RelayPackageExportPanel.3221a042ea36')}</AppButton>
                <AppButton
                  className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg disabled:opacity-60"
                  onClick={triggerDownload}
                  type="button"
                  disabled={busy}
                >{webMessage('web.RelayPackageExportPanel.27b15b7c5d19')}</AppButton>
                {onUploadToReview ? <AppButton
                  className="flex-1 bg-emerald-600 text-white px-3 py-2 rounded-lg disabled:opacity-60"
                  onClick={async () => {
                    if (!preparedPackage || !onUploadToReview) return;
                    setBusy(true);
                    setError(null);
                    try {
                      const result = await onUploadToReview({ ...preparedPackage, operator, note });
                      setUploadResult(result);
                    } catch (e) {
                      setError(String((e as Error)?.message ?? e ?? '上传到审核序列失败'));
                    } finally {
                      setBusy(false);
                    }
                  }}
                  type="button"
                  disabled={busy || Boolean(uploadResult)}
                >
                  {busy ? webMessage('web.RelayPackageExportPanel.daf5ebae177b') : uploadResult ? webMessage('web.RelayPackageExportPanel.91eb84c0d3b9') : webMessage('web.RelayPackageExportPanel.1dd1e6971f09')}
                </AppButton> : null}
              </>
            ) : (
              <AppButton
                className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg disabled:opacity-60"
                onClick={async () => {
                  const token=generation.current;
                  setBusy(true);
                  setError(null);
                  try {
                    const built = await onExport(operator, note,replacement?.token);
                    if(token!==generation.current){setError(webMessage('web.RelayPackageExportPanel.53a4b3f435c4'));return;}
                    setPreparedPackage(built);
                    setReplacement(null);
                  } catch (e) {
                    const warning=e as {replacementToken?:string;replacements?:NonNullable<typeof replacement>['rows']};
                    if(warning?.replacementToken&&warning.replacements){
                      setReplacement({token:warning.replacementToken,rows:warning.replacements});
                      return;
                    }
                    setError(String((e as Error)?.message ?? e ?? '标准包生成失败'));
                    setIssues((e as {issues?:MetadataIssue[]})?.issues??[]);setReportLimit(100);setPreparedPackage(null);
                  } finally {
                    setBusy(false);
                  }
                }}
                type="button"
                disabled={busy || !operator.trim()}
              >
                {busy ? webMessage('web.RelayPackageExportPanel.0b80b944f5f1') : replacement ? webMessage('web.RelayPackageExportPanel.0ce1b4cda691') : webMessage('web.RelayPackageExportPanel.d97b1ed14e75')}
              </AppButton>
            )}
          </div>
      </AppCard>
    </BlockingFullscreenModal>
  );
}
