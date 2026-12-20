<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import type { IRecipe } from '~~/server/api/recipes/type'

defineProps<{
  loading: boolean
  recipes: IRecipe[]
}>()

const { filters, error, hasActiveFilters } = storeToRefs(useRecipesStore())
const { handleResetFilter } = useRecipesStore()
const { fetchRecipes } = useSearchRecipes({ paginated: true })

// The search bar sits above the list, outside the filters drawer and its
// "Appliquer" button: search as the user types, like on desktop
const fetchRecipesDebounce = useDebounceFn(fetchRecipes, 600)

watch(() => filters.value.search, fetchRecipesDebounce)
</script>

<template>
  <PageHeader title="Recettes" root>
    <NuxtLink to="/recipes/create">
      <UButton
        label="Créer"
        color="neutral"
        variant="soft"
        icon="material-symbols:add-rounded"
      />
    </NuxtLink>
  </PageHeader>

  <RecipesListSkeleton v-if="loading" mobile />
  <template v-else>
    <div class="flex items-center gap-2">
      <UInput
        v-model="filters.search"
        placeholder="Rechercher une recette"
        icon="material-symbols:search-rounded"
        size="xl"
        class="flex-1"
      >
        <template v-if="filters.search?.length" #trailing>
          <UButton
            color="neutral"
            variant="link"
            icon="i-lucide-circle-x"
            aria-label="Clear input"
            @click="filters.search = undefined"
          />
        </template>
      </UInput>

      <RecipesMobileListFilters />
    </div>

    <div class="grid grid-cols-1 gap-4">
      <template v-if="recipes.length">
        <NuxtLink
          v-for="recipe in recipes"
          :key="recipe.id"
          :to="`/recipes/${recipe.id}`"
        >
          <SharedCardRecipe :recipe />
        </NuxtLink>

        <RecipesListLoadMore />
      </template>

      <SharedEmptyState
        v-else-if="error"
        error
        icon="material-symbols:error-outline-rounded"
        title="Impossible de charger les recettes"
        description="Vérifiez votre connexion puis réessayez."
      >
        <UButton
          label="Réessayer"
          icon="material-symbols:refresh-rounded"
          @click="fetchRecipes"
        />
      </SharedEmptyState>

      <SharedEmptyState
        v-else-if="hasActiveFilters"
        icon="material-symbols:search-off-rounded"
        title="Aucune recette ne correspond"
        description="Essayez d'élargir ou de réinitialiser vos filtres."
      >
        <UButton
          label="Réinitialiser les filtres"
          variant="outline"
          color="neutral"
          @click="
            () => {
              handleResetFilter()
              fetchRecipes()
            }
          "
        />
      </SharedEmptyState>

      <SharedEmptyState
        v-else
        :icon="ICON_RECIPE_WITHOUT_IMAGE"
        title="Pas encore de recette"
        description="Ajoutez votre première recette pour commencer à planifier vos repas."
      >
        <UButton
          to="/recipes/create"
          label="Créer une recette"
          icon="material-symbols:add-rounded"
        />
      </SharedEmptyState>
    </div>
  </template>
</template>
