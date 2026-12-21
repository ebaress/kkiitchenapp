import { describe, expect, it } from 'vitest';
import { checkRecipe, consumeRecipe, missingRequirements, rankRecipes } from './recipeService';
import { product, recipe, tortilla } from './fixtures';

const stock = [
  product({ id: 'huevos', quantity: 6 }),
  product({ id: 'patatas', unit: 'g', quantity: 300 }),
  product({ id: 'cebolla', quantity: 1 }),
  product({ id: 'aceite', unit: 'ml', quantity: 500 }),
];

describe('disponibilidad de recetas', () => {
  it('tortilla: casi disponible, faltan 200 g de patatas', () => {
    const a = checkRecipe(tortilla, stock);
    expect(a.status).toBe('almost');
    expect(a.missingChecks).toHaveLength(1);
    expect(a.missingChecks[0]).toMatchObject({ state: 'insufficient', missing: 200 });
    expect(a.checks.filter((c) => c.state === 'ok')).toHaveLength(3);
  });
  it('convierte unidades (stock en kg, receta en g)', () => {
    const s = stock.map((p) => (p.id === 'patatas' ? { ...p, unit: 'kg' as const, quantity: 0.6 } : p));
    expect(checkRecipe(tortilla, s).status).toBe('ready');
  });
  it('escala por comensales', () => {
    const a = checkRecipe(tortilla, stock, 8);
    expect(a.checks[0]).toMatchObject({ needed: 8, missing: 2 });
  });
  it('ingrediente sin producto o con unidad incompatible cuenta como faltante', () => {
    const r = recipe({
      id: 'x',
      ingredients: [
        { name: 'Trufa', quantity: 1, unit: 'ud' },
        { productId: 'cebolla', name: 'Cebolla', quantity: 100, unit: 'g' },
      ],
    });
    const a = checkRecipe(r, stock);
    expect(a.missingChecks.map((c) => c.state)).toEqual(['missing', 'incompatible']);
    expect(a.status).toBe('almost');
  });
  it('genera necesidades de compra para lo que falta', () => {
    const reqs = missingRequirements(checkRecipe(tortilla, stock), stock);
    expect(reqs).toEqual([{ productId: 'patatas', name: 'patatas', category: 'Despensa', quantity: 200, unit: 'g' }]);
  });
  it('descuenta el stock al cocinar', () => {
    const used = consumeRecipe(tortilla, stock);
    expect(used.find((p) => p.id === 'huevos')?.quantity).toBe(2);
    expect(used.find((p) => p.id === 'patatas')?.quantity).toBe(0);
  });
  it('prioriza cocinables y favorece productos a punto de caducar', () => {
    const a = recipe({ id: 'a', ingredients: [{ productId: 'huevos', name: 'Huevos', quantity: 1, unit: 'ud' }] });
    const b = recipe({ id: 'b', ingredients: [{ productId: 'cebolla', name: 'Cebolla', quantity: 1, unit: 'ud' }] });
    const far = recipe({ id: 'far', ingredients: [{ name: 'A', quantity: 1, unit: 'ud' }, { name: 'B', quantity: 1, unit: 'ud' }, { name: 'C', quantity: 1, unit: 'ud' }] });
    const s = stock.map((p) => (p.id === 'cebolla' ? { ...p, expiryDate: '2025-01-02' } : p));
    const ranked = rankRecipes([far, a, b], s, '2025-01-01', 3);
    expect(ranked.map((r) => r.recipe.id)).toEqual(['b', 'a', 'far']);
    expect(ranked[0].reasons[0]).toContain('caduca en 1');
  });
});
