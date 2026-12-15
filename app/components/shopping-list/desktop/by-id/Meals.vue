<script setup lang="ts">
import { NuxtLink } from '#components'
import { getLocalTimeZone, parseDate } from '@internationalized/date'
import type { IShoppingListMeal } from '~/utils/types/shoppingList'

const props = defineProps<{
  meals: IShoppingListMeal[]
}>()

// Folded by default on a phone so the list itself stays in view
const { isMobile } = useDevice()
const open = ref(!isMobile.value)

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

const range = computed(() => {
  const first = days.value[0]?.label
  const last = days.value.at(-1)?.label
  return first === last ? first : `${first} → ${last}`
})
</script>

<template>
  <section
    class="rounded-xl ring ring-default bg-default shadow-sm"
    aria-labelledby="shopping-list-meals-title"
  >
    <button
      type="button"
      class="w-full flex items-center gap-3 p-4 text-left cursor-pointer lg:cursor-default"
      :aria-expanded="open ? 'true' : 'false'"
      aria-controls="shopping-list-meals-content"
      @click="open = !open"
    >
      <div
        class="flex items-center justify-center size-9 shrink-0 rounded-full bg-secondary/10 text-secondary"
      >
        <UIcon name="material-symbols:restaurant-rounded" class="size-5" />
      </div>
      <div class="min-w-0 flex-1">
        <h2 id="shopping-list-meals-title" class="font-semibold leading-tight">
          Repas de cette liste
        </h2>
        <p class="text-sm text-muted truncate first-letter:uppercase">
          {{ meals.length }} repas · {{ range }}
        </p>
      </div>
      <UIcon
        name="material-symbols:keyboard-arrow-down-rounded"
        class="size-6 shrink-0 text-dimmed transition-transform lg:hidden"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <div
      v-show="open"
      id="shopping-list-meals-content"
      class="px-4 pb-4 pt-1 lg:block!"
    >
      <ul class="space-y-3 border-t border-default pt-3">
        <li v-for="day in days" :key="day.date" class="space-y-1.5">
          <div
            class="text-xs font-semibold uppercase tracking-wide text-dimmed"
          >
            {{ day.label }}
          </div>

          <ul class="space-y-1.5">
            <li
              v-for="meal in day.meals"
              :key="meal.id"
              class="flex items-center gap-2 min-w-0 text-sm"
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
    </div>
  </section>
</template>
