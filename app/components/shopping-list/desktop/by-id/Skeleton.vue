<script setup lang="ts">
// Mirrors ShoppingListDesktopByIdItem: checkbox, quantity + ingredient name,
// then the actions menu button. Rendered inside the list's divided card.
const widths = ['w-32', 'w-24', 'w-40', 'w-28', 'w-36']
</script>

<template>
  <span class="sr-only">Chargement de la liste…</span>
  <div
    v-for="(width, index) in widths"
    :key="index"
    class="p-4 flex gap-4 items-center animate-pulse"
    aria-hidden="true"
  >
    <div class="size-5 shrink-0 rounded-full ring ring-inset ring-accented" />
    <div class="h-4 rounded bg-accented" :class="width" />
    <div class="ml-auto size-8 rounded-md bg-elevated" />
  </div>
</template>
