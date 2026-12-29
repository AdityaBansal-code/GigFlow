// Compatibility entry point for the old manual race script.
// Executes a seeded, isolated real-MongoDB test with DB-state assertions.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const testFile = fileURLToPath(new URL('./tests/api.test.js', import.meta.url));
const run = spawnSync(process.execPath, ['--test', '--test-name-pattern=fifty concurrent hire requests', testFile], { stdio:'inherit' });
process.exitCode = run.status ?? 1;
