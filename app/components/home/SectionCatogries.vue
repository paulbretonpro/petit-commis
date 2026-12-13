<script setup lang="ts">
import type { ICategory } from '~~/server/api/categories/type'

defineProps<{
  categories: ICategory[]
  loading: boolean
}>()

defineEmits(['open-category'])
</script>

<template>
  <section class="space-y-4">
    <h2 class="font-display text-2xl font-semibold">Catégories</h2>

    <HomeCategoriesSkeleton v-if="loading" />

    <div
      v-else
      class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:flex lg:flex-wrap gap-6"
    >
      <UBadge
        v-for="category in categories"
        :key="category.id"
        variant="subtle"
        size="xl"
        :label="category.name"
        as="button"
        type="button"
        class="cursor-pointer justify-center transition hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-primary"
        @click="$emit('open-category', category)"
      />
    </div>
  </section>
</template>
