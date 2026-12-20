import assert from 'node:assert/strict';
import { checkLocalReviewDelta, type LocalFeatureIdentity } from '../../src/components/Review/localDeltaPrecheck';
import { createReviewItemFromParsedRelayPackage } from '../../src/components/Review/reviewInboxReader';
import { createEmptyRelayPackageDraft } from '../../src/components/Mapping/core/relayPackageDraft';
const old = { worldId: 'zth', classCode: 'STB', featureId: 'station-1' };
const next = { ...old, classCode: 'RIL' };
const source = new Map([['zth', [old]]]);
const blockers = (upserts: LocalFeatureIdentity[], deletes: LocalFeatureIdentity[], snapshots = source) => checkLocalReviewDelta(upserts, deletes, snapshots).filter(item => item.severity === 'blocker');
assert.equal(blockers([next], [old]).length, 0, 'exact cross-Class replacement must be atomic');
assert.equal(blockers([old], [old]).length, 0, 'same-Class delete/recreate must also work');
assert(blockers([next], []).length, 'undeleted old Class must block');
assert(blockers([next], [next]).some(item => item.code === 'DELETE_TARGET_MISSING'), 'wrong old Class cannot authorize a replacement');
assert(blockers([next, next], [old]).some(item => item.code === 'UPSERT_DUPLICATE'));
assert(blockers([next], [old, old]).some(item => item.code === 'UPSERT_DUPLICATE'));
assert(blockers([next], [old], new Map([['zth', [old, old]]])).some(item => item.code === 'DELETE_TARGET_AMBIGUOUS'));
assert.equal(blockers([next, { ...next, worldId: 'other' }], [old]).length, 0, 'IDs in distinct worlds are independent');
assert(blockers([{ ...next, worldId: 'other' }], [{ ...old, worldId: 'other' }], new Map([['other', []]])).length);
assert(checkLocalReviewDelta([old], [], source).some(item => item.severity === 'warning'), 'ordinary overwrite remains a warning');
assert.equal(blockers([], [{ ...old, classCode: '' }, old]).length, 1, 'legacy and exact delete cannot remove a record twice');
const original = {...old, oid:'Z42', contentSha256:'a'.repeat(64)};
const moved = {...old, oid:original.oid, featureId:'station-renamed'};
const proof = {[original.oid]:original.contentSha256};
const oidSource = new Map([['zth',[original]]]);
assert.deepEqual(checkLocalReviewDelta([moved,next],[],oidSource,proof),[]);
assert.deepEqual(checkLocalReviewDelta([next,moved],[],oidSource,proof),[]);
assert(checkLocalReviewDelta([next,moved],[],oidSource,{[original.oid]:'b'.repeat(64)}).some(item=>item.severity==='blocker'));
assert(checkLocalReviewDelta([next,moved],[],oidSource).some(item=>item.severity==='blocker'));
const occupied = {...moved, oid:'Z43', classCode:'BUD', contentSha256:'c'.repeat(64)};
const occupiedSource = new Map([['zth',[original,occupied]]]);
assert(checkLocalReviewDelta([next,moved],[],occupiedSource,proof).some(item=>item.severity==='blocker'));
const chained = {...occupied,featureId:'chain-end'};
assert.deepEqual(checkLocalReviewDelta([next,moved,chained],[],occupiedSource,{...proof,[occupied.oid]:occupied.contentSha256}),[]);
const draft = {...createEmptyRelayPackageDraft(), oidOriginals:proof};
const reviewItem = createReviewItemFromParsedRelayPackage('reuse.zip', {
  draft, jsonItems:[], isRelayPackageLike:true, rootPrefix:'', parsedFileCount:1,
  parsedFeatureCount:0, parsedPictureCount:0, parsedDeleteCount:0,
  validation:{valid:true,errors:[],warnings:[]},
}, 'zth');
assert.deepEqual(reviewItem.oidOriginals,proof);
console.log('local review atomic delta: legacy replacement and verified OID rename/reuse scenarios passed');
