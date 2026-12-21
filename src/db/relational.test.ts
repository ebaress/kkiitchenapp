import { describe, expect, it } from 'vitest';
import { emptySettings } from './defaults';
import { fromTables, toTables } from './relational';
import { buildSeedData } from './seed';

describe('esquema relacional', () => {
  it('ida y vuelta sin pérdida', () => {
    const data = buildSeedData();
    const again = fromTables(JSON.parse(JSON.stringify(toTables(data))), emptySettings);
    const sort = <T extends { id: string }>(a: T[]) => [...a].sort((x, y) => x.id.localeCompare(y.id));
    expect(sort(again.products)).toEqual(sort(data.products));
    expect(sort(again.recipes).map((r) => ({ ...r, tags: [...r.tags].sort() }))).toEqual(sort(data.recipes).map((r) => ({ ...r, tags: [...r.tags].sort() })));
  });
  it('las claves foráneas apuntan a filas existentes', () => {
    const t = toTables(buildSeedData());
    const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
    expect(t.products.every((p) => ids(t.product_categories).has(p.category_id) && ids(t.locations).has(p.location_id))).toBe(true);
    expect(t.recipe_ingredients.every((i) => !i.product_id || ids(t.products).has(i.product_id))).toBe(true);
  });
});
