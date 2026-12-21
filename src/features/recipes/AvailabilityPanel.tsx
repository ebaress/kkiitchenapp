import { CheckCircle2, ShoppingCart, XCircle } from 'lucide-react';
import { Badge, Button, type Tone } from '../../components/ui';
import type { AvailabilityStatus, IngredientCheck, RecipeAvailability } from '../../types';
import { formatQuantity } from '../../utils/units';

const STATUS: Record<AvailabilityStatus, { tone: Tone; label: string }> = {
  ready: { tone: 'green', label: 'Puedes cocinarla ahora' },
  almost: { tone: 'amber', label: 'Te falta algún ingrediente' },
  far: { tone: 'red', label: 'Necesitas comprar varios ingredientes' },
};

export const AvailabilityBadge = ({ status }: { status: AvailabilityStatus }) => (
  <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>
);

export function missingText(c: IngredientCheck): string {
  const { ingredient: i } = c;
  if (c.state === 'incompatible') return `${i.name}: unidades incompatibles con tu stock (necesitas ${formatQuantity(c.needed, i.unit)})`;
  return `${i.name}: faltan ${formatQuantity(c.missing, i.unit)}`;
}

/** Detalle de ingredientes disponibles / insuficientes, con acción de añadir lo que falta a la compra. */
export function AvailabilityPanel({ availability, onAddMissing }: { availability: RecipeAvailability; onAddMissing?: () => void }) {
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <AvailabilityBadge status={availability.status} />
        {onAddMissing && availability.missingChecks.length > 0 && (
          <Button size="sm" variant="secondary" onClick={onAddMissing}>
            <ShoppingCart size={16} /> Añadir lo que falta
          </Button>
        )}
      </div>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {availability.checks.map((c) => (
          <li key={c.ingredient.name + c.ingredient.unit} className="flex items-center gap-2 px-3 py-2 text-sm">
            {c.state === 'ok' ? <CheckCircle2 size={18} className="shrink-0 text-emerald-600" aria-label="Disponible" /> : <XCircle size={18} className="shrink-0 text-red-500" aria-label="Insuficiente" />}
            <span className="flex-1">{c.ingredient.name}</span>
            <span className="text-slate-500">
              {c.state === 'ok'
                ? `${formatQuantity(c.needed, c.ingredient.unit)} ✓`
                : c.state === 'incompatible'
                  ? 'unidad incompatible'
                  : `tienes ${formatQuantity(c.available, c.ingredient.unit)} de ${formatQuantity(c.needed, c.ingredient.unit)}`}
            </span>
          </li>
        ))}
      </ul>
      {availability.missingChecks.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm text-red-700">
          {availability.missingChecks.map((c) => <li key={c.ingredient.name + c.ingredient.unit}>{missingText(c)}</li>)}
        </ul>
      )}
    </div>
  );
}
