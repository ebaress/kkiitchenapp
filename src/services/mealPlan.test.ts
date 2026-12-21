import { describe, expect, it } from 'vitest';
import { consolidateMenu, menuMissingRequirements } from './mealPlanService';
import { product, recipe } from './fixtures';

const r = recipe({ id: 'r', servings: 2, ingredients: [{ productId: 'huevos', name: 'Huevos', quantity: 2, unit: 'ud' }] });
const r2 = recipe({ id: 'r2', servings: 2, ingredients: [{ productId: 'huevos', name: 'Huevos', quantity: 2, unit: 'ud' }] });

describe('consolidación de menús', () => {
  it('2 recetas x 2 huevos con 1 huevo en stock => faltan 3 en una sola línea', () => {
    const entries = [
      { id: '1', date: 'd', slot: 'comida' as const, recipeId: 'r', servings: 2 },
      { id: '2', date: 'd', slot: 'cena' as const, recipeId: 'r2', servings: 2 },
    ];
    const lines = consolidateMenu(entries, [r, r2], [product({ id: 'huevos', name: 'Huevos', quantity: 1 })]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ needed: 4, available: 1, missing: 3 });
    expect(menuMissingRequirements(lines)).toHaveLength(1);
  });
  it('suma en la unidad del producto y escala comensales', () => {
    const rg = recipe({ id: 'g', servings: 2, ingredients: [{ productId: 'harina', name: 'Harina', quantity: 500, unit: 'g' }] });
    const entries = [
      { id: '1', date: 'd', slot: 'comida' as const, recipeId: 'g', servings: 4 },
      { id: '2', date: 'e', slot: 'comida' as const, recipeId: 'g', servings: 2 },
    ];
    const [l] = consolidateMenu(entries, [rg], [product({ id: 'harina', unit: 'kg', quantity: 1 })]);
    expect(l).toMatchObject({ unit: 'kg', needed: 1.5, missing: 0.5 });
  });
});
