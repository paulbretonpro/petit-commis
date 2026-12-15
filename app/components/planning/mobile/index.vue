<script setup lang="ts">
import { getLocalTimeZone, type CalendarDate } from '@internationalized/date'
import type { Ref } from 'vue'
import type { IPlanning } from '~~/server/api/planning/type'
import { subtractDays, addDays } from '~/utils/date-helper'

defineProps<{
  editMode: boolean
}>()

const { dayIsSelected, handleSelectDaysToShoppingList } = useShoppingListStore()

const currentWeekDate = ref(startOfWeek(today())) as Ref<CalendarDate>
const openEditDay = ref(false)
const selectedDay = ref<CalendarDate>()

const recipeByDay = computed(() => {
  if (selectedDay.value === undefined) {
    return
  }

  return {
    lunch: recipesPlanned.value.find(
      (planning) =>
        planning.date === selectedDay.value?.toString() && planning.type === 0
    ),
    dinner: recipesPlanned.value.find(
      (planning) =>
        planning.date === selectedDay.value?.toString() && planning.type === 1
    ),
  }
})

const visibleWeekDays = computed(() => {
  const start = startOfWeek(currentWeekDate.value)
  const end = endOfWeek(currentWeekDate.value)
  const days = eachDay(start, end)

  return days.map((day) => ({
    day,
    lunch: recipesPlanned.value.find(
      (p) => p.date === day.toString() && p.type === 0
    ),
    dinner: recipesPlanned.value.find(
      (p) => p.date === day.toString() && p.type === 1
    ),
  }))
})

const isWeekEmpty = computed(() =>
  visibleWeekDays.value.every(({ lunch, dinner }) => !lunch && !dinner)
)

const {
  data: recipesPlanned,
  status,
  error,
  refresh,
} = useAsyncData(
  'planning-week',
  () => {
    const start = startOfWeek(currentWeekDate.value)
    const end = endOfWeek(currentWeekDate.value)

    return $fetch<IPlanning[]>('/api/planning', {
      method: 'GET',
      params: {
        date_start: start.toString(),
        date_end: end.toString(),
        with_resources: true,
      },
    })
  },
  {
    default: () => [],
    server: false,
    immediate: true,
    watch: [currentWeekDate],
  }
)

// The week is only fetched in the browser: the server renders the skeleton
// ("idle"), and so must the hydration, or the page breaks on a full load.
const loading = computed(
  () => status.value === 'idle' || status.value === 'pending'
)

const prevWeek = () => {
  currentWeekDate.value = subtractDays(currentWeekDate.value, 7)
}

const nextWeek = () => {
  currentWeekDate.value = addDays(currentWeekDate.value, 7)
}

const setRecipeDay = (day: CalendarDate) => {
  selectedDay.value = day

  openEditDay.value = true
}
</script>

<template>
  <div class="space-y-4">
    <!-- Navigation semaine -->
    <div class="flex items-center justify-between">
      <UButton
        icon="material-symbols:arrow-left-alt-rounded"
        @click="prevWeek"
      />
      <div class="text-center text-base font-medium">
        Semaine du {{ visibleWeekDays[0]?.day.day }}/{{
          visibleWeekDays[0]?.day.month
        }}
      </div>
      <UButton
        icon="material-symbols:arrow-right-alt-rounded"
        @click="nextWeek"
      />
    </div>

    <!-- Chargement -->
    <PlanningMobileSkeleton v-if="loading" />

    <SharedEmptyState
      v-else-if="error"
      error
      icon="material-symbols:error-outline-rounded"
      title="Impossible de charger le planning"
      description="Vérifiez votre connexion puis réessayez."
    >
      <UButton
        label="Réessayer"
        icon="material-symbols:refresh-rounded"
        @click="() => refresh()"
      />
    </SharedEmptyState>

    <!-- Planning jour par jour -->
    <div v-else class="flex flex-col gap-3">
      <UAlert
        v-if="editMode"
        icon="material-symbols:shopping-cart-outline-rounded"
        color="primary"
        variant="subtle"
        title="Choisissez les jours de la liste de courses"
        description="Touchez un jour pour le cocher, puis appuyez sur Terminer."
      />

      <UAlert
        v-else-if="isWeekEmpty"
        icon="material-symbols:calendar-add-on-outline-rounded"
        color="primary"
        variant="subtle"
        title="Aucun repas prévu cette semaine"
        description="Touchez un jour pour y ajouter une recette ou une note."
      />

      <div
        v-for="({ day, lunch, dinner }, index) in visibleWeekDays"
        :key="index"
        class="border rounded-lg p-4 transition-colors"
        :class="
          editMode && dayIsSelected(day)
            ? 'border-primary bg-primary/5'
            : 'border-gray-200 dark:border-neutral-800'
        "
        @click="
          () =>
            editMode ? handleSelectDaysToShoppingList(day) : setRecipeDay(day)
        "
      >
        <div
          class="text-sm font-semibold text-gray-700 flex justify-between items-center gap-2"
        >
          <span class="flex items-center gap-2">
            <!-- The whole card toggles the day; the checkbox only shows it -->
            <UCheckbox
              v-if="editMode"
              :model-value="dayIsSelected(day)"
              :aria-label="`Sélectionner le ${day.day}/${day.month}`"
              @click.prevent.stop="handleSelectDaysToShoppingList(day)"
            />
            {{
              WEEK_DAYS_LABELS[
                (day.toDate(getLocalTimeZone()).getDay() + 6) % 7
              ]
            }}
            {{ day.day }}/{{ day.month }}
          </span>
          <span
            v-if="!day.compare(today())"
            class="text-primary-600 font-bold text-xs"
          >
            Aujourd'hui
          </span>
        </div>

        <div v-if="lunch || dinner" class="grid grid-rows-2 gap-2 mt-1">
          <div
            :class="{
              'grid grid-cols-[auto_auto] gap-2': lunch?.recipe && lunch.note,
            }"
          >
            <UBadge
              v-if="lunch && lunch.recipe"
              :label="lunch.recipe?.name"
              icon="mdi:weather-sunny"
              class="max-w-fit truncate"
            />
            <UBadge
              v-if="lunch && lunch.note"
              :label="lunch.note"
              icon="material-symbols:sticky-note-2-outline-rounded"
              variant="subtle"
              class="max-w-fit truncate"
            />
          </div>
          <div
            :class="{
              'grid grid-cols-[auto_auto] gap-2': dinner?.recipe && dinner.note,
            }"
          >
            <UBadge
              v-if="dinner && dinner.recipe"
              color="info"
              :label="dinner.recipe?.name"
              icon="mdi:weather-night"
              class="max-w-fit truncate"
            />
            <UBadge
              v-if="dinner && dinner.note"
              color="info"
              :label="dinner.note"
              variant="subtle"
              icon="material-symbols:sticky-note-2-outline-rounded"
              class="max-w-fit truncate"
            />
          </div>
        </div>
        <div
          v-else
          class="text-sm text-gray-500 dark:text-neutral-700 text-center"
        >
          Pas de recette
        </div>
      </div>
    </div>

    <LazyPlanningModalEditPlanning
      v-if="selectedDay"
      v-model="openEditDay"
      :day="selectedDay"
      :recipes="recipeByDay"
      @planning-has-updated="refresh"
    />
  </div>
</template>
