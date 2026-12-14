import { execFileSync, spawn } from 'node:child_process';
import path from 'node:path';

const rootDir = process.cwd();
const binExt = process.platform === 'win32' ? '.cmd' : '';
const tscBin = path.join(rootDir, 'node_modules', '.bin', `tsc${binExt}`);
const tailwindBin = path.join(rootDir, 'node_modules', '.bin', `tailwindcss${binExt}`);
const fixEsmScript = path.join(rootDir, 'scripts', 'fix-esm-extensions.mjs');

function runFixEsm() {
  try {
    execFileSync(process.execPath, [fixEsmScript], { stdio: 'inherit' });
  } catch (err) {
    console.error('[dev] fix-esm-extensions failed:', err);
  }
}

const tscProc = spawn(tscBin, ['--watch', '--preserveWatchOutput'], {
  cwd: rootDir,
  stdio: ['ignore', 'pipe', 'inherit'],
});

let buffer = '';
tscProc.stdout.on('data', (chunk) => {
  const text = chunk.toString();
  process.stdout.write(text);
  buffer += text;
  if (buffer.includes('Watching for file changes.')) {
    buffer = '';
    runFixEsm();
  } else if (buffer.length > 4096) {
    buffer = buffer.slice(-1024);
  }
});

const cssProc = spawn(
  tailwindBin,
  ['-i', './src/index.css', '-o', './dist/style.css', '--watch'],
  {
    cwd: rootDir,
    stdio: 'inherit',
  }
);

function shutdown(signal) {
  tscProc.kill(signal);
  cssProc.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

tscProc.on('exit', (code) => {
  if (code && code !== 0) {
    cssProc.kill('SIGTERM');
    process.exit(code);
  }
});

cssProc.on('exit', (code) => {
  if (code && code !== 0) {
    tscProc.kill('SIGTERM');
    process.exit(code);
  }
});
