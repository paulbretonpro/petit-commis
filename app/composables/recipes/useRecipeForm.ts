import Compressor from 'compressorjs'
import type {
  IRecipe,
  TRecipeWithIngredientSteps,
} from '~~/server/api/recipes/type'
import {
  RECIPE_DEFAULT_NB_PERSONS,
  type TRecipeForm,
  type TRecipeFormValid,
} from '~/utils/types/recipes'
import { RECIPE_IMAGE_SIZES } from '~~/shared/utils/recipe-image'

const resizeImage = (file: File, maxSize: number, mimeType: string) =>
  new Promise<Blob>((resolve, reject) => {
    new Compressor(file, {
      quality: 0.8,
      maxHeight: maxSize,
      maxWidth: maxSize,
      mimeType,
      success: resolve,
      error: reject,
    })
  })

/**
 * Resizes the image in the browser, as WebP when the browser can encode it
 * (Safari falls back to PNG, so we use JPEG there).
 */
const toWebImage = async (file: File, maxSize: number) => {
  const webp = await resizeImage(file, maxSize, 'image/webp')
  return webp.type === 'image/webp'
    ? webp
    : resizeImage(file, maxSize, 'image/jpeg')
}

/**
 * State and actions shared by the recipe creation and edition pages.
 * Pass a recipe id to edit an existing recipe, nothing to create a new one.
 */
export default function (recipeId?: number) {
  const isEdit = recipeId !== undefined

  const recipesStore = useRecipesStore()
  const { getImage, imageUrl } = useRecipeImage()

  const state = reactive<TRecipeForm>({
    name: undefined,
    category: undefined,
    nbPersons: RECIPE_DEFAULT_NB_PERSONS,
    mealType: null,
    description: undefined,
    content: undefined,
  })

  // Nouvelle image choisie par l'utilisateur
  const image = ref<File | null>(null)
  // L'utilisateur a retiré l'image existante
  const imageRemoved = ref(false)

  const loading = ref(isEdit)
  const saving = ref(false)

  const load = async () => {
    if (!isEdit) return

    loading.value = true
    try {
      const recipe = await $fetch<TRecipeWithIngredientSteps>(
        `/api/recipes/${recipeId}`
      )

      state.name = recipe.name
      state.category = recipe.categoryId
      state.nbPersons = recipe.nbPersons
      state.mealType = recipe.mealType ?? null
      state.description = recipe.description ?? undefined
      state.content = recipe.content ?? undefined

      await getImage(recipe)
    } catch {
      showError({
        statusCode: 404,
        statusMessage: 'Recette introuvable',
      })
    } finally {
      loading.value = false
    }
  }

  const uploadImage = async (id: number, file: File) => {
    const [full, thumb] = await Promise.all([
      toWebImage(file, RECIPE_IMAGE_SIZES.full),
      toWebImage(file, RECIPE_IMAGE_SIZES.thumb),
    ])

    const formData = new FormData()
    formData.append('full', full)
    formData.append('thumb', thumb)

    await $fetch(`/api/recipes/${id}/image`, {
      method: 'POST',
      body: formData,
    })
  }

  const invalidateCaches = (id: number) => {
    clearNuxtData(`recipe-${id}`)
    recipesStore.clearCache()
  }

  /**
   * Saves the recipe, then its image.
   * Returns the recipe id and whether the image step failed.
   */
  const save = async (
    data: TRecipeFormValid
  ): Promise<{ id: number; imageFailed: boolean }> => {
    saving.value = true

    try {
      const body = {
        name: data.name,
        category: data.category,
        nbPersons: data.nbPersons,
        mealType: data.mealType ?? null,
        description: data.description ?? null,
        content: data.content ?? '',
      }

      let id: number

      if (isEdit) {
        await $fetch(`/api/recipes/${recipeId}`, { method: 'PUT', body })
        id = recipeId
      } else {
        const { data: recipe } = await $fetch<{ data: IRecipe }>(
          '/api/recipes',
          { method: 'POST', body }
        )
        id = recipe.id
      }

      // L'endpoint image met à jour image_path une fois l'envoi réussi
      let imageFailed = false
      try {
        if (image.value) {
          await uploadImage(id, image.value)
        } else if (isEdit && imageRemoved.value) {
          await $fetch(`/api/recipes/${id}/image`, { method: 'DELETE' })
        }
      } catch {
        imageFailed = true
      }

      invalidateCaches(id)

      return { id, imageFailed }
    } finally {
      saving.value = false
    }
  }

  return {
    image,
    imageRemoved,
    currentImageUrl: imageUrl,
    isEdit,
    load,
    loading,
    save,
    saving,
    state,
  }
}
