import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { IndexedDbRepository } from './indexedDbRepository';

describe('persistencia IndexedDB', () => {
  it('siembra datos iniciales y conserva los cambios del usuario entre sesiones', async () => {
    const repo = new IndexedDbRepository();
    const data = await repo.load();
    expect(data.products.length).toBeGreaterThanOrEqual(25);
    expect(data.recipes.length).toBeGreaterThanOrEqual(15);

    await repo.saveProducts([{ ...data.products[0], quantity: 42 }]);
    await repo.deleteProduct(data.products[1].id);

    const reopened = await new IndexedDbRepository().load();
    expect(reopened.products).toHaveLength(data.products.length - 1);
    expect(reopened.products.find((p) => p.id === data.products[0].id)?.quantity).toBe(42);
  });

  it('reset restaura los datos de demostración', async () => {
    const repo = new IndexedDbRepository();
    const data = await repo.reset();
    expect((await repo.load()).products).toHaveLength(data.products.length);
  });
});

describe('datos de demostración', () => {
  it('son coherentes: cada ingrediente apunta a un producto con unidad compatible', async () => {
    const { buildSeedData } = await import('./seed');
    const { areCompatible } = await import('../utils/units');
    const { products, recipes } = buildSeedData();
    for (const r of recipes)
      for (const i of r.ingredients) {
        const p = products.find((x) => x.id === i.productId);
        expect(p, `${r.id} → ${i.productId}`).toBeDefined();
        expect(areCompatible(i.unit, p!.unit), `${r.id} → ${i.productId}`).toBe(true);
      }
  });
});
