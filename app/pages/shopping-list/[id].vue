<script setup lang="ts">
import type { IShoppingListMeal } from '~/utils/types/shoppingList'

const route = useRoute()

const { fetchShoppingListItem } = useShoppingListItemStore()
const { items } = storeToRefs(useShoppingListItemStore())

const meals = ref<IShoppingListMeal[]>([])
const pending = ref(true)
const error = ref(false)

const load = async () => {
  pending.value = true
  error.value = false

  try {
    const id = Number(route.params.id as string)
    // The meals card is optional: a failure there must not break the list
    const [, fetchedMeals] = await Promise.all([
      fetchShoppingListItem(id),
      $fetch<IShoppingListMeal[]>(`/api/shopping-list/${id}/meals`).catch(
        () => []
      ),
    ])
    meals.value = fetchedMeals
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
    :pending
    :error
    @retry="load"
  />
</template>
