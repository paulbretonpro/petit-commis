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
  shoppingListId: number
}>()

const emit = defineEmits<{
  retry: []
  'recipes-added': []
}>()

const addRecipesOpen = ref(false)
const deleteOpen = ref(false)

const actions = [
  {
    label: 'Ajouter des recettes',
    icon: 'material-symbols:menu-book-outline-rounded',
    onSelect: () => (addRecipesOpen.value = true),
  },
  {
    label: 'Supprimer cette liste',
    icon: 'material-symbols:delete-outline-rounded',
    color: 'error' as const,
    onSelect: () => (deleteOpen.value = true),
  },
]

// A line added here keeps its key once the server gives it an id, so its
// element and its tick survive the save
const keyOf = (item: IShoppingListItem) => item.localKey ?? `item-${item.id}`

const { setChecked: saveChecked, uncheckAll: saveUncheckAll } =
  useShoppingListItemStore()
const toast = useToast()

// Ticks are saved and shared with the household: shown at once, put back
// with a retry if the server refuses
const isChecked = (item: IShoppingListItem) => item.checked
const setChecked = async (item: IShoppingListItem, value: boolean) => {
  if (await saveChecked(item, value)) return

  const name = getShoppingItemName(item)
  toast.add({
    title: value ? 'Coche non enregistrée' : 'Décoche non enregistrée',
    description: `« ${name} » n'a pas pu être ${value ? 'mis dans le panier' : 'retiré du panier'}.`,
    color: 'error',
    actions: [
      {
        label: 'Réessayer',
        icon: 'material-symbols:refresh-rounded',
        onClick: () => {
          setChecked(item, value)
        },
      },
    ],
  })
}
const uncheckAll = async () => {
  if (await saveUncheckAll(props.shoppingListId)) return

  toast.add({
    title: 'Liste non décochée',
    description: "Les articles du panier n'ont pas pu être décochés.",
    color: 'error',
    actions: [
      {
        label: 'Réessayer',
        icon: 'material-symbols:refresh-rounded',
        onClick: () => {
          uncheckAll()
        },
      },
    ],
  })
}

const toBuy = computed(() =>
  props.ingredients.filter((item) => !isChecked(item))
)
const inCart = computed(() =>
  props.ingredients.filter((item) => isChecked(item))
)
type Row = {
  key: string
  item: IShoppingListItem | null
  /** Rounded top / bottom: first and last row of its card */
  first?: boolean
  last?: boolean
}

// Two cards drawn from one keyed list: the lines to buy and the add row,
// then « Dans le panier ». A ticked line keeps its element and only moves
// down, so focus and the check state stay with it.
const rows = computed<Row[]>(() => {
  const list: Row[] = [
    ...(total.value === 0 ? [{ key: 'empty', item: null }] : []),
    ...(done.value ? [{ key: 'done', item: null }] : []),
    ...toBuy.value.map((item) => ({ key: keyOf(item), item })),
    { key: 'add', item: null },
  ]
  const cart: Row[] = inCart.value.length
    ? [
        { key: 'cart', item: null },
        ...inCart.value.map((item) => ({ key: keyOf(item), item })),
      ]
    : []

  for (const group of [list, cart]) {
    if (!group.length) continue
    group[0]!.first = true
    group.at(-1)!.last = true
  }

  return [...list, ...cart]
})

const rowClass = (row: Row) => [
  'bg-default border-x border-t border-default',
  row.first && 'rounded-t-xl',
  row.last && 'rounded-b-xl border-b shadow-sm overflow-hidden',
  row.key === 'cart' && 'mt-5',
]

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
      <UDropdownMenu
        v-if="!pending && !error"
        :items="actions"
        :content="{ align: 'end' }"
      >
        <UButton
          icon="material-symbols:more-vert"
          color="neutral"
          variant="ghost"
          class="ms-auto shrink-0"
          aria-label="Actions de la liste"
        />
      </UDropdownMenu>
    </div>

    <ShoppingListDesktopByIdDeleteModal
      v-model:open="deleteOpen"
      :shopping-list-id
    />

    <ShoppingListDesktopByIdAddRecipes
      v-model:open="addRecipesOpen"
      :shopping-list-id
      @added="emit('recipes-added')"
    />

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
          v-if="pending || error"
          class="rounded-xl ring ring-default bg-default shadow-sm overflow-hidden"
        >
          <ul v-if="pending" class="divide-y divide-default">
            <ShoppingListDesktopByIdSkeleton />
          </ul>

          <SharedEmptyState
            v-else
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
        </div>

        <ul v-else v-auto-animate>
          <template v-for="row in rows" :key="row.key">
            <ShoppingListDesktopByIdItem
              v-if="row.item"
              :class="rowClass(row)"
              :ingredient="row.item"
              :checked="isChecked(row.item)"
              @update:checked="setChecked(row.item, $event)"
            />
            <li v-else-if="row.key === 'add'" :class="rowClass(row)">
              <ShoppingListDesktopByIdAddItem />
            </li>
            <li v-else-if="row.key === 'empty'" :class="rowClass(row)">
              <SharedEmptyState
                icon="material-symbols:shopping-cart-outline-rounded"
                title="Cette liste est vide"
                description="Ajoutez des recettes pour reprendre leurs ingrédients, ou ce qu'il vous faut ligne par ligne."
              >
                <UButton
                  label="Ajouter des recettes"
                  icon="material-symbols:menu-book-outline-rounded"
                  @click="addRecipesOpen = true"
                />
              </SharedEmptyState>
            </li>
            <li v-else-if="row.key === 'done'" :class="rowClass(row)">
              <SharedEmptyState
                icon="material-symbols:shopping-cart-checkout-rounded"
                title="Courses terminées"
                description="Tout est coché. Bon appétit !"
                class="py-6"
              />
            </li>
            <li
              v-else
              :class="rowClass(row)"
              class="flex items-center gap-2 px-4 py-3"
            >
              <div
                class="flex items-center justify-center size-7 rounded-full bg-secondary/10 text-secondary"
              >
                <UIcon
                  name="material-symbols:shopping-cart-checkout-rounded"
                  class="size-4"
                />
              </div>
              <h2 class="font-semibold text-highlighted">Dans le panier</h2>
              <UBadge
                :label="String(inCart.length)"
                variant="soft"
                color="secondary"
                size="sm"
              />
            </li>
          </template>
        </ul>
      </div>
    </div>
  </div>
</template>
