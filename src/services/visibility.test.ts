import { describe, expect, it } from 'vitest';
import { isVisible } from './visibility';

describe('visibilidad de datos base', () => {
  it('oculta lo oculto y los datos base si se desactivan', () => {
    expect(isVisible({ base: true }, { showBaseData: true })).toBe(true);
    expect(isVisible({ base: true }, { showBaseData: false })).toBe(false);
    expect(isVisible({}, { showBaseData: false })).toBe(true);
    expect(isVisible({ hidden: true }, { showBaseData: true })).toBe(false);
  });
});
