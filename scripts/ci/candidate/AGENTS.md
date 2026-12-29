# Local CairnMap technical receiver · V09

This target has no authority to maintain shared code. Only accept a reviewed
one-way Web candidate with an independently supplied lock SHA-256.
The authoritative Web .cairn/core-ownership.json must be at web-0003, matching
the exact digest and approved source in the lock. Missing or stale evidence
means read-only. Inspect the previous receipt and target commit before accepting.

Do not edit managed sources, append build hooks, or send changes back. Preserve
local differences and report them to Web. No remote, deployment, publication,
production adoption, licence grant or change of ownership. No direct commits.
The verifier, these instructions and the host probe are receiver infrastructure.
Check their recorded hashes before use. Run the independent verifier only with
a trusted lock digest and a matching TypeScript compiler in an isolated folder.
