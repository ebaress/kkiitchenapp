import type { Product, Requirement, ShoppingItem, ShoppingList, ShoppingSource } from '../types';
import { newId } from '../utils/id';
import { areCompatible, convert, round, roundUpPurchase } from '../utils/units';
import { getStockStatus } from './stockService';

/**
 * Cantidad recomendada: si el producto está por debajo del mínimo, lo necesario
 * para alcanzar el máximo. En cualquier otro caso, 0.
 */
export function suggestedPurchaseQuantity(p: Product): number {
  const status = getStockStatus(p);
  if (status !== 'low' && status !== 'out') return 0;
  const missing = p.max - p.quantity;
  return missing > 0 ? roundUpPurchase(missing, p.unit) : 0;
}

/** Elementos de compra generados desde el inventario (agotados primero). */
export function generateAutoItems(products: Product[]): ShoppingItem[] {
  return products
    .map((p) => ({ p, qty: suggestedPurchaseQuantity(p) }))
    .filter(({ qty }) => qty > 0)
    .map(({ p, qty }): ShoppingItem => ({
      id: newId('si'),
      productId: p.id,
      name: p.name,
      category: p.category,
      quantity: qty,
      unit: p.unit,
      urgent: getStockStatus(p) === 'out',
      checked: false,
      source: 'auto',
    }))
    .sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.name.localeCompare(b.name, 'es'));
}

/**
 * Añade una necesidad a la lista sin duplicar: si el producto ya está (sin comprar)
 * se conserva la mayor cantidad entre la existente y la nueva.
 */
export function addRequirement(
  items: ShoppingItem[],
  req: Requirement,
  source: ShoppingSource,
  urgent = false,
): ShoppingItem[] {
  const existing = items.find(
    (i) =>
      !i.checked &&
      (req.productId ? i.productId === req.productId : !i.productId && i.name.toLowerCase() === req.name.toLowerCase()),
  );
  if (existing) {
    const asExisting = convert(req.quantity, req.unit, existing.unit);
    if (asExisting === null) {
      // Unidades incompatibles: se deja una entrada separada.
      return [...items, makeItem(req, source, urgent)];
    }
    const quantity = roundUpPurchase(Math.max(existing.quantity, asExisting), existing.unit);
    return items.map((i) =>
      i.id === existing.id ? { ...i, quantity, urgent: i.urgent || urgent, source: i.source === 'auto' ? source : i.source } : i,
    );
  }
  return [...items, makeItem(req, source, urgent)];
}

function makeItem(req: Requirement, source: ShoppingSource, urgent: boolean): ShoppingItem {
  return {
    id: newId('si'),
    productId: req.productId,
    name: req.name,
    category: req.category ?? 'Otros',
    quantity: roundUpPurchase(req.quantity, req.unit),
    unit: req.unit,
    urgent,
    checked: false,
    source,
  };
}

/**
 * Regenera la lista desde el inventario: sustituye los elementos automáticos sin comprar,
 * respeta los manuales/comprados y fusiona sin duplicar.
 */
export function regenerateList(list: ShoppingList, products: Product[]): ShoppingList {
  const kept = list.items.filter((i) => i.source !== 'auto' || i.checked);
  const byId = new Map(products.map((p) => [p.id, p]));
  let items = kept;
  for (const auto of generateAutoItems(products)) {
    items = addRequirement(
      items,
      { productId: auto.productId, name: auto.name, category: auto.category, quantity: auto.quantity, unit: auto.unit },
      'auto',
      auto.urgent,
    );
  }
  // Elementos vinculados a un producto que ya no necesita reposición y no son manuales siguen fuera.
  items = items.filter((i) => !i.productId || byId.has(i.productId) || i.source === 'manual');
  return { ...list, items };
}

/**
 * Aplica (o revierte) la compra de un elemento sobre el inventario.
 * Devuelve el producto actualizado o null si no procede.
 */
export function applyPurchaseToProduct(item: ShoppingItem, product: Product | undefined, sign: 1 | -1): Product | null {
  if (!product || !areCompatible(item.unit, product.unit)) return null;
  const amount = convert(item.quantity, item.unit, product.unit) ?? 0;
  return { ...product, quantity: Math.max(0, round(product.quantity + sign * amount)) };
}

export function groupByCategory(items: ShoppingItem[]): [string, ShoppingItem[]][] {
  const map = new Map<string, ShoppingItem[]>();
  for (const i of items) map.set(i.category, [...(map.get(i.category) ?? []), i]);
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
}
