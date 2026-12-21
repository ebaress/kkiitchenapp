import { describe, expect, it } from 'vitest';
import { adjustQuantity, filterAndSortProducts, getStockStatus, validateProduct } from './stockService';
import { product } from './fixtures';

describe('estado del stock', () => {
  const base = { min: 2, max: 5 };
  it('detecta agotado, bajo, correcto y excedido', () => {
    expect(getStockStatus({ ...base, quantity: 0 })).toBe('out');
    expect(getStockStatus({ ...base, quantity: 1 })).toBe('low');
    expect(getStockStatus({ ...base, quantity: 2 })).toBe('ok');
    expect(getStockStatus({ ...base, quantity: 5 })).toBe('ok');
    expect(getStockStatus({ ...base, quantity: 6 })).toBe('over');
  });
  it('no permite cantidades negativas', () => {
    expect(adjustQuantity(product({ id: 'a', quantity: 1 }), -5).quantity).toBe(0);
    expect(adjustQuantity(product({ id: 'a', quantity: 0.1 }), 0.2).quantity).toBe(0.3);
  });
  it('filtra sin acentos y ordena por estado', () => {
    const ps = [
      product({ id: 'a', name: 'Pimiento', quantity: 5, min: 1, max: 9 }),
      product({ id: 'b', name: 'Plátano', quantity: 0, min: 1, max: 9 }),
    ];
    expect(filterAndSortProducts(ps, { search: 'platano' }).map((p) => p.id)).toEqual(['b']);
    expect(filterAndSortProducts(ps, { sort: 'status' }).map((p) => p.id)).toEqual(['b', 'a']);
  });
  it('valida máximo >= mínimo', () => {
    expect(validateProduct({ name: 'x', category: 'c', location: 'l', quantity: 1, min: 5, max: 2 }).max).toBeDefined();
  });
});
