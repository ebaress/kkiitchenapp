import { Check, Trash2 } from 'lucide-react';
import { Badge } from '../../components/ui';
import type { ShoppingItem } from '../../types';

export function ShoppingItemRow({
  item,
  onToggle,
  onQuantity,
  onRemove,
}: {
  item: ShoppingItem;
  onToggle(): void;
  onQuantity(q: number): void;
  onRemove(): void;
}) {
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <button
        role="checkbox"
        aria-checked={item.checked}
        aria-label={`Marcar ${item.name} como comprado`}
        onClick={onToggle}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${item.checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}
      >
        {item.checked && <Check size={18} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-medium ${item.checked ? 'text-slate-400 line-through' : ''}`}>{item.name}</p>
        {item.urgent && !item.checked && <Badge tone="red">Prioritario</Badge>}
      </div>
      <input
        type="number"
        min="0"
        step="any"
        inputMode="decimal"
        aria-label={`Cantidad de ${item.name}`}
        defaultValue={item.quantity}
        key={item.quantity}
        disabled={item.checked}
        onChange={(e) => {
          const q = Number(e.target.value);
          if (q > 0) onQuantity(q);
        }}
        className="h-10 w-20 rounded-lg border border-slate-200 px-2 text-right disabled:bg-transparent disabled:text-slate-400"
      />
      <span className="w-8 text-sm text-slate-500">{item.unit}</span>
      <button onClick={onRemove} aria-label={`Eliminar ${item.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600">
        <Trash2 size={18} />
      </button>
    </li>
  );
}
