import {webMessage} from '../i18n/web';
import type {ApplicationPreferences,ApplicationReview} from '../core/project/applicationTypes';
import {AUDIT_DEFAULT_PRICES,AUDIT_PRICE_LABELS,AUDIT_ENDPOINT_KEYS,AUDIT_ENDPOINT_LABELS} from '../core/audit/auditSettings';
import {HelpLabel} from './SettingHelp';
import {ModuleHelp} from './ModuleHelp';
import {ParameterEditor,type FormValue} from './GeneralParameterEditor';

export function AuditDefaultsEditor({value,onChange}:{value:ApplicationPreferences;onChange:(next:ApplicationPreferences)=>void}){
  return <fieldset className="cm-panel mt-3" data-audit-defaults><legend>{webMessage('web.AuditSettingsEditor.2a949271d953')}<ModuleHelp title={webMessage('web.AuditSettingsEditor.ed0ff023c6db')} text={webMessage('web.AuditSettingsEditor.a8a36d51d734')}/></legend><div className="cm-flex-grid gap-3">{(Object.keys(AUDIT_DEFAULT_PRICES) as Array<keyof typeof AUDIT_DEFAULT_PRICES>).map(key=><HelpLabel context="AuditDefaults" key={key}>{AUDIT_PRICE_LABELS[key]}<input aria-label={'默认'+AUDIT_PRICE_LABELS[key]} inputMode="decimal" value={value.auditCalculationDefaults?.[key]??'0'} onChange={e=>onChange({...value,auditCalculationDefaults:{...AUDIT_DEFAULT_PRICES,...value.auditCalculationDefaults,[key]:e.target.value}})} onBlur={e=>{if(!e.target.value)onChange({...value,auditCalculationDefaults:{...AUDIT_DEFAULT_PRICES,...value.auditCalculationDefaults,[key]:'0'}});}}/></HelpLabel>)}</div></fieldset>;
}
export function AuditReviewSettingsEditor({value,onChange}:{value:ApplicationReview;onChange:(next:ApplicationReview)=>void}){
  const {serverReferences,...main}=value;
  const simple={...main};for(const key of AUDIT_ENDPOINT_KEYS)delete simple[key];
  return <><ParameterEditor field="review" path="review" value={simple as unknown as FormValue} onChange={next=>onChange({...value,...next as object})}/><fieldset className="cm-panel mt-3"><legend>{webMessage('web.AuditSettingsEditor.d01d819a4000')}<ModuleHelp title={webMessage('web.AuditSettingsEditor.7886a61022cc')} text={webMessage('web.AuditSettingsEditor.e6c09b01eda2')}/></legend><div className="cm-flex-grid gap-3">{AUDIT_ENDPOINT_KEYS.map(key=><HelpLabel context="AuditEndpoints" key={key}>{AUDIT_ENDPOINT_LABELS[key]}<input aria-label={AUDIT_ENDPOINT_LABELS[key]} value={value[key]??''} placeholder={webMessage('web.AuditSettingsEditor.c64bb984fcb1')} onChange={e=>onChange({...value,[key]:e.target.value})}/></HelpLabel>)}</div></fieldset><ParameterEditor field="serverReferences" path="review/serverReferences" value={serverReferences} onChange={next=>onChange({...value,serverReferences:next as ApplicationReview['serverReferences']})}/></>;
}
