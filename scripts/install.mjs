import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Private design-system access is provided at installation only, never in a URL or VITE variable.
const token = process.env.TESSERACT_GITHUB_TOKEN;
if (process.env.VERCEL && !token) {
  console.error('Set TESSERACT_GITHUB_TOKEN to a read-only token with access to the private Tesseract repository.');
  process.exit(1);
}
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
let directory;
try {
  if (token) {
    directory = mkdtempSync(join(tmpdir(), 'zydoc-install-'));
    const secret = join(directory, 'credential');
    const askpass = join(directory, 'askpass.cjs');
    writeFileSync(secret, token, { mode: 0o600 });
    writeFileSync(askpass, '#!/usr/bin/env node\nconst fs=require("node:fs");process.stdout.write(/username/i.test(process.argv[2]||"")?"x-access-token":fs.readFileSync(process.env.ZYDOC_INSTALL_CREDENTIAL,"utf8"));\n', { mode: 0o700 });
    env.GIT_ASKPASS = askpass;
    env.ZYDOC_INSTALL_CREDENTIAL = secret;
    delete env.TESSERACT_GITHUB_TOKEN;
    env.GIT_CONFIG_COUNT = '1';
    env.GIT_CONFIG_KEY_0 = 'url.https://github.com/.insteadOf';
    env.GIT_CONFIG_VALUE_0 = 'ssh://git@github.com/';
  }
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['ci', '--no-audit', '--no-fund'], { env, stdio: 'inherit' });
  process.exitCode = result.status || (result.error ? 1 : 0);
} finally {
  if (directory) rmSync(directory, { recursive: true, force: true });
}
