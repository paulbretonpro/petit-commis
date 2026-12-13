<script setup lang="ts">
import type { ICategory } from '~~/server/api/categories/type'

// Number of search results shown before sending the user to the recipe list
const SEARCH_PREVIEW_SIZE = 8

const { filters } = storeToRefs(useRecipesStore())

const { categories, loading: loadingCategories } = useCategories()
const { favoriteRecipes, loading: loadingRecipes } = useFavoriteRecipes()
const { fetchDebounceRecipes, recipes, loading } = useSearchRecipes()

const displayRecipes = computed(() => filters.value.search)

const previewRecipes = computed(() =>
  recipes.value.slice(0, SEARCH_PREVIEW_SIZE)
)

const now = new Date()
const greeting = now.getHours() >= 18 ? 'Bonsoir' : 'Bonjour'
const formattedDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(now)

const handleFetchRecipes = async (search: string) => {
  filters.value.search = search

  fetchDebounceRecipes()
}

// Open the recipe list filtered on the category
const handleOpenCategory = async (category: ICategory) => {
  filters.value.search = undefined
  filters.value.categoryId = category.id

  await navigateTo('/recipes')
}
</script>

<template>
  <div v-auto-animate class="flex flex-col gap-10">
    <header class="space-y-4">
      <div class="space-y-1">
        <p class="text-sm font-medium text-muted first-letter:uppercase">
          {{ formattedDate }}
        </p>
        <h1 class="font-display text-3xl sm:text-4xl font-semibold">
          {{ greeting }}, qu'est-ce qu'on mange ?
        </h1>
      </div>

      <UInput
        :model-value="filters.search"
        placeholder="Rechercher une recette"
        icon="material-symbols:search-rounded"
        size="xl"
        class="w-full"
        @update:model-value="handleFetchRecipes"
      >
        <template v-if="filters.search?.length" #trailing>
          <UButton
            color="neutral"
            variant="link"
            icon="i-lucide-circle-x"
            aria-label="Effacer la recherche"
            @click="filters.search = undefined"
          />
        </template>
      </UInput>
    </header>

    <section v-if="displayRecipes" v-auto-animate class="space-y-4">
      <h2 class="font-display text-2xl font-semibold">Résultats</h2>

      <div
        v-if="loading"
        class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
        aria-busy="true"
        aria-live="polite"
      >
        <span class="sr-only">Recherche en cours…</span>
        <SharedCardRecipeSkeleton v-for="index in 4" :key="index" />
      </div>

      <SharedEmptyState
        v-else-if="recipes.length === 0"
        icon="material-symbols:search-off-rounded"
        title="Aucune recette trouvée"
        description="Essayez un autre mot, ou créez cette recette."
      >
        <UButton
          to="/recipes/create"
          icon="material-symbols:add-rounded"
          label="Créer une recette"
          variant="soft"
        />
      </SharedEmptyState>

      <template v-else>
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          <SharedCardRecipe
            v-for="recipe in previewRecipes"
            :key="recipe.id"
            :recipe
          />
        </div>

        <div class="flex justify-center">
          <UButton
            to="/recipes"
            variant="link"
            :label="
              recipes.length > SEARCH_PREVIEW_SIZE
                ? `Voir les ${recipes.length} résultats`
                : 'Voir dans les recettes'
            "
            trailing-icon="material-symbols:arrow-right-alt-rounded"
          />
        </div>
      </template>
    </section>

    <template v-else>
      <HomeTodayMenu />
      <HomeSectionRecipes
        :recipes="favoriteRecipes"
        :loading="loadingRecipes"
      />
      <HomeSectionCatogries
        :categories
        :loading="loadingCategories"
        @open-category="handleOpenCategory"
      />
    </template>
  </div>
</template>
