import { ShoppingCart, Utensils } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button, EmptyState, PageHeader, Select } from '../components/ui';
import { RecipeCard } from '../features/recipes/RecipeCard';
import { DIFFICULTIES, RECIPE_CATEGORIES } from '../features/recipes/RecipeForm';
import { RecipeViewer } from '../features/recipes/RecipeViewer';
import { useRankedRecipes, useVisibleProducts } from '../hooks/useKitchen';
import { missingRequirements } from '../services/recipeService';
import { useAppStore } from '../store/useAppStore';
import type { AvailabilityStatus } from '../types';

const SECTIONS: { status: AvailabilityStatus; title: string }[] = [
  { status: 'ready', title: 'Puedes cocinarlas ahora' },
  { status: 'almost', title: 'Te falta algún ingrediente' },
  { status: 'far', title: 'Necesitas comprar varios ingredientes' },
];

export function CookPage() {
  const ranked = useRankedRecipes();
  const addShoppingRequirements = useAppStore((s) => s.addShoppingRequirements);
  const products = useVisibleProducts();
  const [f, setF] = useState({ category: '', maxTime: '', difficulty: '', tag: '', availability: '' });
  const [viewId, setViewId] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const tags = useMemo(() => [...new Set(ranked.flatMap((r) => r.recipe.tags))].sort((a, b) => a.localeCompare(b, 'es')), [ranked]);
  const visible = ranked.filter(
    (r) =>
      (!f.category || r.recipe.category === f.category) &&
      (!f.maxTime || r.recipe.prepTime <= Number(f.maxTime)) &&
      (!f.difficulty || r.recipe.difficulty === f.difficulty) &&
      (!f.tag || r.recipe.tags.includes(f.tag)) &&
      (!f.availability || r.status === f.availability),
  );

  return (
    <>
      <PageHeader title="¿Qué puedo cocinar?" subtitle="Recetas ordenadas según tu stock; priorizamos lo que caduca pronto" />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Select aria-label="Tipo de comida" value={f.category} onChange={set('category')}>
          <option value="">Tipo de comida</option>
          {RECIPE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select aria-label="Tiempo máximo" value={f.maxTime} onChange={set('maxTime')}>
          <option value="">Cualquier tiempo</option>
          {[15, 30, 45, 60].map((t) => <option key={t} value={t}>Hasta {t} min</option>)}
        </Select>
        <Select aria-label="Dificultad" value={f.difficulty} onChange={set('difficulty')}>
          <option value="">Dificultad</option>
          {DIFFICULTIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select aria-label="Categoría" value={f.tag} onChange={set('tag')}>
          <option value="">Etiqueta</option>
          {tags.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select aria-label="Disponibilidad" value={f.availability} onChange={set('availability')}>
          <option value="">Disponibilidad</option>
          {SECTIONS.map((s) => <option key={s.status} value={s.status}>{s.title}</option>)}
        </Select>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={<Utensils size={40} />} title="Ninguna receta coincide" text="Prueba a quitar algún filtro." />
      ) : (
        SECTIONS.map(({ status, title }) => {
          const items = visible.filter((r) => r.status === status);
          if (!items.length) return null;
          return (
            <section key={status} className="mb-6" aria-label={title}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{title} ({items.length})</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {items.map((r) => (
                  <RecipeCard
                    key={r.recipe.id}
                    recipe={r.recipe}
                    ranked={r}
                    onClick={() => setViewId(r.recipe.id)}
                    footer={
                      r.missingChecks.length > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            addShoppingRequirements(missingRequirements(r, products), 'recipe');
                            setAdded(r.recipe.id);
                          }}
                        >
                          <ShoppingCart size={16} /> {added === r.recipe.id ? 'Añadido a la lista ✓' : 'Añadir lo que falta a la compra'}
                        </Button>
                      )
                    }
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
      {viewId && <RecipeViewer recipeId={viewId} onClose={() => setViewId(null)} />}
    </>
  );
}
