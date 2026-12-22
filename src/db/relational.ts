import type { Difficulty, MealEntry, MealSlot, Product, Recipe, RecipeCategory, Settings, ShoppingList, ShoppingSource, Unit } from '../types';
import type { AppData } from './repository';
import { UNITS, unitDimension, unitFactor, unitName } from '../utils/units';

/**
 * Esquema relacional (una tabla = un archivo JSON en `public/db/`). Replica lo que sería
 * la base de datos real: claves foráneas por id, nombres en snake_case, filas ordenadas por id.
 */
export interface UnitRow { code: Unit; name: string; dimension: string; factor_to_base: number }
export interface ProductCategoryRow { id: string; name: string }
export interface LocationRow { id: string; name: string }
export interface ProductRow {
  id: string; name: string; category_id: string; location_id: string; quantity: number; unit: Unit;
  min_stock: number; max_stock: number; expiry_date: string | null; notes: string | null;
  is_base: boolean; hidden: boolean;
}
export interface RecipeRow {
  id: string; name: string; description: string; emoji: string | null; image_url: string | null;
  servings: number; prep_time_min: number; difficulty: Difficulty; category: RecipeCategory;
  is_base: boolean; hidden: boolean;
}
export interface RecipeIngredientRow { id: string; recipe_id: string; position: number; product_id: string | null; name: string; quantity: number; unit: Unit }
export interface RecipeStepRow { id: string; recipe_id: string; position: number; text: string }
export interface TagRow { id: string; name: string }
export interface RecipeTagRow { recipe_id: string; tag_id: string }
export interface ShoppingListRow { id: string; name: string; created_at: string; archived: boolean }
export interface ShoppingListItemRow {
  id: string; list_id: string; position: number; product_id: string | null; name: string; category: string;
  quantity: number; unit: Unit; urgent: boolean; checked: boolean; source: ShoppingSource; stock_applied: boolean;
}
export interface MealPlanRow { id: string; date: string; slot: MealSlot; recipe_id: string; servings: number }
export interface SettingRow { key: string; value: string | number | boolean }

export interface Tables {
  units: UnitRow[];
  product_categories: ProductCategoryRow[];
  locations: LocationRow[];
  products: ProductRow[];
  recipes: RecipeRow[];
  recipe_ingredients: RecipeIngredientRow[];
  recipe_steps: RecipeStepRow[];
  tags: TagRow[];
  recipe_tags: RecipeTagRow[];
  shopping_lists: ShoppingListRow[];
  shopping_list_items: ShoppingListItemRow[];
  meal_plan: MealPlanRow[];
  settings: SettingRow[];
}
export type TableName = keyof Tables;
export const TABLE_NAMES: TableName[] = [
  'units', 'product_categories', 'locations', 'products', 'recipes', 'recipe_ingredients', 'recipe_steps',
  'tags', 'recipe_tags', 'shopping_lists', 'shopping_list_items', 'meal_plan', 'settings',
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

const byKey = <T,>(rows: T[], key: (r: T) => string): T[] => [...rows].sort((a, b) => key(a).localeCompare(key(b)));
const nameIndex = (rows: { id: string; name: string }[]) => new Map(rows.map((r) => [r.id, r.name]));

/** Aplicación → tablas. */
export function toTables(d: AppData): Tables {
  const categories = new Map<string, string>();
  const locations = new Map<string, string>();
  const tags = new Map<string, string>();
  d.products.forEach((p) => {
    categories.set(`cat-${slug(p.category)}`, p.category);
    locations.set(`loc-${slug(p.location)}`, p.location);
  });
  d.recipes.forEach((r) => r.tags.forEach((t) => tags.set(`tag-${slug(t)}`, t)));
  const rows = (m: Map<string, string>) => [...m].map(([id, name]) => ({ id, name }));

  const idOf = (prefix: string, name: string) => `${prefix}-${slug(name)}`;
  const t: Tables = {
    units: UNITS.map((code) => ({ code, name: unitName(code), dimension: unitDimension(code), factor_to_base: unitFactor(code) })),
    product_categories: rows(categories),
    locations: rows(locations),
    products: d.products.map((p) => ({
      id: p.id, name: p.name, category_id: idOf('cat', p.category), location_id: idOf('loc', p.location),
      quantity: p.quantity, unit: p.unit, min_stock: p.min, max_stock: p.max,
      expiry_date: p.expiryDate ?? null, notes: p.notes ?? null, is_base: !!p.base, hidden: !!p.hidden,
    })),
    recipes: d.recipes.map((r) => ({
      id: r.id, name: r.name, description: r.description, emoji: r.emoji ?? null, image_url: r.image ?? null,
      servings: r.servings, prep_time_min: r.prepTime, difficulty: r.difficulty, category: r.category,
      is_base: !!r.base, hidden: !!r.hidden,
    })),
    recipe_ingredients: d.recipes.flatMap((r) =>
      r.ingredients.map((i, n) => ({ id: `${r.id}-ing-${n + 1}`, recipe_id: r.id, position: n + 1, product_id: i.productId ?? null, name: i.name, quantity: i.quantity, unit: i.unit })),
    ),
    recipe_steps: d.recipes.flatMap((r) => r.instructions.map((text, n) => ({ id: `${r.id}-step-${n + 1}`, recipe_id: r.id, position: n + 1, text }))),
    tags: rows(tags),
    recipe_tags: d.recipes.flatMap((r) => r.tags.map((tag) => ({ recipe_id: r.id, tag_id: idOf('tag', tag) }))),
    shopping_lists: d.shoppingLists.map((l) => ({ id: l.id, name: l.name, created_at: l.createdAt, archived: l.archived })),
    shopping_list_items: d.shoppingLists.flatMap((l) =>
      l.items.map((i, n) => ({
        id: i.id, list_id: l.id, position: n + 1, product_id: i.productId ?? null, name: i.name, category: i.category,
        quantity: i.quantity, unit: i.unit, urgent: i.urgent, checked: i.checked, source: i.source, stock_applied: !!i.stockApplied,
      })),
    ),
    meal_plan: d.mealPlan.map((m) => ({ id: m.id, date: m.date, slot: m.slot, recipe_id: m.recipeId, servings: m.servings })),
    settings: Object.entries(d.settings).map(([key, value]) => ({ key, value })),
  };

  // Orden estable para que los commits solo muestren cambios reales.
  return {
    units: t.units,
    product_categories: byKey(t.product_categories, (r) => r.id),
    locations: byKey(t.locations, (r) => r.id),
    products: byKey(t.products, (r) => r.id),
    recipes: byKey(t.recipes, (r) => r.id),
    recipe_ingredients: byKey(t.recipe_ingredients, (r) => r.recipe_id + String(r.position).padStart(4, '0')),
    recipe_steps: byKey(t.recipe_steps, (r) => r.recipe_id + String(r.position).padStart(4, '0')),
    tags: byKey(t.tags, (r) => r.id),
    recipe_tags: byKey(t.recipe_tags, (r) => r.recipe_id + r.tag_id),
    shopping_lists: byKey(t.shopping_lists, (r) => r.id),
    shopping_list_items: byKey(t.shopping_list_items, (r) => r.list_id + String(r.position).padStart(4, '0')),
    meal_plan: byKey(t.meal_plan, (r) => r.date + r.slot + r.id),
    settings: byKey(t.settings, (r) => r.key),
  };
}

/** Tablas → aplicación. */
export function fromTables(t: Tables, defaults: Settings): AppData {
  const cats = nameIndex(t.product_categories);
  const locs = nameIndex(t.locations);
  const tagNames = nameIndex(t.tags);
  const ordered = <T extends { position: number }>(rows: T[]) => [...rows].sort((a, b) => a.position - b.position);

  const products: Product[] = t.products.map((r) => ({
    id: r.id, name: r.name, category: cats.get(r.category_id) ?? 'Otros', location: locs.get(r.location_id) ?? 'Despensa',
    quantity: r.quantity, unit: r.unit, min: r.min_stock, max: r.max_stock,
    expiryDate: r.expiry_date ?? undefined, notes: r.notes ?? undefined,
    base: r.is_base || undefined, hidden: r.hidden || undefined,
  }));
  const recipes: Recipe[] = t.recipes.map((r) => ({
    id: r.id, name: r.name, description: r.description, emoji: r.emoji ?? undefined, image: r.image_url ?? undefined,
    servings: r.servings, prepTime: r.prep_time_min, difficulty: r.difficulty, category: r.category,
    base: r.is_base || undefined, hidden: r.hidden || undefined,
    ingredients: ordered(t.recipe_ingredients.filter((i) => i.recipe_id === r.id)).map((i) => ({
      productId: i.product_id ?? undefined, name: i.name, quantity: i.quantity, unit: i.unit,
    })),
    instructions: ordered(t.recipe_steps.filter((s) => s.recipe_id === r.id)).map((s) => s.text),
    tags: t.recipe_tags.filter((x) => x.recipe_id === r.id).map((x) => tagNames.get(x.tag_id) ?? '').filter(Boolean),
  }));
  const shoppingLists: ShoppingList[] = t.shopping_lists.map((l) => ({
    id: l.id, name: l.name, createdAt: l.created_at, archived: l.archived,
    items: ordered(t.shopping_list_items.filter((i) => i.list_id === l.id)).map((i) => ({
      id: i.id, productId: i.product_id ?? undefined, name: i.name, category: i.category, quantity: i.quantity,
      unit: i.unit, urgent: i.urgent, checked: i.checked, source: i.source, stockApplied: i.stock_applied || undefined,
    })),
  }));
  const mealPlan: MealEntry[] = t.meal_plan.map((m) => ({ id: m.id, date: m.date, slot: m.slot, recipeId: m.recipe_id, servings: m.servings }));
  const settings = { ...defaults, ...Object.fromEntries(t.settings.map((s) => [s.key, s.value])) } as Settings;
  return { products, recipes, shoppingLists, mealPlan, settings };
}
