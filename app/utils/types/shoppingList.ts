import type { IIngredient } from '~~/server/api/ingredients/type'

export interface IShoppingListItem {
  id: number
  /** null for a line added by hand */
  ingredient: IIngredient | null
  ingredientId: number | null
  ingredientName: string | null
  quantity: string | null
  shoppingListId: number
  unit: string | null
  /** In the cart: saved, so the whole household sees it */
  checked: boolean
  /**
   * Lines added by hand are shown before the server saves them:
   * 'pending' while the request runs, 'failed' if it did not go through
   */
  status?: 'pending' | 'failed'
  /** Stable key of a line added here, kept once the server gives it an id */
  localKey?: string
}

export interface IShoppingListMeal {
  id: number
  /** null for a recipe added to the list by hand, outside the planning */
  date: string | null
  /** 0 = midi, 1 = soir, null without a planning day */
  type: number | null
  recipeId: number | null
  recipeName: string | null
  note: string | null
}

/** A list as /api/shopping-list returns it, with what it holds */
export interface IShoppingListSummary {
  id: number
  createdAt: string
  /** Closed with « Terminer » once everything was in the cart */
  completedAt: string | null
  itemCount: number
  meals: Pick<IShoppingListMeal, 'date' | 'type' | 'recipeName' | 'note'>[]
}
