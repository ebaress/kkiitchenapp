import { Clock, Users } from 'lucide-react';
import { Badge, Card } from '../../components/ui';
import type { RankedRecipe, Recipe } from '../../types';
import { AvailabilityBadge, missingText } from './AvailabilityPanel';

export function RecipeThumb({ recipe, className = 'h-16 w-16 text-3xl' }: { recipe: Recipe; className?: string }) {
  return recipe.image ? (
    <img src={recipe.image} alt="" className={`${className} rounded-xl object-cover`} loading="lazy" />
  ) : (
    <div className={`${className} flex shrink-0 items-center justify-center rounded-xl bg-brand-50`} aria-hidden>{recipe.emoji ?? '🍽️'}</div>
  );
}

export function RecipeCard({ recipe, ranked, onClick, footer, hidden }: { hidden?: boolean; recipe: Recipe; ranked?: RankedRecipe; onClick(): void; footer?: React.ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <button className="flex w-full gap-3 p-3 text-left" onClick={onClick} aria-label={`Ver receta ${recipe.name}`}>
        <RecipeThumb recipe={recipe} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{recipe.name} {hidden && <Badge>Oculta</Badge>}</h3>
          <p className="flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><Clock size={12} /> {recipe.prepTime} min</span>
            <span className="inline-flex items-center gap-1"><Users size={12} /> {recipe.servings}</span>
            <span>{recipe.difficulty} · {recipe.category}</span>
          </p>
          {ranked && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              <AvailabilityBadge status={ranked.status} />
              {ranked.reasons.slice(0, 2).map((r) => <Badge key={r} tone="blue">♻ {r}</Badge>)}
            </div>
          )}
          {ranked && ranked.missingChecks.length > 0 && (
            <p className="mt-1 text-xs text-slate-600">{ranked.missingChecks.map(missingText).join(' · ')}</p>
          )}
        </div>
      </button>
      {footer && <div className="border-t border-slate-100 px-3 py-2">{footer}</div>}
    </Card>
  );
}
