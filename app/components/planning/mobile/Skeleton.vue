<script setup lang="ts">
// Mirrors the mobile week view: one card per day (7), day label on top,
// then the lunch and dinner badges, or the "Pas de recette" line.
const meals = [
  { lunch: 'w-36', dinner: 'w-28' },
  { lunch: '', dinner: '' },
  { lunch: 'w-40', dinner: 'w-32' },
  { lunch: '', dinner: 'w-36' },
  { lunch: 'w-32', dinner: 'w-24' },
  { lunch: 'w-28', dinner: 'w-40' },
  { lunch: '', dinner: '' },
]
</script>

<template>
  <div class="flex flex-col gap-3" aria-busy="true" aria-live="polite">
    <span class="sr-only">Chargement du planning…</span>
    <div
      v-for="(meal, index) in meals"
      :key="index"
      class="border border-gray-200 dark:border-neutral-800 rounded-lg p-4 animate-pulse"
    >
      <!-- Day label -->
      <div class="flex items-center h-5">
        <div class="h-3.5 w-16 rounded bg-accented" />
      </div>

      <!-- Lunch + dinner badges -->
      <div v-if="meal.lunch || meal.dinner" class="grid grid-rows-2 gap-2 mt-1">
        <div class="h-6">
          <div
            v-if="meal.lunch"
            class="h-6 rounded-md bg-primary/30"
            :class="meal.lunch"
          />
        </div>
        <div class="h-6">
          <div
            v-if="meal.dinner"
            class="h-6 rounded-md bg-info/30"
            :class="meal.dinner"
          />
        </div>
      </div>

      <!-- "Pas de recette" line of an empty day -->
      <div v-else class="flex justify-center items-center h-5">
        <div class="h-3.5 w-24 rounded bg-elevated" />
      </div>
    </div>
  </div>
</template>
