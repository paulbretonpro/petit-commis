<script lang="ts" setup>
import type { FormErrorEvent, FormSubmitEvent } from '@nuxt/ui'
import {
  RecipeFormSchema,
  type TRecipeForm,
  type TRecipeFormValid,
} from '~/utils/types/recipes'
import {
  RECIPE_MEAL_TYPE_OPTIONS,
  type TRecipeMealTag,
} from '~~/shared/utils/recipe-meal-type'

const props = defineProps<{
  title: string
  submitLabel: string
  saving?: boolean
  currentImageUrl?: string
}>()

const state = defineModel<TRecipeForm>('state', { required: true })
const image = defineModel<File | null>('image', { required: true })
const imageRemoved = defineModel<boolean>('imageRemoved', { default: false })

const emit = defineEmits<{
  submit: [data: TRecipeFormValid]
}>()

const toast = useToast()
const { categories } = useCategories()

// Cliquer sur le tag déjà choisi le retire : le champ reste facultatif
const toggleMealType = (value: TRecipeMealTag) => {
  state.value.mealType = state.value.mealType === value ? null : value
}

const handleSubmit = (event: FormSubmitEvent<TRecipeFormValid>) => {
  emit('submit', event.data)
}

const handleError = (event: FormErrorEvent) => {
  toast.add({
    title: 'Formulaire incomplet',
    description: event.errors.map((error) => error.message).join(' · '),
    color: 'error',
  })

  if (event.errors[0]?.id) {
    document.getElementById(event.errors[0].id)?.focus()
  }
}

const { visible: bottomNav } = useBottomNav()
</script>

<template>
  <!--
    'change' est nécessaire pour USelectMenu : à la sélection, le menu se ferme
    (blur) avant que la valeur ne soit mise à jour. Sans 'change', l'erreur
    « Choisis une catégorie » restait affichée alors que le champ est rempli.
  -->
  <UForm
    :schema="RecipeFormSchema"
    :state="state"
    :validate-on="['blur', 'change']"
    class="flex flex-col gap-6 pb-20 md:pb-0"
    @submit="handleSubmit"
    @error="handleError"
  >
    <PageHeader :title="title">
      <UButton
        type="submit"
        icon="i-lucide-check"
        :loading="props.saving"
        class="hidden md:inline-flex"
      >
        {{ submitLabel }}
      </UButton>
    </PageHeader>

    <slot name="before" />

    <div class="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <RecipesFormImageField
        v-model:file="image"
        v-model:removed="imageRemoved"
        :current-url="currentImageUrl"
      />

      <UCard>
        <template #header>Informations générales</template>

        <div class="flex flex-col gap-4">
          <UFormField label="Nom de la recette" name="name" required>
            <UInput
              v-model="state.name"
              placeholder="Ex. Lasagnes de grand-mère"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Catégorie" name="category" required>
              <USelectMenu
                v-model="state.category"
                :items="categories"
                :search-input="false"
                placeholder="Choisir"
                value-key="id"
                label-key="name"
                size="lg"
                class="w-full"
              />
            </UFormField>

            <UFormField label="Nombre de personnes" name="nbPersons">
              <UInputNumber
                v-model="state.nbPersons"
                :min="1"
                :max="100"
                size="lg"
                class="w-full"
              />
            </UFormField>
          </div>

          <UFormField
            label="Repas"
            name="mealType"
            help="Pour retrouver la recette avec les filtres Midi et Soir"
          >
            <UFieldGroup class="w-full" size="lg">
              <UButton
                v-for="option in RECIPE_MEAL_TYPE_OPTIONS"
                :key="option.value"
                :label="option.label"
                :icon="option.icon"
                :color="state.mealType === option.value ? 'primary' : 'neutral'"
                :variant="state.mealType === option.value ? 'solid' : 'outline'"
                :aria-pressed="state.mealType === option.value"
                class="flex-1 justify-center"
                @click="toggleMealType(option.value)"
              />
            </UFieldGroup>
          </UFormField>

          <UFormField label="Note" name="description">
            <UTextarea
              v-model="state.description"
              placeholder="Une astuce, une origine, un accompagnement ?"
              autoresize
              size="lg"
              class="w-full"
            />
          </UFormField>
        </div>
      </UCard>
    </div>

    <UFormField label="Ingrédients et étapes" name="content">
      <RecipesFormCardEditor v-model="state.content" />
    </UFormField>

    <!-- Bouton fixe en bas de l'écran sur mobile, au-dessus de la barre de
         navigation -->
    <div
      class="md:hidden"
      :class="
        bottomNav
          ? BOTTOM_NAV_STACK_CLASS
          : 'fixed inset-x-0 bottom-0 z-10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-default/90 backdrop-blur border-t border-default'
      "
    >
      <UButton
        type="submit"
        block
        size="lg"
        icon="i-lucide-check"
        :loading="props.saving"
      >
        {{ submitLabel }}
      </UButton>
    </div>
  </UForm>
</template>
