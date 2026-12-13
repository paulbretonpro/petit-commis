<script setup lang="ts">
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'

const props = withDefaults(
  defineProps<{
    recipe: TRecipeWithIngredientSteps
    /** Only the "Privée" badge: the action lives in the mobile action bar */
    withoutButton?: boolean
  }>(),
  { withoutButton: false }
)

const { households, isShared, canMove, moving, handleMove } =
  useRecipeSpaceActions(() => props.recipe)
</script>

<template>
  <UBadge
    v-if="households?.shared && !isShared"
    label="Privée"
    icon="material-symbols:lock-outline"
    color="neutral"
    variant="subtle"
  />
  <UButton
    v-if="canMove && !withoutButton"
    :label="isShared ? 'Retirer du foyer' : 'Ajouter au foyer'"
    :icon="
      isShared
        ? 'material-symbols:lock-outline'
        : 'material-symbols:home-outline-rounded'
    "
    variant="soft"
    color="neutral"
    size="sm"
    :loading="moving"
    @click="handleMove"
  />
</template>
