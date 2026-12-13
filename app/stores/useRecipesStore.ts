import { defineStore } from 'pinia'
import type { IRecipe } from '~~/server/api/recipes/type'
import type { THouseholdSpace } from '~~/shared/utils/household-space'

export type TRecipeMealType = 'lunch' | 'dinner'

export interface IRecipeFilters {
  categoryId?: number
  search?: string
  mealType?: TRecipeMealType
  notRecent?: boolean
  /** Recipe list only: personal (private) or household recipes */
  space?: THouseholdSpace
}

export const useRecipesStore = defineStore('recipes', () => {
  const loading = ref(true)
  const error = ref(false)
  const recipes = ref<IRecipe[]>([])

  // Pagination state of the recipe list (see useSearchRecipes)
  const page = ref(0)
  const hasMore = ref(false)
  const loadingMore = ref(false)

  const filters = ref<IRecipeFilters>({
    search: undefined,
    categoryId: undefined,
    mealType: undefined,
    notRecent: false,
    space: undefined,
  })

  const hasActiveFilters = computed(() =>
    Object.values(filters.value).some((value) => !!value)
  )

  const handleResetFilter = () => {
    filters.value.categoryId = undefined
    filters.value.search = undefined
    filters.value.mealType = undefined
    filters.value.notRecent = false
    filters.value.space = undefined
  }

  return {
    ...useCustomCacheFactory<IRecipe[]>(),
    error,
    filters,
    handleResetFilter,
    hasActiveFilters,
    hasMore,
    loading,
    loadingMore,
    page,
    recipes,
  }
})
