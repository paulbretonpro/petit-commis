<script setup lang="ts">
// Mirrors a shopping list card: round icon, title, counts and recipes line,
// then the chevron.
</script>

<template>
  <div class="space-y-3" aria-busy="true" aria-live="polite">
    <span class="sr-only">Chargement des listes de courses…</span>
    <div
      v-for="item in 3"
      :key="item"
      class="flex items-center gap-4 rounded-xl p-4 ring ring-default bg-default animate-pulse"
      aria-hidden="true"
    >
      <div class="size-11 shrink-0 rounded-full bg-primary/15" />
      <div class="flex-1 space-y-2">
        <div class="h-4 w-40 rounded bg-accented" />
        <div class="h-3.5 w-28 rounded bg-elevated" />
        <div class="h-3.5 w-52 max-w-full rounded bg-elevated" />
      </div>
      <div class="size-5 rounded bg-elevated" />
    </div>
  </div>
</template>
