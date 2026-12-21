import type { MealEntry, Product, Recipe, Requirement, Unit } from '../types';
import { convert, round } from '../utils/units';
import { scaleFactor } from './recipeService';

export interface ConsolidatedLine {
  key: string;
  productId?: string;
  name: string;
  category?: string;
  unit: Unit;
  needed: number;
  available: number;
  missing: number;
}

/**
 * Suma los ingredientes de todas las comidas planificadas (un único registro por producto)
 * y calcula lo que falta respecto al stock actual.
 */
export function consolidateMenu(entries: MealEntry[], recipes: Recipe[], products: Product[]): ConsolidatedLine[] {
  const recipeById = new Map(recipes.map((r) => [r.id, r]));
  const productById = new Map(products.map((p) => [p.id, p]));
  const lines = new Map<string, ConsolidatedLine>();

  for (const entry of entries) {
    const recipe = recipeById.get(entry.recipeId);
    if (!recipe) continue;
    const factor = scaleFactor(recipe, entry.servings);
    for (const ing of recipe.ingredients) {
      const product = ing.productId ? productById.get(ing.productId) : undefined;
      let unit: Unit = ing.unit;
      let amount = ing.quantity * factor;
      let key = ing.productId ? `${ing.productId}|${ing.unit}` : `name:${ing.name.toLowerCase()}|${ing.unit}`;
      let available = 0;
      if (product) {
        const converted = convert(amount, ing.unit, product.unit);
        if (converted !== null) {
          unit = product.unit;
          amount = converted;
          key = product.id;
          available = product.quantity;
        }
      }
      const line = lines.get(key);
      if (line) line.needed = round(line.needed + amount);
      else
        lines.set(key, {
          key,
          productId: product?.id,
          name: product?.name ?? ing.name,
          category: product?.category,
          unit,
          needed: round(amount),
          available,
          missing: 0,
        });
    }
  }
  return [...lines.values()]
    .map((l) => ({ ...l, missing: Math.max(0, round(l.needed - l.available)) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function menuMissingRequirements(lines: ConsolidatedLine[]): Requirement[] {
  return lines
    .filter((l) => l.missing > 0)
    .map((l) => ({ productId: l.productId, name: l.name, category: l.category, quantity: l.missing, unit: l.unit }));
}

export function entriesForDay(entries: MealEntry[], date: string): MealEntry[] {
  return entries.filter((e) => e.date === date);
}
