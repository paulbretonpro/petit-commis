<script setup lang="ts">
const { fetchMoreRecipes, hasMore, loadingMore } = useSearchRecipes({
  paginated: true,
})
</script>

<template>
  <div v-if="hasMore" class="flex justify-center">
    <UButton
      label="Charger plus"
      color="neutral"
      variant="soft"
      icon="material-symbols:expand-more-rounded"
      :loading="loadingMore"
      @click="fetchMoreRecipes"
    />
  </div>
</template>
