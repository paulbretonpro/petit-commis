import { useDebounceFn } from '@vueuse/core'
import type { IRecipe } from '~~/server/api/recipes/type'
import { RECIPES_PAGE_SIZE } from '~~/shared/utils/recipes-pagination'
import type { THouseholdSpace } from '~~/shared/utils/household-space'

interface IUseSearchRecipesOptions {
  /**
   * Load the list page by page (recipe list page). Other callers, such as the
   * planning select or the home search, keep fetching the whole list.
   */
  paginated?: boolean
  /** Only the recipes of this space, e.g. the household planning */
  space?: () => THouseholdSpace | undefined
}

export default function (options: IUseSearchRecipesOptions = {}) {
  const { paginated = false, space } = options

  const recipeStore = useRecipesStore()
  const {
    loading,
    loadingMore,
    error,
    filters,
    cache,
    recipes,
    page,
    hasMore,
  } = storeToRefs(recipeStore)
  const { hasShared } = useHouseholdSpace()

  const getParams = (pageIndex: number) => ({
    search: filters.value.search,
    categoryId: filters.value.categoryId,
    mealType: filters.value.mealType,
    notRecent: filters.value.notRecent || undefined,
    // The space filter of the recipe list only applies to the paginated list,
    // and only when the user belongs to a household
    space:
      space?.() ??
      (paginated && hasShared.value ? filters.value.space : undefined),
    ...(paginated ? { page: pageIndex, pageSize: RECIPES_PAGE_SIZE } : {}),
  })

  const fetchRecipes = async () => {
    loading.value = true
    error.value = false

    const key = `recipes-${paginated ? 'paged-' : ''}${getParams(0).space ?? 'all'}-${JSON.stringify(filters.value)}`

    try {
      page.value = 0

      if (cache.value.has(key)) {
        recipes.value = cache.value.get(key) ?? []
      } else {
        const newRecipes = await $fetch<IRecipe[]>('/api/recipes', {
          method: 'GET',
          params: getParams(0),
        })

        // The "ça fait longtemps" filter depends on the planning, which changes often
        if (!filters.value.notRecent) {
          recipeStore.setCacheKey(key, newRecipes)
        }

        recipes.value = newRecipes
      }

      // A full page means there may be more recipes to load
      hasMore.value = paginated && recipes.value.length >= RECIPES_PAGE_SIZE
    } catch (e) {
      console.error(e)
      error.value = true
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
    } catch (e) {
      console.error(e)
    } finally {
      loadingMore.value = false
    }
  }

  const fetchDebounceRecipes = useDebounceFn(fetchRecipes, 500)

  return {
    error,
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
