import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const port = Number(process.env.PW_PORT || 4173);
const baseURL = process.env.PW_BASE_URL || `http://127.0.0.1:${port}`;
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname)) throw new Error('Browser checks are restricted to a local server.');
const ready = async () => { try { return (await fetch(baseURL, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; } };
let server;
let runner;
const stop = () => { runner?.kill(); server?.kill(); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
try {
  if (!await ready()) {
    if (process.env.PW_BASE_URL) throw new Error(`Start the local server at ${baseURL} first.`);
    // Spawn Vite directly: npm's extra process layer can hang teardown on Windows.
    server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { windowsHide: true, stdio: 'inherit' });
    for (let attempt = 0; attempt < 100 && !await ready(); attempt++) await new Promise(done => setTimeout(done, 100));
    if (!await ready()) throw new Error('Preview did not start. Run npm run build before the browser checks.');
  }
  process.exitCode = await new Promise((done, reject) => {
    runner = spawn(process.execPath, [resolve('node_modules/@playwright/test/cli.js'), 'test', ...process.argv.slice(2)], { windowsHide: true, stdio: 'inherit', env: { ...process.env, PW_BASE_URL: baseURL } });
    runner.on('error', reject);
    runner.on('exit', code => done(code ?? 1));
  });
} finally { server?.kill(); }
