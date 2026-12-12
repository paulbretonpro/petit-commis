<script setup lang="ts">
const { isMobile } = useDevice()

const { recipes, fetchRecipes } = useSearchRecipes({ paginated: true })

const skeletonLoading = ref(true)

onMounted(async () => {
  skeletonLoading.value = true
  await fetchRecipes()
  skeletonLoading.value = false
})
</script>

<template>
  <div class="relative flex flex-col gap-4">
    <!-- Mobile -->
    <LazyRecipesMobileList
      v-if="isMobile"
      :recipes
      :loading="skeletonLoading"
    />
    <LazyRecipesMobileListFilters v-if="isMobile" />

    <!-- desktop -->
    <LazyRecipesDesktopList v-else :recipes :loading="skeletonLoading" />
  </div>
</template>
