import {validateConfigPackage} from '../../configStudio/runtime';
import {EXTERNAL_COMPONENT_ROLES} from '../../configStudio/externalCapabilities';
import {diagnostic} from '../../core/foundation/diagnostics';
import type {ConfigPackageV3} from '../../core/foundation/types';

/** Untrusted local candidates never become formal worker/cache proofs. Only a known
 * dependency on a display template can be scoped out of an independent form.
 * Keep unknown, mixed and shared diagnostics blocking. */
export const riaConfigurationChecks = {
  externalWorkflows:Object.keys(EXTERNAL_COMPONENT_ROLES),
  check(config:ConfigPackageV3) {
    const report=validateConfigPackage(config);
    return report.issues.filter(item=>item.severity==='error').map(item=>{
      const issue=diagnostic(item.code,'/'+item.path,'review');
      const match=/^nodes\/([^/]+)\/geometry\//.exec(item.path);
      if(match && item.code==='render-template-reference' && !item.relatedPaths?.length)
        issue.objectId='display:'+match[1];
      return issue;
    });
  },
};
