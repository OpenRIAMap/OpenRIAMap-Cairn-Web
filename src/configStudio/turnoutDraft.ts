import type {ConfigPackageV3,MountedFeatureRecord} from './types';
import {railwayModel} from '../core/project/railwayModel';
import {parseTurnout,defaultTurnoutLine} from '../core/project/railTurnouts';
import {withCanonicalMultipartGeometry} from '#cairn/data';
import type {MultipartGeometry} from '#cairn/foundation';
/** Shared by creation and editing. Default is chosen only by the unique
 * directed-ID intersection, never by distance, ordering or the first result. */
export function confirmTurnoutLocation(config:ConfigPackageV3,raw:MountedFeatureRecord,geometry:MultipartGeometry,records:MountedFeatureRecord[]){
  const model=railwayModel(config);if(!model)throw Error('当前配置未声明新版铁路模型。');
  if(geometry.type!=='Point'||geometry.parts.length!==1)throw Error('道岔只允许一个点。');
  const node=parseTurnout(withCanonicalMultipartGeometry(raw,geometry) as MountedFeatureRecord,config,model,records);
  const problems=node.diagnostics.filter(d=>d.path!==model.fields.turnouts.defaultLine);
  if(problems.length)throw Error(problems.map(d=>d.message).join('\n'));
  const exits=node.ports.filter(port=>port.available!==false&&port.leave).map(port=>port.lineId);
  if(!exits.length)throw Error('当前声明及位置没有有效出口，请返回修改。');
  return {exits,defaultLine:defaultTurnoutLine(node.ports)};
}
