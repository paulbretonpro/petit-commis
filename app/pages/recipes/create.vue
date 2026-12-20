<script setup lang="ts">
import type { TImportedRecipe, TRecipeFormValid } from '~/utils/types/recipes'
import {
  importedRecipeToContent,
  importedRecipeToDescription,
} from '~~/shared/utils/recipe-import'

const toast = useToast()
const route = useRoute()

const { state, image, saving, save } = useRecipeForm()

// `/recipes/create?import=<lien>` importe la recette dès l'ouverture
const importUrl =
  typeof route.query.import === 'string' ? route.query.import : undefined

const dataUrlToFile = async (dataUrl: string, name: string) => {
  const blob = await (await fetch(dataUrl)).blob()
  return new File([blob], name, { type: blob.type })
}

const onImported = async (recipe: TImportedRecipe) => {
  state.name = recipe.name
  state.nbPersons = recipe.nbPersons ?? state.nbPersons
  state.description = importedRecipeToDescription(recipe)
  state.content = importedRecipeToContent(recipe)

  if (recipe.imageData) {
    try {
      image.value = await dataUrlToFile(recipe.imageData, 'hellofresh')
    } catch {
      // Sans photo, la recette reste utilisable
    }
  }
}

const onSubmit = async (data: TRecipeFormValid) => {
  try {
    const { id, imageFailed } = await save(data)

    toast.add(
      imageFailed
        ? {
            title: 'Recette créée',
            description:
              "L'image n'a pas pu être envoyée, tu peux la rajouter en modifiant la recette.",
            color: 'warning',
          }
        : {
            title: 'Succès',
            description: 'Ta recette est prête à être cuisinée',
            color: 'success',
          }
    )

    await navigateTo(`/recipes/${id}`, { replace: true })
  } catch {
    toast.add({
      title: 'Échec',
      description: "Impossible d'ajouter ta recette, réessaie dans un instant.",
      color: 'error',
    })
  }
}
</script>

<template>
  <RecipesForm
    v-model:state="state"
    v-model:image="image"
    title="Nouvelle recette"
    submit-label="Créer la recette"
    :saving
    @submit="onSubmit"
  >
    <template #before>
      <RecipesFormImportCard :initial-url="importUrl" @imported="onImported" />
    </template>
  </RecipesForm>
</template>
