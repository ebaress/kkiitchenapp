import type {
  AvailabilityStatus,
  IngredientCheck,
  Product,
  RankedRecipe,
  Recipe,
  RecipeAvailability,
  Requirement,
} from '../types';
import { convert, gte, round } from '../utils/units';
import { daysToExpiry, getStockStatus } from './stockService';

/** Compara un ingrediente con el inventario, convirtiendo unidades compatibles. */
export function checkIngredient(
  ing: Recipe['ingredients'][number],
  needed: number,
  product: Product | undefined,
): IngredientCheck {
  if (!product) return { ingredient: ing, needed, available: 0, missing: needed, state: 'missing' };
  const available = convert(product.quantity, product.unit, ing.unit);
  if (available === null) {
    return { ingredient: ing, needed, available: 0, missing: needed, state: 'incompatible' };
  }
  if (gte(available, needed)) return { ingredient: ing, needed, available, missing: 0, state: 'ok' };
  return {
    ingredient: ing,
    needed,
    available,
    missing: round(needed - available),
    state: available <= 0 ? 'missing' : 'insufficient',
  };
}

/** Escala las cantidades de la receta al número de comensales deseado. */
export const scaleFactor = (recipe: Recipe, servings?: number): number =>
  servings && recipe.servings > 0 ? servings / recipe.servings : 1;

export function checkRecipe(recipe: Recipe, products: Product[], servings?: number): RecipeAvailability {
  const byId = new Map(products.map((p) => [p.id, p]));
  const factor = scaleFactor(recipe, servings);
  const checks = recipe.ingredients.map((ing) =>
    checkIngredient(ing, round(ing.quantity * factor), ing.productId ? byId.get(ing.productId) : undefined),
  );
  const missingChecks = checks.filter((c) => c.state !== 'ok');
  const status: AvailabilityStatus =
    missingChecks.length === 0 ? 'ready' : missingChecks.length <= 2 ? 'almost' : 'far';
  return {
    recipe,
    servings: servings ?? recipe.servings,
    status,
    checks,
    missingChecks,
    coverage: checks.length ? (checks.length - missingChecks.length) / checks.length : 1,
  };
}

/** Ingredientes que faltan, como necesidades para la lista de la compra. */
export function missingRequirements(a: RecipeAvailability, products: Product[]): Requirement[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return a.missingChecks.map((c) => {
    const product = c.ingredient.productId ? byId.get(c.ingredient.productId) : undefined;
    return {
      productId: product?.id,
      name: product?.name ?? c.ingredient.name,
      category: product?.category,
      quantity: c.missing,
      unit: c.ingredient.unit,
    };
  });
}

/** Resta de inventario los ingredientes de la receta cocinada (nunca por debajo de 0). */
export function consumeRecipe(recipe: Recipe, products: Product[], servings?: number): Product[] {
  const factor = scaleFactor(recipe, servings);
  const updated = new Map<string, Product>();
  for (const ing of recipe.ingredients) {
    const p = ing.productId ? (updated.get(ing.productId) ?? products.find((x) => x.id === ing.productId)) : undefined;
    if (!p) continue;
    const used = convert(ing.quantity * factor, ing.unit, p.unit);
    if (used === null) continue;
    updated.set(p.id, { ...p, quantity: Math.max(0, round(p.quantity - used)) });
  }
  return [...updated.values()];
}

const STATUS_BASE: Record<AvailabilityStatus, number> = { ready: 1000, almost: 500, far: 0 };

/**
 * Ordena recetas: primero las cocinables, luego las que faltan pocos ingredientes.
 * Bonifica las que aprovechan productos próximos a caducar o con poco stock.
 */
export function rankRecipes(
  recipes: Recipe[],
  products: Product[],
  todayISO: string,
  expiryWarningDays: number,
): RankedRecipe[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return recipes
    .map((r): RankedRecipe => {
      const a = checkRecipe(r, products);
      let bonus = 0;
      const reasons: string[] = [];
      for (const c of a.checks) {
        const p = c.ingredient.productId ? byId.get(c.ingredient.productId) : undefined;
        if (!p || p.quantity <= 0) continue;
        const d = daysToExpiry(p, todayISO);
        if (d !== null && d <= expiryWarningDays) {
          bonus += 30;
          reasons.push(d < 0 ? `${p.name} caducado` : d === 0 ? `${p.name} caduca hoy` : `${p.name} caduca en ${d} d`);
        } else if (getStockStatus(p) === 'low') {
          bonus += 10;
          reasons.push(`${p.name} con poco stock`);
        }
      }
      const score = STATUS_BASE[a.status] - a.missingChecks.length * 40 + a.coverage * 50 + bonus;
      return { ...a, score, reasons };
    })
    .sort((x, y) => y.score - x.score || x.recipe.name.localeCompare(y.recipe.name, 'es'));
}

export function validateRecipe(r: Partial<Recipe>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!r.name?.trim()) e.name = 'El nombre es obligatorio';
  if (!r.servings || r.servings < 1) e.servings = 'Mínimo 1 comensal';
  if (!r.prepTime || r.prepTime < 1) e.prepTime = 'Indica el tiempo';
  if (!r.ingredients?.length) e.ingredients = 'Añade al menos un ingrediente';
  else if (r.ingredients.some((i) => !i.name.trim() || !(i.quantity > 0))) e.ingredients = 'Revisa nombre y cantidad de los ingredientes';
  return e;
}
