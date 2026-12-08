import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SetupPage } from '@/pages/SetupPage';
import { RecipePage } from '@/pages/RecipePage';
import { SampleRecipePage } from '@/pages/SampleRecipePage';
import { BabyProfilePage } from '@/pages/BabyProfilePage';
import { useStore } from '@/store/useStore';
import { MyRecipesPage, NewUserRecipePage, UserRecipeDetailPage, UserRecipeFormPage } from '@/pages/MyRecipesPage';
import { initializeSync } from '@/services/syncCoordinator';
import { DataConflictDialog } from '@/components/auth/DataConflictDialog';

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
