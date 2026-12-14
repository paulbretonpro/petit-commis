<script setup lang="ts">
import type { TRecipeWithIngredientSteps } from '~~/server/api/recipes/type'
import { getRecipeMealTypeOption } from '~~/shared/utils/recipe-meal-type'
import { resolveRecipeImagePath } from '~~/shared/utils/recipe-image'

const props = defineProps<{
  recipe: TRecipeWithIngredientSteps
}>()

const { isMobile } = useDevice()

const mealTag = computed(() => getRecipeMealTypeOption(props.recipe.mealType))

const user = useSupabaseUser()
const { getImage, imageUrl } = useRecipeImage()

// The image never blocks the page: the text renders at once and the photo
// fades in over a placeholder of the same size once it has loaded.
const hasImage = computed(
  () =>
    !!resolveRecipeImagePath(
      props.recipe,
      props.recipe.ownerId ?? user.value?.id ?? ''
    )
)
const imageLoaded = ref(false)
const imageFailed = ref(false)

watch(imageUrl, () => {
  imageLoaded.value = false
  imageFailed.value = false
})

getImage(props.recipe)

// Parsed without awaiting in setup: an async setup would keep the whole
// recipe (title, ingredients, steps) off screen until parsing is done.
type TMarkdown = Awaited<ReturnType<typeof parseMarkdown>>
const markdown = shallowRef<TMarkdown>()

watch(
  () => props.recipe.content,
  async (content) => {
    const parsed = await parseMarkdown(content ?? '')
    if (content === props.recipe.content) markdown.value = parsed
  },
  { immediate: true }
)

const note = computed(() => props.recipe.description?.trim() ?? '')

const contentLines = ['w-2/5', 'w-1/2', 'w-1/3', 'w-full', 'w-11/12', 'w-4/5']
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
      <div class="flex flex-col gap-4 w-full md:sticky md:top-24">
        <div
          class="relative border border-gray-200 dark:border-neutral-800 rounded-lg overflow-hidden w-full"
        >
          <!-- Full available width, natural height capped at 20rem on mobile
               and 28rem from sm up (cropped with object-cover beyond that).
               Until the photo has loaded it stays out of the flow, behind a
               placeholder that keeps the space. -->
          <img
            v-if="imageUrl && !imageFailed"
            :src="imageUrl"
            :alt="recipe.name"
            decoding="async"
            fetchpriority="high"
            class="block w-full max-h-80 sm:max-h-[28rem] object-cover transition-opacity duration-300"
            :class="
              imageLoaded
                ? 'h-auto opacity-100'
                : 'absolute inset-0 h-full opacity-0'
            "
            @load="imageLoaded = true"
            @error="imageFailed = true"
          />
          <div
            v-if="!imageLoaded"
            class="flex items-center justify-center w-full aspect-[4/3] max-h-80 sm:max-h-[28rem]"
            :class="{ 'animate-pulse bg-accented': hasImage && !imageFailed }"
            data-testid="recipe-image-placeholder"
          >
            <UIcon
              v-if="!hasImage || imageFailed"
              :name="ICON_RECIPE_WITHOUT_IMAGE"
              class="w-10 h-10"
            />
          </div>
        </div>

        <!-- Recipe note (the form's "Note" field), only on this page -->
        <aside
          v-if="note"
          class="flex gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4"
          data-testid="recipe-note"
        >
          <UIcon
            name="material-symbols:sticky-note-2-outline"
            class="size-5 shrink-0 text-primary mt-0.5"
          />
          <div class="flex flex-col gap-1 min-w-0">
            <span class="text-sm font-semibold text-primary">Note</span>
            <!-- v-text: pre-line would otherwise keep the template's line breaks -->
            <p
              class="text-sm text-default whitespace-pre-line break-words"
              v-text="note"
            />
          </div>
        </aside>
      </div>

      <MDCRenderer
        v-if="markdown"
        :body="markdown.body"
        :data="markdown.data"
      />
      <div
        v-else
        class="flex flex-col gap-3 w-full animate-pulse"
        aria-hidden="true"
      >
        <div
          v-for="(width, index) in contentLines"
          :key="index"
          class="h-4 rounded bg-accented"
          :class="width"
        />
      </div>
    </div>

    <!-- Room for the fixed action bar so it never hides the end of the recipe -->
    <template v-if="isMobile">
      <div class="h-12" aria-hidden="true" />
      <RecipesByIdMobileActionBar :recipe />
    </template>
  </div>
</template>
