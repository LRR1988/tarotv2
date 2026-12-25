import 'dotenv/config';
import { spawn } from 'node:child_process';
import { phpArgs, phpBinary } from './php-runtime.mjs';

// Local only. Production reads the configuration stored outside public_html.
const child = spawn(phpBinary, [...phpArgs, '-S', '127.0.0.1:8788', '-t', 'public'], { stdio: 'inherit', env: process.env, windowsHide: true });
child.on('error', () => { console.error('PHP 8.1+ with cURL is required. Set PHP_BINARY if it is not on PATH.'); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
process.on('SIGINT', () => child.kill());
