import { Clock, CookingPot, Pencil, Minus, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Button, Sheet } from '../../components/ui';
import { checkRecipe, missingRequirements } from '../../services/recipeService';
import { useVisibleProducts } from '../../hooks/useKitchen';
import { useAppStore } from '../../store/useAppStore';
import type { Recipe } from '../../types';
import { AvailabilityPanel } from './AvailabilityPanel';
import { RecipeThumb } from './RecipeCard';

export function RecipeDetail({ recipe, onEdit, onClose }: { recipe: Recipe; onEdit(): void; onClose(): void }) {
  const { addShoppingRequirements, cookRecipe } = useAppStore();
  const products = useVisibleProducts();
  const [servings, setServings] = useState(recipe.servings);
  const [notice, setNotice] = useState('');
  const availability = useMemo(() => checkRecipe(recipe, products, servings), [recipe, products, servings]);

  return (
    <Sheet title={recipe.name} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex gap-3">
          <RecipeThumb recipe={recipe} className="h-24 w-24 text-5xl" />
          <div className="text-sm text-slate-600">
            <p>{recipe.description}</p>
            <p className="mt-1 flex items-center gap-1"><Clock size={14} /> {recipe.prepTime} min · {recipe.difficulty} · {recipe.category}</p>
            <div className="mt-1 flex flex-wrap gap-1">{recipe.tags.map((t) => <Badge key={t}>{t}</Badge>)}</div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
          <span className="text-sm font-medium">Comensales</span>
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" aria-label="Menos comensales" disabled={servings <= 1} onClick={() => setServings(servings - 1)}><Minus size={16} /></Button>
            <span className="w-6 text-center font-semibold" aria-live="polite">{servings}</span>
            <Button variant="secondary" size="sm" aria-label="Más comensales" onClick={() => setServings(servings + 1)}><Plus size={16} /></Button>
          </div>
        </div>

        <AvailabilityPanel
          availability={availability}
          onAddMissing={() => {
            addShoppingRequirements(missingRequirements(availability, products), 'recipe');
            setNotice('Ingredientes añadidos a la lista de la compra.');
          }}
        />
        {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}

        <section>
          <h3 className="mb-1 font-semibold">Preparación</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
            {recipe.instructions.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>

        <div className="flex gap-2">
          <Button variant="secondary" onClick={onEdit}><Pencil size={16} /> Editar</Button>
          <Button
            className="flex-1"
            disabled={availability.status !== 'ready'}
            onClick={() => {
              cookRecipe(recipe.id, servings);
              setNotice('¡Buen provecho! Se ha descontado del stock.');
            }}
          >
            <CookingPot size={16} /> Cocinar y descontar stock
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
