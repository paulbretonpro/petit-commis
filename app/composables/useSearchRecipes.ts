import { useDebounceFn } from '@vueuse/core'
import type { IRecipe } from '~~/server/api/recipes/type'
import { RECIPES_PAGE_SIZE } from '~~/shared/utils/recipes-pagination'

interface IUseSearchRecipesOptions {
  /**
   * Load the list page by page (recipe list page). Other callers, such as the
   * planning select or the home search, keep fetching the whole list.
   */
  paginated?: boolean
}

export default function (options: IUseSearchRecipesOptions = {}) {
  const { paginated = false } = options

  const recipeStore = useRecipesStore()
  const { loading, loadingMore, filters, cache, recipes, page, hasMore } =
    storeToRefs(recipeStore)

  const getParams = (pageIndex?: number) => ({
    search: filters.value.search,
    categoryId: filters.value.categoryId,
    ...(paginated ? { page: pageIndex, pageSize: RECIPES_PAGE_SIZE } : {}),
  })

  const fetchRecipes = async () => {
    loading.value = true

    const key = `recipes-${paginated ? 'paged-' : ''}${Object.values(
      filters.value
    )
      .filter((value) => !!value && String(value).trim().length)
      .join('-')}`

    try {
      page.value = 0

      if (cache.value.has(key)) {
        recipes.value = cache.value.get(key) ?? []
      } else {
        const newRecipes = await $fetch<IRecipe[]>('/api/recipes', {
          method: 'GET',
          params: getParams(0),
        })

        recipeStore.setCacheKey(key, newRecipes)

        recipes.value = newRecipes
      }

      // A full page means there may be more recipes to load
      hasMore.value = paginated && recipes.value.length >= RECIPES_PAGE_SIZE
    } catch (error) {
      console.error(error)
    } finally {
      loading.value = false
    }
  }

  const fetchMoreRecipes = async () => {
    if (!paginated || !hasMore.value || loadingMore.value) return

    loadingMore.value = true

    try {
      const nextPage = page.value + 1
      const newRecipes = await $fetch<IRecipe[]>('/api/recipes', {
        method: 'GET',
        params: getParams(nextPage),
      })

      // Skip recipes already displayed (e.g. created meanwhile)
      const knownIds = new Set(recipes.value.map((recipe) => recipe.id))
      recipes.value = [
        ...recipes.value,
        ...newRecipes.filter((recipe) => !knownIds.has(recipe.id)),
      ]
      page.value = nextPage
      hasMore.value = newRecipes.length >= RECIPES_PAGE_SIZE
    } catch (error) {
      console.error(error)
    } finally {
      loadingMore.value = false
    }
  }

  const fetchDebounceRecipes = useDebounceFn(fetchRecipes, 500)

  return {
    fetchDebounceRecipes,
    fetchMoreRecipes,
    fetchRecipes,
    filters,
    hasMore,
    loading,
    loadingMore,
    recipes,
  }
}
