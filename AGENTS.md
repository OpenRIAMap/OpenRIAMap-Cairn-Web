# CI module guidance

Before changing CI or adding/moving tests, read [docs/40_maintenance/CI_GENERATION_GUIDE.md](docs/40_maintenance/CI_GENERATION_GUIDE.md).
Register commands, impact rules, isolation, budgets and artifacts in `.ci/modules.json`.
Do not append historical shell chains. Unknown changes require full coverage.
Keep normal production prebuild and server deployment boundaries intact.
See `docs/CHANGE_BASELINE_PROTOCOL.md` before implementation.
