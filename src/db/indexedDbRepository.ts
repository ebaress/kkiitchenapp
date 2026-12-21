import type { MealEntry, Product, Recipe, Settings, ShoppingList } from '../types';
import { emptySettings } from './defaults';
import type { AppData, KitchenRepository } from './repository';
import { buildSeedData, emptyData } from './seed';

const DB_NAME = 'kitchenstock';
const DB_VERSION = 1;
const STORES = ['products', 'recipes', 'shoppingLists', 'mealPlan'] as const;
type StoreName = (typeof STORES)[number] | 'meta';

const req = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const done = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

/** Persistencia en IndexedDB: un object store por entidad, clave `id`. */
export class IndexedDbRepository implements KitchenRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private db(): Promise<IDBDatabase> {
    this.dbPromise ??= new Promise((resolve, reject) => {
      const open = indexedDB.open(DB_NAME, DB_VERSION);
      open.onupgradeneeded = () => {
        for (const s of STORES) open.result.createObjectStore(s, { keyPath: 'id' });
        open.result.createObjectStore('meta');
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    return this.dbPromise;
  }

  private async put(store: StoreName, items: { id: string }[]): Promise<void> {
    const tx = (await this.db()).transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    items.forEach((i) => os.put(i));
    await done(tx);
  }

  private async remove(store: StoreName, id: string): Promise<void> {
    const tx = (await this.db()).transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    await done(tx);
  }

  private async all<T>(store: StoreName): Promise<T[]> {
    return req((await this.db()).transaction(store).objectStore(store).getAll()) as Promise<T[]>;
  }

  replace = (data: AppData) => this.replaceAll(data);

  private async replaceAll(data: AppData): Promise<void> {
    const tx = (await this.db()).transaction([...STORES, 'meta'], 'readwrite');
    for (const s of STORES) tx.objectStore(s).clear();
    data.products.forEach((i) => tx.objectStore('products').put(i));
    data.recipes.forEach((i) => tx.objectStore('recipes').put(i));
    data.shoppingLists.forEach((i) => tx.objectStore('shoppingLists').put(i));
    data.mealPlan.forEach((i) => tx.objectStore('mealPlan').put(i));
    tx.objectStore('meta').put(data.settings, 'settings');
    tx.objectStore('meta').put(true, 'seeded');
    await done(tx);
  }

  async load(): Promise<AppData> {
    const db = await this.db();
    const seeded = await req(db.transaction('meta').objectStore('meta').get('seeded'));
    if (!seeded) {
      const seed = buildSeedData();
      await this.replaceAll(seed);
      return seed;
    }
    const stored = await req(db.transaction('meta').objectStore('meta').get('settings'));
    return {
      products: await this.all<Product>('products'),
      recipes: await this.all<Recipe>('recipes'),
      shoppingLists: await this.all<ShoppingList>('shoppingLists'),
      mealPlan: await this.all<MealEntry>('mealPlan'),
      settings: { ...emptySettings, ...(stored as Settings | undefined) },
    };
  }

  saveProducts = (items: Product[]) => this.put('products', items);
  deleteProduct = (id: string) => this.remove('products', id);
  saveRecipes = (items: Recipe[]) => this.put('recipes', items);
  deleteRecipe = (id: string) => this.remove('recipes', id);
  saveShoppingLists = (items: ShoppingList[]) => this.put('shoppingLists', items);
  deleteShoppingList = (id: string) => this.remove('shoppingLists', id);
  saveMeals = (items: MealEntry[]) => this.put('mealPlan', items);
  deleteMeal = (id: string) => this.remove('mealPlan', id);

  async saveSettings(settings: Settings): Promise<void> {
    const tx = (await this.db()).transaction('meta', 'readwrite');
    tx.objectStore('meta').put(settings, 'settings');
    await done(tx);
  }

  async reset(): Promise<AppData> {
    const seed = buildSeedData();
    await this.replaceAll(seed);
    return seed;
  }

  async clear(): Promise<AppData> {
    const data = emptyData();
    await this.replaceAll(data);
    return data;
  }
}
