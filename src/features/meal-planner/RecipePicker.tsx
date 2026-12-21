import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Input, Sheet } from '../../components/ui';
import { AvailabilityBadge } from '../recipes/AvailabilityPanel';
import { RecipeThumb } from '../recipes/RecipeCard';
import type { RankedRecipe } from '../../types';

/** Selector de receta con sugerencias basadas en el stock en la parte superior. */
export function RecipePicker({ ranked, excludeIds, title, onPick, onClose }: { ranked: RankedRecipe[]; excludeIds: string[]; title: string; onPick(id: string): void; onClose(): void }) {
  const [q, setQ] = useState('');
  const candidates = ranked.filter((r) => !excludeIds.includes(r.recipe.id) && ['comida', 'cena'].includes(r.recipe.category));
  const recommended = candidates.slice(0, 3);
  const list = ranked.filter((r) => r.recipe.name.toLowerCase().includes(q.toLowerCase()));

  const row = (r: RankedRecipe) => (
    <li key={r.recipe.id}>
      <button className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50" onClick={() => { onPick(r.recipe.id); onClose(); }}>
        <RecipeThumb recipe={r.recipe} className="h-12 w-12 text-2xl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{r.recipe.name}</span>
          <AvailabilityBadge status={r.status} />
        </span>
      </button>
    </li>
  );

  return (
    <Sheet title={title} onClose={onClose}>
      {!q && recommended.length > 0 && (
        <section className="mb-3">
          <h3 className="mb-1 flex items-center gap-1 text-sm font-semibold text-brand-700"><Sparkles size={14} /> Recomendadas según tu stock</h3>
          <ul>{recommended.map(row)}</ul>
        </section>
      )}
      <Input aria-label="Buscar receta" type="search" placeholder="Buscar receta…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-2" />
      <ul className="pb-2">{list.map(row)}</ul>
      {list.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No hay recetas.</p>}
    </Sheet>
  );
}
