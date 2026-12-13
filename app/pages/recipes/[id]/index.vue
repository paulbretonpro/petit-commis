<script setup lang="ts">
const { recipe } = useRecipeById()

// Warm up the markdown parser (unified/remark are loaded on first use) while
// the recipe is still being fetched, so its content renders right away.
if (import.meta.client) {
  parseMarkdown('').catch(() => {})
}
</script>

<template>
  <RecipesById v-if="recipe" :recipe />
  <RecipesByIdSkeleton v-else />
</template>
