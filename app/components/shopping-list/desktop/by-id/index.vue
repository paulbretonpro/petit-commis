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

// Set when the list was closed with « Terminer », null while it is open
const completedAt = defineModel<string | null>('completedAt', {
  default: null,
})

const emit = defineEmits<{
  retry: []
  'recipes-added': []
}>()

const addRecipesOpen = ref(false)
const deleteOpen = ref(false)

const { isMobile } = useDevice()
const { stacked: bottomNav, mode: navMode } = useBottomNav()
const toast = useToast()
const finishing = ref(false)

/** Closes the list (or reopens it), then goes back to the lists */
const setCompleted = async (completed: boolean) => {
  if (finishing.value) return
  finishing.value = true

  try {
    const response = await $fetch<{ completedAt: string | null }>(
      `/api/shopping-list/${props.shoppingListId}/complete`,
      { method: 'PUT', body: { completed } }
    )
    completedAt.value = response.completedAt

    if (completed) {
      toast.add({
        title: 'Courses terminées',
        description: 'La liste est rangée dans vos listes terminées.',
        color: 'success',
        icon: 'material-symbols:check-circle-outline-rounded',
      })
      await navigateTo('/shopping-list')
    }
  } catch {
    toast.add({
      title: completed ? 'Liste non terminée' : 'Liste non rouverte',
      description:
        "Le changement n'a pas pu être enregistré. Réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    finishing.value = false
  }
}

const actions = computed(() => [
  ...(completedAt.value
    ? [
        {
          label: 'Rouvrir la liste',
          icon: 'material-symbols:replay-rounded',
          onSelect: () => {
            setCompleted(false)
          },
        },
      ]
    : []),
  {
    label: 'Ajouter des recettes',
    icon: 'material-symbols:menu-book-outline-rounded',
    onSelect: () => {
      addRecipesOpen.value = true
    },
  },
  {
    label: 'Supprimer cette liste',
    icon: 'material-symbols:delete-outline-rounded',
    color: 'error' as const,
    onSelect: () => {
      deleteOpen.value = true
    },
  },
])

// A line added here keeps its key once the server gives it an id, so its
// element and its tick survive the save
const keyOf = (item: IShoppingListItem) => item.localKey ?? `item-${item.id}`

const { setChecked: saveChecked, uncheckAll: saveUncheckAll } =
  useShoppingListItemStore()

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

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const subtitle = computed(() => {
  if (completedAt.value) {
    return `Terminée le ${dayFormatter.format(new Date(completedAt.value))}`
  }
  if (!props.createdAt) return undefined
  return `Créée le ${dayFormatter.format(new Date(props.createdAt))}`
})

// Everything in the cart: the list can be closed (a button fixed to the
// bottom of the screen on a phone, in the « Courses terminées » card on a
// computer)
const canFinish = computed(
  () => done.value && !completedAt.value && !props.pending && !props.error
)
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
        <p
          v-if="subtitle"
          class="flex items-center gap-1 text-sm"
          :class="completedAt ? 'text-secondary font-medium' : 'text-muted'"
        >
          <UIcon
            v-if="completedAt"
            name="material-symbols:check-circle-outline-rounded"
            class="size-4 shrink-0"
          />
          {{ subtitle }}
        </p>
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
                :description="
                  completedAt
                    ? 'Cette liste est terminée. Bon appétit !'
                    : 'Tout est coché : vous pouvez terminer la liste.'
                "
                class="py-6"
              >
                <UButton
                  v-if="canFinish && !isMobile"
                  label="Terminer la liste"
                  icon="material-symbols:check-rounded"
                  size="lg"
                  :loading="finishing"
                  @click="setCompleted(true)"
                />
              </SharedEmptyState>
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

    <!-- Phone: the button sits at the bottom of the screen, within thumb
         reach, with room kept so it never hides the end of the list -->
    <template v-if="isMobile && canFinish && navMode === 'fab'">
      <Teleport defer to="#bottom-nav-accessory">
        <UButton
          icon="material-symbols:check-rounded"
          aria-label="Terminer la liste"
          :loading="finishing"
          class="size-16 justify-center rounded-full shadow-lg [&_span]:size-8"
          @click="setCompleted(true)"
        />
      </Teleport>
    </template>
    <template v-else-if="isMobile && canFinish">
      <div class="h-16" aria-hidden="true" />
      <div
        :class="
          bottomNav
            ? 'fixed inset-x-0 z-[60] px-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] mx-auto max-w-md [&_button]:shadow-lg'
            : 'fixed bottom-0 inset-x-0 z-40 border-t border-default bg-default/95 backdrop-blur px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'
        "
      >
        <UButton
          label="Terminer la liste"
          icon="material-symbols:check-rounded"
          size="lg"
          block
          :loading="finishing"
          @click="setCompleted(true)"
        />
      </div>
    </template>
  </div>
</template>
