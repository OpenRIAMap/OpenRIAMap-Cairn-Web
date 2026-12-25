import {webMessage} from '../i18n/web';
import {ColorBindingEditor} from './ColorBindingEditor';
import { ModuleHelp } from './ModuleHelp';
import type { ConfigPackageV3, ClassificationPath, GeometryKind, ZoomPriorityRule } from './types';
import { RenderRuleExtensionsEditor } from './RenderRuleExtensionsEditor';
import { DisplayPrioritySettings } from './DisplayPrioritySettings';
import { ExtraRuleSettings } from './ExtraRuleSettings';
import { RuleInteractionSettings } from './InteractionShapeSettings';
export function UnifiedRuleExtensions({ config, path, geometry, fields, rule, onChange }: { config: ConfigPackageV3; path: ClassificationPath; geometry: GeometryKind; fields: string[]; rule: ZoomPriorityRule; onChange: (rule: ZoomPriorityRule) => void }) {
  return <details className="cm-subsection border-indigo-200 bg-indigo-50/40" data-rule-extensions><summary className="cursor-pointer text-sm font-medium" data-module-title="扩展规则">{webMessage('web.UnifiedRuleExtensions.ddf3c8b42e80')}<ModuleHelp title={webMessage('web.UnifiedRuleExtensions.ddf3c8b42e80')} /></summary>
    <RenderRuleExtensionsEditor embedded config={config} sourcePath={path} fields={fields} geometry={geometry} rule={rule} onChange={onChange} />
    <DisplayPrioritySettings rule={rule} onChange={onChange} fields={fields} geometry={geometry} />
    <ExtraRuleSettings rule={rule} onChange={onChange} config={config} geometry={geometry} />
    <RuleInteractionSettings rule={rule} onChange={onChange} baseline={config.engine!.interactionBaselines[geometry]} colorEditor={(visual,update)=><ColorBindingEditor config={config} sourcePath={path} fields={fields} label={webMessage('web.UnifiedRuleExtensions.4f82c64d5dd8')} value={visual.strokeColorBinding??{mode:'fixed',color:visual.strokeColor}} onChange={strokeColorBinding=>update({strokeColorBinding})}/>} />
  </details>;
}
