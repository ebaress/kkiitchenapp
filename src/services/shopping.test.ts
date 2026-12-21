import { describe, expect, it } from 'vitest';
import { addRequirement, applyPurchaseToProduct, generateAutoItems, regenerateList, suggestedPurchaseQuantity } from './shoppingService';
import { product } from './fixtures';

const leche = product({ id: 'leche', name: 'Leche', unit: 'l', quantity: 1, min: 2, max: 5 });

describe('lista de la compra', () => {
  it('recomienda comprar hasta el máximo (ejemplo de la leche: 4 l)', () => {
    expect(suggestedPurchaseQuantity(leche)).toBe(4);
  });
  it('no recomienda si el stock es correcto o excede el máximo', () => {
    expect(suggestedPurchaseQuantity({ ...leche, quantity: 2 })).toBe(0);
    expect(suggestedPurchaseQuantity({ ...leche, quantity: 9 })).toBe(0);
  });
  it('marca los agotados como prioritarios y los ordena primero', () => {
    const items = generateAutoItems([leche, product({ id: 'pan', name: 'Pan', quantity: 0, min: 1, max: 3 })]);
    expect(items.map((i) => [i.name, i.urgent])).toEqual([['Pan', true], ['Leche', false]]);
  });
  it('fusiona necesidades sin duplicar', () => {
    const [auto] = generateAutoItems([leche]);
    const items = addRequirement([auto], { productId: 'leche', name: 'Leche', quantity: 500, unit: 'ml' }, 'recipe');
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(4);
  });
  it('regenerar conserva manuales y no duplica', () => {
    const list = { id: 'l', name: 'L', createdAt: '', archived: false, items: [] };
    const first = regenerateList(list, [leche]);
    const manual = addRequirement(first.items, { name: 'Sal', quantity: 1, unit: 'ud' }, 'manual');
    const again = regenerateList({ ...first, items: manual }, [leche]);
    expect(again.items.map((i) => i.name).sort()).toEqual(['Leche', 'Sal']);
  });
  it('aplica la compra al inventario convirtiendo unidades', () => {
    const [item] = generateAutoItems([leche]);
    expect(applyPurchaseToProduct({ ...item, quantity: 500, unit: 'ml' }, leche, 1)?.quantity).toBe(1.5);
    expect(applyPurchaseToProduct(item, leche, -1)?.quantity).toBe(0);
  });
});
