import { FOOD_PAGE_IDS, FOOD_PAGES } from './site';
import type { FoodPageId } from './site';

export function FoodGuideLinks({ exclude }: { exclude?: FoodPageId }) {
  return (
    <nav aria-label="宝宝辅食指南" className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
      {FOOD_PAGE_IDS.filter((id) => id !== exclude).map((id) => (
        <a key={id} href={FOOD_PAGES[id].path} className="font-medium text-purple-800 underline decoration-purple-300 underline-offset-4 hover:text-purple-950">
          {FOOD_PAGES[id].label}
        </a>
      ))}
    </nav>
  );
}
