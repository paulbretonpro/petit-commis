import { useDebounceFn } from '@vueuse/core'
import type { IRecipe } from '~~/server/api/recipes/type'

export default function () {
  const recipeStore = useRecipesStore()
  const { loading, error, filters, cache, recipes } = storeToRefs(recipeStore)

  const fetchRecipes = async () => {
    loading.value = true
    error.value = false

    const key = `recipes-${JSON.stringify(filters.value)}`

    try {
      if (cache.value.has(key)) {
        recipes.value = cache.value.get(key) ?? []
        return
      }

      const newRecipes = await $fetch<IRecipe[]>('/api/recipes', {
        method: 'GET',
        params: {
          search: filters.value.search,
          categoryId: filters.value.categoryId,
          mealType: filters.value.mealType,
          notRecent: filters.value.notRecent || undefined,
        },
      })

      // Meal / "ça fait longtemps" filters depend on the planning, which changes often
      if (!filters.value.mealType && !filters.value.notRecent) {
        recipeStore.setCacheKey(key, newRecipes)
      }

      recipes.value = newRecipes
    } catch (e) {
      console.error(e)
      error.value = true
    } finally {
      loading.value = false
    }
  }

  const fetchDebounceRecipes = useDebounceFn(fetchRecipes, 500)

  return {
    error,
    fetchDebounceRecipes,
    fetchRecipes,
    filters,
    loading,
    recipes,
  }
}
