<script setup lang="ts">
// Mirrors a shopping list row: name and date, then the arrow button.
// Rendered inside the list's divided card.
</script>

<template>
  <span class="sr-only">Chargement des listes de courses…</span>
  <div
    v-for="item in 4"
    :key="item"
    class="p-4 flex justify-between items-center animate-pulse"
    aria-hidden="true"
  >
    <div class="flex flex-col gap-1">
      <div class="flex items-center h-6">
        <div class="h-4 w-36 rounded bg-accented" />
      </div>
      <div class="flex items-center h-5">
        <div class="h-3.5 w-20 rounded bg-elevated" />
      </div>
    </div>
    <div class="size-8 rounded-md bg-primary/15" />
  </div>
</template>
