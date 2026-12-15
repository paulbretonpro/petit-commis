<script setup lang="ts">
import { getLocalTimeZone, parseDate } from '@internationalized/date'
import type { IShoppingListSummary } from '~/utils/types/shoppingList'

const { data, pending, error, refresh } = useFetch<IShoppingListSummary[]>(
  '/api/shopping-list',
  {
    default: () => [],
    key: 'shopping-list',
  }
)

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const createdFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
})

const formatDay = (date: string) =>
  dayFormatter.format(parseDate(date).toDate(getLocalTimeZone()))

const lists = computed(() =>
  data.value.map((list) => {
    const first = list.meals[0]?.date
    const last = list.meals.at(-1)?.date
    const created = createdFormatter.format(new Date(list.createdAt))

    // Lists made before the meals were kept only have their creation date
    const title = !first
      ? `Liste du ${created}`
      : first === last
        ? formatDay(first)
        : `${formatDay(first)} → ${formatDay(last!)}`

    const names = [
      ...new Set(
        list.meals
          .map((meal) => meal.recipeName)
          .filter((name): name is string => !!name)
      ),
    ]

    return {
      id: list.id,
      title,
      created,
      itemCount: list.itemCount,
      mealCount: list.meals.length,
      recipes:
        names.length > 3
          ? `${names.slice(0, 3).join(', ')} +${names.length - 3}`
          : names.join(', '),
    }
  })
)

const plural = (count: number, word: string) =>
  `${count} ${word}${count > 1 ? 's' : ''}`
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-5">
    <div class="flex items-center gap-4">
      <div class="min-w-0 flex-1">
        <h1
          class="font-display text-2xl font-semibold leading-tight text-highlighted"
        >
          Listes de courses
        </h1>
        <p class="text-sm text-muted">Préparées depuis votre planning</p>
      </div>
      <UButton
        v-if="!pending && !error && data.length"
        to="/planning"
        icon="material-symbols:add-rounded"
        variant="soft"
        aria-label="Nouvelle liste"
      >
        <span class="hidden sm:inline">Nouvelle liste</span>
      </UButton>
    </div>

    <ShoppingListDesktopListSkeleton v-if="pending" />

    <SharedEmptyState
      v-else-if="error"
      error
      icon="material-symbols:error-outline-rounded"
      title="Impossible de charger vos listes"
      description="Vérifiez votre connexion puis réessayez."
      class="rounded-xl ring ring-default bg-default"
    >
      <UButton
        label="Réessayer"
        icon="material-symbols:refresh-rounded"
        @click="() => refresh()"
      />
    </SharedEmptyState>

    <ul v-else-if="lists.length" class="space-y-3">
      <li v-for="(list, index) in lists" :key="list.id">
        <NuxtLink
          :to="`/shopping-list/${list.id}`"
          class="group flex items-center gap-4 rounded-xl p-4 ring ring-default bg-default shadow-sm transition hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <div
            class="flex items-center justify-center size-11 shrink-0 rounded-full"
            :class="
              index === 0
                ? 'bg-primary text-inverted'
                : 'bg-primary/10 text-primary'
            "
          >
            <UIcon
              name="material-symbols:shopping-cart-outline-rounded"
              class="size-6"
            />
          </div>

          <div class="min-w-0 flex-1 space-y-0.5">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                class="font-semibold text-highlighted first-letter:uppercase"
              >
                {{ list.title }}
              </span>
              <UBadge
                v-if="index === 0"
                label="Dernière"
                variant="soft"
                size="sm"
                class="shrink-0"
              />
            </div>
            <p class="text-sm text-muted">
              {{ plural(list.itemCount, 'article') }}
              <template v-if="list.mealCount">
                · {{ list.mealCount }} repas
              </template>
              <span class="hidden sm:inline">
                · créée le {{ list.created }}</span
              >
            </p>
            <p v-if="list.recipes" class="text-sm text-toned truncate">
              {{ list.recipes }}
            </p>
          </div>

          <UIcon
            name="material-symbols:chevron-right-rounded"
            class="size-6 shrink-0 text-dimmed transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          />
        </NuxtLink>
      </li>
    </ul>

    <SharedEmptyState
      v-else
      icon="material-symbols:shopping-cart-outline-rounded"
      title="Aucune liste de courses"
      description="Depuis le planning, appuyez sur « Créer » puis sélectionnez les jours à inclure."
      class="rounded-xl ring ring-default bg-default"
    >
      <UButton
        to="/planning"
        label="Aller au planning"
        icon="material-symbols:calendar-month-outline-rounded"
      />
    </SharedEmptyState>
  </div>
</template>
