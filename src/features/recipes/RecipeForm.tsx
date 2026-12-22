import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Field, Input, Select, Sheet, Textarea } from '../../components/ui';
import { validateRecipe } from '../../services/recipeService';
import { useAppStore } from '../../store/useAppStore';
import type { Difficulty, Recipe, RecipeCategory, RecipeIngredient, Unit } from '../../types';
import { newId } from '../../utils/id';
import { UNITS } from '../../utils/units';

export const RECIPE_CATEGORIES: RecipeCategory[] = ['desayuno', 'comida', 'cena', 'postre', 'snack'];
export const DIFFICULTIES: Difficulty[] = ['fácil', 'media', 'difícil'];

export function RecipeForm({ recipe, onSave, onDelete, onClose }: { recipe?: Recipe; onSave(r: Recipe): void; onDelete?(): void; onClose(): void }) {
  const products = useAppStore((s) => s.products);
  const [f, setF] = useState({
    name: recipe?.name ?? '',
    description: recipe?.description ?? '',
    emoji: recipe?.emoji ?? '🍽️',
    image: recipe?.image ?? '',
    servings: String(recipe?.servings ?? 2),
    prepTime: String(recipe?.prepTime ?? 20),
    difficulty: recipe?.difficulty ?? ('fácil' as Difficulty),
    category: recipe?.category ?? ('comida' as RecipeCategory),
    instructions: (recipe?.instructions ?? []).join('\n'),
    tags: (recipe?.tags ?? []).join(', '),
    hidden: recipe?.hidden ?? false,
  });
  const [ings, setIngs] = useState<(Omit<RecipeIngredient, 'quantity'> & { quantity: string })[]>(
    (recipe?.ingredients ?? []).map((i) => ({ ...i, quantity: String(i.quantity) })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const patchIng = (idx: number, patch: Partial<(typeof ings)[number]>) => setIngs(ings.map((i, n) => (n === idx ? { ...i, ...patch } : i)));

  /** Al elegir un producto del inventario se vincula y se adopta su unidad. */
  const pickProduct = (idx: number, productId: string) => {
    const p = products.find((x) => x.id === productId);
    patchIng(idx, p ? { productId: p.id, name: p.name.split(' (')[0], unit: p.unit } : { productId: undefined });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate: Recipe = {
      id: recipe?.id ?? newId('rec'),
      name: f.name.trim(),
      description: f.description.trim(),
      emoji: f.emoji.trim() || undefined,
      image: f.image.trim() || undefined,
      servings: Number(f.servings),
      prepTime: Number(f.prepTime),
      difficulty: f.difficulty,
      category: f.category,
      ingredients: ings.map((i) => ({ ...i, name: i.name.trim(), quantity: Number(i.quantity.replace(',', '.')) })),
      instructions: f.instructions.split('\n').map((s) => s.trim()).filter(Boolean),
      tags: f.tags.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
      base: recipe?.base,
      hidden: f.hidden || undefined,
    };
    const errs = validateRecipe(candidate);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      onSave(candidate);
      onClose();
    }
  };

  return (
    <Sheet title={recipe ? 'Editar receta' : 'Nueva receta'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid grid-cols-2 gap-3">
        <Field label="Nombre" error={errors.name} className="col-span-2">{(a) => <Input {...a} value={f.name} onChange={set('name')} />}</Field>
        <Field label="Descripción" className="col-span-2">{(a) => <Textarea {...a} rows={2} value={f.description} onChange={set('description')} />}</Field>
        <Field label="Emoji">{(a) => <Input {...a} value={f.emoji} onChange={set('emoji')} maxLength={4} />}</Field>
        <Field label="Imagen (URL, opcional)">{(a) => <Input {...a} type="url" value={f.image} onChange={set('image')} />}</Field>
        <Field label="Comensales" error={errors.servings}>{(a) => <Input {...a} type="number" min="1" value={f.servings} onChange={set('servings')} />}</Field>
        <Field label="Tiempo (min)" error={errors.prepTime}>{(a) => <Input {...a} type="number" min="1" value={f.prepTime} onChange={set('prepTime')} />}</Field>
        <Field label="Dificultad">
          {(a) => <Select {...a} value={f.difficulty} onChange={set('difficulty')}>{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</Select>}
        </Field>
        <Field label="Categoría">
          {(a) => <Select {...a} value={f.category} onChange={set('category')}>{RECIPE_CATEGORIES.map((d) => <option key={d}>{d}</option>)}</Select>}
        </Field>

        <fieldset className="col-span-2">
          <legend className="mb-1 text-sm font-medium text-slate-700">Ingredientes</legend>
          <div className="flex flex-col gap-2">
            {ings.map((ing, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_4.5rem_4.5rem_auto] gap-1.5 rounded-xl bg-slate-50 p-2">
                <Select aria-label="Producto del stock" value={ing.productId ?? ''} onChange={(e) => pickProduct(idx, e.target.value)} className="col-span-4">
                  <option value="">— Ingrediente sin vincular al stock —</option>
                  {[...products].sort((a, b) => a.name.localeCompare(b.name, 'es')).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
                <Input aria-label="Nombre del ingrediente" placeholder="Nombre" value={ing.name} onChange={(e) => patchIng(idx, { name: e.target.value })} />
                <Input aria-label="Cantidad" inputMode="decimal" value={ing.quantity} onChange={(e) => patchIng(idx, { quantity: e.target.value })} />
                <Select aria-label="Unidad" value={ing.unit} onChange={(e) => patchIng(idx, { unit: e.target.value as Unit })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
                <Button variant="ghost" size="icon" aria-label="Quitar ingrediente" onClick={() => setIngs(ings.filter((_, n) => n !== idx))}><Trash2 size={18} /></Button>
              </div>
            ))}
          </div>
          {errors.ingredients && <p role="alert" className="mt-1 text-xs text-red-600">{errors.ingredients}</p>}
          <Button variant="secondary" size="sm" className="mt-2" onClick={() => setIngs([...ings, { name: '', quantity: '1', unit: 'ud' }])}>
            <Plus size={16} /> Añadir ingrediente
          </Button>
        </fieldset>

        <Field label="Instrucciones (un paso por línea)" className="col-span-2">{(a) => <Textarea {...a} rows={4} value={f.instructions} onChange={set('instructions')} />}</Field>
        <Field label="Etiquetas (separadas por comas)" className="col-span-2">{(a) => <Input {...a} value={f.tags} onChange={set('tags')} placeholder="vegetariano, rápido" />}</Field>

        <label className="col-span-2 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={f.hidden} onChange={(e) => setF({ ...f, hidden: e.target.checked })} />
          Ocultar esta receta
        </label>
        <div className="col-span-2 mt-2 flex gap-2">
          {onDelete && (
            <Button variant="danger" onClick={() => { if (window.confirm(`¿Eliminar "${recipe?.name}"?`)) { onDelete(); onClose(); } }}>Eliminar</Button>
          )}
          <Button type="submit" className="flex-1">Guardar</Button>
        </div>
      </form>
    </Sheet>
  );
}
