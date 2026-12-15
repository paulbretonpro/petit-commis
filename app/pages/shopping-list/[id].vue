<script setup lang="ts">
import type {
  IShoppingListMeal,
  IShoppingListSummary,
} from '~/utils/types/shoppingList'

const route = useRoute()

const { fetchShoppingListItem } = useShoppingListItemStore()
const { items } = storeToRefs(useShoppingListItemStore())

const meals = ref<IShoppingListMeal[]>([])
const createdAt = ref<string>()
const completedAt = ref<string | null>(null)
const pending = ref(true)
const error = ref(false)

const id = computed(() => Number(route.params.id as string))

const load = async () => {
  pending.value = true
  error.value = false

  try {
    // The meals card and the creation date are optional: a failure there
    // must not break the list
    const [, fetchedMeals, lists] = await Promise.all([
      fetchShoppingListItem(id.value),
      $fetch<IShoppingListMeal[]>(`/api/shopping-list/${id.value}/meals`).catch(
        () => []
      ),
      $fetch<IShoppingListSummary[]>('/api/shopping-list').catch(() => []),
    ])
    meals.value = fetchedMeals
    const list = lists.find((list) => list.id === id.value)
    createdAt.value = list?.createdAt
    completedAt.value = list?.completedAt ?? null
  } catch {
    error.value = true
  } finally {
    pending.value = false
  }
}

// After recipes are added: new lines and meals, without the skeleton
const refresh = async () => {
  const [, fetchedMeals] = await Promise.all([
    fetchShoppingListItem(id.value).catch(() => undefined),
    $fetch<IShoppingListMeal[]>(`/api/shopping-list/${id.value}/meals`).catch(
      () => meals.value
    ),
  ])
  meals.value = fetchedMeals
}

onMounted(load)

// Ticks and lines of the other members of the household, live
useShoppingListLive(id, refresh)
</script>

<template>
  <LazyShoppingListDesktopById
    v-model:completed-at="completedAt"
    :ingredients="items"
    :meals
    :created-at="createdAt"
    :pending
    :error
    :shopping-list-id="id"
    @retry="load"
    @recipes-added="refresh"
  />
</template>
