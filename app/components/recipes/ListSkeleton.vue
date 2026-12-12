<script setup lang="ts">
// Mirrors SharedCardRecipe: image area with the servings badge,
// then the title line and the category + "add to planning" line.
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
      <div
        v-for="key in count"
        :key
        class="rounded-xl bg-default ring ring-default shadow-sm overflow-hidden animate-pulse"
      >
        <!-- Image area -->
        <div class="relative h-48 bg-elevated">
          <!-- Servings badge -->
          <div
            class="absolute bottom-3 left-4 h-6 w-12 rounded-md bg-primary/30"
          />
        </div>

        <div class="space-y-1 p-4">
          <!-- Title -->
          <div class="flex h-6 items-center">
            <div class="h-4 w-3/4 rounded bg-accented" />
          </div>

          <!-- Category + add to planning button -->
          <div class="flex h-8 items-center justify-between gap-2">
            <div class="h-4 w-1/3 rounded bg-secondary/25" />
            <div class="size-8 rounded-md bg-primary/15" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
