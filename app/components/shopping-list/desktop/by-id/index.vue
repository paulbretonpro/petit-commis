<script setup lang="ts">
import type {
  IShoppingListItem,
  IShoppingListMeal,
} from '~/utils/types/shoppingList'

defineProps<{
  ingredients: IShoppingListItem[]
  meals?: IShoppingListMeal[]
  pending: boolean
  error?: boolean
}>()

const emit = defineEmits<{
  retry: []
}>()
</script>

<template>
  <div class="max-w-96 mx-auto space-y-4">
    <ShoppingListDesktopByIdMeals v-if="!pending && meals?.length" :meals />
    <div
      class="flex flex-col border border-gray-200 dark:border-neutral-800 rounded-lg divide-y divide-gray-200 dark:divide-neutral-800"
    >
      <ShoppingListDesktopByIdSkeleton v-if="pending" />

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

      <template v-else-if="ingredients.length">
        <ShoppingListDesktopByIdItem
          v-for="item in ingredients"
          :key="item.id"
          :ingredient="item"
        />
      </template>

      <SharedEmptyState
        v-else
        icon="material-symbols:shopping-cart-outline-rounded"
        title="Cette liste est vide"
        description="Les jours choisis ne contenaient aucune recette avec des ingrédients."
      />
    </div>
    <ShoppingListDesktopByIdButtonAddIngredient />
  </div>
</template>
