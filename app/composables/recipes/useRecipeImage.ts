import type { Database } from '~~/database.types'
import { BucketStorage } from '~~/shared/types/database-type'
import {
  getRecipeImagePath,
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

  const getCacheKey = (recipeId: string | number, size: TRecipeImageSize) =>
    `${user.value?.id}-${recipeId}-${size}`

  const signUrl = async (recipeId: string | number, size: TRecipeImageSize) => {
    const { data, error } = await supabase.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .createSignedUrl(
        getRecipeImagePath(user.value!.id, recipeId, size),
        SIGNED_URL_TTL
      )

    return error ? undefined : data?.signedUrl
  }

  const getImage = async (
    recipeId: string | number,
    size: TRecipeImageSize = 'full'
  ) => {
    if (!user.value?.id) return

    const cacheKey = getCacheKey(recipeId, size)
    const cached = imageStore.cache.get(cacheKey)

    if (cached && cached.expiresAt > Date.now()) {
      imageUrl.value = cached.url
      return
    }

    try {
      let url = await signUrl(recipeId, size)

      // Les recettes enregistrées avant l'ajout des vignettes n'en ont pas
      if (!url && size !== 'full') {
        url = await signUrl(recipeId, 'full')
      }

      imageUrl.value = url

      if (url) {
        imageStore.setCacheKey(cacheKey, {
          url,
          expiresAt: Date.now() + (SIGNED_URL_TTL - SIGNED_URL_MARGIN) * 1000,
        })
      }
    } catch {
      console.error("Erreur lors de la récupération de l'image de la recette")
    }
  }

  const handleResetCacheKey = (recipeId: string | number) => {
    imageStore.resetCacheKey(getCacheKey(recipeId, 'full'))
    imageStore.resetCacheKey(getCacheKey(recipeId, 'thumb'))
    imageUrl.value = undefined
  }

  return {
    imageUrl,
    getImage,
    handleResetCacheKey,
  }
}
