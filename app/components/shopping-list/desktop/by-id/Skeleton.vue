<script setup lang="ts">
// Mirrors ShoppingListDesktopByIdItem: round checkbox, ingredient name,
// quantity pill, then the actions menu button. Rendered inside the list's
// divided card.
const widths = ['w-32', 'w-24', 'w-40', 'w-28', 'w-36']
</script>

<template>
  <li class="sr-only">Chargement de la liste…</li>
  <li
    v-for="(width, index) in widths"
    :key="index"
    class="ps-4 pe-2 py-3.5 flex gap-3 items-center animate-pulse"
    aria-hidden="true"
  >
    <div class="size-5 shrink-0 rounded-full ring ring-inset ring-accented" />
    <div class="h-4 rounded bg-accented" :class="width" />
    <div class="ml-auto h-6 w-12 rounded-full bg-elevated" />
    <div class="size-8 rounded-md bg-elevated" />
  </li>
</template>
