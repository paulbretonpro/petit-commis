<script setup lang="ts">
import type { CalendarDate } from '@internationalized/date'

// Mirrors the desktop calendar grid: same days as the loaded month (5 or 6
// weeks), days outside the month greyed, day number on top and a few meal
// badge placeholders.
const props = defineProps<{
  days: CalendarDate[]
  month: CalendarDate
}>()

// Deterministic sprinkle of meal placeholders, so the grid doesn't look empty
const hasLunch = (index: number) => index % 3 === 1
const hasDinner = (index: number) => index % 4 === 2

const cells = computed(() =>
  props.days.map((day, index) => ({
    day,
    isOtherMonth: !isSameMonth(day, props.month),
    isToday: !day.compare(today()),
    lunch: hasLunch(index),
    dinner: hasDinner(index),
  }))
)
</script>

<template>
  <div class="grid grid-cols-7 gap-2 mt-2" aria-busy="true" aria-live="polite">
    <span class="sr-only">Chargement du planning…</span>
    <div
      v-for="(cell, index) in cells"
      :key="index"
      class="border border-gray-200 dark:border-neutral-800 rounded-lg h-30 p-4 overflow-hidden"
      :class="{ 'bg-gray-100 dark:bg-neutral-800': cell.isOtherMonth }"
    >
      <div class="flex items-center h-6">
        <div
          class="text-xs font-semibold"
          :class="cell.isToday ? 'text-primary font-bold' : 'text-gray-700'"
        >
          {{ cell.day.day }}
        </div>
      </div>

      <div
        v-if="!cell.isOtherMonth"
        class="grid grid-rows-2 gap-2 mt-1 animate-pulse"
      >
        <div class="h-6">
          <div v-if="cell.lunch" class="h-6 w-4/5 rounded-md bg-primary/30" />
        </div>
        <div class="h-6">
          <div v-if="cell.dinner" class="h-6 w-3/5 rounded-md bg-info/30" />
        </div>
      </div>
    </div>
  </div>
</template>
