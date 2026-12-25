import {webMessage} from '../i18n/web';
import {HelpLabel} from './SettingHelp';
import { ModuleHelp } from './ModuleHelp';
import type { ZoomPriorityRule, RenderPriority } from './types';
export function CollisionMetricEditor({ rule, onChange, fields }: { rule: ZoomPriorityRule; onChange: (rule: ZoomPriorityRule) => void; fields: string[] }) {
  const label = rule.label;
  if (!label) return null;
  const metric = label.collision.metric;
  const update = (value: RenderPriority['metric']) => onChange({ ...rule, label: { ...label, collision: { ...label.collision, metric: value } } });
  return <details className="cm-subsection mt-2 rounded border p-2"><summary className="text-xs" data-module-title="Label 独立碰撞指标">{webMessage('web.CollisionMetricEditor.42fd7cb7feb8')}<ModuleHelp title={webMessage('web.CollisionMetricEditor.42fd7cb7feb8')} /></summary><HelpLabel context="CollisionMetricEditor" className="mt-2 block text-xs"><input type="checkbox" checked={label.collision.compatibility === 'r5DisplayPriority'} onChange={event => onChange({ ...rule, label: { ...label, collision: { ...label.collision, compatibility: event.target.checked ? 'r5DisplayPriority' : undefined } } })} />{webMessage('web.CollisionMetricEditor.a52d18542542')}</HelpLabel><div className="mt-2 cm-flex-grid gap-2 text-xs">
    <HelpLabel context="CollisionMetricEditor">{webMessage('web.CollisionMetricEditor.b87e67c7dae0')}<select className="mt-1 w-full rounded border px-2 py-1" value={metric?.kind ?? ''} onChange={event => update(event.target.value ? { kind: event.target.value as NonNullable<RenderPriority['metric']>['kind'], multiplier: 1, rounding: 'floor' } : undefined)}><option value="">{webMessage('web.CollisionMetricEditor.f5965ad6c750')}</option>{['area','length','partCount','field'].map(kind => <option key={kind}>{kind}</option>)}</select></HelpLabel>
    {metric ? <>{(['multiplier','divisor','min','max'] as const).map(key => <HelpLabel context="CollisionMetricEditor" key={key}>{({multiplier:'倍率',divisor:'除数',min:'指标下限',max:'指标上限'})[key]}<input className="mt-1 w-full rounded border px-2 py-1" type="number" value={metric[key] ?? ''} onChange={event => update({ ...metric, [key]: event.target.value === '' ? undefined : Number(event.target.value) })} /></HelpLabel>)}
      <HelpLabel context="CollisionMetricEditor">{webMessage('web.CollisionMetricEditor.c6c252ee223e')}<select className="mt-1 w-full rounded border px-2 py-1" value={metric.rounding} onChange={event => update({ ...metric, rounding: event.target.value as typeof metric.rounding })}>{['none','floor','round','ceil'].map(key => <option key={key}>{key}</option>)}</select></HelpLabel>
      {metric.kind === 'field' ? <HelpLabel context="CollisionMetricEditor">{webMessage('web.CollisionMetricEditor.918d58677e8e')}<select className="mt-1 w-full rounded border px-2 py-1" value={metric.field ?? ''} onChange={event => update({ ...metric, field: event.target.value })}><option value="">{webMessage('web.CollisionMetricEditor.bf16ca53b4d3')}</option>{fields.map(field => <option key={field}>{field}</option>)}</select></HelpLabel> : null}
    </> : null}
  </div></details>;
}
