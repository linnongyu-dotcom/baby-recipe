import { useEffect, useRef, useState } from 'react';
import { track } from '@/services/analytics';
import { DAYS_OF_WEEK, DAY_LABELS } from '@/types';
import type { AgeGroup, DayOfWeek, DayPlan, MealPlan, MealType, Recipe, UserSettings } from '@/types';
import { getMealLabels } from '@/utils/babyProfile';
import { isIndependentLunchMeatDish, isRecipeAgeCompatible } from '@/utils/mealValidator';
import { generateWeeklyPlan, regenerateMeal, replaceDishInMeal, swapMeals } from '@/utils/recipeGenerator';

const DEFAULT_AGE: AgeGroup = '1-2y';
const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner'];

function createSampleMenu(age: AgeGroup) {
  const settings: UserSettings = { babyAge: age, allergies: [], dislikes: [], likes: [] };
  const plan = age === '6-8m' ? null : generateWeeklyPlan(settings, { seed: `sample-${age}` });
  return { age, settings, plan, initialPlan: plan };
}

export function useSampleMenu(initialAge: AgeGroup = DEFAULT_AGE) {
  const [menu, setMenu] = useState(() => createSampleMenu(initialAge));
  const [changeMessage, setChangeMessage] = useState<{ day: DayOfWeek; text: string } | null>(null);
  const exposureTracked = useRef(false);
  const { age, settings, plan } = menu;
  const labels = getMealLabels(age === '6-8m' || age === '9-11m');

  useEffect(() => {
    if (!exposureTracked.current) {
      exposureTracked.current = true;
      track('sample_menu_viewed', { age_group: initialAge });
    }
  }, [initialAge]);

  function changeAge(nextAge: AgeGroup) {
    if (nextAge === age) return;
    setMenu(createSampleMenu(nextAge));
    setChangeMessage(null);
    track('sample_age_changed', { age_group: nextAge });
  }

  function updateDay(day: DayOfWeek, nextDay: DayPlan) {
    setMenu((current) => current.plan && current.age === age
      ? { ...current, plan: { ...current.plan, [day]: nextDay } }
      : current);
  }

  function updateMeal(day: DayOfWeek, mealType: MealType, nextMeal: MealPlan) {
    if (!plan) return;
    updateDay(day, { ...plan[day], [mealType]: nextMeal });
    setChangeMessage({ day, text: `已更新${DAY_LABELS[day]}的${labels[mealType]}。` });
  }

  function changeMeal(day: DayOfWeek, mealType: MealType, dishIndex?: number) {
    if (!plan) return;
    const dayPlan = plan[day];
    const currentMeal = dayPlan[mealType];
    // The generator can adjust adjacent meals while checking variety.
    const dayContext: DayPlan = {
      breakfast: { dishes: [...dayPlan.breakfast.dishes] },
      lunch: { dishes: [...dayPlan.lunch.dishes] },
      dinner: { dishes: [...dayPlan.dinner.dishes] },
    };
    const usedRecipes = DAYS_OF_WEEK.flatMap((planDay) =>
      MEALS.flatMap((planMeal) => plan[planDay][planMeal].dishes.filter(
        (_, index) => planDay !== day || planMeal !== mealType || index !== dishIndex,
      )),
    );
    const unavailable = '这餐暂时没有合适的替换，可以试试添加其他菜。';

    try {
      const otherLunchProteins = DAYS_OF_WEEK.filter((planDay) => planDay !== day)
        .flatMap((planDay) => plan[planDay].lunch.dishes.filter(isIndependentLunchMeatDish).slice(0, 1));
      const nextMeal = dishIndex === undefined
        ? regenerateMeal(settings, [], usedRecipes, mealType, dayContext, otherLunchProteins)
        : replaceDishInMeal(settings, [], usedRecipes, mealType, currentMeal, dishIndex, dayContext);

      if (nextMeal.dishes.length === currentMeal.dishes.length && nextMeal.dishes.every(
        (dish, index) => dish.id === currentMeal.dishes[index].id,
      )) {
        setChangeMessage({ day, text: unavailable });
        return;
      }

      updateMeal(day, mealType, nextMeal);
      if (dishIndex !== undefined) track('sample_dish_replaced', { age_group: age, meal_type: mealType });
    } catch {
      setChangeMessage({ day, text: unavailable });
    }
  }

  function addDish(day: DayOfWeek, mealType: MealType, recipe: Recipe) {
    if (!plan) return;
    const meal = plan[day][mealType];
    if (meal.dishes.some((dish) => dish.id === recipe.id)) {
      setChangeMessage({ day, text: '这道菜已经在本餐里了。' });
      return;
    }
    if (!isRecipeAgeCompatible(recipe, age).compatible) {
      setChangeMessage({ day, text: '这道菜不适合所选的年龄段，请试试其他菜。' });
      return;
    }
    updateMeal(day, mealType, { ...meal, dishes: [...meal.dishes, recipe] });
  }

  function removeDish(day: DayOfWeek, mealType: MealType, index: number) {
    if (!plan) return;
    const meal = plan[day][mealType];
    updateMeal(day, mealType, { ...meal, dishes: meal.dishes.filter((_, dishIndex) => dishIndex !== index) });
  }

  function swapLunchAndDinner(day: DayOfWeek) {
    if (!plan) return;
    const nextDay = swapMeals(plan[day], age);
    if (nextDay === plan[day]) {
      setChangeMessage({ day, text: '这天的午餐和晚餐暂时无法互换。' });
      return;
    }
    updateDay(day, nextDay);
    setChangeMessage({ day, text: `已互换${DAY_LABELS[day]}的午餐和晚餐。` });
  }

  return { ...menu, changeMessage, changeAge, changeMeal, addDish, removeDish, swapLunchAndDinner };
}
