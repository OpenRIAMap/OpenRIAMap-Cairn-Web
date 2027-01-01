# Historical assembly fixture

`assembly.json.gz` is a pinned, read-only local test input. It holds the LF source union and build metadata at Web `597f9529beaaabb8c97f688c2935f79d31817ec9`. For each graph use only its own entry. The five earlier c27 inputs are read from `c27-inputs.json`. Installed dependencies are represented by digest only and must match the lock. The archive is never a runtime fallback, writable Core tree, production override or source of changes. Do not use it to build a new producer.

`node scripts/ria/assemble-validation.mjs --check` reproduces the original c27, local c28 and integrated c28 bytes. The registered RIA validation test also compares the original Browse compiler and the current local candidate separately. Changes to current inputs require a new identity review. Do not edit historical pins.
