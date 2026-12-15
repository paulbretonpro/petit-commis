import { defineStore } from 'pinia'
import type { IShoppingListItem } from '~/utils/types/shoppingList'

export const useShoppingListItemStore = defineStore(
  'shopping-list-item',
  () => {
    const items = ref<IShoppingListItem[]>([])
    // Temporary ids of lines not saved yet: negative, never a real id
    let nextTempId = -1

    const fetchShoppingListItem = async (shoppingListId: number) => {
      const fetched = await $fetch<IShoppingListItem[]>(
        `/api/shopping-list/${shoppingListId}`
      )

      // Lines added here keep their key, and those not saved yet stay
      const keys = new Map(
        items.value
          .filter((item) => item.localKey && !item.status)
          .map((item) => [item.id, item.localKey])
      )
      items.value = [
        ...fetched.map((item) => ({ ...item, localKey: keys.get(item.id) })),
        ...items.value.filter(
          (item) => item.status && item.shoppingListId === shoppingListId
        ),
      ]
    }

    const saveManualItem = async (localKey: string) => {
      const line = items.value.find((item) => item.localKey === localKey)
      if (!line) return

      line.status = 'pending'

      try {
        const { id } = await $fetch<{ id: number }>(
          `/api/shopping-list/${line.shoppingListId}/item`,
          { method: 'POST', body: { name: line.ingredientName } }
        )
        // A refresh during the request may already have brought the line
        items.value = items.value.filter(
          (item) => item.id !== id || item.localKey === localKey
        )
        const saved = items.value.find((item) => item.localKey === localKey)
        if (saved) {
          saved.id = id
          saved.status = undefined
        }
      } catch {
        const failed = items.value.find((item) => item.localKey === localKey)
        if (failed) failed.status = 'failed'
      }
    }

    /** Shows the line right away, then saves it in the background */
    const addManualItem = (shoppingListId: number, name: string) => {
      const id = nextTempId--
      const localKey = `local-${-id}`

      items.value.push({
        id,
        ingredient: null,
        ingredientId: null,
        ingredientName: name,
        quantity: null,
        shoppingListId,
        unit: null,
        status: 'pending',
        localKey,
      })

      return saveManualItem(localKey)
    }

    /** Drops a line that could not be saved */
    const discardManualItem = (localKey: string) => {
      items.value = items.value.filter((item) => item.localKey !== localKey)
    }

    return {
      addManualItem,
      discardManualItem,
      fetchShoppingListItem,
      items,
      retryManualItem: saveManualItem,
    }
  }
)
