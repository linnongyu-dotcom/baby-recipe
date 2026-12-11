import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Download, MoreHorizontal, Plus, Search, Upload, X } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { NavigateOptions } from 'react-router-dom';
import { AGE_GROUP_LABELS, DAYS_OF_WEEK, DAY_LABELS, AgeGroup, DayOfWeek, DishType, MealType, Recipe, UserRecipe, UserRecipeMealType, UserRecipeNutritionTag } from '@/types';
import { useStore } from '@/store/useStore';
import { parseUserRecipeText } from '@/utils/userRecipeParser';
import { calcAge, getMealLabels } from '@/utils/babyProfile';
import { parseSampleAge, useSampleMenu } from '@/hooks/useSampleMenu';
import { getCurrentBabyFoodRecords, getFoodRecordPreferences } from '@/utils/foodRecordPreferences';
import { useRepeatedDishConfirmation } from '@/hooks/useRepeatedDishConfirmation';

const mealLabels: Record<UserRecipeMealType,string> = { breakfast:'早餐', lunch:'午餐', dinner:'晚餐', snack:'加餐' };
const categoryLabels: Record<DishType,string> = { staple:'主食', meat:'荤菜', vegetable:'素菜', soup:'汤羹', egg:'蛋类', dessert:'点心/加餐' };
const ageOptions: AgeGroup[] = ['6-8m','9-11m','1-2y','2-3y','3-5y'];
const mealOptions: UserRecipeMealType[] = ['breakfast','lunch','dinner','snack'];
const nutritionOptions: UserRecipeNutritionTag[] = ['谷薯类','肉类','鱼虾','蛋类','豆制品','蔬菜','水果','奶制品'];
const id = () => `user_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
function recipeSnapshot(item: UserRecipe): Recipe {
  const tagMap: Partial<Record<UserRecipeNutritionTag,string>> = { 谷薯类:'主食来源', 肉类:'优质蛋白', 鱼虾:'优质蛋白', 蛋类:'优质蛋白', 豆制品:'谷豆搭配', 蔬菜:'蔬菜来源', 水果:'水果来源', 奶制品:'奶类来源' };
  return { id:`snapshot_${item.id}_${Date.now()}`, name:item.name, ingredients:item.ingredients.map(i=>({name:i.name,amount:i.amount||'适量'})), steps:[...item.steps], ageGroups:[...item.ageRanges], tags:item.nutritionTags.map(t=>tagMap[t]||t), category:item.category ? categoryLabels[item.category] : '我的食谱', dishType:item.category||'staple', nutrition:item.nutritionTags.join('、')||'营养信息待补充', mainIngredients:item.ingredients.map(i=>i.name), mealSuitable:item.mealTypes.filter((m):m is 'breakfast'|'lunch'|'dinner'=>m!=='snack') };
}
function Header({title, extra}:{title:string;extra?:React.ReactNode}) { const nav=useNavigate(); return <header className="sticky top-0 z-20 bg-purple-50/95 backdrop-blur border-b border-purple-100"><div className="max-w-3xl mx-auto h-16 px-4 flex items-center gap-3"><button aria-label="返回" onClick={()=>nav(-1)} className="p-2 rounded-full hover:bg-purple-100"><ArrowLeft/></button><h1 className="font-bold text-lg text-gray-800 flex-1 truncate">{title}</h1>{extra}</div></header> }
function Notice({children}:{children:React.ReactNode}) { return <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">{children}</div> }

function useRecipeNavigation() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sampleAge = parseSampleAge(params.get('sampleAge'));

  return (to: string | number, options?: NavigateOptions) => {
    if (typeof to === 'number') return navigate(to);
    if (!sampleAge || !to.startsWith('/my-recipes')) return navigate(to, options);

    const [pathname, query] = to.split('?');
    const search = new URLSearchParams(query);
    search.set('sampleAge', sampleAge);
    return navigate({ pathname, search: search.toString() }, options);
  };
}

interface ArrangePanelProps {
  recipe: UserRecipe;
  onClose: () => void;
}

function ArrangePanel(props: ArrangePanelProps) {
  const [params] = useSearchParams();
  const sampleAge = parseSampleAge(params.get('sampleAge'));
  const hasCurrentBaby = useStore((state) => state.babies.some((baby) => baby.id === state.currentBabyId));

  if (sampleAge || !hasCurrentBaby) return <SampleArrangePanel {...props} initialAge={sampleAge} />;
  return <BabyArrangePanel {...props} />;
}

function SampleArrangePanel({ recipe, onClose, initialAge }: ArrangePanelProps & { initialAge?: AgeGroup }) {
  const navigate = useNavigate();
  const { confirmRepeatedDish, repeatedDishPrompt } = useRepeatedDishConfirmation();
  const markUserRecipeUsed = useStore((state) => state.markUserRecipeUsed);
  const [age, setAge] = useState(initialAge);
  const sample = useSampleMenu(age, false);
  const [day, setDay] = useState(() => DAYS_OF_WEEK[(new Date().getDay() + 6) % 7]);
  const [chosenMeal, setChosenMeal] = useState<MealType>('breakfast');
  const [mode, setMode] = useState<'add' | 'replace'>('add');
  const [confirmed, setConfirmed] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const allowed = sample.availableMeals(day);
  const meal = allowed.includes(chosenMeal) ? chosenMeal : allowed[0];
  const labels = getMealLabels(sample.age === '9-11m');
  const ageMissing = recipe.ageRanges.length === 0;
  const ageMismatch = !ageMissing && !recipe.ageRanges.includes(sample.age);
  const isDraft = recipe.status === 'draft';

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!meal || isDraft || !sample.plan) return;
    if ((ageMissing || ageMismatch) && !confirmed) {
      setConfirmed(true);
      return;
    }
    const dish = recipeSnapshot(recipe);
    if (!(await confirmRepeatedDish(sample.plan[day], meal, dish, sample.age === '9-11m'))) return;
    if (!sample.arrangeDish(day, meal, dish, mode)) {
      setShowFeedback(true);
      return;
    }
    markUserRecipeUsed(recipe.id);
    onClose();
    navigate(`/recipe/sample?age=${sample.age}&day=${day}`);
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="sample-arrange-title">
      <form className="sheet" onSubmit={submit}>
        <button type="button" onClick={onClose} aria-label="关闭" className="float-right"><X /></button>
        <h2 id="sample-arrange-title" className="font-bold text-lg">安排到示例餐单</h2>
        <label htmlFor="sample-arrange-age">年龄段</label>
        <select id="sample-arrange-age" className="field" value={sample.age} onChange={(event) => {
          setAge(parseSampleAge(event.currentTarget.value));
          setConfirmed(false);
          setShowFeedback(false);
        }}>
          {ageOptions.map((option) => <option key={option} value={option}>{AGE_GROUP_LABELS[option]}</option>)}
        </select>
        {!meal && <Notice>6–8 个月使用辅食添加模板。选择 9 个月以上的示例餐单即可安排菜品。</Notice>}
        {isDraft && <Notice>请先补齐食材和做法，再安排这份食谱。</Notice>}
        {meal && !isDraft && (
          <>
            {(ageMissing || ageMismatch) && (
              <Notice>
                {ageMissing ? '这份食谱还没填写适合年龄。' : '这份食谱标注的适合年龄与当前示例餐单不同。'}
                {confirmed && <b className="block mt-1">请核对后再次点击「加入示例餐单」确认。</b>}
              </Notice>
            )}
            <label htmlFor="sample-arrange-day">星期</label>
            <select id="sample-arrange-day" className="field" value={day} onChange={(event) => {
              setDay(event.currentTarget.value as DayOfWeek);
              setShowFeedback(false);
            }}>
              {DAYS_OF_WEEK.map((option) => <option key={option} value={option}>{DAY_LABELS[option]}</option>)}
            </select>
            <label htmlFor="sample-arrange-meal">餐次</label>
            <select id="sample-arrange-meal" className="field" value={meal} onChange={(event) => {
              setChosenMeal(event.currentTarget.value as MealType);
              setShowFeedback(false);
            }}>
              {allowed.map((option) => <option key={option} value={option}>{labels[option]}</option>)}
            </select>
            <label htmlFor="sample-arrange-mode">加入方式</label>
            <select id="sample-arrange-mode" className="field" value={mode} onChange={(event) => {
              setMode(event.currentTarget.value === 'replace' ? 'replace' : 'add');
              setShowFeedback(false);
            }}>
              <option value="add">添加到该餐</option>
              <option value="replace">替换整餐</option>
            </select>
            {showFeedback && sample.changeMessage && <div role="alert"><Notice>{sample.changeMessage.text}</Notice></div>}
            <button className="primary w-full mt-5">加入示例餐单</button>
          </>
        )}
      </form>
      {repeatedDishPrompt}
    </div>
  );
}

export function MyRecipesPage() {
 const nav=useRecipeNavigation(), store=useStore(); const [q,setQ]=useState(''); const [meal,setMeal]=useState<'all'|UserRecipeMealType>('all'); const [menu,setMenu]=useState(false); const file=useRef<HTMLInputElement>(null); const [message,setMessage]=useState('');
 const rows=useMemo(()=>store.userRecipes.filter(r=>(meal==='all'||r.mealTypes.includes(meal))&&(!q.trim()||`${r.name} ${r.ingredients.map(i=>i.name).join(' ')} ${r.notes||''}`.toLowerCase().includes(q.trim().toLowerCase()))).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),[store.userRecipes,q,meal]);
 const download=()=>{ const blob=new Blob([store.exportUserRecipes()],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`饭小宝-我的食谱-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href); setMenu(false); };
 const importFile=async(e:React.ChangeEvent<HTMLInputElement>)=>{try{const parsed=JSON.parse(await e.target.files![0].text());const result=store.importUserRecipes(parsed);setMessage(`导入完成：成功 ${result.success}，重复 ${result.duplicate}，失败 ${result.failed}`)}catch{setMessage('导入失败：文件格式不正确，原有食谱未受影响。')}finally{e.target.value=''}};
 return <div className="min-h-screen bg-purple-50 overflow-x-hidden"><Header title="我的食谱" extra={<><button onClick={()=>nav('/my-recipes/new')} className="whitespace-nowrap rounded-xl bg-purple-600 text-white px-3 py-2 text-sm font-medium"><Plus className="inline w-4 h-4"/> 添加食谱</button><button aria-label="更多" onClick={()=>setMenu(!menu)} className="p-2"><MoreHorizontal/></button></>}/><main className="max-w-3xl mx-auto p-4 space-y-4">
 {menu&&<div className="ml-auto w-52 bg-white rounded-xl shadow-lg border p-2"><button onClick={download} className="menu-btn"><Download/>导出我的食谱</button><button onClick={()=>file.current?.click()} className="menu-btn"><Upload/>导入食谱备份</button></div>}<input ref={file} hidden type="file" accept="application/json" onChange={importFile}/>{message&&<Notice>{message}</Notice>}
 <div className="relative"><Search className="absolute left-3 top-3 w-5 text-gray-400"/><input value={q} onChange={e=>setQ(e.target.value)} className="field pl-10" placeholder="搜索食谱名称、食材或备注"/></div><div className="flex gap-2 overflow-x-auto pb-1">{(['all',...mealOptions] as const).map(m=><button key={m} onClick={()=>setMeal(m)} className={`whitespace-nowrap px-4 py-2 rounded-full text-sm ${meal===m?'bg-purple-600 text-white':'bg-white text-gray-600 border'}`}>{m==='all'?'全部':mealLabels[m]}</button>)}</div>
 {!rows.length?<div className="bg-white rounded-2xl text-center p-10 shadow-sm"><BookOpen className="mx-auto w-12 h-12 text-purple-300 mb-3"/><p className="text-gray-600">还没保存食谱，可以把喜欢的宝宝食谱复制到这里统一保存和整理</p><button onClick={()=>nav('/my-recipes/new')} className="primary mt-5">粘贴一份食谱</button></div>:rows.map(r=><article key={r.id} className="bg-white rounded-2xl shadow-sm p-4"><button onClick={()=>nav(`/my-recipes/${r.id}`)} className="w-full text-left"><div className="flex justify-between gap-2"><h2 className="font-semibold text-gray-800 break-words">{r.name}</h2><span className="text-xs text-purple-600">{r.status==='draft'?'待完善':'完整'}</span></div><p className="text-xs text-gray-500 mt-1">{r.ageRanges.map(a=>AGE_GROUP_LABELS[a].split('（')[0]).join('、')||'年龄待补充'} · {r.mealTypes.map(m=>mealLabels[m]).join('、')||'餐次待补充'} · {r.category?categoryLabels[r.category]:'未分类'}</p><div className="flex flex-wrap gap-1 mt-3">{r.nutritionTags.slice(0,3).map(t=><span className="tag" key={t}>{t}</span>)}{!r.nutritionTags.length&&<span className="text-xs text-gray-400">营养信息待补充</span>}</div><p className="text-xs text-gray-400 mt-3">{r.lastUsedAt?`最近使用 ${new Date(r.lastUsedAt).toLocaleDateString()} · ${r.usageCount}次`:'还未使用'}</p></button><div className="flex justify-end gap-2 mt-3"><button onClick={()=>nav(`/my-recipes/${r.id}?arrange=1`)} className="secondary">{r.ageRanges.length===1&&r.ageRanges[0]==='6-8m'?'暂不支持安排':'安排'}</button><button onClick={()=>nav(`/my-recipes/${r.id}/edit`)} className="secondary">编辑</button><button onClick={()=>{const n=store.duplicateUserRecipe(r.id);if(n)nav(`/my-recipes/${n}`)}} className="secondary">复制</button><button onClick={()=>{if(confirm('确定删除这份食谱吗？删除后无法在“我的食谱”中找到，但不会影响以前的餐单记录。'))store.deleteUserRecipe(r.id)}} className="secondary text-red-500">删除</button></div></article>)}</main></div>
}

export function NewUserRecipePage(){ const nav=useRecipeNavigation(); const [mode,setMode]=useState<'paste'|'manual'>('paste'); const [text,setText]=useState(''); const [warn,setWarn]=useState(''); const go=()=>{if(!text.trim()){setWarn('请先粘贴食谱文字。');return}sessionStorage.setItem('pending-user-recipe',JSON.stringify(parseUserRecipeText(text)));nav('/my-recipes/new/edit')}; return <div className="min-h-screen bg-purple-50"><Header title="添加食谱"/><main className="max-w-2xl mx-auto p-4"><div className="flex bg-purple-100 p-1 rounded-xl mb-4"><button onClick={()=>setMode('paste')} className={`tab ${mode==='paste'?'active':''}`}>粘贴食谱文字</button><button onClick={()=>{setMode('manual');sessionStorage.removeItem('pending-user-recipe');nav('/my-recipes/new/edit')}} className="tab">手动填写</button></div><div className="bg-white p-4 rounded-2xl shadow-sm"><label className="font-medium">粘贴整段食谱</label><textarea maxLength={30000} value={text} onChange={e=>setText(e.target.value)} rows={14} className="field mt-2 resize-y" placeholder="可粘贴食谱名称、食材、制作步骤和适合月龄等内容。"/><div className="flex justify-between text-xs text-gray-400 mt-1"><span>纯前端整理，内容不会上传</span><span>{text.length}/30000</span></div>{warn&&<Notice>{warn}</Notice>}<button disabled={!text.trim()} onClick={go} className="primary w-full mt-4 disabled:opacity-50">整理食谱</button></div></main></div> }
function blank():UserRecipe { const now=new Date().toISOString();return {id:id(),sourceType:'user',name:'',ingredients:[],steps:[],ageRanges:[],mealTypes:[],nutritionTags:[],status:'draft',createdAt:now,updatedAt:now,usageCount:0} }
export function UserRecipeFormPage(){const {id:routeId}=useParams();const nav=useRecipeNavigation(),store=useStore();const source=routeId?store.getUserRecipeById(routeId):undefined;const pending=!routeId?sessionStorage.getItem('pending-user-recipe'):null;const [form,setForm]=useState<UserRecipe>(()=>source?structuredClone(source):pending?{...blank(),...JSON.parse(pending)}:blank());const [ingredientText,setIngredientText]=useState(()=>form.ingredients.map(i=>`${i.name}${i.amount?`，${i.amount}`:''}`).join('\n'));const [stepText,setStepText]=useState(()=>form.steps.join('\n'));const [saving,setSaving]=useState(false);const initial=useRef(JSON.stringify(form));const incomplete=!form.name.trim()||!ingredientText.trim()||!stepText.trim();
 useEffect(()=>{const leave=(e:BeforeUnloadEvent)=>{if(JSON.stringify(form)!==initial.current){e.preventDefault();e.returnValue=''}};addEventListener('beforeunload',leave);return()=>removeEventListener('beforeunload',leave)},[form]);
 const toggle=<T,>(list:T[],value:T)=>list.includes(value)?list.filter(x=>x!==value):[...list,value];
 const save=(draft=false)=>{if(saving)return;if(!form.name.trim()){alert('请至少填写食谱名称后暂存。');return}if(!draft&&incomplete){alert('完整食谱需要名称、至少一个食材和一个制作步骤。你也可以选择暂存。');return}const ingredients=ingredientText.split('\n').map(v=>v.trim()).filter(Boolean).map(v=>{const [name,...amount]=v.split(/[，,]/);return{id:`ing_${Math.random().toString(36).slice(2)}`,name:name.trim(),amount:amount.join('，').trim()||undefined}});const steps=stepText.split('\n').map(v=>v.replace(/^\d+[.、]\s*/,'').trim()).filter(Boolean);const duplicate=store.userRecipes.find(r=>r.id!==form.id&&r.name.trim()===form.name.trim()&&r.originalText&&r.originalText===form.originalText);if(duplicate&&!confirm('可能已经保存过这份食谱。\n\n选择“取消”可返回查看已有食谱；选择“确定”仍然保存。'))return;setSaving(true);const next={...form,ingredients,steps,status:(draft||!ingredients.length||!steps.length?'draft':'complete') as UserRecipe['status'],updatedAt:new Date().toISOString()};try{if(routeId) store.updateUserRecipe(routeId,next); else store.addUserRecipe(next);sessionStorage.removeItem('pending-user-recipe');initial.current=JSON.stringify(next);nav(`/my-recipes/${next.id}`,{replace:true})}catch(e){alert(e instanceof DOMException&&e.name==='QuotaExceededError'?'保存失败：浏览器存储空间不足，请导出备份并清理空间后重试。':'保存失败，请稍后重试。');setSaving(false)}};
 const back=()=>{if(JSON.stringify(form)!==initial.current&&!confirm('还有未保存的修改，确定退出吗？'))return;nav(-1)};
 return <div className="min-h-screen bg-purple-50 pb-28"><header className="h-16 px-4 flex items-center max-w-3xl mx-auto"><button onClick={back} className="p-2"><ArrowLeft/></button><h1 className="font-bold text-lg ml-2">{routeId?'编辑食谱':'检查并保存'}</h1></header><main className="max-w-2xl mx-auto px-4 space-y-4">{pending&&JSON.parse(pending).incomplete&&<Notice>部分内容未能自动识别，请检查后保存。</Notice>}{pending&&JSON.parse(pending).multiple&&<Notice>这段内容可能包含多份食谱，建议一次保存一份。你仍可继续编辑。</Notice>}<section className="form-card"><label>食谱名称 *</label><input className="field" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/><label>食材 *（每行一个，可用逗号分隔用量）</label><textarea className="field" rows={5} value={ingredientText} onChange={e=>setIngredientText(e.target.value)}/><label>制作步骤 *（每行一步）</label><textarea className="field" rows={6} value={stepText} onChange={e=>setStepText(e.target.value)}/></section><section className="form-card"><label>适合年龄（可多选）</label><div className="choices">{ageOptions.map(a=><button key={a} onClick={()=>setForm({...form,ageRanges:toggle(form.ageRanges,a)})} className={form.ageRanges.includes(a)?'chosen':''}>{AGE_GROUP_LABELS[a].split('（')[0]}</button>)}</div><label>推荐餐次</label><div className="choices">{mealOptions.map(m=><button key={m} onClick={()=>setForm({...form,mealTypes:toggle(form.mealTypes,m)})} className={form.mealTypes.includes(m)?'chosen':''}>{mealLabels[m]}</button>)}</div><label>食谱分类</label><select className="field" value={form.category||''} onChange={e=>setForm({...form,category:(e.target.value||undefined) as DishType|undefined})}><option value="">请选择</option>{Object.entries(categoryLabels).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select><label>营养标签</label><div className="choices">{nutritionOptions.map(t=><button key={t} onClick={()=>setForm({...form,nutritionTags:toggle(form.nutritionTags,t)})} className={form.nutritionTags.includes(t)?'chosen':''}>{t}</button>)}</div></section><section className="form-card"><label>用户备注</label><textarea className="field" value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/><label>宝宝食用注意事项</label><textarea className="field" value={form.safetyNotes||''} onChange={e=>setForm({...form,safetyNotes:e.target.value})}/><label>来源平台</label><input className="field" value={form.sourcePlatform||''} onChange={e=>setForm({...form,sourcePlatform:e.target.value})}/><label>原文链接</label><input type="url" className="field" value={form.sourceUrl||''} onChange={e=>setForm({...form,sourceUrl:e.target.value})} placeholder="https://"/><label>原始文本（始终保留）</label><textarea className="field" rows={5} value={form.originalText||''} onChange={e=>setForm({...form,originalText:e.target.value})}/></section></main><div className="fixed bottom-0 inset-x-0 bg-white/95 border-t p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]"><div className="max-w-2xl mx-auto flex gap-3"><button disabled={saving} onClick={()=>save(true)} className="secondary flex-1">暂存</button><button disabled={saving||incomplete} onClick={()=>save(false)} className="primary flex-[2] disabled:opacity-50">{saving?'保存中…':'保存食谱'}</button></div></div></div>}
function BabyArrangePanel({recipe,onClose}:{recipe:UserRecipe;onClose:()=>void}){const store=useStore(),nav=useNavigate();const { confirmRepeatedDish, repeatedDishPrompt } = useRepeatedDishConfirmation();const baby=store.babies.find(b=>b.id===store.currentBabyId);const age=baby?calcAge(baby.birthDate):null;const month=age?.totalMonths;const [date,setDate]=useState(new Date().toISOString().slice(0,10));const allowed:('breakfast'|'lunch'|'dinner')[]=age?.ageGroup==='9-11m'?(month===9&&getFoodRecordPreferences(getCurrentBabyFoodRecords(store)).acceptedFoods.length<5?['breakfast']:['breakfast','lunch']):['breakfast','lunch','dinner'];const [meal,setMeal]=useState<'breakfast'|'lunch'|'dinner'>(allowed[0]);const [mode,setMode]=useState<'add'|'replace'>('add');const mismatch=age?.ageGroup&&recipe.ageRanges.length&&!recipe.ageRanges.includes(age.ageGroup);const missing=!recipe.ageRanges.length;const [confirmed,setConfirmed]=useState(false);if(!baby)return <div className="modal"><div className="sheet"><Notice>当前没有宝宝档案，请先创建宝宝后再安排。</Notice><button className="primary w-full mt-4" onClick={()=>nav('/setup')}>创建宝宝档案</button></div></div>;if(age?.ageGroup==='6-8m')return <div className="modal"><div className="sheet"><button onClick={onClose} className="float-right"><X/></button><h2 className="font-bold">暂不支持安排</h2><p className="my-5 text-gray-600">当前月龄以辅食添加建议为主，暂不支持安排到每日食谱。你可以先保存到“我的食谱”中查看。</p><div className="flex gap-2"><button className="secondary flex-1" onClick={onClose}>我知道了</button><button className="primary flex-1" onClick={()=>nav('/my-recipes')}>查看我的食谱</button></div></div></div>;
  const submit = async () => {
    if ((mismatch || missing) && !confirmed) {
      setConfirmed(true);
      return;
    }
    const weekday = new Date(date + 'T12:00:00').getDay();
    const day = DAYS_OF_WEEK[(weekday + 6) % 7];
    if (!day || !age?.ageGroup) return;
    if (!store.weeklyPlan) store.generatePlan();
    const plan = useStore.getState().weeklyPlan;
    const dish = recipeSnapshot(recipe);
    if (!plan || !(await confirmRepeatedDish(plan[day], meal, dish, age.isUnderOneYear))) return;

    if (mode === 'replace') store.setCustomMeal(day, meal, { dishes: [dish] });
    else store.addDish(day, meal, dish);
    store.markUserRecipeUsed(recipe.id);
    alert('已加入宝宝餐单');
    onClose();
    nav('/recipe?day=' + day);
  };
 return <div className="modal"><div className="sheet"><button onClick={onClose} className="float-right"><X/></button><h2 className="font-bold text-lg">安排到宝宝餐单</h2>{(mismatch||missing)&&<Notice>{missing?'这份食谱尚未填写适合年龄，请确认后再安排。':`这份食谱的年龄标签与当前宝宝（${age?.displayText}）不匹配，请确认是否仍要安排。`}{confirmed&&<b className="block mt-1">再次点击“加入宝宝餐单”确认。</b>}</Notice>}<label>宝宝</label><select className="field" value={baby.id} disabled>{store.babies.map(b=><option key={b.id}>{b.nickname||'宝宝'}（当前餐单）</option>)}</select>{store.babies.length>1&&<p className="text-xs text-gray-400">请先在首页切换宝宝，以保护每位宝宝当前的餐单。</p>}<label>日期</label><input className="field" type="date" value={date} onChange={e=>setDate(e.target.value)}/><label>餐次（遵循当前月龄规则）</label><div className="choices">{allowed.map(m=><button key={m} className={meal===m?'chosen':''} onClick={()=>setMeal(m)}>{mealLabels[m]}</button>)}</div><label>加入方式</label><div className="choices"><button className={mode==='add'?'chosen':''} onClick={()=>setMode('add')}>添加到该餐</button><button className={mode==='replace'?'chosen':''} onClick={()=>setMode('replace')}>替换已有菜品</button></div><button onClick={submit} className="primary w-full mt-5">加入宝宝餐单</button></div>{repeatedDishPrompt}</div>}
export function UserRecipeDetailPage(){const {id:routeId}=useParams();const nav=useRecipeNavigation(),store=useStore();const [params]=useSearchParams();const isSample=Boolean(parseSampleAge(params.get('sampleAge')))||!store.babies.some(baby=>baby.id===store.currentBabyId);const recipe=routeId?store.getUserRecipeById(routeId):undefined;const [arrange,setArrange]=useState(params.has('arrange'));const [raw,setRaw]=useState(false);if(!recipe)return <div className="min-h-screen bg-purple-50"><Header title="食谱不存在"/><main className="p-8 text-center text-gray-500">这份食谱可能已被删除。<button className="primary block mx-auto mt-4" onClick={()=>nav('/my-recipes')}>返回我的食谱</button></main></div>;const remove=()=>{if(confirm('确定删除这份食谱吗？删除后无法在“我的食谱”中找到，但不会影响以前的餐单记录。')){store.deleteUserRecipe(recipe.id);nav('/my-recipes',{replace:true})}};return <div className="min-h-screen bg-purple-50 pb-24"><Header title={recipe.name} extra={<button onClick={remove} className="text-red-500 text-sm">删除</button>}/><main className="max-w-2xl mx-auto p-4 space-y-4"><section className="form-card"><h1 className="text-2xl font-bold break-words">{recipe.name}</h1><p className="text-sm text-gray-500 mt-2">{recipe.ageRanges.map(a=>AGE_GROUP_LABELS[a]).join('、')||'年龄待补充'}</p><div className="flex flex-wrap gap-2 mt-3">{recipe.mealTypes.map(m=><span className="tag" key={m}>{mealLabels[m]}</span>)}{recipe.nutritionTags.map(t=><span className="tag" key={t}>{t}</span>)}</div>{!recipe.nutritionTags.length&&<p className="text-sm text-gray-400 mt-3">营养信息待补充</p>}</section><section className="form-card"><h2>食材清单</h2>{recipe.ingredients.map(i=><div key={i.id} className="py-2 border-b last:border-0 flex justify-between gap-4"><span className="break-words">{i.name}</span><span className="text-gray-500 shrink-0">{i.amount}</span></div>)}</section><section className="form-card"><h2>制作步骤</h2><ol className="space-y-3 mt-3">{recipe.steps.map((s,i)=><li key={i} className="flex gap-3"><b className="text-purple-600">{i+1}</b><span className="break-words min-w-0">{s}</span></li>)}</ol></section>{recipe.safetyNotes&&<section className="form-card"><h2>食用注意事项</h2><p className="whitespace-pre-wrap break-words">{recipe.safetyNotes}</p></section>}{recipe.notes&&<section className="form-card"><h2>用户备注</h2><p className="whitespace-pre-wrap break-words">{recipe.notes}</p></section>}<section className="form-card text-sm"><p>来源：{recipe.sourcePlatform||'未填写'} {recipe.sourceUrl&&<a className="text-purple-600 break-all" href={recipe.sourceUrl} target="_blank" rel="noreferrer">查看原文链接</a>}</p><p className="mt-2">使用：{recipe.usageCount?`${recipe.usageCount} 次，最近 ${new Date(recipe.lastUsedAt!).toLocaleDateString()}`:'还未使用'}</p>{recipe.originalText&&<><button className="text-purple-600 mt-3" onClick={()=>setRaw(!raw)}>{raw?'收起':'展开'}原始文本</button>{raw&&<pre className="mt-2 whitespace-pre-wrap break-words bg-gray-50 p-3 rounded-xl font-sans">{recipe.originalText}</pre>}</>}</section></main><div className="fixed bottom-0 inset-x-0 bg-white border-t p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]"><div className="max-w-2xl mx-auto flex gap-3"><button className="secondary flex-1" onClick={()=>nav(`/my-recipes/${recipe.id}/edit`)}>编辑</button><button className="primary flex-[2]" onClick={()=>setArrange(true)}>{isSample?'安排到示例餐单':recipe.ageRanges.length===1&&recipe.ageRanges[0]==='6-8m'?'暂不支持安排':'安排到宝宝餐单'}</button></div></div>{arrange&&<ArrangePanel recipe={recipe} onClose={()=>setArrange(false)}/>}</div>}
