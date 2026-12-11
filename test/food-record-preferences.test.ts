import assert from 'node:assert/strict';
import type { BabyProfile, FoodRecord, Recipe, UserSettings } from '../src/types';
import { getCategoryFoodsWithStatus } from '../src/utils/foodIntroductionEngine';
import {
  assignLegacyFoodRecords, getCurrentBabyFoodRecords, getFoodRecordPreferences, getUnsuitableFoodsInRecipe,
  matchesRecordedFood, matchesRestrictedFood,
} from '../src/utils/foodRecordPreferences';
import { generateSnacks } from '../src/utils/nutritionEngine';
import { findRecipesByIngredients, generateWeeklyPlan, regenerateMeal, replaceDishInMeal } from '../src/utils/recipeGenerator';

const babies: BabyProfile[] = [
  { id: 'first', birthDate: '2025-12-01' },
  { id: 'second', birthDate: '2026-02-01' },
];
const old: FoodRecord = { name: '苹果', status: 'unsuitable', category: 'fruit' };
assert.equal(assignLegacyFoodRecords([old], babies.slice(0, 1))[0].babyId, 'first');
const unassigned = assignLegacyFoodRecords([old], babies);
assert.equal(unassigned[0].babyId, null);
assert.equal(assignLegacyFoodRecords(unassigned, babies.slice(1))[0].babyId, null);

const records: FoodRecord[] = [
  { ...old, babyId: 'first' },
  { ...old, babyId: 'second', status: 'accepted' },
  { babyId: 'second', name: '南瓜', status: 'trying', category: 'vegetable' },
];
assert.deepEqual(getFoodRecordPreferences(getCurrentBabyFoodRecords({ foodRecords: records, currentBabyId: 'first' })), {
  acceptedFoods: [], unsuitableFoods: ['苹果'],
});
assert.deepEqual(getFoodRecordPreferences(getCurrentBabyFoodRecords({ foodRecords: records, currentBabyId: 'second' })), {
  acceptedFoods: ['苹果'], unsuitableFoods: [],
});
const customFood: FoodRecord = { name: '测试食材', status: 'unsuitable', category: 'fruit' };
assert.equal(getCategoryFoodsWithStatus('fruit', [customFood], 8).find(food => food.name === customFood.name)?.record, customFood);

const blocked = ['胡萝卜', '苹果'];
const settings: UserSettings = { babyAge: '9-11m', allergies: [], likes: [], dislikes: [] };
const allDishes = (week: ReturnType<typeof generateWeeklyPlan>) => Object.values(week)
  .flatMap(day => Object.values(day).flatMap(meal => meal.dishes));
const allowed = (dish: Recipe) => getUnsuitableFoodsInRecipe(dish, blocked).length === 0;
const baseline = generateWeeklyPlan(settings, { seed: 'records' });
const personalized = { ...settings, acceptedFoods: ['南瓜'], unsuitableFoods: blocked };
const planned = generateWeeklyPlan(personalized, { seed: 'records' });
assert.ok(allDishes(planned).length > 0);
assert.ok(allDishes(planned).every(allowed));
const used = allDishes(baseline);
assert.ok(regenerateMeal(personalized, [], used, 'breakfast', baseline.monday).dishes.every(allowed));
assert.ok(replaceDishInMeal(personalized, [], used, 'breakfast', baseline.monday.breakfast, 0, baseline.monday).dishes.every(allowed));
assert.ok(findRecipesByIngredients(personalized, [], ['米']).every(allowed));
assert.ok(generateSnacks('1-2y', 2, blocked).items.every(item => item.name !== '苹果'));

const firstDish = allDishes(baseline)[0];
const secondary = { ...firstDish, ingredients: [...firstDish.ingredients, { name: '苹果泥', amount: '1' }] };
assert.deepEqual(getUnsuitableFoodsInRecipe(secondary, ['苹果']), ['苹果']);
assert.ok(matchesRecordedFood('小米', '小米粥'));
assert.ok(matchesRestrictedFood('鳕鱼肉（去刺）', '鱼肉'));
assert.ok(matchesRestrictedFood('三文鱼', '鱼肉'));
assert.ok(!matchesRestrictedFood('虾仁', '鱼肉'));
assert.ok(!matchesRecordedFood('鳕鱼', '鱼肉'), '泛称的已接受记录不用于给具体鱼种加权');

const fishExcluded = generateWeeklyPlan({ ...settings, unsuitableFoods: ['鱼肉'] }, { seed: 'fish-exclusion' });
assert.ok(allDishes(fishExcluded).length > 0);
assert.ok(allDishes(fishExcluded).every(dish => !getUnsuitableFoodsInRecipe(dish, ['鱼肉']).length));

let preferredSelections = 0;
let baselineSelections = 0;
for (let seed = 0; seed < 48; seed++) {
  const countPumpkin = (week: ReturnType<typeof generateWeeklyPlan>) =>
    allDishes(week).filter(dish => dish.mainIngredients.some(name => name.includes('南瓜'))).length;
  preferredSelections += countPumpkin(generateWeeklyPlan({ ...settings, acceptedFoods: ['南瓜'] }, { seed }));
  baselineSelections += countPumpkin(generateWeeklyPlan(settings, { seed }));
}
assert.ok(preferredSelections > baselineSelections, '已接受食材应在多次生成中更常被选入餐单');
console.log('通过辅食记录归属、推荐排序和食材排除测试。');
