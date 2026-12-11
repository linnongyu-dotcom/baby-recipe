import type { BabyProfile, FoodRecord, Recipe, UserSettings } from '../types';
import { lookupFoodCategory, normalizeFoodName } from './foodDictionary';

export interface RecipeSettings extends UserSettings {
  acceptedFoods?: string[];
  unsuitableFoods?: string[];
}

type FoodRecordState = { currentBabyId: string | null; foodRecords: FoodRecord[] };

export function assignLegacyFoodRecords(records: FoodRecord[], babies: BabyProfile[]): FoodRecord[] {
  if (!babies.length) return records;
  // Only a single profile makes the owner of older records unambiguous.
  const babyId = babies.length === 1 ? babies[0].id : null;
  return records.map(record => record.babyId === undefined ? { ...record, babyId } : record);
}

export function getCurrentBabyFoodRecords({ currentBabyId, foodRecords }: FoodRecordState): FoodRecord[] {
  return currentBabyId ? foodRecords.filter(record => record.babyId === currentBabyId) : [];
}

export function getFoodRecordPreferences(records: FoodRecord[]): Pick<RecipeSettings, 'acceptedFoods' | 'unsuitableFoods'> {
  const namesWithStatus = (status: FoodRecord['status']) =>
    [...new Set(records.filter(record => record.status === status).map(record => record.name.trim()).filter(Boolean))];
  return {
    acceptedFoods: namesWithStatus('accepted'),
    unsuitableFoods: namesWithStatus('unsuitable'),
  };
}

export function getRecipeSettings(state: FoodRecordState & { settings: UserSettings }): RecipeSettings {
  return { ...state.settings, ...getFoodRecordPreferences(getCurrentBabyFoodRecords(state)) };
}

export function matchesRecordedFood(ingredient: string, recordedFood: string): boolean {
  const recorded = normalizeFoodName(recordedFood);
  const food = recorded === '小米粥' || recorded === '大米粥' ? recorded.slice(0, -1) : recorded;
  const name = normalizeFoodName(ingredient);
  if (!food) return false;
  if (food.length > 1) return name.includes(food);
  // Short names like 梨 should match 梨泥, without matching 凤梨.
  return name === food || (name.startsWith(food) && /^[泥蓉片条丁块汁茸末]$/.test(name.slice(food.length)));
}

export function matchesRestrictedFood(ingredient: string, recordedFood: string): boolean {
  if (matchesRecordedFood(ingredient, recordedFood)) return true;
  const recorded = recordedFood.trim();
  if (recorded !== '鱼肉' && recorded !== '鱼') return false;

  // The tracker offers 鱼肉 as a generic entry. Only expand it using known ingredients.
  const name = normalizeFoodName(ingredient.split(/[（(]/, 1)[0]).replace(/鱼[肉片泥]$/, '鱼');
  return name.includes('鱼') && lookupFoodCategory(name) === 'fishSeafood';
}

export function getUnsuitableFoodsInRecipe(recipe: Recipe, unsuitableFoods: readonly string[]): string[] {
  const ingredients = [...recipe.mainIngredients, ...recipe.ingredients.map(ingredient => ingredient.name)];
  return unsuitableFoods.filter(food => ingredients.some(ingredient => matchesRestrictedFood(ingredient, food)));
}

export function countAcceptedFoods(recipe: Recipe, acceptedFoods: readonly string[]): number {
  return acceptedFoods.filter(food => recipe.mainIngredients.some(ingredient => matchesRecordedFood(ingredient, food))).length;
}
