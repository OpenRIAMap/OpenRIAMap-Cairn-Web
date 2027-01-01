import * as foundation from '../../packages/core/foundation';
import * as data from '../../packages/core/data';
import * as configuration from '../../packages/core/configuration';
import * as workflow from '../../packages/core/workflow';
import * as navigation from '../../packages/core/navigation';
import * as display from '../../packages/core/display';
import {exercise} from '../samples/moon/assemble.mjs';

const receipt=await exercise({foundation,data,configuration,workflow,navigation,display});
console.log('Moon '+JSON.stringify(receipt));
