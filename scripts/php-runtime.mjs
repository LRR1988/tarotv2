import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const phpBinary = process.env.PHP_BINARY || (existsSync('.private/tools/php/php.exe') ? resolve('.private/tools/php/php.exe') : 'php');
export const phpArgs = existsSync('.private/tools/php/ext/php_curl.dll') ? [
  '-d', `extension_dir=${resolve('.private/tools/php/ext')}`,
  '-d', 'extension=curl', '-d', 'extension=openssl',
  '-d', `curl.cainfo=${resolve('.private/tools/cacert.pem')}`,
] : [];
