/** Tipos de dominio de KitchenStock. Independientes de la persistencia y de la UI. */

export type Unit = 'ud' | 'g' | 'kg' | 'ml' | 'l' | 'paq' | 'lata';
export type StockStatus = 'out' | 'low' | 'ok' | 'over';

export interface Product {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: Unit;
  min: number;
  max: number;
  location: string;
  /** Fecha ISO (YYYY-MM-DD). */
  expiryDate?: string;
  notes?: string;
  /** Dato base (común a todos los usuarios, incluido en la app). */
  base?: boolean;
  /** Oculto por el usuario. */
  hidden?: boolean;
}

export type Difficulty = 'fácil' | 'media' | 'difícil';
export type RecipeCategory = 'desayuno' | 'comida' | 'cena' | 'postre' | 'snack';

export interface RecipeIngredient {
  /** Producto del inventario al que se vincula (si existe). */
  productId?: string;
  name: string;
  quantity: number;
  unit: Unit;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  emoji?: string;
  image?: string;
  servings: number;
  prepTime: number;
  difficulty: Difficulty;
  category: RecipeCategory;
  ingredients: RecipeIngredient[];
  instructions: string[];
  tags: string[];
  base?: boolean;
  hidden?: boolean;
}

export type ShoppingSource = 'auto' | 'manual' | 'recipe' | 'menu';

export interface ShoppingItem {
  id: string;
  productId?: string;
  name: string;
  category: string;
  quantity: number;
  unit: Unit;
  urgent: boolean;
  checked: boolean;
  source: ShoppingSource;
  /** true cuando la compra ya se ha sumado al inventario. */
  stockApplied?: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: string;
  archived: boolean;
  items: ShoppingItem[];
}

export type MealSlot = 'comida' | 'cena';

export interface MealEntry {
  id: string;
  date: string;
  slot: MealSlot;
  recipeId: string;
  servings: number;
}

export interface Settings {
  expiryWarningDays: number;
  autoUpdateStockOnPurchase: boolean;
  /** Mostrar los datos base (productos y recetas de ejemplo). */
  showBaseData: boolean;
}

/** Necesidad de un ingrediente (receta, menú, lista...). */
export interface Requirement {
  productId?: string;
  name: string;
  category?: string;
  quantity: number;
  unit: Unit;
}

export type IngredientState = 'ok' | 'insufficient' | 'missing' | 'incompatible';

export interface IngredientCheck {
  ingredient: RecipeIngredient;
  needed: number;
  available: number;
  missing: number;
  state: IngredientState;
}

/** ready = se puede cocinar; almost = faltan 1-2 ingredientes; far = faltan varios. */
export type AvailabilityStatus = 'ready' | 'almost' | 'far';

export interface RecipeAvailability {
  recipe: Recipe;
  servings: number;
  status: AvailabilityStatus;
  checks: IngredientCheck[];
  missingChecks: IngredientCheck[];
  /** Fracción de ingredientes disponibles (0-1). */
  coverage: number;
}

export interface RankedRecipe extends RecipeAvailability {
  score: number;
  /** Motivos por los que aprovecha productos a punto de caducar o agotarse. */
  reasons: string[];
}
