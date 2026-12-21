import type { Product, Recipe } from '../types';

export const product = (o: Partial<Product> & Pick<Product, 'id'>): Product => ({
  name: o.id,
  category: 'Despensa',
  quantity: 0,
  unit: 'ud',
  min: 0,
  max: 10,
  location: 'Despensa',
  ...o,
});

export const recipe = (o: Partial<Recipe> & Pick<Recipe, 'id' | 'ingredients'>): Recipe => ({
  name: o.id,
  description: '',
  servings: 2,
  prepTime: 20,
  difficulty: 'fácil',
  category: 'comida',
  instructions: [],
  tags: [],
  ...o,
});

export const tortilla = recipe({
  id: 'tortilla',
  servings: 4,
  ingredients: [
    { productId: 'huevos', name: 'Huevos', quantity: 4, unit: 'ud' },
    { productId: 'patatas', name: 'Patatas', quantity: 500, unit: 'g' },
    { productId: 'cebolla', name: 'Cebolla', quantity: 1, unit: 'ud' },
    { productId: 'aceite', name: 'Aceite', quantity: 100, unit: 'ml' },
  ],
});
