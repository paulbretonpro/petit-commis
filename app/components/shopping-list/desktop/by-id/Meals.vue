<script setup lang="ts">
import { NuxtLink } from '#components'
import { getLocalTimeZone, parseDate } from '@internationalized/date'
import type { IShoppingListMeal } from '~/utils/types/shoppingList'

const props = defineProps<{
  meals: IShoppingListMeal[]
}>()

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

// Meals grouped by day, lunch before dinner (type 0 = midi, 1 = soir)
const days = computed(() => {
  const groups = new Map<string, IShoppingListMeal[]>()

  for (const meal of props.meals) {
    groups.set(meal.date, [...(groups.get(meal.date) ?? []), meal])
  }

  return [...groups.entries()].map(([date, meals]) => ({
    date,
    label: dayFormatter.format(parseDate(date).toDate(getLocalTimeZone())),
    meals,
  }))
})
</script>

<template>
  <section
    class="rounded-xl ring ring-default bg-default shadow-sm p-4 space-y-3"
    aria-labelledby="shopping-list-meals-title"
  >
    <div class="flex items-center gap-2">
      <UIcon
        name="material-symbols:restaurant-rounded"
        class="size-5 text-primary"
      />
      <h2 id="shopping-list-meals-title" class="font-semibold">
        Repas de cette liste
      </h2>
      <UBadge
        :label="String(meals.length)"
        variant="soft"
        color="neutral"
        size="sm"
        class="ml-auto"
      />
    </div>

    <ul class="space-y-2">
      <li v-for="day in days" :key="day.date" class="flex gap-3 text-sm">
        <span
          class="w-24 shrink-0 whitespace-nowrap text-muted first-letter:uppercase"
        >
          {{ day.label }}
        </span>

        <ul class="min-w-0 flex-1 space-y-1">
          <li
            v-for="meal in day.meals"
            :key="meal.id"
            class="flex items-center gap-2 min-w-0"
          >
            <UIcon
              :name="
                meal.type === 0
                  ? 'material-symbols:sunny-outline-rounded'
                  : 'material-symbols:dark-mode-outline-rounded'
              "
              :aria-label="meal.type === 0 ? 'Midi' : 'Soir'"
              class="size-4 shrink-0 text-secondary"
            />
            <component
              :is="meal.recipeId ? NuxtLink : 'span'"
              :to="meal.recipeId ? `/recipes/${meal.recipeId}` : undefined"
              class="truncate"
              :class="
                meal.recipeName
                  ? 'font-medium text-highlighted hover:text-primary'
                  : 'text-toned italic'
              "
            >
              {{ meal.recipeName || meal.note }}
            </component>
          </li>
        </ul>
      </li>
    </ul>
  </section>
</template>
