import { emptySettings } from './defaults';
import type { AppData } from './repository';
import { fromTables, TABLE_NAMES, type Tables } from './relational';

/** Tablas incluidas en el build (public/db/*.json): datos iniciales de demostración. */
const files = import.meta.glob('../../public/db/*.json', { eager: true, import: 'default' }) as Record<string, unknown[]>;

export function bundledTables(): Tables {
  return Object.fromEntries(
    TABLE_NAMES.map((n) => [n, files[`../../public/db/${n}.json`] ?? []]),
  ) as unknown as Tables;
}

/** Datos iniciales (JSON de solo lectura). */
export const buildSeedData = (): AppData => fromTables(structuredClone(bundledTables()), emptySettings);

export const emptyData = (): AppData => ({ products: [], recipes: [], shoppingLists: [], mealPlan: [], settings: { ...emptySettings } });
