import { Calendar, Minus, Pencil, Plus } from 'lucide-react';
import { Badge, Button, Card } from '../../components/ui';
import { daysToExpiry, getStockStatus, quickStep } from '../../services/stockService';
import type { Product } from '../../types';
import { today } from '../../utils/date';
import { formatQuantity } from '../../utils/units';
import { StockBadge } from './StockBadge';

const BAR = { out: 'bg-red-500', low: 'bg-amber-500', ok: 'bg-emerald-500', over: 'bg-sky-500' };

export function ProductRow({
  product,
  warningDays,
  hidden,
  onAdjust,
  onQuick,
  onEdit,
}: {
  product: Product;
  warningDays: number;
  hidden?: boolean;
  onAdjust(delta: number): void;
  onQuick(): void;
  onEdit(): void;
}) {
  const status = getStockStatus(product);
  const step = quickStep(product);
  const days = daysToExpiry(product, today());
  const pct = Math.min(100, product.max > 0 ? (product.quantity / product.max) * 100 : 0);
  return (
    <Card className="p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{product.name}</h3>
          <p className="text-xs text-slate-500">{product.category} · {product.location}</p>
        </div>
        <div className="flex items-center gap-1">
          {hidden && <Badge>Oculto</Badge>}
          <StockBadge status={status} />
          <Button variant="ghost" size="sm" className="!px-2" aria-label={`Editar ${product.name}`} onClick={onEdit}>
            <Pencil size={16} />
          </Button>
        </div>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`Stock: ${Math.round(pct)}% del máximo`}>
        <div className={`h-full ${BAR[status]}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
        <span>mín {product.min} · máx {product.max} {product.unit}</span>
        {days !== null && days <= warningDays && (
          <Badge tone={days < 0 ? 'red' : 'amber'}>
            <Calendar size={12} aria-hidden /> {days < 0 ? 'Caducado' : days === 0 ? 'Caduca hoy' : `Caduca en ${days} d`}
          </Badge>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Button variant="secondary" size="icon" aria-label={`Reducir ${product.name}`} onClick={() => onAdjust(-step)}>
          <Minus size={20} />
        </Button>
        <button
          className="flex-1 rounded-xl py-2 text-center text-lg font-semibold hover:bg-slate-50"
          onClick={onQuick}
          aria-label={`Cantidad de ${product.name}: ${formatQuantity(product.quantity, product.unit)}. Registrar compra, consumo o cantidad exacta`}
        >
          {formatQuantity(product.quantity, product.unit)}
        </button>
        <Button size="icon" aria-label={`Aumentar ${product.name}`} onClick={() => onAdjust(step)}>
          <Plus size={20} />
        </Button>
      </div>
    </Card>
  );
}
