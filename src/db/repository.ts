import type { MealEntry, Product, Recipe, Settings, ShoppingList } from '../types';

/** Datos completos de la aplicación. */
export interface AppData {
  products: Product[];
  recipes: Recipe[];
  shoppingLists: ShoppingList[];
  mealPlan: MealEntry[];
  settings: Settings;
}

/**
 * Contrato de persistencia. La app solo depende de esta interfaz: para pasar a una
 * API REST + base de datos basta con implementar otro `KitchenRepository`.
 */
export interface KitchenRepository {
  /** Carga todo; la primera vez siembra los datos iniciales (JSON). */
  load(): Promise<AppData>;
  saveProducts(items: Product[]): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  saveRecipes(items: Recipe[]): Promise<void>;
  deleteRecipe(id: string): Promise<void>;
  saveShoppingLists(items: ShoppingList[]): Promise<void>;
  deleteShoppingList(id: string): Promise<void>;
  saveMeals(items: MealEntry[]): Promise<void>;
  deleteMeal(id: string): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  /** Restaura los datos de demostración, descartando los cambios del usuario. */
  reset(): Promise<AppData>;
  /** Sustituye todos los datos locales (p. ej. al cargar desde el repositorio). */
  replace(data: AppData): Promise<void>;
  /** Borra todo el contenido (sin datos de demo). */
  clear(): Promise<AppData>;
}
