<script setup lang="ts">
import type { IRecipe } from '~~/server/api/recipes/type'

defineProps<{
  recipes: Partial<IRecipe>[]
  loading: boolean
}>()

const emit = defineEmits(['open-recipe'])
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="font-display text-2xl font-semibold">Recettes favorites</h2>
      <NuxtLink to="/recipes">
        <UButton
          variant="link"
          label="Voir plus"
          trailing-icon="material-symbols:arrow-right-alt-rounded"
        />
      </NuxtLink>
    </div>

    <!-- Same track as the UCarousel below: -ms-4 container, ps-4 items -->
    <div
      v-if="loading"
      class="flex -ms-4 pt-1 pb-2 overflow-hidden"
      aria-busy="true"
      aria-live="polite"
    >
      <span class="sr-only">Chargement des recettes favorites…</span>
      <div
        v-for="index in 4"
        :key="index"
        class="min-w-0 shrink-0 ps-4 basis-1/2 sm:basis-1/3 md:basis-1/4"
      >
        <SharedCardRecipeSkeleton />
      </div>
    </div>

    <template v-else>
      <SharedEmptyState
        v-if="recipes.length === 0"
        icon="material-symbols:favorite-outline-rounded"
        title="Pas encore de favoris"
        description="Vos recettes préférées apparaîtront ici."
        class="rounded-xl ring ring-default"
      >
        <UButton
          to="/recipes"
          label="Parcourir les recettes"
          variant="soft"
        />
      </SharedEmptyState>

      <UCarousel
        v-else
        v-slot="{ item }"
        :items="recipes"
        :ui="{
          item: 'basis-1/2 sm:basis-1/3 md:basis-1/4',
          // Room for the card ring, shadow and hover lift, which the
          // carousel viewport would otherwise clip
          container: 'pt-1 pb-2',
        }"
      >
        <NuxtLink :custom="item.id === 0" :to="`/recipes/${item.id}`">
          <SharedCardRecipe
            :recipe="item"
            without-link
            @click="emit('open-recipe')"
          />
        </NuxtLink>
      </UCarousel>
    </template>
  </section>
</template>
