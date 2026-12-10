import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { BRAND, BRAND_ASSETS } from '@/config/brand';
import { PublicFoodPage, StaticRecipeHome } from './PublicFoodPage';
import { pumpkinImage, pumpkinIngredients, pumpkinPuree } from './foodContent';
import { FOOD_PAGE_IDS, FOOD_PAGES, siteUrl } from './site';
import type { FoodPageId } from './site';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function recipeMarkup() {
  const url = siteUrl(FOOD_PAGES.pumpkin.path);
  const recipe = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: pumpkinPuree.name,
    image: [siteUrl(pumpkinImage)],
    description: FOOD_PAGES.pumpkin.description,
    author: { '@type': 'Organization', name: BRAND.name },
    mainEntityOfPage: url,
    recipeIngredient: pumpkinIngredients,
    recipeInstructions: pumpkinPuree.steps.map((text, index) => ({
      '@type': 'HowToStep', text, url: `${url}#step-${index + 1}`,
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(recipe).replace(/</g, '\\u003c')}</script>`;
}

function publicPageHtml(id: FoodPageId, stylesheets: string) {
  const page = FOOD_PAGES[id];
  const title = escapeHtml(`${page.title} | ${BRAND.name}`);
  const description = escapeHtml(page.description);
  const url = siteUrl(page.path);
  const image = siteUrl(id === 'pumpkin' ? pumpkinImage : BRAND_ASSETS.ogImage);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${url}" />
  <link rel="icon" href="${BRAND_ASSETS.favicon}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${image}" />
  ${stylesheets}
  ${id === 'pumpkin' ? recipeMarkup() : ''}
</head>
<body>${renderToStaticMarkup(<PublicFoodPage id={id} />)}</body>
</html>
`;
}

export async function renderSite(outDir: string) {
  const indexFile = join(outDir, 'index.html');
  const shell = await readFile(indexFile, 'utf8');
  const stylesheets = shell.match(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi)?.join('\n  ');
  if (!stylesheets || !shell.includes('<div id="root"></div>')) {
    throw new Error('Expected a Vite app shell with its stylesheet and root element');
  }
  await access(join(outDir, pumpkinImage.slice(1)));

  const canonical = `<link rel="canonical" href="${siteUrl('/')}" />`;
  const homeHtml = (sample = false) => shell
    .replace('</head>', `  ${canonical}\n</head>`)
    .replace('<div id="root"></div>', `<div id="root">${renderToStaticMarkup(<StaticRecipeHome sample={sample} />)}</div>`);

  const writePage = async (path: string, html: string) => {
    const directory = join(outDir, path.slice(1));
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'index.html'), html);
  };

  await Promise.all([
    writeFile(indexFile, homeHtml()),
    writePage('/recipe/', homeHtml(true)),
    writePage('/recipe/sample/', homeHtml(true)),
    ...FOOD_PAGE_IDS.map((id) => writePage(FOOD_PAGES[id].path, publicPageHtml(id, stylesheets))),
  ]);
}
