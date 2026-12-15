import type { IShoppingListItem } from '~/utils/types/shoppingList'

/** Name shown for a line: the ingredient's, or the text typed by hand */
export const getShoppingItemName = (item: IShoppingListItem) =>
  item.ingredient?.name ?? item.ingredientName ?? ''

/** "500g", "2 sachet" or '' when the line has no quantity */
export const getShoppingItemQuantity = (item: IShoppingListItem) => {
  if (item.quantity === null || item.quantity === '') return ''
  return `${Number(item.quantity)}${item.unit ?? ''}`
}
