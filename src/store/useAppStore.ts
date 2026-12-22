import { create } from 'zustand';
import { IndexedDbRepository } from '../db/indexedDbRepository';
import type { KitchenRepository } from '../db/repository';
import { emptySettings } from '../db/defaults';
import { isConfigured, loadConfig, loadFromPublished, saveToRepo } from '../services/githubSync';
import { consumeRecipe } from '../services/recipeService';
import { visibleOnly } from '../services/visibility';
import { adjustQuantity } from '../services/stockService';
import {
  addRequirement,
  applyPurchaseToProduct,
  regenerateList,
} from '../services/shoppingService';
import type {
  MealEntry,
  MealSlot,
  Product,
  Recipe,
  Requirement,
  Settings,
  ShoppingItem,
  ShoppingList,
  ShoppingSource,
} from '../types';
import { newId } from '../utils/id';

export const repository: KitchenRepository = new IndexedDbRepository();

interface AppState {
  ready: boolean;
  error: string | null;
  products: Product[];
  recipes: Recipe[];
  shoppingLists: ShoppingList[];
  mealPlan: MealEntry[];
  settings: Settings;

  /** Hay cambios locales que aún no están en el repositorio. */
  dirty: boolean;
  sync: { state: 'idle' | 'working' | 'done' | 'error'; message: string };
  saveToRepository(): Promise<void>;
  loadFromRepository(): Promise<void>;

  init(): Promise<void>;
  dismissError(): void;

  saveProduct(p: Product): void;
  deleteProduct(id: string): void;
  adjustProduct(id: string, delta: number): void;
  setProductQuantity(id: string, quantity: number): void;

  saveRecipe(r: Recipe): void;
  deleteRecipe(id: string): void;
  cookRecipe(id: string, servings?: number): void;

  generateShoppingList(): void;
  addShoppingRequirements(reqs: Requirement[], source: ShoppingSource): void;
  updateShoppingItem(id: string, patch: Partial<ShoppingItem>): void;
  removeShoppingItem(id: string): void;
  toggleShoppingItem(id: string): void;
  archiveShoppingList(): void;
  restoreShoppingList(id: string): void;
  deleteShoppingList(id: string): void;

  addMeal(date: string, slot: MealSlot, recipeId: string, servings: number): void;
  removeMeal(id: string): void;

  updateSettings(patch: Partial<Settings>): void;
  resetDemoData(): Promise<void>;
  clearAllData(): Promise<void>;
}

const listName = () => `Lista del ${new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' }).format(new Date())}`;
const newList = (): ShoppingList => ({ id: newId('sl'), name: listName(), createdAt: new Date().toISOString(), archived: false, items: [] });

const DIRTY_KEY = 'kitchenstock.dirty';

export const selectActiveList = (s: Pick<AppState, 'shoppingLists'>): ShoppingList | undefined =>
  s.shoppingLists.find((l) => !l.archived);

export const useAppStore = create<AppState>((set, get) => {
  /** Ejecuta una escritura en el repositorio y muestra el error si falla. */
  const persist = (op: () => Promise<unknown>) => {
    localStorage.setItem(DIRTY_KEY, '1');
    set({ dirty: true });
    op().catch((e: unknown) => set({ error: `No se pudo guardar: ${e instanceof Error ? e.message : String(e)}` }));
  };

  /** Devuelve la lista activa (creándola si no existe) y una función para reemplazarla. */
  const withActiveList = (fn: (list: ShoppingList) => ShoppingList) => {
    const lists = get().shoppingLists;
    const current = selectActiveList({ shoppingLists: lists }) ?? newList();
    const next = fn(current);
    set({ shoppingLists: lists.some((l) => l.id === next.id) ? lists.map((l) => (l.id === next.id ? next : l)) : [...lists, next] });
    persist(() => repository.saveShoppingLists([next]));
  };

  const applyData = (d: Awaited<ReturnType<KitchenRepository['load']>>) =>
    set({ products: d.products, recipes: d.recipes, shoppingLists: d.shoppingLists, mealPlan: d.mealPlan, settings: d.settings });

  const saveProducts = (items: Product[]) => {
    const byId = new Map(items.map((i) => [i.id, i]));
    set({ products: get().products.map((p) => byId.get(p.id) ?? p) });
    persist(() => repository.saveProducts(items));
  };

  return {
    ready: false,
    error: null,
    dirty: localStorage.getItem(DIRTY_KEY) === '1',
    sync: { state: 'idle', message: '' },
    products: [],
    recipes: [],
    shoppingLists: [],
    mealPlan: [],
    settings: { ...emptySettings },

    async init() {
      try {
        applyData(await repository.load());
        set({ ready: true });
      } catch (e) {
        set({ ready: true, error: `No se pudieron cargar los datos: ${e instanceof Error ? e.message : String(e)}` });
      }
    },
    dismissError: () => set({ error: null }),

    saveProduct(p) {
      const exists = get().products.some((x) => x.id === p.id);
      set({ products: exists ? get().products.map((x) => (x.id === p.id ? p : x)) : [...get().products, p] });
      persist(() => repository.saveProducts([p]));
    },
    deleteProduct(id) {
      set({ products: get().products.filter((p) => p.id !== id) });
      persist(() => repository.deleteProduct(id));
    },
    adjustProduct(id, delta) {
      const p = get().products.find((x) => x.id === id);
      if (p) saveProducts([adjustQuantity(p, delta)]);
    },
    setProductQuantity(id, quantity) {
      const p = get().products.find((x) => x.id === id);
      if (p) saveProducts([{ ...p, quantity: Math.max(0, quantity) }]);
    },

    saveRecipe(r) {
      const exists = get().recipes.some((x) => x.id === r.id);
      set({ recipes: exists ? get().recipes.map((x) => (x.id === r.id ? r : x)) : [...get().recipes, r] });
      persist(() => repository.saveRecipes([r]));
    },
    deleteRecipe(id) {
      const removed = get().mealPlan.filter((m) => m.recipeId === id);
      set({ recipes: get().recipes.filter((r) => r.id !== id), mealPlan: get().mealPlan.filter((m) => m.recipeId !== id) });
      persist(async () => {
        await repository.deleteRecipe(id);
        await Promise.all(removed.map((m) => repository.deleteMeal(m.id)));
      });
    },
    cookRecipe(id, servings) {
      const r = get().recipes.find((x) => x.id === id);
      if (r) saveProducts(consumeRecipe(r, get().products, servings));
    },

    generateShoppingList() {
      withActiveList((list) => regenerateList(list, visibleOnly(get().products, get().settings)));
    },
    addShoppingRequirements(reqs, source) {
      withActiveList((list) => ({
        ...list,
        items: reqs.reduce(
          (items, r) => addRequirement(items, r, source, get().products.find((p) => p.id === r.productId)?.quantity === 0),
          list.items,
        ),
      }));
    },
    updateShoppingItem(id, patch) {
      withActiveList((list) => ({ ...list, items: list.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
    },
    removeShoppingItem(id) {
      withActiveList((list) => ({ ...list, items: list.items.filter((i) => i.id !== id) }));
    },
    toggleShoppingItem(id) {
      const list = selectActiveList(get());
      const item = list?.items.find((i) => i.id === id);
      if (!item) return;
      const checked = !item.checked;
      let stockApplied = item.stockApplied;
      const product = item.productId ? get().products.find((p) => p.id === item.productId) : undefined;
      if (checked && get().settings.autoUpdateStockOnPurchase && !item.stockApplied) {
        const updated = applyPurchaseToProduct(item, product, 1);
        if (updated) {
          saveProducts([updated]);
          stockApplied = true;
        }
      } else if (!checked && item.stockApplied) {
        const updated = applyPurchaseToProduct(item, product, -1);
        if (updated) saveProducts([updated]);
        stockApplied = false;
      }
      withActiveList((l) => ({ ...l, items: l.items.map((i) => (i.id === id ? { ...i, checked, stockApplied } : i)) }));
    },
    archiveShoppingList() {
      const list = selectActiveList(get());
      if (list) withActiveList((l) => ({ ...l, archived: true }));
    },
    restoreShoppingList(id) {
      const lists = get().shoppingLists;
      const active = selectActiveList({ shoppingLists: lists });
      const next = lists.map((l) => (l.id === id ? { ...l, archived: false } : l.id === active?.id ? { ...l, archived: true } : l));
      set({ shoppingLists: next });
      persist(() => repository.saveShoppingLists(next.filter((l) => l.id === id || l.id === active?.id)));
    },
    deleteShoppingList(id) {
      set({ shoppingLists: get().shoppingLists.filter((l) => l.id !== id) });
      persist(() => repository.deleteShoppingList(id));
    },

    addMeal(date, slot, recipeId, servings) {
      const entry: MealEntry = { id: newId('meal'), date, slot, recipeId, servings };
      set({ mealPlan: [...get().mealPlan, entry] });
      persist(() => repository.saveMeals([entry]));
    },
    removeMeal(id) {
      set({ mealPlan: get().mealPlan.filter((m) => m.id !== id) });
      persist(() => repository.deleteMeal(id));
    },

    updateSettings(patch) {
      const settings = { ...get().settings, ...patch };
      set({ settings });
      persist(() => repository.saveSettings(settings));
    },
    async saveToRepository() {
      const config = loadConfig();
      if (!isConfigured(config)) return set({ sync: { state: 'error', message: 'Configura el token de GitHub en Configuración.' } });
      set({ sync: { state: 'working', message: 'Guardando en el repositorio…' } });
      try {
        const { products, recipes, shoppingLists, mealPlan, settings } = get();
        const changed = await saveToRepo(config, { products, recipes, shoppingLists, mealPlan, settings });
        localStorage.removeItem(DIRTY_KEY);
        set({
          dirty: false,
          sync: { state: 'done', message: changed ? 'Guardado en el repositorio. La app se actualizará sola en ~1 minuto.' : 'No había cambios que guardar.' },
        });
      } catch (e) {
        set({ sync: { state: 'error', message: e instanceof Error ? e.message : 'No se pudo guardar' } });
      }
    },
    async loadFromRepository() {
      set({ sync: { state: 'working', message: 'Descargando datos del repositorio…' } });
      try {
        const data = await loadFromPublished();
        await repository.replace(data);
        applyData(data);
        localStorage.removeItem(DIRTY_KEY);
        set({ dirty: false, sync: { state: 'done', message: 'Datos cargados desde el repositorio.' } });
      } catch (e) {
        set({ sync: { state: 'error', message: e instanceof Error ? e.message : 'No se pudo cargar' } });
      }
    },
    async resetDemoData() {
      applyData(await repository.reset());
      localStorage.setItem(DIRTY_KEY, '1');
      set({ dirty: true });
    },
    async clearAllData() {
      applyData(await repository.clear());
      localStorage.setItem(DIRTY_KEY, '1');
      set({ dirty: true });
    },
  };
});
