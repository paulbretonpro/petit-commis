<script setup lang="ts">
const { filters, loading } = storeToRefs(useRecipesStore())
const { handleResetFilter } = useRecipesStore()

const { categories } = useCategories()
const { fetchRecipes } = useSearchRecipes({ paginated: true })

const open = ref(false)
const { visible: bottomNav, mode: navMode } = useBottomNav()

const nbSelectedFilters = computed(
  () => Object.entries(filters.value).filter(([_, filter]) => !!filter).length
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
    <Teleport v-if="navMode === 'fab'" defer to="#bottom-nav-accessory">
      <UChip :show="nbSelectedFilters > 0" :text="nbSelectedFilters" size="3xl">
        <UButton
          :loading
          color="primary"
          icon="material-symbols:filter-list-rounded"
          aria-label="Filtres"
          class="size-16 justify-center rounded-full shadow-lg"
          @click="open = true"
        />
      </UChip>
    </Teleport>
    <div
      v-else
      class="self-end fixed right-6"
      :class="
        bottomNav
          ? 'z-[60] bottom-[calc(6rem+env(safe-area-inset-bottom))]'
          : 'bottom-8'
      "
    >
      <UChip :show="nbSelectedFilters > 0" :text="nbSelectedFilters" size="3xl">
        <UButton
          block
          :loading
          color="primary"
          icon="material-symbols:filter-list-rounded"
          class="rounded-full shadow-lg h-16 w-16"
        />
      </UChip>
    </div>

    <template #body>
      <div class="space-y-4">
        <UFormField label="Nom" help="3 caractères minimum">
          <UInput
            v-model="filters.search"
            placeholder="Ex : Sushis"
            class="w-full"
          >
            <template #trailing>
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                icon="i-lucide-circle-x"
                aria-label="Clear input"
                @click="filters.search = undefined"
              />
            </template>
          </UInput>
        </UFormField>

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
