<script setup lang="ts">
import type { IRecipe } from '~~/server/api/recipes/type'
import { getRecipeMealTypeOption } from '~~/shared/utils/recipe-meal-type'

const props = defineProps<{
  recipe: Partial<IRecipe>
  withoutLink?: boolean
}>()

const user = useSupabaseUser()

const mealTag = computed(() => getRecipeMealTypeOption(props.recipe.mealType))

const { getImage, imageUrl } = useRecipeImage()

if (props.recipe.id) {
  getImage(
    {
      id: props.recipe.id,
      imagePath: props.recipe.imagePath,
      hasImage: props.recipe.hasImage ?? false,
      ownerId: props.recipe.ownerId,
    },
    'thumb'
  )
}
</script>

<template>
  <NuxtLink :custom="withoutLink" :to="`/recipes/${recipe.id}`">
    <div
      class="rounded-xl bg-default ring ring-default shadow-sm overflow-hidden transition hover:shadow-md hover:-translate-y-0.5"
    >
      <div class="relative">
        <div v-if="imageUrl" class="w-full h-48 overflow-hidden">
          <img
            :src="imageUrl"
            :alt="recipe.name"
            width="400"
            height="192"
            loading="lazy"
            decoding="async"
            class="h-full w-full object-cover"
          />
        </div>
        <div v-else class="flex items-center justify-center h-48 bg-elevated">
          <UIcon
            :name="ICON_RECIPE_WITHOUT_IMAGE"
            class="w-16 h-16 text-dimmed"
          />
        </div>
        <UBadge
          variant="solid"
          color="primary"
          icon="material-symbols:fork-spoon"
          class="absolute bottom-3 left-4"
          >x{{ recipe.nbPersons }}</UBadge
        >
        <UBadge
          v-if="mealTag"
          variant="solid"
          color="secondary"
          :icon="mealTag.icon"
          class="absolute bottom-3 right-4"
          >{{ mealTag.label }}</UBadge
        >
      </div>
      <div class="space-y-1 p-4">
        <div class="truncate font-medium text-highlighted">
          {{ recipe.name }}
        </div>

        <div class="flex items-center justify-between gap-2">
          <div class="text-secondary font-medium truncate">
            {{ recipe.category?.name }}
          </div>
          <LazyButtonAddToPlanning
            v-if="user && recipe.id"
            :recipe-id="recipe.id"
            :recipe-household-id="recipe.householdId"
            without-label
            class="w-fit"
          />
        </div>
      </div>
    </div>
  </NuxtLink>
</template>
