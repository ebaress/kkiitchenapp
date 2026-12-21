import { useMemo } from 'react';
import { rankRecipes } from '../services/recipeService';
import { daysToExpiry, getStockStatus, isExpiringSoon } from '../services/stockService';
import { selectActiveList, useAppStore } from '../store/useAppStore';
import { today } from '../utils/date';

export function useRankedRecipes() {
  const { recipes, products, settings } = useAppStore();
  return useMemo(
    () => rankRecipes(recipes, products, today(), settings.expiryWarningDays),
    [recipes, products, settings.expiryWarningDays],
  );
}

export function useDashboardStats() {
  const { products, settings } = useAppStore();
  const activeList = useAppStore(selectActiveList);
  const ranked = useRankedRecipes();
  return useMemo(() => {
    const now = today();
    const expiring = products
      .filter((p) => isExpiringSoon(p, now, settings.expiryWarningDays))
      .sort((a, b) => (daysToExpiry(a, now) ?? 0) - (daysToExpiry(b, now) ?? 0));
    return {
      total: products.length,
      low: products.filter((p) => getStockStatus(p) === 'low').length,
      out: products.filter((p) => getStockStatus(p) === 'out').length,
      expiring,
      cookable: ranked.filter((r) => r.status === 'ready'),
      pending: activeList?.items.filter((i) => !i.checked).length ?? 0,
    };
  }, [products, settings.expiryWarningDays, ranked, activeList]);
}

export const useCategories = () => {
  const products = useAppStore((s) => s.products);
  return useMemo(() => [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'es')), [products]);
};
export const useLocations = () => {
  const products = useAppStore((s) => s.products);
  return useMemo(() => [...new Set(products.map((p) => p.location))].sort((a, b) => a.localeCompare(b, 'es')), [products]);
};
