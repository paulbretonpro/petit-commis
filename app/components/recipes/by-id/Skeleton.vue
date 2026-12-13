<script setup lang="ts">
// Mirrors RecipesById: page header (back button, title, planning and edit
// buttons), category + servings badges, then the image next to the
// markdown content (ingredients list, then steps). On mobile the buttons
// sit in a bar fixed to the bottom of the screen.
const { isMobile } = useDevice()

const ingredients = ['w-2/5', 'w-1/2', 'w-1/3', 'w-3/5', 'w-2/5']
const steps = ['w-full', 'w-11/12', 'w-4/5', 'w-full', 'w-3/4', 'w-2/3']
</script>

<template>
  <div class="flex flex-col gap-6" aria-busy="true" aria-live="polite">
    <span class="sr-only">Chargement de la recette…</span>

    <!-- PageHeader -->
    <div class="flex gap-2 items-center animate-pulse">
      <div class="size-11 rounded-md bg-primary/10" />
      <div class="h-6 w-56 sm:w-64 rounded bg-accented" />

      <div v-if="!isMobile" class="ml-auto flex gap-4">
        <div class="size-8 rounded-md bg-primary/15" />
        <div class="h-8 w-28 rounded-md bg-primary/40" />
        <div class="h-8 w-28 rounded-md bg-error/10" />
      </div>
    </div>

    <!-- Category + servings badges -->
    <div class="flex gap-4 animate-pulse">
      <div class="h-6 w-20 rounded-md bg-primary/30" />
      <div class="h-6 w-12 rounded-md bg-primary/30" />
    </div>

    <div class="flex flex-col sm:grid sm:grid-cols-2 gap-6 items-start">
      <!-- Image -->
      <div
        class="w-full aspect-[4/3] max-h-80 sm:max-h-[28rem] rounded-lg border border-gray-200 dark:border-neutral-800 bg-elevated animate-pulse"
      />

      <!-- Markdown content -->
      <div class="w-full animate-pulse">
        <div class="h-6 w-32 rounded bg-accented mb-5" />
        <div class="space-y-3 ps-6">
          <div
            v-for="(width, index) in ingredients"
            :key="index"
            class="h-4 rounded bg-elevated"
            :class="width"
          />
        </div>

        <div class="h-6 w-24 rounded bg-accented mt-8 mb-5" />
        <div class="space-y-3">
          <div
            v-for="(width, index) in steps"
            :key="index"
            class="h-4 rounded bg-elevated"
            :class="width"
          />
        </div>
      </div>
    </div>

    <!-- Mobile action bar -->
    <template v-if="isMobile">
      <div class="h-12" />
      <div
        class="fixed bottom-0 inset-x-0 z-40 flex gap-3 border-t border-default bg-default px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] animate-pulse"
      >
        <div class="h-10 flex-1 rounded-md bg-primary/40" />
        <div class="size-10 rounded-md bg-primary/15" />
        <div class="size-10 rounded-md bg-elevated" />
      </div>
    </template>
  </div>
</template>
