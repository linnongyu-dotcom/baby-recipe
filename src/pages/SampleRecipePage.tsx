import { useEffect, useRef, useState } from 'react';
import { BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Download, ListPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { RecipeDetail } from '@/components/recipe/RecipeDetail';
import { BRAND, BRAND_ASSETS, setPageTitle } from '@/config/brand';
import { track } from '@/services/analytics';
import { AGE_GROUP_LABELS, DAYS_OF_WEEK, DAY_LABELS } from '@/types';
import type { AgeGroup, DayOfWeek, MealType, Recipe, UserSettings } from '@/types';
import { getMealIcons, getMealLabels } from '@/utils/babyProfile';
import { generateWeeklyPlan, replaceDishInMeal } from '@/utils/recipeGenerator';

const DEFAULT_AGE: AgeGroup = '1-2y';
const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner'];
const AGES = Object.entries(AGE_GROUP_LABELS) as [AgeGroup, string][];

function sampleSettings(age: AgeGroup): UserSettings {
  return { babyAge: age, allergies: [], dislikes: [], likes: [] };
}

function createSampleMenu(age: AgeGroup) {
  return { age, plan: generateWeeklyPlan(sampleSettings(age), { seed: `sample-${age}` }) };
}

export function SampleRecipePage() {
  const [menu, setMenu] = useState(() => createSampleMenu(DEFAULT_AGE));
  const [today] = useState(() => DAYS_OF_WEEK[(new Date().getDay() + 6) % DAYS_OF_WEEK.length]);
  const [weeklyDay, setWeeklyDay] = useState<DayOfWeek>(today);
  const [view, setView] = useState<'today' | 'week'>('today');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [changeMessage, setChangeMessage] = useState('');
  const exposureTracked = useRef(false);
  const { age, plan } = menu;
  const day = view === 'today' ? today : weeklyDay;
  const isUnderOneYear = age === '6-8m' || age === '9-11m';
  const labels = getMealLabels(isUnderOneYear);
  const icons = getMealIcons(isUnderOneYear);

  useEffect(() => {
    setPageTitle('宝宝一周食谱示例');
    if (!exposureTracked.current) {
      exposureTracked.current = true;
      track('sample_menu_viewed', { age_group: DEFAULT_AGE });
    }
  }, []);

  function changeAge(nextAge: AgeGroup) {
    if (nextAge === age) return;
    setMenu(createSampleMenu(nextAge));
    setChangeMessage('');
    track('sample_age_changed', { age_group: nextAge });
  }

  function changeView(nextView: typeof view) {
    if (nextView === view) return;
    setView(nextView);
    setChangeMessage('');
    if (nextView === 'week') track('sample_week_viewed', { age_group: age });
  }

  function showRecipe(recipe: Recipe, mealType: MealType) {
    setSelectedRecipe(recipe);
    track('sample_recipe_viewed', { age_group: age, meal_type: mealType });
  }

  function replaceDish(mealType: MealType, dishIndex: number) {
    const dayPlan = plan[day];
    const currentMeal = dayPlan[mealType];
    const usedRecipes = DAYS_OF_WEEK.flatMap((planDay) => MEALS.flatMap((planMeal) => plan[planDay][planMeal].dishes));
    const unavailable = '这道菜暂时没有合适的替换，可以试试其他菜。';

    try {
      const nextMeal = replaceDishInMeal(sampleSettings(age), [], usedRecipes, mealType, currentMeal, dishIndex, dayPlan);
      if (nextMeal.dishes.length === currentMeal.dishes.length && nextMeal.dishes.every((dish, index) => dish.id === currentMeal.dishes[index].id)) {
        setChangeMessage(unavailable);
        return;
      }

      setMenu({ age, plan: { ...plan, [day]: { ...dayPlan, [mealType]: nextMeal } } });
      setChangeMessage(`已更新${DAY_LABELS[day]}的${labels[mealType]}。`);
      track('sample_dish_replaced', { age_group: age, meal_type: mealType });
    } catch {
      setChangeMessage(unavailable);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-100 via-purple-50 to-pink-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold text-gray-800">
            <img src={BRAND_ASSETS.logo} alt="" className="h-9 w-9 rounded-xl" />
            {BRAND.name}
          </div>
          <nav aria-label="食谱工具" className="flex flex-wrap items-center gap-2">
            <Link
              to="/my-recipes"
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-white px-3 py-2 text-sm font-medium text-purple-800 hover:bg-purple-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              我的食谱
            </Link>
            <Link
              to="/setup"
              state={{ entry: 'sample' }}
              onClick={() => track('sample_profile_cta_clicked', { age_group: age })}
              className="rounded-full bg-purple-700 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700"
            >
              开启专属食谱
            </Link>
          </nav>
        </header>

        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">宝宝今天吃什么？</h1>
        <p className="mt-2 text-sm text-gray-600 sm:text-base">选个年龄段，先试试示例食谱。每道菜都能看做法、试着换一道。</p>

        <section aria-labelledby="personal-plan-benefits" className="mt-4 rounded-xl border border-purple-100 bg-white/70 px-3.5 py-3 text-sm text-gray-700 sm:flex sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-2">
          <h2 id="personal-plan-benefits" className="font-semibold text-purple-900">创建宝宝档案后</h2>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 sm:mt-0">
            <li className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-purple-600" aria-hidden="true" />
              按月龄和偏好安排餐单
            </li>
            <li className="inline-flex items-center gap-1.5">
              <ListPlus className="h-4 w-4 text-purple-600" aria-hidden="true" />
              收藏、添加和删除菜品
            </li>
            <li className="inline-flex items-center gap-1.5">
              <ChartNoAxesColumnIncreasing className="h-4 w-4 text-purple-600" aria-hidden="true" />
              查看营养概览
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Download className="h-4 w-4 text-purple-600" aria-hidden="true" />
              下载 PDF 或分享给家人
            </li>
          </ul>
        </section>

        <div className="my-5 flex flex-wrap items-end justify-between gap-4">
          <label className="grid gap-1 text-sm font-medium text-gray-700">
            宝宝年龄段
            <select
              value={age}
              onChange={(event) => changeAge(event.currentTarget.value as AgeGroup)}
              className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-700"
            >
              {AGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <div className="flex gap-1 rounded-full bg-white p-1" role="group" aria-label="食谱范围">
            <ViewButton active={view === 'today'} onClick={() => changeView('today')}>今天</ViewButton>
            <ViewButton active={view === 'week'} onClick={() => changeView('week')}>一周食谱</ViewButton>
          </div>
        </div>

        {view === 'week' && (
          <div className="mb-4 flex flex-wrap gap-1" role="group" aria-label="选择星期">
            {DAYS_OF_WEEK.map((weekDay) => (
              <ViewButton key={weekDay} active={weekDay === weeklyDay} onClick={() => {
                setWeeklyDay(weekDay);
                setChangeMessage('');
              }}>
                {DAY_LABELS[weekDay]}
              </ViewButton>
            ))}
          </div>
        )}

        <h2 className="mb-3 text-lg font-semibold text-gray-800">{DAY_LABELS[day]}示例食谱</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {MEALS.filter((mealType) => plan[day][mealType].dishes.length > 0).map((mealType) => (
            <Card key={mealType} hoverable={false} className="min-w-0">
              <h3 className="mb-2 flex items-center gap-2 text-base font-semibold text-gray-800">
                <span aria-hidden="true">{icons[mealType]}</span>{labels[mealType]}
              </h3>
              <ul className="divide-y divide-gray-100">
                {plan[day][mealType].dishes.map((recipe, dishIndex) => (
                  <li key={dishIndex} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2">
                    <span className="mr-auto min-w-0 text-sm font-medium text-gray-800">{recipe.name}</span>
                    <div className="flex shrink-0 gap-2 text-sm">
                      <button type="button" className="rounded px-1 py-1 text-purple-700 hover:bg-purple-50" aria-label={`看${recipe.name}的做法`} onClick={() => showRecipe(recipe, mealType)}>
                        看做法
                      </button>
                      <button type="button" className="rounded px-1 py-1 text-purple-700 hover:bg-purple-50" aria-label={`换掉${recipe.name}`} onClick={() => replaceDish(mealType, dishIndex)}>
                        换一道
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <p role="status" className="mt-3 text-sm text-purple-800">{changeMessage}</p>
        <p className="mt-3 text-xs leading-relaxed text-gray-600">示例仅作家庭饮食参考，未按宝宝的过敏信息和饮食偏好筛选。</p>
      </div>

      <Modal isOpen={selectedRecipe !== null} onClose={() => setSelectedRecipe(null)} title={selectedRecipe?.name}>
        {selectedRecipe && <RecipeDetail recipe={selectedRecipe} showFavorite={false} />}
      </Modal>
    </main>
  );
}

function ViewButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-700 ${active ? 'bg-purple-100 text-purple-900' : 'text-gray-600 hover:bg-purple-50'}`}
    >
      {children}
    </button>
  );
}
