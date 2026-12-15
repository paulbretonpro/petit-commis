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

const toast = useToast()
const creating = ref(false)

// A new list starts empty and is filled from its page (recipes or lines
// added by hand)
const createEmptyList = async () => {
  if (creating.value) return
  creating.value = true

  try {
    const response = await $fetch<{
      status: number
      body: { shoppingListId?: number }
    }>('/api/shopping-list', { method: 'POST', body: {} })

    // The endpoint reports failures in its body instead of the HTTP status
    if (response.status !== 200 || !response.body.shoppingListId) {
      throw new Error('Shopping list creation failed')
    }

    await navigateTo(`/shopping-list/${response.body.shoppingListId}`)
  } catch {
    toast.add({
      title: 'Liste de courses non créée',
      description:
        "La liste de courses n'a pas pu être créée. Réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    creating.value = false
  }
}

const lists = computed(() =>
  data.value.map((list) => {
    // Recipes added from the list itself have no day
    const dated = list.meals.filter((meal) => meal.date)
    const first = dated[0]?.date
    const last = dated.at(-1)?.date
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
      completed: list.completedAt
        ? createdFormatter.format(new Date(list.completedAt))
        : null,
      itemCount: list.itemCount,
      mealCount: list.meals.length,
      recipes:
        names.length > 3
          ? `${names.slice(0, 3).join(', ')} +${names.length - 3}`
          : names.join(', '),
    }
  })
)

// Lists still in progress first, the finished ones below
const openLists = computed(() => lists.value.filter((list) => !list.completed))
const doneLists = computed(() => lists.value.filter((list) => list.completed))
const groups = computed(() =>
  [
    { key: 'open', title: null, lists: openLists.value },
    { key: 'done', title: 'Terminées', lists: doneLists.value },
  ].filter((group) => group.lists.length)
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
      </div>
      <UButton
        v-if="!pending && !error && data.length"
        icon="material-symbols:add-rounded"
        variant="soft"
        aria-label="Nouvelle liste"
        :loading="creating"
        @click="createEmptyList"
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

    <div v-else-if="lists.length" class="space-y-6">
      <section
        v-for="group in groups"
        :key="group.key"
        class="space-y-3"
        :aria-label="group.title ?? 'Listes en cours'"
      >
        <h2
          v-if="group.title"
          class="flex items-center gap-2 text-sm font-semibold text-muted"
        >
          {{ group.title }}
          <UBadge
            :label="String(group.lists.length)"
            variant="soft"
            color="neutral"
            size="sm"
          />
        </h2>
        <ul class="space-y-3">
          <li v-for="(list, index) in group.lists" :key="list.id">
            <NuxtLink
              :to="`/shopping-list/${list.id}`"
              class="group flex items-center gap-4 rounded-xl p-4 ring ring-default shadow-sm transition hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-primary"
              :class="list.completed ? 'bg-default/60' : 'bg-default'"
            >
              <div
                class="flex items-center justify-center size-11 shrink-0 rounded-full"
                :class="
                  list.completed
                    ? 'bg-secondary/10 text-secondary'
                    : index === 0
                      ? 'bg-primary text-inverted'
                      : 'bg-primary/10 text-primary'
                "
              >
                <UIcon
                  :name="
                    list.completed
                      ? 'material-symbols:check-rounded'
                      : 'material-symbols:shopping-cart-outline-rounded'
                  "
                  class="size-6"
                />
              </div>

              <div class="min-w-0 flex-1 space-y-0.5">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span
                    class="font-semibold first-letter:uppercase"
                    :class="list.completed ? 'text-toned' : 'text-highlighted'"
                  >
                    {{ list.title }}
                  </span>
                  <UBadge
                    v-if="!list.completed && index === 0"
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
                  <template v-if="list.completed">
                    · terminée le {{ list.completed }}
                  </template>
                  <span v-else class="hidden sm:inline">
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
      </section>
    </div>

    <SharedEmptyState
      v-else
      icon="material-symbols:shopping-cart-outline-rounded"
      title="Aucune liste de courses"
      description="Créez une liste puis ajoutez-y vos recettes : leurs ingrédients s'y ajoutent tout seuls."
      class="rounded-xl ring ring-default bg-default"
    >
      <UButton
        label="Créer une liste"
        icon="material-symbols:add-rounded"
        :loading="creating"
        @click="createEmptyList"
      />
    </SharedEmptyState>
  </div>
</template>
