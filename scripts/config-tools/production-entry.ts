// The historical candidate graph remains replayable, with its original identity.
export * from './server-validation-entry';
export const rulesVersion='cairnmap-c28-production-1';
import {validateConfigurationArchive as parse} from './server-validation-entry';
export async function validateConfigurationArchive(bytes:Uint8Array) {
  return {...await parse(bytes),rulesVersion};
}
