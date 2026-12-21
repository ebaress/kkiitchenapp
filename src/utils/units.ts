import type { Unit } from '../types';

type Dimension = 'mass' | 'volume' | 'count' | 'pack' | 'can';

const UNIT_INFO: Record<Unit, { label: string; name: string; dimension: Dimension; factor: number }> = {
  ud: { label: 'ud', name: 'Unidades', dimension: 'count', factor: 1 },
  g: { label: 'g', name: 'Gramos', dimension: 'mass', factor: 1 },
  kg: { label: 'kg', name: 'Kilogramos', dimension: 'mass', factor: 1000 },
  ml: { label: 'ml', name: 'Mililitros', dimension: 'volume', factor: 1 },
  l: { label: 'l', name: 'Litros', dimension: 'volume', factor: 1000 },
  paq: { label: 'paq', name: 'Paquetes', dimension: 'pack', factor: 1 },
  lata: { label: 'lata', name: 'Latas / botes', dimension: 'can', factor: 1 },
};

export const UNITS = Object.keys(UNIT_INFO) as Unit[];
export const unitName = (u: Unit): string => UNIT_INFO[u].name;
export const unitDimension = (u: Unit): string => UNIT_INFO[u].dimension;
export const unitFactor = (u: Unit): number => UNIT_INFO[u].factor;

const EPS = 1e-6;

/** Redondea para evitar ruido de coma flotante (0.1 + 0.2). */
export const round = (n: number, decimals = 3): number => {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
};

export const areCompatible = (a: Unit, b: Unit): boolean =>
  UNIT_INFO[a].dimension === UNIT_INFO[b].dimension;

/** Convierte entre unidades compatibles (kg/g, l/ml). Devuelve null si no son compatibles. */
export function convert(quantity: number, from: Unit, to: Unit): number | null {
  if (!areCompatible(from, to)) return null;
  return round((quantity * UNIT_INFO[from].factor) / UNIT_INFO[to].factor, 6);
}

/** Compara con tolerancia numérica. */
export const gte = (a: number, b: number): boolean => a + EPS >= b;

/** Cantidad a comprar: enteros para unidades contables, 2 decimales para el resto. */
export function roundUpPurchase(quantity: number, unit: Unit): number {
  const d = UNIT_INFO[unit].dimension;
  if (d === 'count' || d === 'pack' || d === 'can') return Math.ceil(round(quantity, 6));
  return Math.ceil(round(quantity, 6) * 100) / 100;
}

export function formatQuantity(quantity: number, unit: Unit): string {
  const n = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(round(quantity, 2));
  return `${n} ${UNIT_INFO[unit].label}`;
}
