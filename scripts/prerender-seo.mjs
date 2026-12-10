import { build } from 'esbuild';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const requireBundle = createRequire(import.meta.url);

export async function prerenderSeo(root, outDir) {
  const temporaryDir = await mkdtemp(join(tmpdir(), 'fanxiaobao-seo-'));
  try {
    const bundle = join(temporaryDir, 'render-site.cjs');
    await build({
      absWorkingDir: root,
      entryPoints: ['src/seo/renderSite.tsx'],
      outfile: bundle,
      bundle: true,
      jsx: 'automatic',
      platform: 'node',
      format: 'cjs',
      define: { 'process.env.NODE_ENV': '"production"' },
    });
    const { renderSite } = requireBundle(bundle);
    await renderSite(outDir);
  } finally {
    await rm(temporaryDir, { recursive: true, force: true });
  }
}
