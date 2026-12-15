<script setup lang="ts">
import type {
  IShoppingListItem,
  IShoppingListMeal,
} from '~/utils/types/shoppingList'

const props = defineProps<{
  ingredients: IShoppingListItem[]
  meals?: IShoppingListMeal[]
  /** ISO date the list was created, for the subtitle */
  createdAt?: string
  pending: boolean
  error?: boolean
}>()

const emit = defineEmits<{
  retry: []
}>()

// A line added here keeps its key once the server gives it an id, so its
// element and its tick survive the save
const keyOf = (item: IShoppingListItem) => item.localKey ?? `item-${item.id}`

// Ticks are kept on this page only (not saved)
const checkedKeys = ref<Set<string>>(new Set())

const isChecked = (item: IShoppingListItem) =>
  checkedKeys.value.has(keyOf(item))
const setChecked = (item: IShoppingListItem, value: boolean) => {
  const next = new Set(checkedKeys.value)
  if (value) next.add(keyOf(item))
  else next.delete(keyOf(item))
  checkedKeys.value = next
}
const uncheckAll = () => {
  checkedKeys.value = new Set()
}

const toBuy = computed(() =>
  props.ingredients.filter((item) => !isChecked(item))
)
const inCart = computed(() =>
  props.ingredients.filter((item) => isChecked(item))
)
// Lines to buy, the add row, then the « Dans le panier » group
const rows = computed(() => [
  ...toBuy.value.map((item) => ({ key: keyOf(item), item })),
  { key: 'add', item: null },
  ...(inCart.value.length
    ? [
        { key: 'cart', item: null },
        ...inCart.value.map((item) => ({ key: keyOf(item), item })),
      ]
    : []),
])
const total = computed(() => props.ingredients.length)
const done = computed(() => total.value > 0 && toBuy.value.length === 0)

const subtitle = computed(() => {
  if (!props.createdAt) return undefined
  const label = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(props.createdAt))
  return `Créée le ${label}`
})
</script>

<template>
  <div class="max-w-5xl mx-auto space-y-5">
    <div class="flex items-start gap-2">
      <PageHeader class="min-w-0" />
      <div class="min-w-0 pt-0.5">
        <h1
          class="font-display text-2xl font-semibold leading-tight text-highlighted"
        >
          Liste de courses
        </h1>
        <p v-if="subtitle" class="text-sm text-muted">{{ subtitle }}</p>
      </div>
    </div>

    <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <aside
        v-if="!pending && meals?.length"
        class="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24"
      >
        <ShoppingListDesktopByIdMeals :meals />
      </aside>

      <div class="space-y-4 lg:col-start-1 lg:row-start-1">
        <!-- Progress: how much of the list is already in the cart -->
        <div
          v-if="!pending && !error && total"
          class="rounded-xl ring ring-default bg-default shadow-sm p-4 space-y-3"
        >
          <div class="flex items-baseline justify-between gap-3">
            <p class="text-sm text-muted" aria-live="polite">
              <template v-if="done">
                <span class="font-semibold text-secondary"
                  >Tout est dans le panier</span
                >
              </template>
              <template v-else>
                <span
                  class="font-display text-xl font-semibold text-highlighted"
                  >{{ toBuy.length }}</span
                >
                {{ toBuy.length > 1 ? 'articles restants' : 'article restant' }}
                sur {{ total }}
              </template>
            </p>
            <UButton
              v-if="inCart.length"
              label="Tout décocher"
              icon="material-symbols:restart-alt-rounded"
              variant="link"
              color="neutral"
              size="sm"
              class="px-0"
              @click="uncheckAll"
            />
          </div>
          <UProgress
            :model-value="inCart.length"
            :max="total"
            size="sm"
            :color="done ? 'secondary' : 'primary'"
          />
        </div>

        <div
          class="rounded-xl ring ring-default bg-default shadow-sm overflow-hidden"
        >
          <ul v-if="pending" class="divide-y divide-default">
            <ShoppingListDesktopByIdSkeleton />
          </ul>

          <SharedEmptyState
            v-else-if="error"
            error
            icon="material-symbols:error-outline-rounded"
            title="Impossible de charger la liste"
            description="Vérifiez votre connexion puis réessayez."
          >
            <UButton
              label="Réessayer"
              icon="material-symbols:refresh-rounded"
              @click="emit('retry')"
            />
          </SharedEmptyState>

          <template v-else>
            <SharedEmptyState
              v-if="!total"
              icon="material-symbols:shopping-cart-outline-rounded"
              title="Cette liste est vide"
              description="Ajoutez ce qu'il vous faut ligne par ligne."
            />

            <SharedEmptyState
              v-else-if="done"
              icon="material-symbols:shopping-cart-checkout-rounded"
              title="Courses terminées"
              description="Tout est coché. Bon appétit !"
              class="py-6"
            />

            <!--
              One keyed list for both groups: a ticked line keeps its element
              and only moves down, so focus and the check state stay with it
            -->
            <ul
              v-auto-animate
              class="divide-y divide-default"
              :class="{ 'border-t border-default': done }"
            >
              <template v-for="row in rows" :key="row.key">
                <ShoppingListDesktopByIdItem
                  v-if="row.item"
                  :ingredient="row.item"
                  :checked="isChecked(row.item)"
                  @update:checked="setChecked(row.item, $event)"
                />
                <li v-else-if="row.key === 'add'">
                  <ShoppingListDesktopByIdAddItem />
                </li>
                <li
                  v-else
                  class="flex items-center gap-2 px-4 py-2 bg-elevated/60 text-xs font-semibold uppercase tracking-wide text-muted"
                >
                  <UIcon
                    name="material-symbols:shopping-cart-outline-rounded"
                    class="size-4"
                  />
                  Dans le panier · {{ inCart.length }}
                </li>
              </template>
            </ul>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
