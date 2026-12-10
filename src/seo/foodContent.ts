import { recipes } from '@/data/recipes';
import { DAYS_OF_WEEK, DAY_LABELS } from '@/types';
import { generateWeeklyPlan } from '@/utils/recipeGenerator';

function getRecipe(id: string) {
  const recipe = recipes.find((item) => item.id === id);
  if (!recipe) throw new Error(`Missing public recipe ${id}`);
  return recipe;
}

export const riceCereal = getRecipe('r001');
export const pumpkinPuree = getRecipe('r002');
export const pumpkinIngredients = [
  ...pumpkinPuree.ingredients.map(({ name, amount }) => `${name} ${amount}`),
  '少量温水（可选）',
];
export const pumpkinImage = '/images/pumpkin-puree.jpg';

export const feedingGuideline = {
  title: '国家卫生健康委《托育机构婴幼儿喂养与营养指南（试行）》',
  url: 'https://zc.gjzwfw.gov.cn/art/2022/11/29/art_14_60864.html',
};

export function getSampleFoodRows() {
  const week = generateWeeklyPlan({ babyAge: '9-11m', allergies: [], dislikes: [], likes: [] }, { seed: 'sample-9-11m' });
  return DAYS_OF_WEEK.map((day) => ({
    day: DAY_LABELS[day],
    first: week[day].breakfast.dishes.map((dish) => dish.name).join('、'),
    second: week[day].lunch.dishes.map((dish) => dish.name).join('、'),
  }));
}
