<script setup lang="ts">
const { filters, loading } = storeToRefs(useRecipesStore())
const { handleResetFilter } = useRecipesStore()

const { categories } = useCategories()
const { fetchRecipes } = useSearchRecipes({ paginated: true })

const open = ref(false)

// The search sits beside the button, outside the drawer: not counted here
const nbSelectedFilters = computed(
  () =>
    Object.entries(filters.value).filter(
      ([key, filter]) => key !== 'search' && !!filter
    ).length
)

// Resetting outside of "Appliquer" must refresh the list too
const handleReset = () => {
  handleResetFilter()
  fetchRecipes()
}

const handleApply = () => {
  open.value = false
  fetchRecipes()
}
</script>

<template>
  <UDrawer v-model:open="open">
    <UChip :show="nbSelectedFilters > 0" :text="nbSelectedFilters" size="3xl">
      <UButton
        :loading
        color="neutral"
        variant="outline"
        size="xl"
        icon="material-symbols:filter-list-rounded"
        aria-label="Filtres"
      />
    </UChip>

    <template #body>
      <div class="space-y-4">
        <UFormField label="Catégorie">
          <USelectMenu
            v-model="filters.categoryId"
            :items="categories"
            :search-input="false"
            placeholder="Ex : Plat"
            label-key="name"
            value-key="id"
            class="w-full"
          />
        </UFormField>

        <RecipesListMealFilters />
      </div>
    </template>

    <template #footer>
      <UButton
        label="Réinitialiser"
        :loading
        size="xl"
        variant="outline"
        color="neutral"
        block
        @click="handleReset"
      />

      <UButton label="Appliquer" size="xl" block @click="handleApply" />
    </template>
  </UDrawer>
</template>
