<script setup lang="ts">
import type { TRecipeMealType } from '~/stores/useRecipesStore'

const { filters } = storeToRefs(useRecipesStore())

const mealItems = [
  { label: 'Tous', value: 'all' },
  { label: 'Midi', value: 'lunch', icon: 'mdi:weather-sunny' },
  { label: 'Soir', value: 'dinner', icon: 'mdi:weather-night' },
]

const mealType = computed({
  get: () => filters.value.mealType ?? 'all',
  set: (value: string) => {
    filters.value.mealType =
      value === 'all' ? undefined : (value as TRecipeMealType)
  },
})
</script>

<template>
  <UFormField label="Repas" help="Recettes déjà prévues pour ce repas">
    <UTabs
      v-model="mealType"
      :items="mealItems"
      :content="false"
      size="sm"
      class="w-full"
    />
  </UFormField>

  <USwitch
    v-model="filters.notRecent"
    label="Ça fait longtemps"
    description="Pas au planning depuis 30 jours"
  />
</template>
