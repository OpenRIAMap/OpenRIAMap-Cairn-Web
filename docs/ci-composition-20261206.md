# CI composition implementation

## Baseline and scope

Web base: `6e4c7828d5bb68fa3dd5545e809b65d21e23870d`; Pipeline base: `924c57dd90b7e78d87ed416a4e0a08ad593309e8`. Both were fetched from origin/main on 2026-12-06. All business code, normal production build/prebuild, SCF, COS, CAM, configuration identities and manual RelayPackage workflows are retained. Blueprint overrides only verification orchestration, package aggregate aliases and developer guidance.

## Commands and authority

`.ci/modules.json` is authoritative; `.ci/modules.schema.json` describes its format and `node scripts/ci/ci.mjs validate` enforces inventory, identity, ordering and coverage constraints. `node --test scripts/ci/ci.test.mjs` covers selection and fail-closed aggregation. Historical aggregate npm commands are views of registered test IDs. Normal `npm run build` still runs its complete prebuild.

Use `workflow_dispatch` full for complete verification. Auto uses the complete PR merge-base diff. Unknown/new/deleted dependencies and shared inputs select full; modified documentation alone has an explicit lightweight result. The registry rollout field remains full until the initial complete isolated CI succeeds, then switches to auto. Daily main full is scheduled at 03:20 Shanghai. No production publisher or accept job uses cancellation.

Every selected execution writes a timed receipt tied to actual checkout SHA and plan/registry hashes. Final verify rejects missing, duplicate, failed, cancelled and wrong-context receipts. Downloadable job artifacts contain plans, results and local fixture diagnostics.

Web preserves all 163 original code-file paths and 36 Chromium scripts plus the two record validators and Firefox. Navigation runtime with and without --canonical-only remains two different identities. Embedded production checks are credited only after normal build succeeds; local aliases still execute those checks directly when the build owner is absent.

## Adding a test

Read the repository CI_GENERATION_GUIDE entry linked from AGENTS.md. Register the command, arguments, owner, behavior, input paths, environment, isolation, budget, shard and artifacts. Do not append a historical shell chain. Unclassified tracked test files fail registry validation; use a reasoned exclusion only for genuinely standalone tools.

## Rollback

Set rollout to full to disable selection without discarding parallel verification. If orchestration itself is broken, restore the previous verification workflow from the baseline. Never hide a failure by deleting a test or removing branch checks. No deployment ZIP or configuration package is required.
