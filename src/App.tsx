import { useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CookPage } from './pages/CookPage';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { PlannerPage } from './pages/PlannerPage';
import { RecipesPage } from './pages/RecipesPage';
import { SettingsPage } from './pages/SettingsPage';
import { ShoppingPage } from './pages/ShoppingPage';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const ready = useAppStore((s) => s.ready);
  const init = useAppStore((s) => s.init);
  useEffect(() => void init(), [init]);

  if (!ready) return <p className="p-8 text-center text-slate-500" role="status">Cargando…</p>;
  return (
    // HashRouter: funciona en cualquier hosting estático y offline sin reglas de reescritura.
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="stock" element={<InventoryPage />} />
          <Route path="compra" element={<ShoppingPage />} />
          <Route path="cocinar" element={<CookPage />} />
          <Route path="menus" element={<PlannerPage />} />
          <Route path="recetas" element={<RecipesPage />} />
          <Route path="ajustes" element={<SettingsPage />} />
          <Route path="*" element={<DashboardPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
