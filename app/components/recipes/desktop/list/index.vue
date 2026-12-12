<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import type { IRecipe } from '~~/server/api/recipes/type'

defineProps<{
  loading: boolean
  recipes: IRecipe[]
}>()

const { fetchRecipes, filters, error } = useSearchRecipes({ paginated: true })
const { hasActiveFilters } = storeToRefs(useRecipesStore())
const { handleResetFilter } = useRecipesStore()

const fetchRecipesDebounce = useDebounceFn(fetchRecipes, 600)

watch(filters, fetchRecipesDebounce, {
  deep: true,
})
</script>

<template>
  <PageHeader title="Recettes" />

  <div class="grid grid-cols-[18rem_auto] gap-6">
    <div class="sticky top-20 z-50 h-fit">
      <RecipesDesktopListFilters />
    </div>

    <RecipesListSkeleton v-if="loading" class="grow" />

    <SharedEmptyState
      v-else-if="error"
      error
      icon="material-symbols:error-outline-rounded"
      title="Impossible de charger les recettes"
      description="Vérifiez votre connexion puis réessayez."
      class="grow"
    >
      <UButton
        label="Réessayer"
        icon="material-symbols:refresh-rounded"
        @click="fetchRecipes"
      />
    </SharedEmptyState>

    <div v-else-if="recipes.length" class="grow flex flex-col gap-6">
      <div v-auto-animate class="grid grid-cols-2 lg:grid-cols-3 gap-6">
        <NuxtLink
          v-for="recipe in recipes"
          :key="recipe.id"
          :to="`/recipes/${recipe.id}`"
        >
          <SharedCardRecipe :recipe />
        </NuxtLink>
      </div>

      <RecipesListLoadMore />
    </div>

    <SharedEmptyState
      v-else-if="hasActiveFilters"
      icon="material-symbols:search-off-rounded"
      title="Aucune recette ne correspond"
      description="Essayez d'élargir ou de réinitialiser vos filtres."
      class="grow"
    >
      <UButton
        label="Réinitialiser les filtres"
        variant="outline"
        color="neutral"
        @click="handleResetFilter"
      />
    </SharedEmptyState>

    <SharedEmptyState
      v-else
      :icon="ICON_RECIPE_WITHOUT_IMAGE"
      title="Pas encore de recette"
      description="Ajoutez votre première recette pour commencer à planifier vos repas."
      class="grow"
    >
      <UButton
        to="/recipes/create"
        label="Créer une recette"
        icon="material-symbols:add-rounded"
      />
    </SharedEmptyState>
  </div>
</template>
