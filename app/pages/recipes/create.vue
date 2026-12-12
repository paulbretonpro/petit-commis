<script setup lang="ts">
import type { TRecipeFormValid } from '~/utils/types/recipes'

const toast = useToast()

const { state, image, saving, save } = useRecipeForm()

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
  />
</template>
