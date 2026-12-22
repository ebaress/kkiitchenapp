import { CalendarDays, ChevronLeft, ChevronRight, Plus, ShoppingCart, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, PageHeader } from '../components/ui';
import { RecipePicker } from '../features/meal-planner/RecipePicker';
import { useRankedRecipes, useVisibleProducts } from '../hooks/useKitchen';
import { consolidateMenu, entriesForDay, menuMissingRequirements } from '../services/mealPlanService';
import { useAppStore } from '../store/useAppStore';
import type { MealSlot } from '../types';
import { addDays, formatDay, parseISODate, today, toISODate } from '../utils/date';
import { formatQuantity } from '../utils/units';

const SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'comida', label: 'Comida' },
  { id: 'cena', label: 'Cena' },
];

const mondayOf = (iso: string): string => {
  const d = parseISODate(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toISODate(d);
};

export function PlannerPage() {
  const { recipes, mealPlan, addMeal, removeMeal, addShoppingRequirements } = useAppStore();
  const products = useVisibleProducts();
  const ranked = useRankedRecipes();
  const [weekStart, setWeekStart] = useState(() => mondayOf(today()));
  const [picker, setPicker] = useState<{ date: string; slot: MealSlot } | null>(null);
  const [notice, setNotice] = useState('');

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const weekEntries = useMemo(() => mealPlan.filter((m) => days.includes(m.date)), [mealPlan, days]);
  const lines = useMemo(() => consolidateMenu(weekEntries, recipes, products), [weekEntries, recipes, products]);
  const missing = menuMissingRequirements(lines);
  const recipeName = (id: string) => recipes.find((r) => r.id === id)?.name ?? 'Receta eliminada';

  return (
    <>
      <PageHeader title="Menús" subtitle="Planifica comidas y cenas de la semana" />
      <div className="mb-4 flex items-center justify-between">
        <Button variant="secondary" size="icon" aria-label="Semana anterior" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft /></Button>
        <button className="text-sm font-medium" onClick={() => setWeekStart(mondayOf(today()))}>
          {formatDay(days[0])} – {formatDay(days[6])}
        </button>
        <Button variant="secondary" size="icon" aria-label="Semana siguiente" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight /></Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {days.map((date) => (
          <Card key={date} className={`p-3 ${date === today() ? 'ring-2 ring-brand-600/40' : ''}`}>
            <h2 className="mb-2 text-sm font-semibold capitalize">{formatDay(date)}{date === today() && ' · hoy'}</h2>
            {SLOTS.map((slot) => {
              const entries = entriesForDay(mealPlan, date).filter((e) => e.slot === slot.id);
              return (
                <div key={slot.id} className="mb-2 last:mb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase text-slate-500">{slot.label}</span>
                    <Button variant="ghost" size="sm" aria-label={`Añadir ${slot.label.toLowerCase()} el ${formatDay(date)}`} onClick={() => setPicker({ date, slot: slot.id })}>
                      <Plus size={16} /> Añadir
                    </Button>
                  </div>
                  {entries.map((e) => (
                    <div key={e.id} className="flex items-center justify-between rounded-lg bg-brand-50 px-3 py-1.5 text-sm">
                      <span>{recipeName(e.recipeId)} <span className="text-slate-500">· {e.servings} 👤</span></span>
                      <button aria-label={`Quitar ${recipeName(e.recipeId)}`} onClick={() => removeMeal(e.id)} className="p-1 text-slate-400 hover:text-red-600"><X size={16} /></button>
                    </div>
                  ))}
                </div>
              );
            })}
          </Card>
        ))}
      </div>

      <section className="mt-6" aria-label="Ingredientes de la semana">
        <h2 className="mb-2 text-lg font-semibold">Ingredientes de la semana</h2>
        {lines.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500"><CalendarDays size={18} /> Añade recetas al menú para ver los ingredientes necesarios.</p>
        ) : (
          <Card>
            <ul className="divide-y divide-slate-100">
              {lines.map((l) => (
                <li key={l.key} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span>{l.name}</span>
                  <span className={l.missing > 0 ? 'font-medium text-red-700' : 'text-emerald-700'}>
                    {formatQuantity(l.needed, l.unit)} · {l.missing > 0 ? `faltan ${formatQuantity(l.missing, l.unit)}` : 'en stock'}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-3">
              <Button
                disabled={missing.length === 0}
                onClick={() => {
                  addShoppingRequirements(missing, 'menu');
                  setNotice(`${missing.length} productos añadidos a la lista de la compra.`);
                }}
              >
                <ShoppingCart size={18} /> Generar lista de la compra
              </Button>
              {missing.length === 0 && <span className="text-sm text-emerald-700">¡Tienes todo lo necesario!</span>}
              {notice && <span role="status" className="text-sm text-emerald-700">{notice} <Link className="underline" to="/compra">Ver lista</Link></span>}
            </div>
          </Card>
        )}
      </section>

      {picker && (
        <RecipePicker
          title={`${picker.slot === 'comida' ? 'Comida' : 'Cena'} · ${formatDay(picker.date)}`}
          ranked={ranked}
          excludeIds={entriesForDay(mealPlan, picker.date).map((e) => e.recipeId)}
          onPick={(id) => addMeal(picker.date, picker.slot, id, recipes.find((r) => r.id === id)?.servings ?? 2)}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  );
}
