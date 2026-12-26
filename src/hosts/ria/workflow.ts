import type {ConfigPackageV3} from '../../core/foundation/types';
import type {Rules} from '../../core/workflow/runtime';
import {assembleWorkflow,validateV3WorkflowInputs,validateV3WorkflowRecords,normalizeV3WorldId} from '../../configStudio/workflowKernel';
import {drawingAllowsParts} from '../../configStudio/multipartPolicy';
import {resolveWorkflowFields} from '../../configStudio/fieldReuse';
import {migrateWorkflowDrawings} from '../../configStudio/workflowDrawingMigration';
import {prepareNativeWorkflowCommit} from '../../configStudio/nativeWorkflowCommit';

// Portable RIA files use the project calendar, independent of the receiving device's TZ.
// The existing Web UI supplies its own creation date to evaluateBatch.
class RiaDate extends Date {
  private local(){return new Date(this.getTime()+8*3600_000);}
  override getFullYear(){return this.local().getUTCFullYear();}
  override getMonth(){return this.local().getUTCMonth();}
  override getDate(){return this.local().getUTCDate();}
}
export function riaWorkflowRules(config:ConfigPackageV3):Rules{
  return {
    resolve:flow=>resolveWorkflowFields(config,migrateWorkflowDrawings(flow)),
    fields:(flow,slots,steps)=>validateV3WorkflowInputs(flow,slots,steps,config),
    records:(flow,rows)=>validateV3WorkflowRecords(config,flow,rows),
    allowsParts:(flow,step,paths)=>drawingAllowsParts(config,flow,step,paths),
    assemble:assembleWorkflow,
    prepare:(flow,rows,slots,world)=>prepareNativeWorkflowCommit(config,flow,rows,world,slots).map(r=>r.record),
    reference:(flow,key,id,row)=>flow.steps.some(step=>step.controls?.some(c=>c.slot===key&&
      (c.kind==='featureSearch'||c.kind==='coarseSearch')))&&row.ID===id&&!!normalizeV3WorldId(row.World,config),
    date:value=>new RiaDate(value),
  };
}
