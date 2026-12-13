import type { ICategory } from '../categories/type'
import type { TRecipeMealTag } from '~~/shared/utils/recipe-meal-type'

export interface IRecipe {
  id: number
  categoryId: number
  content?: string
  createdAt: string
  description?: string
  name: string
  nbPersons: number
  hasImage: boolean
  imagePath?: string | null
  mealType?: TRecipeMealTag | null
  /** Author of the recipe */
  ownerId?: string | null
  /** Space the recipe belongs to (personal or household) */
  householdId?: string

  category?: ICategory
}

interface IngredientQuantity {
  id: number
  name: string
  quantity: string
  unit: string
}

interface IStep {
  id: number
  step: string
}

export type TRecipeWithIngredientSteps = IRecipe & {
  ingredients: IngredientQuantity[]
} & { steps: IStep[] }
