export const SITE_ORIGIN = 'https://fanxiaobao.netlify.app';

export const FOOD_PAGES = {
  chart: {
    path: '/baby-food-chart/',
    label: '宝宝辅食表',
    title: '宝宝辅食表｜6–11个月辅食质地与食谱示例',
    description: '一张表看懂6–11个月宝宝辅食从泥糊到软碎的变化，按阶段找到食材示例和可调整的辅食餐单。',
  },
  firstFoods: {
    path: '/6-month-baby-food/',
    label: '6个月辅食',
    title: '6个月辅食｜刚开始添加时吃什么、怎么做',
    description: '满6个月准备添加辅食时，了解如何挑选富含铁的泥糊状食物，并查看米糊和南瓜泥的做法。',
  },
  week: {
    path: '/weekly-baby-food-menu/',
    label: '一周辅食食谱',
    title: '一周辅食食谱｜9–11个月宝宝的7天餐单示例',
    description: '按星期查看9–11个月宝宝的一周辅食餐单，根据已经吃过的食材搭配，也可以打开示例换菜。',
  },
  pumpkin: {
    path: '/recipes/pumpkin-puree/',
    label: '南瓜泥的做法',
    title: '宝宝南瓜泥怎么做｜食材与蒸制步骤',
    description: '查看宝宝辅食南瓜泥的食材、用量和做法。把南瓜蒸软打成细腻的泥，可用少量温水调节质地。',
  },
} as const;

export type FoodPageId = keyof typeof FOOD_PAGES;
export const FOOD_PAGE_IDS = Object.keys(FOOD_PAGES) as FoodPageId[];

export function siteUrl(path: string): string {
  return new URL(path, SITE_ORIGIN).href;
}

const sitemapUrls = ['/', ...FOOD_PAGE_IDS.map((id) => FOOD_PAGES[id].path)];

export const crawlerFiles = {
  'robots.txt': {
    contentType: 'text/plain; charset=utf-8',
    body: `User-agent: *\nAllow: /\nDisallow: /recipe?*share=\n\nSitemap: ${siteUrl('/sitemap.xml')}\n`,
  },
  'sitemap.xml': {
    contentType: 'application/xml; charset=utf-8',
    body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map((path) => `  <url><loc>${siteUrl(path)}</loc></url>`).join('\n')}\n</urlset>\n`,
  },
} as const;
