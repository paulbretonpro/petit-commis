import { defineStore } from 'pinia'
import type { IRecipe } from '~~/server/api/recipes/type'

export type TRecipeMealType = 'lunch' | 'dinner'

export interface IRecipeFilters {
  categoryId?: number
  search?: string
  mealType?: TRecipeMealType
  notRecent?: boolean
}

export const useRecipesStore = defineStore('recipes', () => {
  const loading = ref(true)
  const error = ref(false)
  const recipes = ref<IRecipe[]>([])

  const filters = ref<IRecipeFilters>({
    search: undefined,
    categoryId: undefined,
    mealType: undefined,
    notRecent: false,
  })

  const hasActiveFilters = computed(() =>
    Object.values(filters.value).some((value) => !!value)
  )

  const handleResetFilter = () => {
    filters.value.categoryId = undefined
    filters.value.search = undefined
    filters.value.mealType = undefined
    filters.value.notRecent = false
  }

  return {
    ...useCustomCacheFactory<IRecipe[]>(),
    error,
    filters,
    handleResetFilter,
    hasActiveFilters,
    loading,
    recipes,
  }
})
