import { BookOpen, CalendarDays, ChefHat, Home, MoreHorizontal, Package, Settings, ShoppingCart, Utensils } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { SaveBar } from './SaveBar';
import { Sheet } from './ui';

const NAV = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/stock', label: 'Mi stock', icon: Package },
  { to: '/compra', label: 'Lista de la compra', short: 'Compra', icon: ShoppingCart },
  { to: '/cocinar', label: '¿Qué puedo cocinar?', short: 'Cocinar', icon: Utensils },
  { to: '/menus', label: 'Menús', icon: CalendarDays },
  { to: '/recetas', label: 'Recetas', icon: BookOpen },
  { to: '/ajustes', label: 'Configuración', icon: Settings },
];
const MOBILE_MAIN = NAV.slice(0, 4);
const MOBILE_MORE = NAV.slice(4);

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
  }`;

export function Layout(): ReactNode {
  const [more, setMore] = useState(false);
  const { error, dismissError } = useAppStore();
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r border-slate-200 bg-white p-4 md:flex">
        <div className="mb-4 flex items-center gap-2 px-2 text-lg font-bold text-brand-700">
          <ChefHat /> KitchenStock
        </div>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10">
        {error && (
          <div role="alert" className="mb-4 flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
            <button className="font-medium underline" onClick={dismissError}>Cerrar</button>
          </div>
        )}
        <SaveBar />
        <Outlet />
      </main>

      <nav
        aria-label="Principal"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        {MOBILE_MAIN.map(({ to, label, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-brand-700' : 'text-slate-500'}`}>
            <Icon size={22} />
            {short ?? label}
          </NavLink>
        ))}
        <button className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-slate-500" onClick={() => setMore(true)}>
          <MoreHorizontal size={22} />
          Más
        </button>
      </nav>

      {more && (
        <Sheet title="Más secciones" onClose={() => setMore(false)}>
          <div className="flex flex-col gap-1 pb-2">
            {MOBILE_MORE.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={linkClass} onClick={() => setMore(false)}>
                <Icon size={18} /> {label}
              </NavLink>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
