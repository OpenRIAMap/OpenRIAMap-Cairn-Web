import {webMessage} from '../../i18n/web';
import type { ReviewInboxItem, ReviewLayerMountSummary } from './reviewStatusTypes';

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-gray-100 py-1.5 text-xs last:border-b-0">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="min-w-0 break-words text-right font-medium text-gray-800">{value ?? '—'}</span>
    </div>
  );
}

type ReviewPackageDetailPanelProps = {
  item: ReviewInboxItem | null;
  mountSummary: ReviewLayerMountSummary | null;
};

export default function ReviewPackageDetailPanel({ item, mountSummary }: ReviewPackageDetailPanelProps) {
  if (!item) {
    return (
      <section className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-3 text-sm text-gray-600">{webMessage('web.ReviewPackageDetailPanel.65638b92a8d7')}</section>
    );
  }

  const pictureCount = Object.values(item.picturesById).reduce((sum, entries) => sum + entries.length, 0);
  const warningCount = item.warnings.length + (item.review?.precheck?.warnings?.length ?? 0);
  const errorCount = item.errors.length + (item.review?.precheck?.errors?.length ?? 0);

  return (
    <section className="flex min-h-0 flex-col gap-3">
      <div>
        <div className="text-sm font-semibold text-gray-900">{webMessage('web.ReviewPackageDetailPanel.1e715c396cd8')}</div>
        <div className="mt-0.5 break-all text-xs text-gray-500">{item.packageId}</div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-3">
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.6320b4a8722a')} value={item.status} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.59eb8d03efea')} value={item.currentStage} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.79f326be4409')} value={item.projectId} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.33650a369521')} value={item.worldId} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.a488e93d69cc')} value={item.source} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.6e8e397f3621')} value={item.packageType} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.65fffffdf176')} value={item.packagePath} />
      </div>

      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        <div className="rounded-2xl bg-blue-50 px-2 py-2 text-blue-700"><div className="text-base font-bold">{item.features.length}</div><div>{webMessage('web.ReviewPackageDetailPanel.b1fcdda02701')}</div></div>
        <div className="rounded-2xl bg-amber-50 px-2 py-2 text-amber-700"><div className="text-base font-bold">{item.deleteMarks.length}</div><div>{webMessage('web.ReviewPackageDetailPanel.2f9daa828907')}</div></div>
        <div className="rounded-2xl bg-purple-50 px-2 py-2 text-purple-700"><div className="text-base font-bold">{pictureCount}</div><div>{webMessage('web.ReviewPackageDetailPanel.d24c10d37db0')}</div></div>
        <div className="rounded-2xl bg-gray-50 px-2 py-2 text-gray-700"><div className="text-base font-bold">{warningCount + errorCount}</div><div>{webMessage('web.ReviewPackageDetailPanel.1e8ddd10bafe')}</div></div>
      </div>

      {mountSummary && (
        <div className="rounded-2xl border border-green-100 bg-green-50 p-3 text-xs text-green-800">{webMessage('web.ReviewPackageDetailPanel.302f359c4b12')}{mountSummary.createCount}{webMessage('web.ReviewPackageDetailPanel.8de8bfd1cf19')}{mountSummary.updateCount}{webMessage('web.ReviewPackageDetailPanel.f42afdbfbe4b')}{mountSummary.deleteCount}{webMessage('web.ReviewPackageDetailPanel.c5d928063f5a')}{mountSummary.pictureCount}
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-3 text-xs">
        <div className="mb-2 font-semibold text-gray-800">{webMessage('web.ReviewPackageDetailPanel.60f7628983ea')}</div>
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.3b5e1040d982')} value={item.precheck?.status ?? item.review?.precheck?.status} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.6e684586884e')} value={item.accept?.status} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.a8b7a4480407')} value={warningCount} />
        <InfoRow label={webMessage('web.ReviewPackageDetailPanel.0bc1fb72ae1b')} value={errorCount} />
      </div>

      {(item.warnings.length > 0 || item.errors.length > 0) && (
        <div className="max-h-28 overflow-auto rounded-2xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800">
          {[...item.warnings, ...item.errors].map((message, index) => <div key={`${message}-${index}`}>• {message}</div>)}
        </div>
      )}
    </section>
  );
}
