<script setup lang="ts">
import { UDrawer, UModal } from '#components'
import { getLocalTimeZone, parseDate } from '@internationalized/date'
import { useDebounceFn } from '@vueuse/core'
import type { IPlanning } from '~~/server/api/planning/type'
import type { IRecipe } from '~~/server/api/recipes/type'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  shoppingListId: number
}>()

const emit = defineEmits<{
  added: []
}>()

const toast = useToast()

// A drawer from the bottom on a phone, a centered modal elsewhere
const { isMobile } = useDevice()
const container = computed(() => (isMobile.value ? UDrawer : UModal))
const containerUi = computed(() =>
  isMobile.value
    ? {
        body: 'p-0 sm:p-0',
        footer: 'flex-row gap-2 border-t border-default',
      }
    : { body: 'p-0 sm:p-0', footer: 'justify-between gap-3' }
)

const search = ref('')
const recipes = ref<IRecipe[]>([])
const loading = ref(false)
const error = ref(false)
const submitting = ref(false)
// Kept across searches, so recipes can be picked from several of them
const selected = ref<Map<number, string>>(new Map())

// Its own fetch: the recipes store holds the filters of the recipes page
let lastRequest = 0
const fetchRecipes = async () => {
  const request = ++lastRequest
  loading.value = true
  error.value = false

  try {
    const result = await $fetch<IRecipe[]>('/api/recipes', {
      params: { search: search.value.trim() || undefined },
    })
    if (request === lastRequest) recipes.value = result
  } catch {
    if (request === lastRequest) error.value = true
  } finally {
    if (request === lastRequest) loading.value = false
  }
}
const fetchDebounced = useDebounceFn(fetchRecipes, 300)

// Recipes planned in the next two weeks come first: they are usually the
// ones the list is made for
const PLANNED_DAYS = 14
const planning = ref<IPlanning[]>([])

const fetchPlanning = async () => {
  const start = today()
  try {
    planning.value = await $fetch<IPlanning[]>('/api/planning', {
      params: {
        date_start: start.toString(),
        date_end: addDays(start, PLANNED_DAYS - 1).toString(),
        with_resources: true,
      },
    })
  } catch {
    // Without the planning, every recipe is simply listed together
    planning.value = []
  }
}

const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
})

/** « Aujourd'hui · Soir », « Demain · Midi », « Mardi 22 déc. · Soir » */
const plannedLabel = (meal: IPlanning) => {
  const date = parseDate(meal.date.slice(0, 10))
  const start = today()
  const day =
    date.compare(start) === 0
      ? "Aujourd'hui"
      : date.compare(addDays(start, 1)) === 0
        ? 'Demain'
        : dayFormatter.format(date.toDate(getLocalTimeZone()))
  const label = `${day} · ${meal.type === 0 ? 'Midi' : 'Soir'}`
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

interface IRecipeRow {
  id: number
  name: string
  detail?: string
}

// Each planned recipe once, at its first planned meal
const plannedRecipes = computed<IRecipeRow[]>(() => {
  const query = normalize(search.value.trim())
  const rows = new Map<number, IRecipeRow>()

  const meals = [...planning.value].sort(
    (a, b) => a.date.localeCompare(b.date) || a.type - b.type
  )
  for (const meal of meals) {
    if (!meal.recipe || rows.has(meal.recipe.id)) continue
    if (query && !normalize(meal.recipe.name).includes(query)) continue
    rows.set(meal.recipe.id, {
      id: meal.recipe.id,
      name: meal.recipe.name,
      detail: plannedLabel(meal),
    })
  }
  return [...rows.values()]
})

const otherRecipes = computed<IRecipeRow[]>(() => {
  const planned = new Set(plannedRecipes.value.map((recipe) => recipe.id))
  return recipes.value
    .filter((recipe) => !planned.has(recipe.id))
    .map((recipe) => ({
      id: recipe.id,
      name: recipe.name,
      detail: recipe.category?.name,
    }))
})

interface ISection {
  title?: string
  icon?: string
  recipes: IRecipeRow[]
}

const sections = computed<ISection[]>(() => {
  if (!plannedRecipes.value.length) {
    return [{ title: undefined, recipes: otherRecipes.value }]
  }
  return [
    {
      title: 'Au planning',
      icon: 'material-symbols:calendar-month-rounded',
      recipes: plannedRecipes.value,
    },
    { title: 'Autres recettes', recipes: otherRecipes.value },
  ].filter((section) => section.recipes.length)
})

const isEmpty = computed(
  () => !plannedRecipes.value.length && !otherRecipes.value.length
)

watch(search, () => {
  loading.value = true
  fetchDebounced()
})

watch(
  open,
  (value) => {
    if (!value) return
    search.value = ''
    selected.value = new Map()
    fetchRecipes()
    fetchPlanning()
  },
  { immediate: true }
)

const toggle = (recipe: IRecipeRow) => {
  const next = new Map(selected.value)
  if (next.has(recipe.id)) next.delete(recipe.id)
  else next.set(recipe.id, recipe.name)
  selected.value = next
}

const submitLabel = computed(() => {
  const count = selected.value.size
  if (!count) return 'Ajouter'
  return `Ajouter ${count} recette${count > 1 ? 's' : ''}`
})

const handleSubmit = async () => {
  if (!selected.value.size) return
  submitting.value = true

  try {
    await $fetch(`/api/shopping-list/${props.shoppingListId}/recipes`, {
      method: 'POST',
      body: { recipeIds: [...selected.value.keys()] },
    })
    const count = selected.value.size
    open.value = false
    emit('added')
    toast.add({
      title: count > 1 ? `${count} recettes ajoutées` : 'Recette ajoutée',
      description: 'Leurs ingrédients sont dans la liste.',
      color: 'success',
      icon: 'material-symbols:check-circle-outline-rounded',
    })
  } catch {
    toast.add({
      title: 'Recettes non ajoutées',
      description:
        "Les recettes n'ont pas pu être ajoutées à la liste. Réessayez dans un instant.",
      color: 'error',
    })
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <component
    :is="container"
    v-model:open="open"
    title="Ajouter des recettes"
    description="Leurs ingrédients s'ajoutent à la liste."
    :ui="containerUi"
  >
    <template #body>
      <div class="p-4 pb-2 border-b border-default">
        <UInput
          v-model="search"
          icon="material-symbols:search-rounded"
          placeholder="Rechercher une recette"
          aria-label="Rechercher une recette"
          class="w-full"
          :autofocus="!isMobile"
          :loading
        />
      </div>

      <div
        class="overflow-y-auto"
        :class="isMobile ? 'max-h-[55dvh]' : 'max-h-[50vh]'"
      >
        <SharedEmptyState
          v-if="error"
          error
          icon="material-symbols:error-outline-rounded"
          title="Impossible de charger les recettes"
          description="Vérifiez votre connexion puis réessayez."
        >
          <UButton
            label="Réessayer"
            icon="material-symbols:refresh-rounded"
            @click="fetchRecipes"
          />
        </SharedEmptyState>

        <SharedEmptyState
          v-else-if="!loading && isEmpty"
          icon="material-symbols:menu-book-outline-rounded"
          :title="search.trim() ? 'Aucune recette trouvée' : 'Aucune recette'"
          :description="
            search.trim()
              ? 'Essayez un autre nom.'
              : 'Créez d\'abord une recette pour l\'ajouter à la liste.'
          "
        />

        <div v-else :aria-busy="loading ? 'true' : 'false'">
          <section
            v-for="section in sections"
            :key="section.title ?? 'all'"
            :aria-label="section.title ?? 'Recettes'"
          >
            <h3
              v-if="section.title"
              class="sticky top-0 z-10 flex items-center gap-1.5 border-b border-default bg-default/95 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted backdrop-blur"
            >
              <UIcon v-if="section.icon" :name="section.icon" class="size-4" />
              {{ section.title }}
            </h3>
            <ul class="divide-y divide-default">
              <li v-for="recipe in section.recipes" :key="recipe.id">
                <label
                  class="flex items-center gap-3 px-4 py-3 cursor-pointer transition hover:bg-elevated/50"
                  :class="{ 'bg-primary/5': selected.has(recipe.id) }"
                >
                  <UCheckbox
                    :model-value="selected.has(recipe.id)"
                    :aria-label="recipe.name"
                    @update:model-value="toggle(recipe)"
                  />
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-medium text-highlighted">
                      {{ recipe.name }}
                    </span>
                    <span
                      v-if="recipe.detail"
                      class="block truncate text-sm"
                      :class="section.icon ? 'text-primary' : 'text-muted'"
                    >
                      {{ recipe.detail }}
                    </span>
                  </span>
                </label>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </template>

    <template v-if="isMobile" #footer>
      <UButton
        label="Annuler"
        size="xl"
        variant="outline"
        color="neutral"
        block
        class="flex-1"
        @click="open = false"
      />
      <UButton
        :label="submitLabel"
        size="xl"
        block
        class="flex-1"
        :disabled="!selected.size"
        :loading="submitting"
        @click="handleSubmit"
      />
    </template>

    <template v-else #footer>
      <p class="min-w-0 min-w-0 text-sm text-muted truncate" aria-live="polite">
        <template v-if="selected.size">
          {{ [...selected.values()].join(', ') }}
        </template>
        <template v-else>Aucune recette choisie</template>
      </p>
      <div class="flex gap-2 shrink-0">
        <UButton
          label="Annuler"
          color="neutral"
          variant="ghost"
          @click="open = false"
        />
        <UButton
          :label="submitLabel"
          icon="material-symbols:add-rounded"
          :disabled="!selected.size"
          :loading="submitting"
          @click="handleSubmit"
        />
      </div>
    </template>
  </component>
</template>
