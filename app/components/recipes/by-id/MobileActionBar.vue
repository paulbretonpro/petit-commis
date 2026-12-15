<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'

// Mobile only: actions sit in a bar fixed to the bottom of the screen, so
// the title keeps the full width of the header and the main action is
// within thumb reach. Rarer actions go in the "more" menu.
const props = defineProps<{
  recipe: TRecipeWithIngredientSteps
}>()

const { canDelete } = useRecipeRights(() => props.recipe)

const deleteOpen = ref(false)
const { stacked } = useBottomNav()

const moreItems = computed<DropdownMenuItem[][]>(() => {
  const groups: DropdownMenuItem[][] = []

  if (canDelete.value) {
    groups.push([
      {
        label: 'Supprimer',
        icon: 'material-symbols:delete-outline-rounded',
        color: 'error',
        onSelect: () => {
          deleteOpen.value = true
        },
      },
    ])
  }

  return groups
})
</script>

<template>
  <div
    :class="
      stacked
        ? 'fixed inset-x-0 z-[60] px-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] mx-auto flex max-w-md items-center gap-2 [&_button]:shadow-lg'
        : 'fixed bottom-0 inset-x-0 z-40 flex items-center gap-3 border-t border-default bg-default/95 backdrop-blur px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'
    "
  >
    <div class="flex-1 min-w-0">
      <ButtonAddToPlanning :recipe-id="recipe.id" variant="solid" size="lg" />
    </div>

    <UButton
      :to="`/recipes/${recipe.id}/edit`"
      icon="material-symbols:ink-pen"
      variant="subtle"
      size="lg"
      aria-label="Modifier la recette"
    />

    <UDropdownMenu
      v-if="moreItems.length"
      :items="moreItems"
      :content="{ align: 'end', side: 'top' }"
    >
      <UButton
        icon="material-symbols:more-vert"
        variant="subtle"
        color="neutral"
        size="lg"
        aria-label="Plus d'actions"
      />
    </UDropdownMenu>

    <RecipesByIdDeleteButton
      v-model:open="deleteOpen"
      :recipe
      without-trigger
    />
  </div>
</template>
