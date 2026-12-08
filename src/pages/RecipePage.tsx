import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useMemo, useRef } from 'react';
import { Settings, Download, ChevronDown, Loader2, Share2, User, BookOpen, MoreHorizontal, Eye } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { FeedingDisclaimer } from '@/components/common/FeedingDisclaimer';
import { RecipeSafetyNotice } from '@/components/common/RecipeSafetyNotice';
import { RecipeCard } from '@/components/recipe/RecipeCard';
import { ComplementaryFeedingPlan } from '@/components/recipe/ComplementaryFeedingPlan';
import { FoodTracker } from '@/components/recipe/FoodTracker';
import { BabySelector } from '@/components/baby/BabySelector';
import { MilkKnowledge } from '@/components/baby/MilkKnowledge';
import { DAYS_OF_WEEK, DAY_LABELS, DayOfWeek, AGE_GROUP_LABELS, AgeGroup, FoodRecord } from '@/types';
import { calcAge, getMealLabels, getMealIcons } from '@/utils/babyProfile';
import { downloadRecipePDF } from '@/utils/pdfGenerator';
import { encodeShareData, decodeShareData } from '@/utils/shareUtils';
import { analyzeDayNutrition, analyzeWeekNutrition, generateSnacks, getMilkTip } from '@/utils/nutritionEngine';
import { BRAND, BRAND_ASSETS, setPageTitle } from '@/config/brand';
import { weeklyPlanNeedsLunchRepair } from '@/utils/recipeGenerator';
import { getSafetyNoticeKey, hasReadSafetyNotice, markSafetyNoticeRead } from '@/utils/safetyNotice';
import { SampleRecipePage } from './SampleRecipePage';

interface NutritionGuide {
  title: string;
  dailyNeeds: string[];
  tips: string[];
  avoid: string[];
}

function getNutritionGuide(age: AgeGroup, month?: number): NutritionGuide {
  // 6-8月龄根据具体月份返回不同内容
  if (age === '6-8m' && month) {
    const guidesByMonth: Record<number, NutritionGuide> = {
      6: {
        title: '6个月 辅食添加初期',
        dailyNeeds: [
          '奶量：700-800ml/天（母乳或配方奶为主）',
          '辅食：1餐，从1勺（约5ml）开始逐步加量',
          '首选强化铁米粉，用母乳或配方奶调成稀糊状',
          '每次只添加一种新食物，观察3-5天无过敏再换下一种',
        ],
        tips: [
          '食物形态：细腻泥糊状，流动性强，无任何颗粒',
          '不加盐、糖、蜂蜜、酱油等任何调味品',
          '第一口辅食选在上午，宝宝精神状态好时',
          '先喂辅食再喂奶，让宝宝逐渐适应',
        ],
        avoid: ['蜂蜜（肉毒杆菌风险）', '盐和糖', '整颗坚果', '鲜牛奶', '果汁', '蛋清'],
      },
      7: {
        title: '7个月 辅食添加初期',
        dailyNeeds: [
          '奶量：600-800ml/天',
          '辅食：1-2餐，每餐逐步增至2-3勺（约15-30ml）',
          '继续添加单一食材泥：菜泥、果泥、肉泥等',
          '每次添加新食物仍观察3-5天，建立食物清单',
        ],
        tips: [
          '食物形态：泥糊状，可稍微浓稠一些',
          '逐步丰富食材种类：绿叶菜、根茎类、水果、红肉',
          '优先补铁：红肉泥、肝泥每周2-3次',
          '蛋黄从1/4个开始尝试，观察是否过敏',
        ],
        avoid: ['蜂蜜', '盐和糖', '整颗坚果', '鲜牛奶', '果汁', '蛋清'],
      },
      8: {
        title: '8个月 辅食添加初期',
        dailyNeeds: [
          '奶量：600-800ml/天',
          '辅食：2餐，每餐约30-50ml',
          '可尝试混合食材（已排敏的2-3种搭配）',
          '每日谷物10-20g、蔬菜10-20g、肉/鱼/禽10-20g',
        ],
        tips: [
          '食物形态：稠粥、碎末状，可保留少量细小颗粒锻炼咀嚼',
          '逐步增加蛋黄量至1/2个到1个',
          '可尝试手指食物：蒸熟的胡萝卜条、西兰花等',
          '开始培养定时定点进餐习惯，坐餐椅',
        ],
        avoid: ['蜂蜜', '盐和糖', '整颗坚果', '鲜牛奶', '容易呛噎的大块食物'],
      },
    };
    return guidesByMonth[month] || guidesByMonth[6];
  }

  // 9-11月龄根据具体月份返回不同内容
  if (age === '9-11m' && month) {
    const guidesByMonth: Record<number, NutritionGuide> = {
      9: {
        title: '9个月 辅食进阶期',
        dailyNeeds: [
          '奶量：600ml/天',
          '辅食：1-2餐，每餐约50-80ml',
          '每日谷物30-50g、蔬菜30-40g、水果30-40g',
          '每日肉/鱼/禽20-30g、蛋黄1/2到1个',
        ],
        tips: [
          '食物形态：碎末状，保留2-3mm小颗粒锻炼咀嚼',
          '可添加少量植物油（2-3g/天）',
          '继续丰富食材种类，每周尝试1-2种新食物',
          '逐步增加辅食稠度，减少奶比例',
        ],
        avoid: ['蜂蜜', '整颗坚果', '盐和糖', '鲜牛奶', '容易呛噎的大块食物'],
      },
      10: {
        title: '10个月 咀嚼练习期',
        dailyNeeds: [
          '奶量：500-600ml/天',
          '辅食：2餐，每餐约80-120ml',
          '每日谷物40-60g、蔬菜40-50g、水果40-50g',
          '每日肉/鱼/禽25-40g、蛋黄1个',
        ],
        tips: [
          '食物形态：软颗粒状，增加食物组合练习不同质地',
          '植物油可增至3-5g/天',
          '鼓励宝宝自己用手抓食物，培养自主进食',
          '逐步建立早中晚三餐节奏，与家人共餐',
        ],
        avoid: ['蜂蜜', '整颗坚果', '盐和糖', '鲜牛奶', '果冻', '容易呛噎的食物'],
      },
      11: {
        title: '11个月 家庭饮食过渡期',
        dailyNeeds: [
          '奶量：500-600ml/天',
          '辅食：2-3餐，每餐约100-150ml',
          '每日谷物50-70g、蔬菜50-60g、水果50-60g',
          '每日肉/鱼/禽30-50g、蛋黄1个',
        ],
        tips: [
          '食物形态：软饭、碎菜、小肉丁，逐步接近家庭饮食',
          '植物油约5g/天，仍不加盐和糖',
          '增加手指食物和软饭小颗粒食物',
          '练习用勺子自己吃饭，培养自主进食能力',
        ],
        avoid: ['蜂蜜', '整颗坚果', '盐和糖', '鲜牛奶', '果冻', '容易呛噎的食物'],
      },
    };
    return guidesByMonth[month] || guidesByMonth[9];
  }

  const guides: Record<AgeGroup, NutritionGuide> = {
    '6-8m': {
      title: '6-8个月 辅食添加初期',
      dailyNeeds: [
        '奶量：600-800ml/天（母乳或配方奶为主）',
        '辅食：1-2餐，从1勺开始逐步加量',
        '铁强化米粉为首选，逐步添加单一食材泥',
        '每次只添加一种新食物，观察3-5天',
      ],
      tips: [
        '食物形态：细腻泥糊状，无颗粒',
        '不加盐、糖、蜂蜜、酱油',
        '优先补铁：高铁米粉、红肉泥、肝泥',
        '蛋黄从1/4个开始，逐步增至1个',
      ],
      avoid: ['蜂蜜（肉毒杆菌风险）', '整颗坚果', '盐和糖', '鲜牛奶', '果汁'],
    },
    '9-11m': {
      title: '9-11个月 咀嚼练习期',
      dailyNeeds: [
        '奶量：600ml/天',
        '辅食：2-3餐，逐步过渡到碎末状',
        '每日谷物40-70g、蔬菜40-50g、水果40-50g',
        '每日肉/鱼/禽25-50g、蛋黄1个',
      ],
      tips: [
        '食物形态：碎末、小颗粒，锻炼咀嚼',
        '可添加少量植物油（2-5g/天）',
        '鼓励宝宝自己用手抓食物',
        '逐步引入手指食物（蒸熟的蔬菜条）',
      ],
      avoid: ['蜂蜜', '整颗坚果', '盐和糖', '鲜牛奶', '容易呛噎的食物'],
    },
    '1-2y': {
      title: '1-2岁 自主进食期',
      dailyNeeds: [
        '奶量：400-500ml/天',
        '三餐两点，定时定量',
        '每日谷物50-100g、蔬菜50-100g、水果50-100g',
        '每日肉/鱼/禽50-75g、蛋1个',
      ],
      tips: [
        '食物形态：软饭、碎菜、小肉丁',
        '少盐少油（盐<1.5g/天，油10-15g/天）',
        '培养自主进食，不追喂',
        '奶类可选配方奶、纯牛奶、酸奶',
      ],
      avoid: ['整颗坚果', '果冻', '大块硬食物', '含糖饮料', '蜂蜜'],
    },
    '2-3y': {
      title: '2-3岁 规律饮食期',
      dailyNeeds: [
        '奶量：350-500ml/天',
        '三餐两点，与家人共餐',
        '每日谷物75-125g、蔬菜100-150g、水果100-150g',
        '每日肉/鱼/禽50-75g、蛋1个',
      ],
      tips: [
        '食物形态：接近成人，但仍需切小',
        '清淡少盐（盐<2g/天）',
        '鼓励多样化饮食，不挑食',
        '培养餐桌礼仪，定时定点就餐',
      ],
      avoid: ['整颗坚果（可磨粉）', '果冻', '含糖饮料', '过多零食'],
    },
    '3-5y': {
      title: '3-5岁 多样化饮食期',
      dailyNeeds: [
        '奶量：300-400ml/天',
        '三餐一点，食物多样化',
        '每日谷物100-150g、蔬菜150-200g、水果150-200g',
        '每日肉/鱼/禽50-75g、蛋1个',
      ],
      tips: [
        '食物形态：正常饮食，注意切块大小',
        '盐<3g/天，油20-25g/天',
        '每天食物种类达12种以上',
        '鼓励参与食物制作，增加兴趣',
      ],
      avoid: ['整颗坚果（需监督）', '果冻', '含糖饮料', '暴饮暴食'],
    },
  };
  return guides[age];
}

// 9个月新食材尝试建议
const FOOD_SUGGESTIONS_9M = [
  { name: '豆腐', icon: '🫘', category: '蛋白质', reason: '优质植物蛋白，易消化' },
  { name: '三文鱼', icon: '🐟', category: '鱼类', reason: '富含DHA，助力大脑发育' },
  { name: '牛油果', icon: '🥑', category: '水果', reason: '健康脂肪，口感细腻' },
  { name: '燕麦', icon: '🌾', category: '谷物', reason: '膳食纤维丰富' },
  { name: '西兰花', icon: '🥦', category: '蔬菜', reason: '维生素C含量高' },
  { name: '鸡肝', icon: '🐔', category: '内脏', reason: '补铁佳品，每周1-2次' },
  { name: '山药', icon: '🥔', category: '根茎', reason: '健脾养胃，易消化' },
  { name: '蓝莓', icon: '🫐', category: '水果', reason: '抗氧化，花青素丰富' },
];

export function RecipePage() {
  const [searchParams] = useSearchParams();
  const hasBabies = useStore((state) => state.babies.length > 0);
  const shareParam = searchParams.get('share');
  const sharedData = useMemo(() => shareParam ? decodeShareData(shareParam) : null, [shareParam]);

  if (!hasBabies && !sharedData) return <SampleRecipePage />;
  return <PersonalRecipePage sharedData={sharedData} />;
}

function PersonalRecipePage({ sharedData }: { sharedData: ReturnType<typeof decodeShareData> }) {
  const navigate = useNavigate();
  const store = useStore();
  const { weeklyPlan, settings, babyName, babies, currentBabyId, regenerateMeal, regenerateDish, removeDish, swapMeals, setCustomMeal, addDish,
    foodRecords, feedingMonth, addFoodRecord, setFeedingMonth, generatePlan } = store;

  const [showNutritionGuide, setShowNutritionGuide] = useState(false);
  const [, setDownloading] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [showWeeklyPlan, setShowWeeklyPlan] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showSafetyNotice, setShowSafetyNotice] = useState(false);
  const [expandedWeekDays, setExpandedWeekDays] = useState<Set<DayOfWeek>>(new Set());
  const lunchRepairState = useRef<{ signature: string; attempts: number }>({ signature: '', attempts: 0 });

  // 从宝宝档案计算年龄
  const currentBaby = babies.find(b => b.id === currentBabyId);
  const babyAgeInfo = currentBaby ? calcAge(currentBaby.birthDate) : null;
  const effectiveAgeGroup = sharedData ? sharedData.ageGroup ?? null : babyAgeInfo?.ageGroup ?? settings.babyAge;
  const isInfantFeeding = !sharedData && babyAgeInfo?.growthStage === 'infant_feeding'; // 0-5月
  const isUnderOneYear = sharedData
    ? effectiveAgeGroup === '6-8m' || effectiveAgeGroup === '9-11m'
    : babyAgeInfo?.isUnderOneYear ?? true;
  const mealLabels = getMealLabels(isUnderOneYear);
  const mealIcons = getMealIcons(isUnderOneYear);
  const safetyNoticeKey = currentBaby && babyAgeInfo
    ? getSafetyNoticeKey(currentBaby.id, babyAgeInfo.ageGroup, babyAgeInfo.growthStage)
    : null;

  const acknowledgeSafetyNotice = () => {
    if (safetyNoticeKey) markSafetyNoticeRead(window.localStorage, safetyNoticeKey);
    setShowSafetyNotice(false);
  };

  // 阶段标识
  const is6to8m = effectiveAgeGroup === '6-8m';
  const is9to11m = effectiveAgeGroup === '9-11m';
  const isTwoMeal = is6to8m || is9to11m;

  // 宝宝精确月龄（9/10/11）
  const babyMonth = sharedData ? undefined : babyAgeInfo?.totalMonths;
  const is9m = is9to11m && babyMonth === 9;
  const is10m = is9to11m && babyMonth === 10;
  const is11m = is9to11m && babyMonth === 11;

  // 已接受的食材名称列表（从 foodRecords 中提取）
  const acceptedFoodNames = useMemo(() => {
    return foodRecords
      .filter(r => r.status === 'accepted')
      .map(r => r.name);
  }, [foodRecords]);

  const acceptedFoodCount = acceptedFoodNames.length;

  // 9个月：已添加食材较多时可以显示第二餐
  const showSecondMealFor9m = !is9m || acceptedFoodCount >= 5;

  // 6-8月龄自动匹配当前月份
  useEffect(() => {
    if (!sharedData && is6to8m && babyAgeInfo) {
      const m = babyAgeInfo.totalMonths;
      if (m >= 6 && m <= 8) {
        setFeedingMonth(m as 6 | 7 | 8);
      }
    }
  }, [sharedData, is6to8m, babyAgeInfo?.totalMonths]);

  const isShareMode = !!sharedData;

  useEffect(() => {
    if (isShareMode || !safetyNoticeKey) return;
    setShowSafetyNotice(!hasReadSafetyNotice(window.localStorage, safetyNoticeKey));
  }, [isShareMode, safetyNoticeKey]);

  useEffect(() => {
    if (isShareMode) {
      setPageTitle('分享食谱');
    } else if (currentBaby) {
      const name = currentBaby.nickname || '宝宝';
      setPageTitle(`${name}的食谱`);
    } else if (babyName) {
      setPageTitle(`${babyName}的食谱`);
    } else {
      setPageTitle('今日食谱');
    }
  }, [currentBaby, babyName, isShareMode]);

  const displayPlan = sharedData?.weeklyPlan || weeklyPlan;
  const displayAgeLabel = sharedData?.ageLabel || (effectiveAgeGroup ? AGE_GROUP_LABELS[effectiveAgeGroup] : '');

  const todayDay = useMemo((): DayOfWeek => {
    const jsDay = new Date().getDay();
    const map: Record<number, DayOfWeek> = {
      1: 'monday', 2: 'tuesday', 3: 'wednesday', 4: 'thursday',
      5: 'friday', 6: 'saturday', 0: 'sunday',
    };
    return map[jsDay];
  }, []);

  const todayNutrition = useMemo(() => {
    if (!displayPlan || !effectiveAgeGroup) return null;
    return analyzeDayNutrition(displayPlan[todayDay], effectiveAgeGroup);
  }, [displayPlan, todayDay, effectiveAgeGroup]);

  const weekNutrition = useMemo(() => {
    if (!displayPlan || !effectiveAgeGroup) return null;
    return analyzeWeekNutrition(displayPlan, effectiveAgeGroup);
  }, [displayPlan, effectiveAgeGroup]);

  // 自动生成/重新生成食谱
  useEffect(() => {
    if (isShareMode || isInfantFeeding || babies.length === 0 || !effectiveAgeGroup) return;
    
    // 需要重新生成的情况：
    // 1. 无食谱
    // 2. 食谱的年龄段与当前宝宝年龄不匹配（如从9-11m变成1-2y，晚餐应从空变为有菜）
    const planAge = settings.babyAge;
    const ageMismatch = planAge && planAge !== effectiveAgeGroup;
    
    // Runtime hard stop: cache-version migration is not sufficient when an
    // old tab, a manually edited meal, or an intermediate deployment writes
    // an invalid plan back to storage. Rebuild the week whenever any 12m+
    // lunch has no independent meat dish (or contains breakfast-only food).
    const lunchNeedsRepair = weeklyPlan
      ? weeklyPlanNeedsLunchRepair(weeklyPlan, effectiveAgeGroup)
      : false;

    if (!lunchNeedsRepair) lunchRepairState.current = { signature: '', attempts: 0 };
    // Retry per unique invalid lunch signature; a single boolean can get stuck
    // after hydration/custom edits and leave the meatless lunch visible.
    const lunchRepairSignature = weeklyPlan
      ? Object.values(weeklyPlan).map(day => day.lunch.dishes.map(dish => dish.id).join(',')).join('|')
      : '';
    const canRepairLunch = !lunchNeedsRepair
      || lunchRepairState.current.signature !== lunchRepairSignature
      || lunchRepairState.current.attempts < 3;

    if (!weeklyPlan || ageMismatch || (lunchNeedsRepair && canRepairLunch)) {
      if (lunchNeedsRepair) {
        lunchRepairState.current = {
          signature: lunchRepairSignature,
          attempts: lunchRepairState.current.signature === lunchRepairSignature
            ? lunchRepairState.current.attempts + 1
            : 1,
        };
      }
      generatePlan();
    }
  }, [babies.length, effectiveAgeGroup, generatePlan, isInfantFeeding, isShareMode, settings.babyAge, weeklyPlan]);

  if (!weeklyPlan && !isShareMode && !isInfantFeeding && effectiveAgeGroup) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto" />
          <p className="text-gray-500 mt-4">正在生成食谱...</p>
        </div>
      </div>
    );
  }

  const handleShare = async () => {
    if (!weeklyPlan) return;
    const ageLabel = effectiveAgeGroup ? AGE_GROUP_LABELS[effectiveAgeGroup] : '宝宝';
    const encoded = encodeShareData(weeklyPlan, ageLabel, effectiveAgeGroup!);
    const url = `${window.location.origin}/recipe?share=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      prompt('复制以下链接分享给家人：', url);
    }
  };

  const handleDownload = async (targetDay?: DayOfWeek | null) => {
    if (!displayPlan) return;
    setShowDownloadModal(false);
    setDownloading(true);
    try {
      await downloadRecipePDF(displayPlan, effectiveAgeGroup, targetDay);
    } catch (e) {
      console.error('PDF生成失败', e);
      alert('PDF生成失败，请重试');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadToday = () => handleDownload(todayDay);
  const handleDownloadWeek = () => handleDownload(null);

  const handleAddFood = (record: FoodRecord) => {
    addFoodRecord(record);
  };

  const nutritionGuide = effectiveAgeGroup
    ? getNutritionGuide(effectiveAgeGroup, babyAgeInfo?.totalMonths)
    : null;

  const getDayNutritionSummary = (day: DayOfWeek) => {
    const dayPlan = displayPlan[day];
    if (!dayPlan || !dayPlan.breakfast || !dayPlan.lunch || !dayPlan.dinner) {
      return '0道菜';
    }
    const allDishes = [
      ...(dayPlan.breakfast.dishes || []),
      ...(dayPlan.lunch.dishes || []),
      ...(dayPlan.dinner.dishes || []),
    ];
    return `${allDishes.length}道菜`;
  };

  // 统一的餐次标题和图标（用于 RecipeCard）
  const getMealTitle = (mealType: 'breakfast' | 'lunch' | 'dinner') => {
    return isUnderOneYear ? mealLabels[mealType] : undefined;
  };
  const getMealEmoji = (mealType: 'breakfast' | 'lunch' | 'dinner') => {
    return isUnderOneYear ? mealIcons[mealType] : undefined;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-purple-50 to-pink-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* 分享模式提示 */}
        {isShareMode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between"
          >
            <div>
              <p className="font-semibold text-green-800">📋 家人分享的{BRAND.name}食谱</p>
              <p className="text-sm text-green-600">{displayAgeLabel}</p>
            </div>
            <p className="text-xs text-green-500">只读模式 · 仅供参考</p>
          </motion.div>
        )}

        {/* 标题栏 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6"
        >
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
              <img src={BRAND_ASSETS.logo} alt={BRAND.name} className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex-shrink-0" />
              {isShareMode ? (
                <span className="whitespace-nowrap">分享食谱</span>
              ) : is9m ? (
                <span className="whitespace-nowrap">9个月 辅食进阶期 营养科学指南</span>
              ) : is10m ? (
                <span className="whitespace-nowrap">10个月 咀嚼练习期 营养科学指南</span>
              ) : is11m ? (
                <span className="whitespace-nowrap">11个月 家庭饮食过渡期 营养科学指南</span>
              ) : (
                <span className="whitespace-nowrap">
                  {currentBaby
                    ? `${currentBaby.nickname || '宝宝'} 今天吃什么？`
                    : babyName
                    ? `${babyName} 今天吃什么？`
                    : '今天吃什么？'}
                </span>
              )}
            </h1>
            {isShareMode ? (
              <p className="text-gray-600 mt-1 text-xs sm:text-sm">
                {displayAgeLabel}
              </p>
            ) : isInfantFeeding ? (
              <p className="text-gray-600 mt-1 text-xs sm:text-sm">🍼 当前阶段：婴儿喂养期 · 专注奶量</p>
            ) : is9to11m && !isInfantFeeding ? (
              <p className="text-gray-600 mt-1 text-xs sm:text-sm">
                {is9m ? '每日1-2餐辅食 · 逐步丰富食材种类 · 建立规律饮食习惯' :
                 is10m ? '每日2餐辅食 · 增加食物组合 · 练习不同质地食物' :
                 '每日2餐辅食 · 逐步接近家庭饮食 · 培养自主进食能力'}
              </p>
            ) : null}
          </div>

          <div className="flex gap-1 sm:gap-2 flex-shrink-0">
            {/* 宝宝选择器 */}
            {!isShareMode && currentBaby && (
              <BabySelector onNavigateToProfile={() => navigate('/baby-profile')} />
            )}
            {!currentBaby && !isShareMode && babies.length > 0 && (
              <Button onClick={() => navigate('/baby-profile')} variant="outline" size="sm">
                <User className="w-4 h-4" />
                选择宝宝
              </Button>
            )}
            {!isShareMode && (
              <>
                <Button onClick={() => navigate('/my-recipes')} variant="outline" size="sm" className="whitespace-nowrap">
                  <BookOpen className="w-4 h-4" />
                  我的食谱
                </Button>
                {/* 分享功能暂时隐藏，跳转链接404 */}
                {/* {!isInfantFeeding && (
                  <Button onClick={handleShare} variant="outline" size="sm">
                    {shareCopied ? <Check className="w-4 h-4 text-green-500" /> : <Share2 className="w-4 h-4" />}
                    {shareCopied ? '已复制' : '分享'}
                  </Button>
                )} */}
              </>
            )}
            {!isShareMode && <button aria-label="更多功能" onClick={() => setShowMoreMenu(true)} className="p-2 rounded-xl hover:bg-purple-100"><MoreHorizontal className="w-5 h-5" /></button>}
          </div>
        </motion.div>

        <Modal isOpen={showMoreMenu} onClose={() => setShowMoreMenu(false)} title="更多">
          <div className="space-y-2">
            <button onClick={() => navigate('/setup')} className="menu-btn"><Settings />宝宝与偏好设置</button>
            {!is6to8m && !isInfantFeeding && <button onClick={() => { setShowMoreMenu(false); setShowDownloadModal(true); }} className="menu-btn"><Download />下载今日或本周食谱</button>}
            {!isInfantFeeding && <button onClick={() => { setShowMoreMenu(false); handleShare(); }} className="menu-btn"><Share2 />{shareCopied ? '分享链接已复制' : '分享食谱'}</button>}
            <button onClick={() => navigate('/recipe/sample')} className="menu-btn"><Eye />查看示例食谱</button>
          </div>
        </Modal>

        {!isShareMode && (
          <RecipeSafetyNotice
            isOpen={showSafetyNotice}
            onClose={() => setShowSafetyNotice(false)}
            onAcknowledge={acknowledgeSafetyNotice}
          />
        )}

        {/* 0-5月龄：婴儿喂养期 */}
        {!isShareMode && isInfantFeeding && (
          <MilkKnowledge />
        )}

        {/* 营养科学指南（非婴儿喂养期）*/}
        {!isShareMode && nutritionGuide && !isInfantFeeding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6 bg-white/60 backdrop-blur rounded-xl border border-purple-100 overflow-hidden"
          >
            <button
              onClick={() => setShowNutritionGuide(!showNutritionGuide)}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-purple-50/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xl">📚</span>
                <span className="font-semibold text-gray-800">
                  {nutritionGuide.title} 营养科学指南
                </span>
              </div>
              <motion.div
                animate={{ rotate: showNutritionGuide ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="w-5 h-5 text-gray-400" />
              </motion.div>
            </button>
            <AnimatePresence>
              {showNutritionGuide && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 space-y-4 border-t border-gray-100 pt-4">
                    <div>
                      <h4 className="text-sm font-semibold text-purple-600 mb-2">每日营养需求</h4>
                      <ul className="space-y-1">
                        {nutritionGuide.dailyNeeds.map((item, i) => (
                          <li key={i} className="text-sm text-gray-600 flex gap-2">
                            <span className="text-purple-400">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-orange-600 mb-2">喂养建议</h4>
                      <ul className="space-y-1">
                        {nutritionGuide.tips.map((item, i) => (
                          <li key={i} className="text-sm text-gray-600 flex gap-2">
                            <span className="text-orange-400">•</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-red-600 mb-2">避免食用</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {nutritionGuide.avoid.map((item, i) => (
                          <span key={i} className="px-2 py-0.5 bg-red-50 text-red-600 rounded text-xs">
                            ✕ {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* 快捷说明 */}
        {!isShareMode && !is6to8m && !isInfantFeeding && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-6 p-3 bg-white/40 backdrop-blur rounded-xl border border-gray-100"
        >
          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
            <span>💡 点击菜品展开食材做法</span>
            <span>🔄 换单道菜</span>
            <span>✕ 删除菜品</span>
            {!isTwoMeal && <span>⇅ 午晚餐互换</span>}
          </div>
        </motion.div>
        )}

        {/* 6-8 月龄：辅食添加参考计划 */}
        {!isShareMode && is6to8m && !isInfantFeeding && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <span className="text-2xl">📋</span>
              <h2 className="text-xl font-semibold text-gray-800">{feedingMonth}个月辅食添加计划</h2>
            </div>
            <ComplementaryFeedingPlan month={feedingMonth} />
          </motion.div>
        )}

        {/* 宝宝添加记录（6-8 月龄） */}
         {!isShareMode && is6to8m && !isInfantFeeding && (
           <FoodTracker
             babyMonth={feedingMonth}
             foodRecords={foodRecords}
             onSaveFood={handleAddFood}
           />
         )}

        {/* 今日推荐（非 6-8m 且非婴儿喂养期） */}
        {displayPlan && (isShareMode || !is6to8m) && !isInfantFeeding && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🍽</span>
              <h2 className="text-xl font-semibold text-gray-800">今日推荐</h2>
              <span className="text-sm text-gray-500">{DAY_LABELS[todayDay]}</span>
            </div>
            {isTwoMeal ? (
              /* 两餐布局 */
              <div className={showSecondMealFor9m ? "grid md:grid-cols-2 gap-4" : ""}>
                <RecipeCard
                  mealPlan={displayPlan[todayDay].breakfast}
                  mealType="breakfast"
                  ageGroup={effectiveAgeGroup}
                  mealTitle={getMealTitle('breakfast')}
                  mealEmoji={getMealEmoji('breakfast')}
                  onRefresh={() => regenerateMeal(todayDay, 'breakfast')}
                  onReplaceDish={(idx) => regenerateDish(todayDay, 'breakfast', idx)}
                  onRemoveDish={(idx) => removeDish(todayDay, 'breakfast', idx)}
                  onInspiration={(recipe) =>
                    setCustomMeal(todayDay, 'breakfast', { dishes: [...displayPlan[todayDay].breakfast.dishes, recipe] })
                  }
                  onAddDish={(recipe) => addDish(todayDay, 'breakfast', recipe)}
                  readOnly={isShareMode}
                />
                {showSecondMealFor9m && displayPlan[todayDay].lunch.dishes.length > 0 && (
                  <RecipeCard
                    mealPlan={displayPlan[todayDay].lunch}
                    mealType="lunch"
                    ageGroup={effectiveAgeGroup}
                    mealTitle={getMealTitle('lunch')}
                    mealEmoji={getMealEmoji('lunch')}
                    onRefresh={() => regenerateMeal(todayDay, 'lunch')}
                    onReplaceDish={(idx) => regenerateDish(todayDay, 'lunch', idx)}
                    onRemoveDish={(idx) => removeDish(todayDay, 'lunch', idx)}
                    onInspiration={(recipe) =>
                      setCustomMeal(todayDay, 'lunch', { dishes: [...displayPlan[todayDay].lunch.dishes, recipe] })
                    }
                    onAddDish={(recipe) => addDish(todayDay, 'lunch', recipe)}
                    readOnly={isShareMode}
                  />
                )}
              </div>
            ) : (
              /* 三餐布局 */
              <div className="grid md:grid-cols-3 gap-4">
                <RecipeCard
                  mealPlan={displayPlan[todayDay].breakfast}
                  mealType="breakfast"
                  ageGroup={effectiveAgeGroup}
                  mealTitle={getMealTitle('breakfast')}
                  mealEmoji={getMealEmoji('breakfast')}
                  onRefresh={() => regenerateMeal(todayDay, 'breakfast')}
                  onReplaceDish={(idx) => regenerateDish(todayDay, 'breakfast', idx)}
                  onRemoveDish={(idx) => removeDish(todayDay, 'breakfast', idx)}
                  onInspiration={(recipe) =>
                    setCustomMeal(todayDay, 'breakfast', { dishes: [...displayPlan[todayDay].breakfast.dishes, recipe] })
                  }
                  onAddDish={(recipe) => addDish(todayDay, 'breakfast', recipe)}
                  readOnly={isShareMode}
                />
                <div className="space-y-2">
                  <RecipeCard
                    mealPlan={displayPlan[todayDay].lunch}
                    mealType="lunch"
                    ageGroup={effectiveAgeGroup}
                    mealTitle={getMealTitle('lunch')}
                    mealEmoji={getMealEmoji('lunch')}
                    onRefresh={() => regenerateMeal(todayDay, 'lunch')}
                    onReplaceDish={(idx) => regenerateDish(todayDay, 'lunch', idx)}
                    onRemoveDish={(idx) => removeDish(todayDay, 'lunch', idx)}
                    onInspiration={(recipe) =>
                      setCustomMeal(todayDay, 'lunch', { dishes: [...displayPlan[todayDay].lunch.dishes, recipe] })
                    }
                    onSwap={() => swapMeals(todayDay)}
                    onAddDish={(recipe) => addDish(todayDay, 'lunch', recipe)}
                    readOnly={isShareMode}
                  />
                </div>
                <div className="space-y-2">
                  <RecipeCard
                    mealPlan={displayPlan[todayDay].dinner}
                    mealType="dinner"
                    ageGroup={effectiveAgeGroup}
                    mealTitle={getMealTitle('dinner')}
                    mealEmoji={getMealEmoji('dinner')}
                    onRefresh={() => regenerateMeal(todayDay, 'dinner')}
                    onReplaceDish={(idx) => regenerateDish(todayDay, 'dinner', idx)}
                    onRemoveDish={(idx) => removeDish(todayDay, 'dinner', idx)}
                    onInspiration={(recipe) =>
                      setCustomMeal(todayDay, 'dinner', { dishes: [...displayPlan[todayDay].dinner.dishes, recipe] })
                    }
                    onSwap={() => swapMeals(todayDay)}
                    onAddDish={(recipe) => addDish(todayDay, 'dinner', recipe)}
                    readOnly={isShareMode}
                  />
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* 今日加餐建议 */}
        {displayPlan && !isTwoMeal && !isInfantFeeding && effectiveAgeGroup && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 }}
            className="mb-6 bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🍪</span>
              <h2 className="text-xl font-semibold text-gray-800">今日加餐建议</h2>
              <span className="text-xs text-gray-400">两餐之间</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {(() => {
                const todayIdx = DAYS_OF_WEEK.indexOf(todayDay);
                const todaySnacks = generateSnacks(effectiveAgeGroup, todayIdx).items;
                return todaySnacks.map((snack, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full text-sm"
                  >
                    <span>{snack.icon}</span>
                    <span className="text-xs text-purple-400">{snack.time}</span>
                    <span>{snack.name}</span>
                  </span>
                ));
              })()}
            </div>
          </motion.div>
        )}

        {/* 今日饮食总结（9-11m及以上） */}
        {displayPlan && todayNutrition && !is6to8m && !isInfantFeeding && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-6 bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🥗</span>
              <h2 className="text-xl font-semibold text-gray-800">今日饮食总结</h2>
            </div>

            {/* ✅ 今日营养覆盖 */}
            {todayNutrition.covered.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-600 mb-2">✅ 今日已覆盖</h3>
                <div className="flex flex-wrap gap-3">
                  {todayNutrition.covered.map((item) => (
                    <span
                      key={item.key}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm"
                    >
                      <span>🟢</span>
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 📌 今日搭配评价 */}
            {todayNutrition.todayEvaluation && (
              <div className="mb-4 p-4 bg-blue-50 rounded-xl">
                <h3 className="text-sm font-semibold text-blue-600 mb-2">📌 今日搭配评价</h3>
                <p className="text-sm text-blue-700 leading-relaxed">{todayNutrition.todayEvaluation}</p>
              </div>
            )}

            {/* 总结文案 */}
            {todayNutrition.summary && (
              <p className="mt-4 text-sm text-gray-400 italic">{todayNutrition.summary}</p>
            )}
          </motion.div>
        )}

        {/* 新食材尝试建议（9个月） */}
        {!isShareMode && is9m && !isInfantFeeding && displayPlan && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.07 }}
            className="mb-6 bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🌱</span>
              <h2 className="text-xl font-semibold text-gray-800">新食材尝试建议</h2>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              以下食材适合9个月宝宝尝试，每次添加一种，观察2-3天确认无过敏反应后，再尝试下一种。
            </p>
            <div className="space-y-3">
              {(() => {
                const untriedFoods = FOOD_SUGGESTIONS_9M.filter(
                  f => !acceptedFoodNames.includes(f.name)
                );
                if (untriedFoods.length === 0) {
                  return (
                    <p className="text-sm text-green-600 bg-green-50 rounded-lg px-4 py-3">
                      🎉 太棒了！宝宝已经尝试过所有推荐的9月龄食材，继续保持多样化饮食哦~
                    </p>
                  );
                }
                return untriedFoods.map((food) => (
                  <div key={food.name} className="flex items-start gap-3 p-3 bg-amber-50 rounded-xl">
                    <span className="text-2xl flex-shrink-0">{food.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800">{food.name}</span>
                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">
                          {food.category}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{food.reason}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        添加方式：首次少量添加，观察2-3天，确认适应后加入日常食谱
                      </p>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </motion.div>
        )}

        {/* 今日奶制品建议（不强制安排，仅提示） */}
        {displayPlan && !isTwoMeal && !isInfantFeeding && effectiveAgeGroup && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className="mb-6 bg-white rounded-2xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl">🥛</span>
              <h2 className="text-xl font-semibold text-gray-800">今日奶制品建议</h2>
              <span className="text-xs text-gray-400">不参与三餐推荐</span>
            </div>
            <div className="p-4 bg-blue-50 rounded-xl">
              <p className="text-sm text-blue-700 leading-relaxed">
                {(() => {
                  const milkTip = getMilkTip(effectiveAgeGroup);
                  return milkTip.fullText;
                })()}
              </p>
            </div>
          </motion.div>
        )}

        {/* 本周推荐 */}
        {displayPlan && (isShareMode || !is6to8m) && !isInfantFeeding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="mb-6 bg-white/60 backdrop-blur rounded-2xl border border-purple-100 overflow-hidden shadow-sm"
          >
            <button
              onClick={() => setShowWeeklyPlan(!showWeeklyPlan)}
              className="w-full p-5 flex items-center justify-between text-left hover:bg-purple-50/50 transition-colors"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">📅</span>
                  <span className="font-semibold text-gray-800 text-lg">
                    {is9m ? '本周辅食安排' : is9to11m ? '本周2餐辅食计划' : '本周推荐'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {is9m
                    ? '帮助宝宝逐步建立规律饮食，重点尝试新食材与已添加食材组合'
                    : is9to11m
                    ? '已为宝宝准备好本周2餐辅食计划，点击即可查看和调整'
                    : '已为宝宝准备好本周食谱，点击即可查看'}
                </p>
              </div>
              <motion.div
                animate={{ rotate: showWeeklyPlan ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="w-5 h-5 text-gray-400" />
              </motion.div>
            </button>
            <AnimatePresence>
              {showWeeklyPlan && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 space-y-3 border-t border-gray-100 pt-5">
                    {DAYS_OF_WEEK.map((day, dayIndex) => {
                      const dayPlan = displayPlan[day];
                      const isDayExpanded = expandedWeekDays.has(day);
                      const toggleDay = () => {
                        setExpandedWeekDays(prev => {
                          const next = new Set(prev);
                          if (next.has(day)) {
                            next.delete(day);
                          } else {
                            next.add(day);
                          }
                          return next;
                        });
                      };
                      return (
                        <motion.div
                          key={day}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: dayIndex * 0.03 }}
                          className="bg-white rounded-xl shadow-sm overflow-hidden"
                        >
                          <button
                            onClick={toggleDay}
                            className="w-full p-4 flex items-center justify-between text-left hover:bg-purple-50/30 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-8 h-8 bg-gradient-to-r from-purple-400 to-purple-500 text-white rounded-full flex items-center justify-center text-sm">
                                {dayIndex + 1}
                              </span>
                              <span className="text-lg font-semibold text-gray-800">{DAY_LABELS[day]}</span>
                              <span className="text-sm text-gray-500 font-normal">
                                ({getDayNutritionSummary(day)})
                              </span>
                            </div>
                            <motion.div
                              animate={{ rotate: isDayExpanded ? 180 : 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ChevronDown className="w-5 h-5 text-gray-400" />
                            </motion.div>
                          </button>
                          <AnimatePresence>
                            {isDayExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="px-4 pb-4 border-t border-gray-100 pt-4">
                                  {isTwoMeal ? (
                                    <div className={showSecondMealFor9m ? "grid md:grid-cols-2 gap-4" : ""}>
                                      <RecipeCard
                                        mealPlan={dayPlan.breakfast}
                                        mealType="breakfast"
                                        ageGroup={effectiveAgeGroup}
                                        mealTitle={getMealTitle('breakfast')}
                                        mealEmoji={getMealEmoji('breakfast')}
                                        onRefresh={() => regenerateMeal(day, 'breakfast')}
                                        onReplaceDish={(idx) => regenerateDish(day, 'breakfast', idx)}
                                        onRemoveDish={(idx) => removeDish(day, 'breakfast', idx)}
                                        onInspiration={(recipe) =>
                                          setCustomMeal(day, 'breakfast', { dishes: [...dayPlan.breakfast.dishes, recipe] })
                                        }
                                        onAddDish={(recipe) => addDish(day, 'breakfast', recipe)}
                                        readOnly={isShareMode}
                                      />
                                      {showSecondMealFor9m && dayPlan.lunch.dishes.length > 0 && (
                                        <RecipeCard
                                          mealPlan={dayPlan.lunch}
                                          mealType="lunch"
                                          ageGroup={effectiveAgeGroup}
                                          mealTitle={getMealTitle('lunch')}
                                          mealEmoji={getMealEmoji('lunch')}
                                          onRefresh={() => regenerateMeal(day, 'lunch')}
                                          onReplaceDish={(idx) => regenerateDish(day, 'lunch', idx)}
                                          onRemoveDish={(idx) => removeDish(day, 'lunch', idx)}
                                          onInspiration={(recipe) =>
                                            setCustomMeal(day, 'lunch', { dishes: [...dayPlan.lunch.dishes, recipe] })
                                          }
                                          onAddDish={(recipe) => addDish(day, 'lunch', recipe)}
                                          readOnly={isShareMode}
                                        />
                                      )}
                                    </div>
                                  ) : (
                                    <div className="grid md:grid-cols-3 gap-4">
                                    <RecipeCard
                                      mealPlan={dayPlan.breakfast}
                                      mealType="breakfast"
                                      ageGroup={effectiveAgeGroup}
                                      mealTitle={getMealTitle('breakfast')}
                                      mealEmoji={getMealEmoji('breakfast')}
                                      onRefresh={() => regenerateMeal(day, 'breakfast')}
                                      onReplaceDish={(idx) => regenerateDish(day, 'breakfast', idx)}
                                      onRemoveDish={(idx) => removeDish(day, 'breakfast', idx)}
                                      onInspiration={(recipe) =>
                                        setCustomMeal(day, 'breakfast', { dishes: [...dayPlan.breakfast.dishes, recipe] })
                                      }
                                      onAddDish={(recipe) => addDish(day, 'breakfast', recipe)}
                                      readOnly={isShareMode}
                                    />
                                    <div className="space-y-2">
                                      <RecipeCard
                                        mealPlan={dayPlan.lunch}
                                        mealType="lunch"
                                        ageGroup={effectiveAgeGroup}
                                        mealTitle={getMealTitle('lunch')}
                                        mealEmoji={getMealEmoji('lunch')}
                                        onRefresh={() => regenerateMeal(day, 'lunch')}
                                        onReplaceDish={(idx) => regenerateDish(day, 'lunch', idx)}
                                        onRemoveDish={(idx) => removeDish(day, 'lunch', idx)}
                                        onInspiration={(recipe) =>
                                          setCustomMeal(day, 'lunch', { dishes: [...dayPlan.lunch.dishes, recipe] })
                                        }
                                        onSwap={() => swapMeals(day)}
                                        onAddDish={(recipe) => addDish(day, 'lunch', recipe)}
                                        readOnly={isShareMode}
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <RecipeCard
                                        mealPlan={dayPlan.dinner}
                                        mealType="dinner"
                                        ageGroup={effectiveAgeGroup}
                                        mealTitle={getMealTitle('dinner')}
                                        mealEmoji={getMealEmoji('dinner')}
                                        onRefresh={() => regenerateMeal(day, 'dinner')}
                                        onReplaceDish={(idx) => regenerateDish(day, 'dinner', idx)}
                                        onRemoveDish={(idx) => removeDish(day, 'dinner', idx)}
                                        onInspiration={(recipe) =>
                                          setCustomMeal(day, 'dinner', { dishes: [...dayPlan.dinner.dishes, recipe] })
                                        }
                                        onSwap={() => swapMeals(day)}
                                        onAddDish={(recipe) => addDish(day, 'dinner', recipe)}
                                        readOnly={isShareMode}
                                      />
                                    </div>
                                  </div>
                                  )}

                                  {/* 当日加餐建议 */}
                                  {!isTwoMeal && !isInfantFeeding && effectiveAgeGroup && (
                                    <div className="mt-4 pt-3 border-t border-dashed border-purple-100">
                                      <div className="flex items-center gap-1.5 text-xs text-purple-500 mb-2">
                                        <span>🍪</span>
                                        <span>加餐建议</span>
                                      </div>
                                      <div className="flex flex-wrap gap-2">
                                        {(() => {
                                          const daySnacks = generateSnacks(effectiveAgeGroup, dayIndex).items;
                                          return daySnacks.map((snack, i) => (
                                            <span
                                              key={i}
                                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-50 text-purple-600 rounded-full text-xs"
                                            >
                                              <span>{snack.icon}</span>
                                              <span className="text-purple-400">{snack.time}</span>
                                              <span>{snack.name}</span>
                                            </span>
                                          ));
                                        })()}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}

                    {/* 本周营养概览 */}
                    {weekNutrition && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-xl p-5 shadow-sm border-2 border-purple-100"
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xl">📊</span>
                          <h2 className="text-lg font-semibold text-gray-800">本周营养概览</h2>
                        </div>

                        {/* 汇总行 */}
                        <p className="text-sm text-gray-600 mb-4">
                          本周共 <span className="text-purple-600 font-semibold">{weekNutrition.uniqueIngredients}</span> 种食材，{weekNutrition.diversity}
                        </p>

                        {/* 分类列表 */}
                        <div className="space-y-1">
                          {weekNutrition.items.map((item) => (
                            <div key={item.key}>
                              {item.subItems ? (
                                /* 分组项（动物性蛋白） */
                                <div>
                                  <div className="flex items-center justify-between px-3 py-2 rounded-lg">
                                    <div className="flex items-center gap-2">
                                      <span className="text-base">{item.icon}</span>
                                      <span className="text-sm font-medium text-gray-800">{item.name}</span>
                                    </div>
                                    <span className="text-xs text-gray-400 max-w-[40%] text-right">{item.suggestion}</span>
                                  </div>
                                  {item.subItems.map(sub => (
                                    <div
                                      key={sub.key}
                                      className="flex items-center justify-between pl-11 pr-3 py-1.5"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs">{sub.icon}</span>
                                        <span className="text-sm text-gray-600">{sub.name}</span>
                                        <span className="text-xs text-purple-500 font-medium">{sub.display}</span>
                                      </div>
                                      <span className="text-xs text-gray-400 max-w-[40%] text-right">{sub.suggestion}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                /* 普通项 */
                                <div className="flex items-center justify-between px-3 py-2 rounded-lg">
                                  <div className="flex items-center gap-2">
                                    <span className="text-base">{item.icon}</span>
                                    <span className="text-sm font-medium text-gray-800">{item.name}</span>
                                    <span className="text-xs text-purple-500 font-medium">{item.display}</span>
                                  </div>
                                  <span className="text-xs text-gray-400 max-w-[40%] text-right">{item.suggestion}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* 底部提示 */}
        {!isShareMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-8 text-center text-gray-400 text-xs"
        >
          <FeedingDisclaimer className="mb-2" onShowSafetyNotice={() => setShowSafetyNotice(true)} />
          <p>营养数据来源参考</p>
          <p>《中国居民膳食指南（2022）》《中国居民膳食营养素参考摄入量（DRIs）》</p>
          <p>《中国学龄前儿童膳食指南（2022）》《中国7～24月龄婴幼儿喂养指南（2022）》</p>
        </motion.div>
        )}

        {/* 下载选择弹窗 */}
        <Modal
          isOpen={showDownloadModal}
          onClose={() => setShowDownloadModal(false)}
          title="选择下载内容"
        >
          <div className="space-y-3">
            <button
              onClick={handleDownloadToday}
              className="w-full p-4 rounded-xl border-2 border-purple-200 hover:border-purple-400 hover:bg-purple-50 transition-all text-left flex items-center gap-4"
            >
              <span className="text-3xl">📋</span>
              <div>
                <div className="font-semibold text-gray-800">下载今日食谱</div>
                <div className="text-sm text-gray-500">
                  {DAY_LABELS[todayDay]} · {isTwoMeal ? '2餐辅食' : '早中晚三餐'}
                </div>
              </div>
            </button>
            <button
              onClick={handleDownloadWeek}
              className="w-full p-4 rounded-xl border-2 border-purple-200 hover:border-purple-400 hover:bg-purple-50 transition-all text-left flex items-center gap-4"
            >
              <span className="text-3xl">📅</span>
              <div>
                <div className="font-semibold text-gray-800">下载一周食谱</div>
                <div className="text-sm text-gray-500">
                  {isTwoMeal ? '7天 × 2餐辅食' : '7天 × 21餐完整食谱'}
                </div>
              </div>
            </button>
          </div>
        </Modal>
      </div>
    </div>
  );
}
