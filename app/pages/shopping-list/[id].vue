<script setup lang="ts">
import type { IShoppingListMeal } from '~/utils/types/shoppingList'

const route = useRoute()

const { fetchShoppingListItem } = useShoppingListItemStore()
const { items } = storeToRefs(useShoppingListItemStore())

const meals = ref<IShoppingListMeal[]>([])
const createdAt = ref<string>()
const pending = ref(true)
const error = ref(false)

const load = async () => {
  pending.value = true
  error.value = false

  try {
    const id = Number(route.params.id as string)
    // The meals card and the creation date are optional: a failure there
    // must not break the list
    const [, fetchedMeals, lists] = await Promise.all([
      fetchShoppingListItem(id),
      $fetch<IShoppingListMeal[]>(`/api/shopping-list/${id}/meals`).catch(
        () => []
      ),
      $fetch<{ id: number; createdAt: string }[]>('/api/shopping-list').catch(
        () => []
      ),
    ])
    meals.value = fetchedMeals
    createdAt.value = lists.find((list) => list.id === id)?.createdAt
  } catch {
    error.value = true
  } finally {
    pending.value = false
  }
}

onMounted(load)
</script>

<template>
  <LazyShoppingListDesktopById
    :ingredients="items"
    :meals
    :created-at="createdAt"
    :pending
    :error
    @retry="load"
  />
</template>
