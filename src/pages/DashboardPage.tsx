import { AlertTriangle, CalendarDays, CalendarClock, ChefHat, Download, Package, PackageX, ShoppingCart, Utensils, BookOpen } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, PageHeader } from '../components/ui';
import { RecipeThumb } from '../features/recipes/RecipeCard';
import { useDashboardStats } from '../hooks/useKitchen';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { daysToExpiry } from '../services/stockService';
import { today } from '../utils/date';

function Stat({ to, icon, value, label, tone }: { to: string; icon: ReactNode; value: number; label: string; tone: string }) {
  return (
    <Link to={to} className="block">
      <Card className="flex items-center gap-3 p-3 transition-colors hover:bg-slate-50">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`} aria-hidden>{icon}</div>
        <div>
          <p className="text-2xl font-bold leading-none">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{label}</p>
        </div>
      </Card>
    </Link>
  );
}

const ACTIONS = [
  { to: '/stock', label: 'Actualizar stock', icon: Package },
  { to: '/compra', label: 'Lista de la compra', icon: ShoppingCart },
  { to: '/cocinar', label: '¿Qué puedo cocinar?', icon: Utensils },
  { to: '/menus', label: 'Planificar menú', icon: CalendarDays },
  { to: '/recetas', label: 'Gestionar recetas', icon: BookOpen },
];

export function DashboardPage() {
  const s = useDashboardStats();
  const install = usePwaInstall();
  return (
    <>
      <PageHeader
        title="KitchenStock"
        subtitle="Tu cocina de un vistazo"
        actions={install && <Button variant="secondary" size="sm" onClick={install}><Download size={16} /> Instalar</Button>}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat to="/stock" icon={<Package size={22} />} value={s.total} label="Productos" tone="bg-slate-100 text-slate-700" />
        <Stat to="/stock" icon={<AlertTriangle size={22} />} value={s.low} label="Por debajo del mínimo" tone="bg-amber-100 text-amber-700" />
        <Stat to="/stock" icon={<PackageX size={22} />} value={s.out} label="Agotados" tone="bg-red-100 text-red-700" />
        <Stat to="/stock" icon={<CalendarClock size={22} />} value={s.expiring.length} label="Próximos a caducar" tone="bg-orange-100 text-orange-700" />
        <Stat to="/cocinar" icon={<ChefHat size={22} />} value={s.cookable.length} label="Recetas listas para cocinar" tone="bg-emerald-100 text-emerald-700" />
        <Stat to="/compra" icon={<ShoppingCart size={22} />} value={s.pending} label="Pendientes de comprar" tone="bg-sky-100 text-sky-700" />
      </div>

      <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Accesos rápidos</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ACTIONS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex flex-col items-center gap-2 rounded-2xl bg-brand-600 p-4 text-center text-sm font-medium text-white shadow-sm hover:bg-brand-700">
            <Icon size={24} aria-hidden /> {label}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section aria-label="Próximos a caducar">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Caducan pronto</h2>
          <Card>
            {s.expiring.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Nada caduca en los próximos días 🎉</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {s.expiring.slice(0, 5).map((p) => {
                  const d = daysToExpiry(p, today()) ?? 0;
                  return (
                    <li key={p.id} className="flex justify-between px-3 py-2 text-sm">
                      <span>{p.name}</span>
                      <span className={d < 0 ? 'text-red-600' : 'text-amber-700'}>{d < 0 ? 'Caducado' : d === 0 ? 'Hoy' : `${d} d`}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </section>
        <section aria-label="Recetas para hoy">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Podrías cocinar</h2>
          <Card>
            {s.cookable.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Ninguna receta está completa ahora mismo. Mira «¿Qué puedo cocinar?».</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {s.cookable.slice(0, 4).map((r) => (
                  <li key={r.recipe.id}>
                    <Link to="/cocinar" className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50">
                      <RecipeThumb recipe={r.recipe} className="h-10 w-10 text-xl" />
                      <span className="flex-1">{r.recipe.name}</span>
                      <span className="text-xs text-slate-500">{r.recipe.prepTime} min</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </>
  );
}
