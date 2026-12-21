import { useState } from 'react';
import { Button, Input, Sheet } from '../../components/ui';
import { quickStep } from '../../services/stockService';
import type { Product } from '../../types';
import { formatQuantity, round } from '../../utils/units';

type Mode = 'buy' | 'use' | 'set';
const MODES: { id: Mode; label: string }[] = [
  { id: 'buy', label: 'Compra (+)' },
  { id: 'use', label: 'Consumo (−)' },
  { id: 'set', label: 'Cantidad exacta' },
];

/** Hoja rápida para registrar una compra, un consumo o fijar la cantidad exacta. */
export function QuickAdjustSheet({
  product,
  onAdjust,
  onSet,
  onClose,
}: {
  product: Product;
  onAdjust(delta: number): void;
  onSet(quantity: number): void;
  onClose(): void;
}) {
  const [mode, setMode] = useState<Mode>('buy');
  const [value, setValue] = useState(String(mode === 'set' ? product.quantity : quickStep(product)));
  const amount = Number(value.replace(',', '.'));
  const valid = value.trim() !== '' && Number.isFinite(amount) && amount >= 0 && (mode === 'set' || amount > 0);

  const pick = (m: Mode) => {
    setMode(m);
    setValue(String(m === 'set' ? product.quantity : quickStep(product)));
  };
  const result = mode === 'buy' ? product.quantity + amount : mode === 'use' ? Math.max(0, product.quantity - amount) : amount;

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    if (mode === 'set') onSet(amount);
    else onAdjust(mode === 'buy' ? amount : -amount);
    onClose();
  };

  return (
    <Sheet title={product.name} onClose={onClose}>
      <form onSubmit={apply} className="flex flex-col gap-4">
        <p className="text-sm text-slate-500">Stock actual: <strong>{formatQuantity(product.quantity, product.unit)}</strong></p>
        <div role="radiogroup" aria-label="Tipo de movimiento" className="grid grid-cols-3 gap-2">
          {MODES.map((m) => (
            <Button key={m.id} variant={mode === m.id ? 'primary' : 'secondary'} size="sm" role="radio" aria-checked={mode === m.id} onClick={() => pick(m.id)}>
              {m.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Input
            aria-label={`Cantidad en ${product.unit}`}
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="text-center text-lg"
            autoFocus
          />
          <span className="w-12 text-slate-500">{product.unit}</span>
        </div>
        {valid && <p className="text-center text-sm text-slate-600">Quedarán: <strong>{formatQuantity(round(result), product.unit)}</strong></p>}
        <Button type="submit" disabled={!valid}>Aplicar</Button>
      </form>
    </Sheet>
  );
}
