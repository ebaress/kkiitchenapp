import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { RecipeDetail } from './RecipeDetail';
import { RecipeForm } from './RecipeForm';

/** Ficha de receta con edición integrada. */
export function RecipeViewer({ recipeId, onClose }: { recipeId: string; onClose(): void }) {
  const { recipes, saveRecipe, deleteRecipe } = useAppStore();
  const [editing, setEditing] = useState(false);
  const recipe = recipes.find((r) => r.id === recipeId);
  if (!recipe) return null;
  return editing ? (
    <RecipeForm recipe={recipe} onSave={saveRecipe} onDelete={() => { deleteRecipe(recipe.id); onClose(); }} onClose={() => setEditing(false)} />
  ) : (
    <RecipeDetail recipe={recipe} onEdit={() => setEditing(true)} onClose={onClose} />
  );
}
