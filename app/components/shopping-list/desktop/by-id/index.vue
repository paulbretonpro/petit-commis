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

// Ticks are kept on this page only (not saved)
const checkedIds = ref<Set<number>>(new Set())

const isChecked = (id: number) => checkedIds.value.has(id)
const setChecked = (id: number, value: boolean) => {
  const next = new Set(checkedIds.value)
  if (value) next.add(id)
  else next.delete(id)
  checkedIds.value = next
}
const uncheckAll = () => {
  checkedIds.value = new Set()
}

const toBuy = computed(() =>
  props.ingredients.filter((item) => !isChecked(item.id))
)
const inCart = computed(() =>
  props.ingredients.filter((item) => isChecked(item.id))
)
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

            <ul v-auto-animate class="divide-y divide-default">
              <ShoppingListDesktopByIdItem
                v-for="item in toBuy"
                :key="item.id"
                :ingredient="item"
                :checked="false"
                @update:checked="setChecked(item.id, $event)"
              />
            </ul>

            <div :class="{ 'border-t border-default': toBuy.length || done }">
              <ShoppingListDesktopByIdAddItem />
            </div>

            <template v-if="inCart.length">
              <div
                class="flex items-center gap-2 px-4 py-2 bg-elevated/60 border-t border-default text-xs font-semibold uppercase tracking-wide text-muted"
              >
                <UIcon
                  name="material-symbols:shopping-cart-outline-rounded"
                  class="size-4"
                />
                Dans le panier · {{ inCart.length }}
              </div>
              <ul v-auto-animate class="divide-y divide-default">
                <ShoppingListDesktopByIdItem
                  v-for="item in inCart"
                  :key="item.id"
                  :ingredient="item"
                  :checked="true"
                  @update:checked="setChecked(item.id, $event)"
                />
              </ul>
            </template>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
