import { spawnSync } from 'node:child_process';
const demo = process.argv.includes('--demo');
const env = { ...process.env, VITE_DEMO: demo ? '1' : '0', VITE_MOCK: '0' };
for (const [script, args] of [['node_modules/typescript/bin/tsc', ['-b']], ['node_modules/vite/bin/vite.js', ['build']]]) {
  const result = spawnSync(process.execPath, [script, ...args], { env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
