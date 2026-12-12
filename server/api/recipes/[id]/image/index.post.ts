import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { BucketStorage, TableEnum } from '~~/shared/types/database-type'
import {
  getRecipeImagePath,
  RECIPE_IMAGE_MAX_BYTES,
  type TRecipeImageSize,
} from '~~/shared/utils/recipe-image'

// Cache court : le chemin du fichier ne change pas quand on remplace la photo
const CACHE_CONTROL = '60'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  const user = await getUser(event)

  const form = await readMultipartFormData(event)
  const files = new Map(
    (form ?? [])
      .filter((part) => part.name === 'full' || part.name === 'thumb')
      .map((part) => [part.name as TRecipeImageSize, part])
  )

  const full = files.get('full')
  if (!full) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Aucune image envoyée',
    })
  }

  for (const file of files.values()) {
    if (!file.type?.startsWith('image/')) {
      throw createError({
        statusCode: 400,
        statusMessage: "Le fichier envoyé n'est pas une image",
      })
    }
    if (file.data.length > RECIPE_IMAGE_MAX_BYTES) {
      throw createError({
        statusCode: 413,
        statusMessage: 'Image trop lourde',
      })
    }
  }

  // Vérification que la recette appartient à l'utilisateur connecté
  const { data: recipe } = await client
    .from(TableEnum.RECIPES)
    .select('id')
    .eq('id', recipeId)
    .eq('owner_id', user.id)
    .maybeSingle()

  if (!recipe) {
    throw createError({ statusCode: 404, statusMessage: 'Recette introuvable' })
  }

  for (const [size, file] of files) {
    const { error } = await client.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .upload(getRecipeImagePath(user.id, recipeId, size), file.data, {
        contentType: file.type,
        cacheControl: CACHE_CONTROL,
        upsert: true,
      })

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: "Impossible d'enregistrer l'image",
      })
    }
  }

  const { error } = await client
    .from(TableEnum.RECIPES)
    .update({ has_image: true })
    .eq('id', recipeId)
    .eq('owner_id', user.id)

  if (error) {
    throw error
  }

  return { status: 'success' }
})
