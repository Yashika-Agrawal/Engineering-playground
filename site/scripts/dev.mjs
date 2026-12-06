import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO_ROOT } from './content-utils.mjs';
import { syncContent } from './sync-content.mjs';

syncContent();

let timer = null;
const scheduleSync = (filename) => {
  if (!filename) return;
  if (
    filename.startsWith('site' + path.sep) ||
    filename.startsWith('.git' + path.sep) ||
    filename.includes('node_modules')
  ) {
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      syncContent({ quiet: true });
      console.log(`[dev] Re-synced content after change: ${filename}`);
    } catch (err) {
      console.error('[dev] Content sync error:', err);
    }
  }, 150);
};

const watcher = fs.watch(REPO_ROOT, { recursive: true }, (_event, filename) => {
  scheduleSync(filename);
});

const astroBin = path.join(import.meta.dirname, '..', 'node_modules', '.bin', 'astro');
const astroProc = spawn(astroBin, ['dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  cwd: path.join(import.meta.dirname, '..'),
});

const cleanup = () => {
  watcher.close();
  astroProc.kill();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

astroProc.on('exit', (code) => {
  watcher.close();
  process.exit(code ?? 0);
});
