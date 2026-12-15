# CI module guidance

Before changing CI or adding/moving tests, read [docs/40_maintenance/CI_GENERATION_GUIDE.md](docs/40_maintenance/CI_GENERATION_GUIDE.md).
Register commands, impact rules, isolation, budgets and artifacts in `.ci/modules.json`.
Do not append historical shell chains. Unknown changes require full coverage.
Keep normal production prebuild and server deployment boundaries intact.
See `docs/CHANGE_BASELINE_PROTOCOL.md` before implementation.

# Handbook and source release notes

For each source PR, update the affected handbook chapters and Update_Log index, or explain specifically why the change has no handbook impact. Plain configuration publication is exempt. The authoritative handbook is Web docs/configuration-maintenance/README.md (Pipeline links to it; do not create a second manual). Distinguish candidate validation from production deployment; preserve current controls and approved scope.
