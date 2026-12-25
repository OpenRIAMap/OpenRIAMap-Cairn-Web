import {webMessage} from '../../../i18n/web';
/** The editing owner supplies the existing save/cancel handlers and write lock. */
export function FeatureEditActions({onSave,onCancel,saveDisabled=false,mode='edit'}:{onSave:()=>void;onCancel:()=>void;saveDisabled?:boolean;mode?:'create'|'edit'}) {
  return <div className="cm-feature-edit-actions mt-3" data-feature-edit-actions>
    <button type="button" className="cm-feature-edit-cancel rounded px-3 py-2" onClick={onCancel}>{mode==='edit'?webMessage('web.FeatureEditActions.fa297514a8c8'):webMessage('web.FeatureEditActions.bfe5cbb8fb6d')}</button>
    <button type="button" className="cm-feature-edit-save rounded px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40" disabled={saveDisabled} onClick={onSave}>{mode==='edit'?webMessage('web.FeatureEditActions.7237646b38a3'):webMessage('web.FeatureEditActions.0b7bca4e9769')}</button>
  </div>;
}
