<script setup lang="ts">
import type { TRecipeFormValid } from '~/utils/types/recipes'

const route = useRoute()
const toast = useToast()

const recipeId = Number(route.params.id)

const {
  state,
  image,
  imageRemoved,
  currentImageUrl,
  loading,
  saving,
  load,
  save,
} = useRecipeForm(recipeId)

// Chargement côté client : l'API a besoin de la session Supabase du navigateur
onMounted(load)

const onSubmit = async (data: TRecipeFormValid) => {
  try {
    const { imageFailed } = await save(data)

    toast.add(
      imageFailed
        ? {
            title: 'Recette enregistrée',
            description: "L'image n'a pas pu être mise à jour.",
            color: 'warning',
          }
        : {
            title: 'Succès',
            description: 'Tes modifications sont enregistrées',
            color: 'success',
          }
    )

    await navigateTo(`/recipes/${recipeId}`, { replace: true })
  } catch {
    toast.add({
      title: 'Échec',
      description:
        "Impossible d'enregistrer tes modifications, réessaie dans un instant.",
      color: 'error',
    })
  }
}
</script>

<template>
  <LazyRecipesByIdSkeleton v-if="loading" />
  <RecipesForm
    v-else
    v-model:state="state"
    v-model:image="image"
    v-model:image-removed="imageRemoved"
    title="Modifier la recette"
    submit-label="Enregistrer"
    :current-image-url="currentImageUrl"
    :saving
    @submit="onSubmit"
  />
</template>
