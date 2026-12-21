import { AlertTriangle, ArrowUpFromLine, CheckCircle2, PackageX } from 'lucide-react';
import { Badge } from '../../components/ui';
import type { StockStatus } from '../../types';

const CONFIG = {
  out: { tone: 'red', label: 'Agotado', Icon: PackageX },
  low: { tone: 'amber', label: 'Stock bajo', Icon: AlertTriangle },
  ok: { tone: 'green', label: 'Correcto', Icon: CheckCircle2 },
  over: { tone: 'blue', label: 'Excedido', Icon: ArrowUpFromLine },
} as const;

export const STATUS_LABELS: Record<StockStatus, string> = { out: 'Agotado', low: 'Stock bajo', ok: 'Correcto', over: 'Excedido' };

export function StockBadge({ status }: { status: StockStatus }) {
  const { tone, label, Icon } = CONFIG[status];
  return (
    <Badge tone={tone}>
      <Icon size={12} aria-hidden /> {label}
    </Badge>
  );
}
