import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths";
import { resolve } from 'node:path';
import { prerenderSeo } from './scripts/prerender-seo.mjs';
import { crawlerFiles } from './src/seo/site';

function publicSeo(): Plugin {
  let root: string;
  let outDir: string;
  return {
    name: 'public-seo',
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const filename = req.url?.split('?')[0].slice(1);
        const file = filename === 'robots.txt' || filename === 'sitemap.xml' ? crawlerFiles[filename] : undefined;
        if (!file) return next();
        res.setHeader('Content-Type', file.contentType);
        res.end(file.body);
      });
    },
    generateBundle() {
      for (const [fileName, { body }] of Object.entries(crawlerFiles)) {
        this.emitFile({ type: 'asset', fileName, source: body });
      }
    },
    async writeBundle() {
      await prerenderSeo(root, outDir);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  build: {
    sourcemap: 'hidden',
  },
  plugins: [
    react({
      babel: {
        plugins: [
          'react-dev-locator',
        ],
      },
    }),
    tsconfigPaths(),
    publicSeo(),
  ],
})
