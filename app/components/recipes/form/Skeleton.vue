<script setup lang="ts">
const { visible: bottomNav } = useBottomNav()

// Mirrors RecipesForm: page header with the submit button, image field next
// to the "Informations générales" card, then the ingredients and steps editor.
const fieldLabel = 'h-4 rounded bg-accented'
const fieldInput = 'h-9 w-full rounded-md ring ring-inset ring-accented'
</script>

<template>
  <div
    class="flex flex-col gap-6 pb-20 md:pb-0"
    aria-busy="true"
    aria-live="polite"
  >
    <span class="sr-only">Chargement de la recette…</span>

    <!-- PageHeader -->
    <div class="flex gap-2 items-center animate-pulse">
      <div class="size-11 rounded-md bg-primary/10" />
      <div class="h-6 w-56 rounded bg-accented" />
      <div class="ml-auto hidden md:block h-8 w-32 rounded-md bg-primary/40" />
    </div>

    <div class="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <!-- Image field -->
      <div
        class="w-full aspect-[4/3] rounded-lg border border-gray-200 dark:border-neutral-800 bg-elevated animate-pulse"
      />

      <!-- "Informations générales" card -->
      <div
        class="rounded-xl bg-default ring ring-default divide-y divide-default animate-pulse"
      >
        <div class="px-4 py-5 sm:px-6">
          <div class="h-5 w-44 rounded bg-accented" />
        </div>

        <div class="p-4 sm:p-6 flex flex-col gap-4">
          <div class="space-y-2">
            <div :class="fieldLabel" class="w-36" />
            <div :class="fieldInput" />
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-2">
              <div :class="fieldLabel" class="w-20" />
              <div :class="fieldInput" />
            </div>
            <div class="space-y-2">
              <div :class="fieldLabel" class="w-40" />
              <div :class="fieldInput" />
            </div>
          </div>

          <!-- Meal tag -->
          <div class="space-y-2">
            <div :class="fieldLabel" class="w-14" />
            <div class="h-10 w-full rounded-md ring ring-inset ring-accented" />
            <div class="h-4 w-72 max-w-full rounded bg-elevated" />
          </div>

          <div class="space-y-2">
            <div :class="fieldLabel" class="w-12" />
            <div :class="fieldInput" class="h-19" />
          </div>
        </div>
      </div>
    </div>

    <!-- Ingredients and steps editor -->
    <div class="space-y-2 animate-pulse">
      <div :class="fieldLabel" class="w-40" />
      <div
        class="border border-gray-200 dark:border-neutral-800 rounded-lg overflow-hidden"
      >
        <div
          class="flex gap-1 border-b border-gray-200 dark:border-neutral-800 p-2 mb-4 bg-white dark:bg-neutral-900"
        >
          <div v-for="i in 10" :key="i" class="size-8 rounded-md bg-elevated" />
        </div>
        <div class="px-4 pb-4 min-h-64 space-y-3">
          <div class="h-5 w-32 rounded bg-accented" />
          <div class="h-4 w-1/3 rounded bg-elevated" />
          <div class="h-5 w-24 rounded bg-accented mt-6" />
        </div>
      </div>
    </div>

    <!-- Fixed submit button on mobile -->
    <div
      class="md:hidden"
      :class="
        bottomNav
          ? BOTTOM_NAV_STACK_CLASS
          : 'fixed inset-x-0 bottom-0 z-10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-default/90 backdrop-blur border-t border-default'
      "
    >
      <div class="h-10 w-full rounded-md bg-primary/40 animate-pulse" />
    </div>
  </div>
</template>
