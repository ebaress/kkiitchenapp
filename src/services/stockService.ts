import type { Product, StockStatus } from '../types';
import { daysBetween } from '../utils/date';
import { round } from '../utils/units';

/** Estado del stock: agotado, bajo (< mínimo), correcto o por encima del máximo. */
export function getStockStatus(p: Pick<Product, 'quantity' | 'min' | 'max'>): StockStatus {
  if (p.quantity <= 0) return 'out';
  if (p.quantity < p.min) return 'low';
  if (p.quantity > p.max) return 'over';
  return 'ok';
}

export const needsRestock = (p: Product): boolean => {
  const s = getStockStatus(p);
  return s === 'out' || s === 'low';
};

/** Días hasta caducar (null si no tiene fecha). */
export function daysToExpiry(p: Product, todayISO: string): number | null {
  return p.expiryDate ? daysBetween(todayISO, p.expiryDate) : null;
}

export function isExpiringSoon(p: Product, todayISO: string, warningDays: number): boolean {
  const d = daysToExpiry(p, todayISO);
  return d !== null && d <= warningDays;
}

/** Suma o resta una cantidad sin permitir valores negativos. */
export function adjustQuantity(p: Product, delta: number): Product {
  return { ...p, quantity: Math.max(0, round(p.quantity + delta)) };
}

/** Paso razonable para los botones +/- según la unidad. */
export function quickStep(p: Product): number {
  switch (p.unit) {
    case 'g':
    case 'ml':
      return 100;
    case 'kg':
    case 'l':
      return 0.5;
    default:
      return 1;
  }
}

export type SortKey = 'name' | 'quantity' | 'status';

const STATUS_ORDER: Record<StockStatus, number> = { out: 0, low: 1, over: 2, ok: 3 };

export interface ProductFilters {
  search?: string;
  category?: string;
  location?: string;
  status?: StockStatus | '';
  sort?: SortKey;
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function filterAndSortProducts(products: Product[], f: ProductFilters): Product[] {
  const q = normalize(f.search?.trim() ?? '');
  const result = products.filter(
    (p) =>
      (!q || normalize(p.name).includes(q)) &&
      (!f.category || p.category === f.category) &&
      (!f.location || p.location === f.location) &&
      (!f.status || getStockStatus(p) === f.status),
  );
  const byName = (a: Product, b: Product) => a.name.localeCompare(b.name, 'es');
  switch (f.sort ?? 'name') {
    case 'quantity':
      return result.sort((a, b) => a.quantity - b.quantity || byName(a, b));
    case 'status':
      return result.sort((a, b) => STATUS_ORDER[getStockStatus(a)] - STATUS_ORDER[getStockStatus(b)] || byName(a, b));
    default:
      return result.sort(byName);
  }
}

/** Valida un producto; devuelve mensajes de error por campo. */
export function validateProduct(p: Partial<Product>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!p.name?.trim()) e.name = 'El nombre es obligatorio';
  if (!p.category?.trim()) e.category = 'Indica una categoría';
  if (!p.location?.trim()) e.location = 'Indica una ubicación';
  if (p.quantity === undefined || Number.isNaN(p.quantity) || p.quantity < 0) e.quantity = 'Cantidad no válida';
  if (p.min === undefined || Number.isNaN(p.min) || p.min < 0) e.min = 'Mínimo no válido';
  if (p.max === undefined || Number.isNaN(p.max) || p.max < 0) e.max = 'Máximo no válido';
  else if (p.min !== undefined && p.max < p.min) e.max = 'El máximo no puede ser menor que el mínimo';
  return e;
}
