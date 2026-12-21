import inventory from '../data/initial-inventory.json';
import recipes from '../data/initial-recipes.json';
import settings from '../data/initial-settings.json';
import type { Product, Recipe, Settings } from '../types';
import { addDays, today } from '../utils/date';
import type { AppData } from './repository';

type SeedProduct = Omit<Product, 'expiryDate'> & { expiresInDays?: number };

/** Datos iniciales (JSON de solo lectura). Las caducidades son relativas a hoy. */
export function buildSeedData(): AppData {
  const now = today();
  const products = (inventory as SeedProduct[]).map(({ expiresInDays, ...p }): Product => ({
    ...p,
    expiryDate: expiresInDays === undefined ? undefined : addDays(now, expiresInDays),
  }));
  return {
    products,
    recipes: structuredClone(recipes) as Recipe[],
    shoppingLists: [],
    mealPlan: [],
    settings: { ...(settings as Settings) },
  };
}

export const emptyData = (): AppData => ({
  ...buildSeedData(),
  products: [],
  recipes: [],
});
