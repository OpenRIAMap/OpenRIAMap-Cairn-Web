export * from './runtime';
export * from './modules';
export * from '../../../src/core/configuration/classification';
export {resolveGroup} from '../../../src/core/configuration/groups';
export {planMigration} from '../../../src/core/configuration/migration';
export {decodeConfiguration,readJson,type Base} from './material';
export {isPatch,type Patch,type Change,type Decisions,type Conflict} from './patches';
export type {Scope,Candidate,Report,Evidence,Capability} from './inspection';
export type {Signals,Preferences,Settings} from './settings';

// Public primitives used by the companion editor.
export {equal,record,owns,freeze,identifier,digest,keys} from './material';

// Portable operations and host-facing types used by the existing specialist views.
export {copy as copyPortableValue} from './material';
export {
  type ClassificationGroupRow, type ClassificationGroupResult, same as sameClassificationPath,
} from '../../../src/core/configuration/groups';
