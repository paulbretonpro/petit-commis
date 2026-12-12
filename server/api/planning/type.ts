import type { IRecipe } from '../recipes/type'

export interface IPlanning {
  id: number
  date: string
  note?: string
  // Only id and name are loaded with the planning
  recipe?: Pick<IRecipe, 'id' | 'name'>
  recipeId: number
  type: number
}
