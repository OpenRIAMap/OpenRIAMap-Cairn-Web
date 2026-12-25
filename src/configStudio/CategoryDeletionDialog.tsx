import {webMessage} from '../i18n/web';
import { ConfigDialog } from './ConfigDialog';
import { classificationPathKey } from './runtime';
import type { prepareCategoryDeletion } from './categoryDeletion';

export function CategoryDeletionDialog({ plan, onClose, onConfirm }: {
  plan: ReturnType<typeof prepareCategoryDeletion> | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const errors = plan?.report.issues.filter(issue => issue.severity === 'error') ?? [];
  const occupied = plan?.occupied.reduce((sum, issue) => sum + (issue.count ?? 0), 0) ?? 0;
  return <ConfigDialog open={Boolean(plan)} title={webMessage('web.CategoryDeletionDialog.1727a7461dc9')} onClose={onClose}>
    {plan ? <>
      <p className="text-sm">{webMessage('web.CategoryDeletionDialog.99186888219b')}{plan.nodes.length}{webMessage('web.CategoryDeletionDialog.841ad8e98be4')}{occupied}{webMessage('web.CategoryDeletionDialog.f1f8b192e81b')}</p>
      <details open className="cm-subsection text-xs"><summary>{webMessage('web.CategoryDeletionDialog.9c0f22145e88')}</summary>
        <ul className="mt-2 max-h-48 overflow-auto">{plan.nodes.map(node => <li key={node.nodeId}>{classificationPathKey(node.path)}</li>)}</ul>
      </details>
      {errors.length ? <details open className="cm-subsection text-xs text-rose-700"><summary>{webMessage('web.CategoryDeletionDialog.57f5b8c11668')}{errors.length}）</summary>
        <ul className="mt-2 max-h-48 overflow-auto">{errors.map((issue, index) => <li key={index}>{issue.path}：{issue.message}</li>)}</ul>
      </details> : null}
      <p className="text-xs text-slate-600">{webMessage('web.CategoryDeletionDialog.614c3c8980a0')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded border bg-white px-3 py-1.5 text-sm" onClick={onClose}>{webMessage('web.CategoryDeletionDialog.8ae3e8352a77')}</button>
        <button type="button" className="rounded bg-rose-700 px-3 py-1.5 text-sm text-white" onClick={onConfirm}>{webMessage('web.CategoryDeletionDialog.0e6d17b8e0ed')}</button>
      </div>
    </> : null}
  </ConfigDialog>;
}
