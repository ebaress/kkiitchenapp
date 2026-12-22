import { describe, expect, it } from 'vitest';
import type { ShoppingList } from '../types';
import { listToHtml, listToText } from './shoppingExport';

const list: ShoppingList = {
  id: 'sl1',
  name: 'Compra <semana>',
  createdAt: '2026-01-01',
  archived: true,
  items: [
    { id: 'a', name: 'Leche', category: 'Lácteos', quantity: 4, unit: 'l', urgent: true, checked: false, source: 'auto' },
    { id: 'b', name: 'Pan', category: 'Panadería', quantity: 1, unit: 'ud', urgent: false, checked: true, source: 'manual' },
  ],
};

describe('exportación de listas', () => {
  it('genera texto con casillas por categoría', () => {
    const t = listToText(list);
    expect(t).toContain('☐ Leche');
    expect(t).toContain('☑ Pan');
    expect(t).toContain('LÁCTEOS');
  });
  it('escapa HTML y crea una casilla por producto', () => {
    const h = listToHtml(list);
    expect(h).toContain('Compra &#60;semana&#62;');
    expect(h.match(/type="checkbox"/g)).toHaveLength(2);
  });
});
