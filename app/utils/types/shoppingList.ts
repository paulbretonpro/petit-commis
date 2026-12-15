import type { IIngredient } from '~~/server/api/ingredients/type'

export interface IShoppingListItem {
  id: number
  ingredient: IIngredient
  ingredientId?: number
  ingredientName?: string
  quantity: string
  shoppingListId: number
  unit: string
}

export interface IShoppingListMeal {
  id: number
  date: string
  /** 0 = midi, 1 = soir */
  type: number
  recipeId: number | null
  recipeName: string | null
  note: string | null
}
