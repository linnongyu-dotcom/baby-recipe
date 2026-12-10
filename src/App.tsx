import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SetupPage } from '@/pages/SetupPage';
import { RecipePage, SampleRecipePage } from '@/pages/RecipePage';
import { BabyProfilePage } from '@/pages/BabyProfilePage';
import { useStore } from '@/store/useStore';
import { MyRecipesPage, NewUserRecipePage, UserRecipeDetailPage, UserRecipeFormPage } from '@/pages/MyRecipesPage';
import { initializeSync } from '@/services/syncCoordinator';
import { DataConflictDialog } from '@/components/auth/DataConflictDialog';
import { setPageTitle } from '@/config/brand';
import { PublicFoodPage } from '@/seo/PublicFoodPage';
import { FOOD_PAGE_IDS, FOOD_PAGES } from '@/seo/site';
import type { FoodPageId } from '@/seo/site';

function FoodGuideRoute({ id }: { id: FoodPageId }) {
  useEffect(() => setPageTitle(FOOD_PAGES[id].title), [id]);
  return <PublicFoodPage id={id} />;
}

export default function App() {
  useEffect(() => {
    void initializeSync();
  }, []);

  return (
    <Router>
      <DataConflictDialog />
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/recipe" element={<RecipePage />} />
        <Route path="/recipe/sample" element={<SampleRecipePage />} />
        {FOOD_PAGE_IDS.map((id) => (
          <Route key={id} path={FOOD_PAGES[id].path} element={<FoodGuideRoute id={id} />} />
        ))}
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/baby-profile" element={<BabyProfilePage />} />
        <Route path="/my-recipes" element={<MyRecipesPage />} />
        <Route path="/my-recipes/new" element={<NewUserRecipePage />} />
        <Route path="/my-recipes/new/edit" element={<UserRecipeFormPage />} />
        <Route path="/my-recipes/:id" element={<UserRecipeDetailPage />} />
        <Route path="/my-recipes/:id/edit" element={<UserRecipeFormPage />} />
      </Routes>
    </Router>
  );
}

function HomeRoute() {
  const hasBabies = useStore((state) => state.babies.length > 0);
  const isSetupComplete = useStore((state) => state.isSetupComplete);
  if (!hasBabies) return <SampleRecipePage />;
  return <Navigate to={isSetupComplete ? '/recipe' : '/setup'} replace />;
}
