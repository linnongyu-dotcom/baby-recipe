import { BRAND, BRAND_ASSETS } from '@/config/brand';
import { FoodGuideLinks } from './FoodGuideLinks';
import { feedingGuideline, getSampleFoodRows, pumpkinImage, pumpkinIngredients, pumpkinPuree, riceCereal } from './foodContent';
import { FOOD_PAGES } from './site';
import type { FoodPageId } from './site';

const tableCell = 'border-b border-purple-100 px-3 py-3 align-top sm:px-4';
const sectionHeading = 'text-lg font-semibold text-gray-900 sm:text-xl';

function BrandLink() {
  return (
    <a href="/" className="inline-flex items-center gap-2 font-semibold text-gray-900">
      <img src={BRAND_ASSETS.logo} alt="" width="36" height="36" className="rounded-xl" />
      {BRAND.name}
    </a>
  );
}

function SampleLink({ age, children }: { age?: '6-8m' | '9-11m'; children: string }) {
  return (
    <a href={age ? `/recipe/sample?age=${age}` : '/recipe/sample'} className="inline-flex rounded-full bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800">
      {children}
    </a>
  );
}

export function StaticRecipeHome({ sample = false }: { sample?: boolean }) {
  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-100 via-purple-50 to-pink-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7"><BrandLink /></header>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">宝宝今天吃什么？</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-700">按年龄查看宝宝辅食和一周食谱示例，了解食材和做法。建档后可按宝宝的月龄、过敏和偏好排餐。</p>
        <section className="my-6 rounded-2xl border border-purple-100 bg-white p-5 sm:p-6">
          <h2 className={sectionHeading}>辅食餐单示例</h2>
          <ul className="my-4 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-700">
            <li>满6个月刚开始添加辅食，可以先了解富含铁的泥糊状食物。</li>
            <li>9–11个月的食谱示例，可以按星期查看已尝试过的食材怎么搭配。</li>
          </ul>
          <FoodGuideLinks />
        </section>
        {!sample && <SampleLink>体验今日与一周食谱</SampleLink>}
      </div>
    </main>
  );
}

const ageRows = [
  ['满6个月', '细腻的泥糊状', '按产品说明调制的强化铁米糊、细腻肉泥'],
  ['7–8个月', '从泥糊逐步尝试软碎质地', '软烂粥、肉泥、蒸熟后压泥的蔬菜'],
  ['9–11个月', '能轻松压碎的软碎食物', '软面、煮软压碎的蔬菜、煮熟后剁细的肉'],
];

function FoodChart() {
  return (
    <section>
      <h2 className={sectionHeading}>按月龄看食物质地和例子</h2>
      <table className="mt-4 w-full text-left text-sm text-gray-700">
        <thead className="bg-purple-50 text-purple-950">
          <tr>{['阶段', '质地', '食物举例'].map((label) => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr>
        </thead>
        <tbody>
          {ageRows.map(([age, texture, foods]) => (
            <tr key={age}>
              <th scope="row" className={tableCell}>{age}</th>
              <td className={tableCell}>{texture}</td>
              <td className={tableCell}>{foods}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm leading-7 text-gray-700">按宝宝实际咀嚼和吞咽能力调整质地。添加一种新食物时，可以记录食材、日期和反应，适应后再安排进餐单。</p>
    </section>
  );
}

function FirstFoods() {
  return (
    <div className="space-y-6 text-sm leading-7 text-gray-700">
      <section>
        <h2 className={sectionHeading}>刚开始吃什么</h2>
        <p className="mt-2">满6个月开始添加辅食时，可先从富含铁的泥糊状食物入手，例如强化铁的婴儿米粉或煮熟打细的肉泥。同时继续原有的奶类喂养。</p>
        <p className="mt-2">新食物一次尝试一种，从少量开始，留意反应。制作婴儿辅食时保留食材原味。</p>
      </section>
      <section>
        <h2 className={sectionHeading}>做法一 · {riceCereal.name}</h2>
        <p className="mt-2">选用强化铁的婴儿米粉，按包装说明调制。边加水边搅拌至细腻顺滑，确认温度合适后再喂。</p>
      </section>
      <section>
        <h2 className={sectionHeading}>做法二 · {pumpkinPuree.name}</h2>
        <p className="mt-2">把去皮去籽的南瓜切块蒸软，压成细腻的泥。已经尝试过的蔬菜可以用来丰富辅食搭配。</p>
        <a href={FOOD_PAGES.pumpkin.path} className="mt-2 inline-block font-medium text-purple-800 underline underline-offset-4">查看南瓜泥食材和做法</a>
      </section>
    </div>
  );
}

function FoodWeek() {
  return (
    <section>
      <h2 className={sectionHeading}>从周一到周日的辅食搭配</h2>
      <p className="mt-2 text-sm leading-7 text-gray-700">这张表列出每天两餐的搭配灵感。可以把还没尝试过或不适合宝宝的食材换成已经适应的食物。</p>
      <table className="mt-4 w-full text-left text-sm text-gray-700">
        <thead className="bg-purple-50 text-purple-950">
          <tr>{['星期', '第一餐辅食', '第二餐辅食'].map((label) => <th key={label} scope="col" className={tableCell}>{label}</th>)}</tr>
        </thead>
        <tbody>
          {getSampleFoodRows().map(({ day, first, second }) => (
            <tr key={day}>
              <th scope="row" className={`${tableCell} whitespace-nowrap`}>{day}</th>
              <td className={tableCell}>{first || '—'}</td>
              <td className={tableCell}>{second || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-sm leading-7 text-gray-700">打开可调整的版本后，可以按宝宝的情况换菜，或下载一份餐单。</p>
    </section>
  );
}

function PumpkinRecipe() {
  return (
    <article className="space-y-6">
      <figure>
        <img src={pumpkinImage} alt="一碗蒸熟后打成细泥的南瓜泥" width="1000" height="750" className="aspect-[4/3] w-full max-w-xl rounded-xl object-cover" />
        <figcaption className="mt-2 text-xs text-gray-500">成品示意图（AI 生成）</figcaption>
      </figure>
      <section>
        <h2 className={sectionHeading}>食材</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-7 text-gray-700">
          {pumpkinIngredients.map((ingredient) => <li key={ingredient}>{ingredient}</li>)}
        </ul>
      </section>
      <section>
        <h2 className={sectionHeading}>做法</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-7 text-gray-700">
          {pumpkinPuree.steps.map((step, index) => <li key={step} id={`step-${index + 1}`}>{step}</li>)}
        </ol>
      </section>
    </article>
  );
}

const bodies = { chart: FoodChart, firstFoods: FirstFoods, week: FoodWeek, pumpkin: PumpkinRecipe };

export function PublicFoodPage({ id }: { id: FoodPageId }) {
  const page = FOOD_PAGES[id];
  const Content = bodies[id];
  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-100 via-purple-50 to-pink-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7"><BrandLink /></header>
        <h1 className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{page.title}</h1>
        <p className="mt-3 text-sm leading-7 text-gray-700 sm:text-base">{page.description}</p>
        <div className="my-6 rounded-2xl border border-purple-100 bg-white p-4 sm:p-6"><Content /></div>
        <SampleLink age={id === 'week' ? '9-11m' : '6-8m'}>
          {id === 'week' ? '体验可调整的辅食食谱' : '查看6–8个月辅食添加计划'}
        </SampleLink>
        <footer className="mt-8 space-y-4 border-t border-purple-200 pt-5">
          <FoodGuideLinks exclude={id} />
          <p className="text-xs leading-6 text-gray-600">辅食资料参考 <a href={feedingGuideline.url} className="underline underline-offset-2">{feedingGuideline.title}</a></p>
        </footer>
      </div>
    </main>
  );
}
