<script setup lang="ts">
import { NuxtLink } from '#components'
import type { IPlanning } from '~~/server/api/planning/type'

const day = today()
const { currentSpace } = useHouseholdSpace()

const { data: planning, pending } = useFetch<IPlanning[]>('/api/planning', {
  key: 'home-today-planning',
  query: {
    date_start: day.toString(),
    date_end: day.toString(),
    with_resources: true,
    space: currentSpace,
  },
  default: () => [],
  server: false,
})

// type 0 = midi, type 1 = soir (same convention as the planning page)
const meals = computed(() =>
  [
    { type: 0, label: 'Midi', icon: 'material-symbols:sunny-outline-rounded' },
    {
      type: 1,
      label: 'Soir',
      icon: 'material-symbols:dark-mode-outline-rounded',
    },
  ].map((meal) => ({
    ...meal,
    planning: planning.value.find((item) => item.type === meal.type),
  }))
)
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="font-display text-2xl font-semibold">Au menu aujourd'hui</h2>
      <UButton
        to="/planning"
        variant="link"
        label="Planning"
        trailing-icon="material-symbols:arrow-right-alt-rounded"
      />
    </div>

    <div
      v-if="pending"
      class="grid grid-cols-1 sm:grid-cols-2 gap-4"
      aria-busy="true"
      aria-live="polite"
    >
      <span class="sr-only">Chargement du menu du jour…</span>
      <div
        v-for="index in 2"
        :key="index"
        class="h-[4.5rem] rounded-xl bg-elevated ring ring-default animate-pulse"
      />
    </div>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <component
        :is="meal.planning?.recipe ? NuxtLink : 'div'"
        v-for="meal in meals"
        :key="meal.type"
        :to="
          meal.planning?.recipe
            ? `/recipes/${meal.planning.recipe.id}`
            : undefined
        "
        class="flex items-center gap-4 rounded-xl p-4 ring ring-default bg-default shadow-sm transition"
        :class="{
          'hover:shadow-md hover:-translate-y-0.5': meal.planning?.recipe,
        }"
      >
        <div
          class="flex items-center justify-center size-10 shrink-0 rounded-full bg-secondary/10 text-secondary"
        >
          <UIcon :name="meal.icon" class="size-5" />
        </div>

        <div class="min-w-0 flex-1">
          <div class="text-xs font-medium uppercase tracking-wide text-muted">
            {{ meal.label }}
          </div>

          <div
            v-if="meal.planning?.recipe"
            class="truncate font-medium text-highlighted"
          >
            {{ meal.planning.recipe.name }}
            <span v-if="meal.planning.note" class="text-sm text-muted"
              >({{ meal.planning.note }})</span
            >
          </div>

          <div
            v-else-if="meal.planning?.note"
            class="flex items-center gap-1 truncate text-toned"
          >
            <UIcon
              name="material-symbols:sticky-note-2-outline-rounded"
              class="shrink-0"
            />
            <span class="truncate">{{ meal.planning.note }}</span>
          </div>

          <div v-else class="text-dimmed">Rien de prévu</div>
        </div>

        <UButton
          v-if="!meal.planning"
          to="/planning"
          variant="soft"
          size="sm"
          icon="material-symbols:add-rounded"
          label="Planifier"
          class="shrink-0"
        />
        <UIcon
          v-else-if="meal.planning.recipe"
          name="material-symbols:chevron-right-rounded"
          class="size-5 shrink-0 text-dimmed"
        />
      </component>
    </div>
  </section>
</template>
