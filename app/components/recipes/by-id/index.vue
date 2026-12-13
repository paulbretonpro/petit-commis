<script setup lang="ts">
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'
import { getRecipeMealTypeOption } from '~~/shared/utils/recipe-meal-type'

const props = defineProps<{
  recipe: TRecipeWithIngredientSteps
}>()

const { isMobile } = useDevice()

const mealTag = computed(() => getRecipeMealTypeOption(props.recipe.mealType))

const { getImage, imageUrl } = useRecipeImage()

getImage(props.recipe)

const { data: markdown } = await useAsyncData('markdown', () =>
  parseMarkdown(props.recipe.content ?? '')
)
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader v-if="isMobile" :title="recipe.name" wrap-title />
    <PageHeader v-else :title="recipe.name">
      <div class="flex gap-4">
        <ButtonAddToPlanning
          without-label
          :recipe-id="recipe.id"
          :recipe-household-id="recipe.householdId"
        />
        <NuxtLink :to="`/recipes/${recipe.id}/edit`">
          <UButton icon="material-symbols:ink-pen" label="Modifier" />
        </NuxtLink>
        <RecipesByIdDeleteButton :recipe />
      </div>
    </PageHeader>

    <div class="flex flex-wrap items-center gap-4">
      <UBadge :label="recipe.category?.name" />
      <UBadge :label="recipe.nbPersons" icon="material-symbols:fork-spoon" />
      <UBadge
        v-if="mealTag"
        :label="mealTag.label"
        :icon="mealTag.icon"
        color="secondary"
      />
      <RecipesByIdHouseholdButton :recipe :without-button="isMobile" />
    </div>

    <div class="flex flex-col sm:grid sm:grid-cols-2 gap-6 items-start">
      <div
        class="md:sticky md:top-24 border border-gray-200 dark:border-neutral-800 rounded-lg overflow-hidden w-full"
      >
        <!-- Full available width, natural height capped at 20rem on mobile
             and 28rem from sm up (cropped with object-cover beyond that). -->
        <img
          v-if="imageUrl"
          :src="imageUrl"
          :alt="recipe.name"
          class="block w-full h-auto max-h-80 sm:max-h-[28rem] object-cover"
        />
        <div
          v-else
          class="flex items-center justify-center w-full aspect-[4/3] max-h-80 sm:max-h-[28rem]"
        >
          <UIcon :name="ICON_RECIPE_WITHOUT_IMAGE" class="w-10 h-10" />
        </div>
      </div>

      <MDCRenderer
        v-if="markdown"
        :body="markdown.body"
        :data="markdown.data"
      />
    </div>

    <!-- Room for the fixed action bar so it never hides the end of the recipe -->
    <template v-if="isMobile">
      <div class="h-12" aria-hidden="true" />
      <RecipesByIdMobileActionBar :recipe />
    </template>
  </div>
</template>
