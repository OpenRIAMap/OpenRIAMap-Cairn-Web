import {coreMessage} from '../../../i18n/web';
import type {ClassificationPath,ConfigPackageV3,WorkflowOutput} from '@/configStudio/types';
import {workflowClassificationGroup} from '@/configStudio/workflowClassificationGroup';
import {classificationPathKey} from '@/configStudio/runtime';
import {workflowCategoryOptions} from '@/configStudio/workflowCategoryOptions';

/** Authoring defines the scope; filling a workflow selects one concrete member. */
export function WorkflowClassificationSelect({config,output,value,onChange,allowedPaths}:{config:ConfigPackageV3;output:WorkflowOutput;value:string;onChange:(value:string)=>void;allowedPaths?:ClassificationPath[]}){
  const groupPaths=workflowClassificationGroup(config,output).paths;
  const paths=groupPaths.filter(path=>!allowedPaths||allowedPaths.some(allowed=>classificationPathKey(allowed)===classificationPathKey(path)));
  const options=workflowCategoryOptions(config,paths,groupPaths);
  let key='';try{if(value)key=classificationPathKey(JSON.parse(value));}catch{/* Invalid stored selections remain visible as an error. */}
  const valid=options.some(option=>option.key===key);
  return <div className="grid gap-1">
    <select aria-label={coreMessage('core.WorkflowClassificationSelect.852be96ba9a0')} className="w-full rounded border px-2 py-1 text-sm" value={valid?key:''} disabled={!options.length} onChange={event=>onChange(options.find(option=>option.key===event.target.value)?.value??'')}>
      <option value="">{options.length?coreMessage('core.WorkflowClassificationSelect.8d928c5bebad'):coreMessage('core.WorkflowClassificationSelect.76fc3ebcc4db')}</option>
      {options.map(option=><option key={option.key} value={option.key} title={option.pathLabel}>{option.label}</option>)}
    </select>
    {value&&!valid?<p role="alert" className="text-xs text-rose-700">{coreMessage('core.WorkflowClassificationSelect.24c56baaad23')}</p>:!options.length?<p role="alert" className="text-xs text-rose-700">{coreMessage('core.WorkflowClassificationSelect.42885f0a20ed')}</p>:null}
  </div>;
}
