import { BookOpen, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, Chip, EmptyState, Input, PageHeader } from '../components/ui';
import { RecipeViewer } from '../features/recipes/RecipeViewer';
import { RecipeCard } from '../features/recipes/RecipeCard';
import { RECIPE_CATEGORIES, RecipeForm } from '../features/recipes/RecipeForm';
import { useAppStore } from '../store/useAppStore';

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function RecipesPage() {
  const { recipes, saveRecipe } = useAppStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [viewId, setViewId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const visible = useMemo(
    () =>
      recipes
        .filter((r) => (!category || r.category === category) && (!search || norm(r.name + r.tags.join(' ')).includes(norm(search))))
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [recipes, search, category],
  );

  return (
    <>
      <PageHeader title="Recetas" subtitle={`${recipes.length} recetas`} actions={<Button onClick={() => setCreating(true)}><Plus size={18} /> <span className="hidden sm:inline">Nueva</span></Button>} />
      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute left-3 top-3 text-slate-400" aria-hidden />
        <Input aria-label="Buscar receta" type="search" placeholder="Buscar por nombre o etiqueta…" className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Chip active={!category} onClick={() => setCategory('')}>Todas</Chip>
        {RECIPE_CATEGORIES.map((c) => <Chip key={c} active={category === c} onClick={() => setCategory(c)}>{c}</Chip>)}
      </div>
      {visible.length === 0 ? (
        <EmptyState icon={<BookOpen size={40} />} title="No hay recetas" text="Crea una receta o cambia los filtros." action={<Button onClick={() => setCreating(true)}>Nueva receta</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visible.map((r) => <RecipeCard key={r.id} recipe={r} onClick={() => setViewId(r.id)} />)}
        </div>
      )}
      {viewId && <RecipeViewer recipeId={viewId} onClose={() => setViewId(null)} />}
      {creating && <RecipeForm onSave={saveRecipe} onClose={() => setCreating(false)} />}
    </>
  );
}
