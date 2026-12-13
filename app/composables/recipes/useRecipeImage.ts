import type { Database } from '~~/database.types'
import type { IRecipe } from '~~/server/api/recipes/type'
import { BucketStorage } from '~~/shared/types/database-type'
import {
  getRecipeImageSizePath,
  resolveRecipeImagePath,
  type TRecipeImageSize,
} from '~~/shared/utils/recipe-image'

// Durée de validité des URL signées (en secondes)
const SIGNED_URL_TTL = 60 * 60
// On régénère l'URL un peu avant son expiration
const SIGNED_URL_MARGIN = 5 * 60

export default function () {
  const user = useSupabaseUser()
  const supabase = useSupabaseClient<Database>()
  const imageStore = useRecipeImageStore()

  const imageUrl = ref<string>()

  const signUrl = async (path: string) => {
    const { data, error } = await supabase.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .createSignedUrl(path, SIGNED_URL_TTL)

    return error ? undefined : data?.signedUrl
  }

  /**
   * Loads a signed URL for the recipe image into `imageUrl`.
   * The cache is keyed by path: a new photo has a new path, so no
   * invalidation is needed when it changes.
   */
  const getImage = async (
    recipe: Pick<IRecipe, 'id' | 'imagePath' | 'hasImage' | 'ownerId'>,
    size: TRecipeImageSize = 'full'
  ) => {
    if (!user.value?.id) return

    // Old photos sit in their author's folder
    const path = resolveRecipeImagePath(recipe, recipe.ownerId ?? user.value.id)
    if (!path) {
      imageUrl.value = undefined
      return
    }

    const sizePath = getRecipeImageSizePath(path, size)
    const cached = imageStore.cache.get(sizePath)

    if (cached && cached.expiresAt > Date.now()) {
      imageUrl.value = cached.url
      return
    }

    try {
      let url = await signUrl(sizePath)

      // Les images envoyées avant l'ajout des vignettes n'en ont pas
      if (!url && size !== 'full') {
        url = await signUrl(path)
      }

      imageUrl.value = url

      if (url) {
        imageStore.setCacheKey(sizePath, {
          url,
          expiresAt: Date.now() + (SIGNED_URL_TTL - SIGNED_URL_MARGIN) * 1000,
        })
      }
    } catch {
      console.error("Erreur lors de la récupération de l'image de la recette")
    }
  }

  return {
    imageUrl,
    getImage,
  }
}
