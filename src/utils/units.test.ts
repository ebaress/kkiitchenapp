import { describe, expect, it } from 'vitest';
import { areCompatible, convert, formatQuantity, roundUpPurchase } from './units';

describe('conversión de unidades', () => {
  it('convierte masa y volumen', () => {
    expect(convert(1.5, 'kg', 'g')).toBe(1500);
    expect(convert(250, 'g', 'kg')).toBe(0.25);
    expect(convert(2, 'l', 'ml')).toBe(2000);
    expect(convert(500, 'ml', 'l')).toBe(0.5);
  });
  it('misma unidad no cambia el valor', () => expect(convert(3, 'ud', 'ud')).toBe(3));
  it('rechaza unidades incompatibles', () => {
    expect(convert(1, 'kg', 'l')).toBeNull();
    expect(convert(1, 'ud', 'paq')).toBeNull();
    expect(areCompatible('g', 'ml')).toBe(false);
  });
  it('redondea compras y formatea', () => {
    expect(roundUpPurchase(1.2, 'ud')).toBe(2);
    expect(roundUpPurchase(1.234, 'l')).toBe(1.24);
    expect(formatQuantity(1.5, 'kg')).toBe('1,5 kg');
  });
});
