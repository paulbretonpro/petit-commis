<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'

// Mobile only: actions sit in a bar fixed to the bottom of the screen, so
// the title keeps the full width of the header and the main action is
// within thumb reach. Rarer actions go in the "more" menu.
const props = defineProps<{
  recipe: TRecipeWithIngredientSteps
}>()

const { isShared, canMove, canDelete, moving, handleMove } =
  useRecipeSpaceActions(() => props.recipe)

const deleteOpen = ref(false)

const moreItems = computed<DropdownMenuItem[][]>(() => {
  const groups: DropdownMenuItem[][] = []

  if (canMove.value) {
    groups.push([
      {
        label: isShared.value ? 'Retirer du foyer' : 'Ajouter au foyer',
        icon: isShared.value
          ? 'material-symbols:lock-outline'
          : 'material-symbols:home-outline-rounded',
        disabled: moving.value,
        onSelect: handleMove,
      },
    ])
  }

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
    class="fixed bottom-0 inset-x-0 z-40 flex items-center gap-3 border-t border-default bg-default/95 backdrop-blur px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
  >
    <div class="flex-1 min-w-0">
      <ButtonAddToPlanning
        :recipe-id="recipe.id"
        :recipe-household-id="recipe.householdId"
        variant="solid"
        size="lg"
      />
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
        :loading="moving"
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
