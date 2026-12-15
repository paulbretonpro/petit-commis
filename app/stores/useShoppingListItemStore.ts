import { defineStore } from 'pinia'
import type { IShoppingListItem } from '~/utils/types/shoppingList'

/** A line as Supabase Realtime sends it (database columns) */
export interface IShoppingListItemRow {
  id: number
  shopping_list_id: number
  ingredient_id: number | null
  ingredient_name: string | null
  quantity: string | null
  unit: string | null
  checked: boolean
}

export const useShoppingListItemStore = defineStore(
  'shopping-list-item',
  () => {
    const items = ref<IShoppingListItem[]>([])
    // Temporary ids of lines not saved yet: negative, never a real id
    let nextTempId = -1

    // Ticks sent and not answered yet, by line id: the last request of a
    // line wins, and its tick shown here is kept over what the server says
    // until then
    const checkWrites = new Map<number, number>()
    let nextCheckWrite = 0

    const fetchShoppingListItem = async (shoppingListId: number) => {
      const fetched = await $fetch<IShoppingListItem[]>(
        `/api/shopping-list/${shoppingListId}`
      )

      // Lines added here keep their key, and those not saved yet stay
      const current = new Map(
        items.value
          .filter((item) => !item.status)
          .map((item) => [item.id, item])
      )
      items.value = [
        ...fetched.map((item) => {
          const local = current.get(item.id)
          return {
            ...item,
            localKey: local?.localKey,
            checked:
              local && checkWrites.has(item.id) ? local.checked : item.checked,
          }
        }),
        ...items.value.filter(
          (item) => item.status && item.shoppingListId === shoppingListId
        ),
      ]
    }

    const findByKey = (localKey: string) =>
      items.value.find((item) => item.localKey === localKey)

    /**
     * Saves ticks in the background, the lines being already shown ticked.
     * Resolves false if the server refused: the lines it still owns are
     * then put back as they were.
     */
    const saveChecks = async (
      shoppingListId: number,
      changes: { id: number; checked: boolean; previous: boolean }[],
      body: { checked: boolean; itemIds?: number[] }
    ) => {
      const write = ++nextCheckWrite
      for (const { id } of changes) checkWrites.set(id, write)

      try {
        await $fetch(`/api/shopping-list/${shoppingListId}/checked`, {
          method: 'PUT',
          body,
        })
        return true
      } catch {
        for (const { id, previous } of changes) {
          // A newer tick of this line has its own request
          if (checkWrites.get(id) !== write) continue
          const line = items.value.find((item) => item.id === id)
          if (line) line.checked = previous
        }
        return false
      } finally {
        for (const { id } of changes) {
          if (checkWrites.get(id) === write) checkWrites.delete(id)
        }
      }
    }

    /** Ticks or unticks a line at once, then saves it */
    const setChecked = async (item: IShoppingListItem, checked: boolean) => {
      const line = item.localKey
        ? findByKey(item.localKey)
        : items.value.find((other) => other.id === item.id)
      if (!line || line.checked === checked) return true

      const previous = line.checked
      line.checked = checked

      // A line not saved yet sends its tick once it has an id
      if (line.status) return true

      return saveChecks(
        line.shoppingListId,
        [{ id: line.id, checked, previous }],
        { checked, itemIds: [line.id] }
      )
    }

    /** Takes every line of the list out of the cart */
    const uncheckAll = async (shoppingListId: number) => {
      const lines = items.value.filter(
        (item) => item.shoppingListId === shoppingListId && item.checked
      )
      if (!lines.length) return true

      for (const line of lines) line.checked = false

      return saveChecks(
        shoppingListId,
        lines
          .filter((line) => !line.status)
          .map((line) => ({ id: line.id, checked: false, previous: true })),
        { checked: false }
      )
    }

    const saveManualItem = async (localKey: string) => {
      const line = findByKey(localKey)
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
        const saved = findByKey(localKey)
        if (saved) {
          saved.id = id
          saved.status = undefined
          // Ticked while it was saving: the tick is sent now
          if (saved.checked) {
            saveChecks(
              saved.shoppingListId,
              [{ id, checked: true, previous: false }],
              { checked: true, itemIds: [id] }
            )
          }
        }
      } catch {
        const failed = findByKey(localKey)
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
        checked: false,
        status: 'pending',
        localKey,
      })

      return saveManualItem(localKey)
    }

    /** Drops a line that could not be saved */
    const discardManualItem = (localKey: string) => {
      items.value = items.value.filter((item) => item.localKey !== localKey)
    }

    // Changes made by another member of the household, sent live

    /**
     * A line added elsewhere. Returns false when it needs a refresh: a
     * recipe ingredient comes with its ingredient, which the event lacks.
     */
    const applyRemoteInsert = (row: IShoppingListItemRow) => {
      if (row.ingredient_id !== null) return false
      if (items.value.some((item) => item.id === row.id)) return true

      // Our own line still being saved: its request brings the id
      const own = items.value.some(
        (item) =>
          item.status === 'pending' &&
          item.shoppingListId === row.shopping_list_id &&
          item.ingredientName === row.ingredient_name
      )
      if (own) return true

      items.value.push({
        id: row.id,
        ingredient: null,
        ingredientId: null,
        ingredientName: row.ingredient_name,
        quantity: row.quantity,
        shoppingListId: row.shopping_list_id,
        unit: row.unit,
        checked: row.checked,
      })
      return true
    }

    const applyRemoteUpdate = (row: IShoppingListItemRow) => {
      const line = items.value.find(
        (item) => item.id === row.id && !item.status
      )
      if (!line) return

      line.quantity = row.quantity
      line.unit = row.unit
      line.ingredientName = row.ingredient_name
      // A tick of ours not answered yet stays as shown
      if (!checkWrites.has(row.id)) line.checked = row.checked
    }

    const applyRemoteDelete = (id: number) => {
      items.value = items.value.filter(
        (item) => item.id !== id || !!item.status
      )
    }

    return {
      addManualItem,
      applyRemoteDelete,
      applyRemoteInsert,
      applyRemoteUpdate,
      discardManualItem,
      fetchShoppingListItem,
      items,
      retryManualItem: saveManualItem,
      setChecked,
      uncheckAll,
    }
  }
)
