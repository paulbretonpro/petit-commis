<script setup lang="ts">
const widths = [
  'lg:w-16',
  'lg:w-12',
  'lg:w-20',
  'lg:w-20',
  'lg:w-16',
  'lg:w-20',
]
</script>

<!--
  Mirrors the category badges of HomeSectionCatogries
  (UBadge, variant subtle, size xl: 32px high, rounded-md).
-->
<template>
  <div
    class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:flex lg:flex-wrap gap-6"
    aria-busy="true"
    aria-live="polite"
  >
    <span class="sr-only">Chargement des catégories…</span>
    <div
      v-for="(width, index) in widths"
      :key="index"
      :class="width"
      class="h-8 rounded-md bg-primary/10 ring ring-inset ring-primary/25 animate-pulse"
    />
  </div>
</template>
