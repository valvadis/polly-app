// Składamy całą stronę przed zastąpieniem poprzedniego wyniku.
import { cp, mkdtemp, rename, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const compiler = createRequire(import.meta.url).resolve('typescript/bin/tsc');
const staging = await mkdtemp('.polly-build-');
const site = join(staging, 'site');
try {
  execFileSync(process.execPath, [compiler, '--outDir', join(site, 'js')], { stdio: 'inherit' });
  await cp('public', site, { recursive: true });
  await rm('dist', { recursive: true, force: true });
  await rename(site, 'dist');
} finally {
  await rm(staging, { recursive: true, force: true });
}
