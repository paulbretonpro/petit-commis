<script setup lang="ts">
// Grid of SharedCardRecipeSkeleton, laid out like the recipe list.
const props = defineProps<{
  mobile?: boolean
}>()

const count = computed(() => (props.mobile ? 3 : 6))
</script>

<template>
  <div class="flex flex-col gap-4" aria-busy="true" aria-live="polite">
    <span class="sr-only">Chargement des recettes…</span>

    <!-- Search input placeholder (mobile list shows it above the cards) -->
    <div
      v-if="mobile"
      class="h-11 w-full rounded-md bg-elevated ring ring-default animate-pulse"
    />

    <div
      :class="
        mobile
          ? 'grid grid-cols-1 gap-4'
          : 'grid grid-cols-2 lg:grid-cols-3 gap-6'
      "
    >
      <SharedCardRecipeSkeleton v-for="key in count" :key />
    </div>
  </div>
</template>
