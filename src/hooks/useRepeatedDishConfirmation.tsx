import { useState } from 'react';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import type { DayPlan, MealType, Recipe } from '@/types';
import { getMealLabels } from '@/utils/babyProfile';
import { getOtherMealsWithRecipe } from '@/utils/recipeFamily';

export function useRepeatedDishConfirmation() {
  const [pending, setPending] = useState<{ message: string; resolve: (confirmed: boolean) => void } | null>(null);

  function confirmRepeatedDish(day: DayPlan, meal: MealType, recipe: Recipe, isUnderOneYear: boolean): Promise<boolean> {
    if (pending) return Promise.resolve(false);
    const otherMeals = getOtherMealsWithRecipe(day, meal, recipe);
    if (!otherMeals.length) return Promise.resolve(true);
    const labels = getMealLabels(isUnderOneYear);
    const message = `今天的${otherMeals.map(type => labels[type]).join('、')}已安排「${recipe.name}」。还要加入${labels[meal]}吗？`;
    return new Promise(resolve => setPending({ message, resolve }));
  }

  function finish(confirmed: boolean) {
    pending?.resolve(confirmed);
    setPending(null);
  }

  const repeatedDishPrompt = (
    <Modal isOpen={Boolean(pending)} title="今天已经安排过这道菜" onClose={() => finish(false)}>
      <p className="text-sm text-gray-700">{pending?.message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" autoFocus onClick={() => finish(false)}>取消</Button>
        <Button onClick={() => finish(true)}>继续添加</Button>
      </div>
    </Modal>
  );

  return { confirmRepeatedDish, repeatedDishPrompt };
}
