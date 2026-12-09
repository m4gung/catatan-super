import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

const home = homedir();
const cargoBin = join(home, '.cargo', 'bin');
const env = { ...process.env };
if (existsSync(cargoBin) && !(env.PATH ?? '').includes(cargoBin)) {
  env.PATH = `${cargoBin}${delimiter}${env.PATH ?? ''}`;
}

if (!env.ANDROID_HOME) {
  const macSdk = join(home, 'Library', 'Android', 'sdk');
  if (existsSync(macSdk)) env.ANDROID_HOME = macSdk;
}
if (!env.NDK_HOME && env.ANDROID_HOME) {
  const ndkRoot = join(env.ANDROID_HOME, 'ndk');
  if (existsSync(ndkRoot)) {
    const versions = readdirSync(ndkRoot).sort();
    if (versions.length > 0) {
      env.NDK_HOME = join(ndkRoot, versions[versions.length - 1]);
    }
  }
}

const tauriBin = resolve(
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'tauri.cmd' : 'tauri'
);

const args = process.argv.slice(2);
const child = spawn(tauriBin, args, {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
