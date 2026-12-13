import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { BucketStorage, TableEnum } from '~~/shared/types/database-type'
import {
  buildRecipeImagePath,
  getRecipeImageSizePath,
  RECIPE_IMAGE_MAX_BYTES,
  resolveRecipeImagePath,
  type TRecipeImageSize,
} from '~~/shared/utils/recipe-image'

// Chaque envoi a un nouveau chemin : le fichier peut être mis en cache longtemps
const CACHE_CONTROL = '31536000'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  const user = await getUser(event)
  const households = await getUserHouseholds(client)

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

  // Vérification que la recette appartient à un espace de l'utilisateur
  const { data: recipe } = await client
    .from(TableEnum.RECIPES)
    .select('id, owner_id, image_path, has_image')
    .eq('id', recipeId)
    .in('household_id', households.ids)
    .maybeSingle()

  if (!recipe) {
    throw createError({ statusCode: 404, statusMessage: 'Recette introuvable' })
  }

  const path = buildRecipeImagePath(user.id, recipeId, full.type)

  for (const [size, file] of files) {
    const { error } = await client.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .upload(getRecipeImageSizePath(path, size), file.data, {
        contentType: file.type,
        cacheControl: CACHE_CONTROL,
        upsert: false,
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
    .update({ image_path: path, has_image: true })
    .eq('id', recipeId)
    .in('household_id', households.ids)

  if (error) {
    throw error
  }

  // Suppression de l'ancienne image (sans bloquer si elle n'existe plus)
  const previousPath = resolveRecipeImagePath(
    {
      id: recipe.id,
      imagePath: recipe.image_path,
      hasImage: recipe.has_image,
    },
    recipe.owner_id ?? user.id
  )

  if (previousPath) {
    await client.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .remove([previousPath, getRecipeImageSizePath(previousPath, 'thumb')])
  }

  return { status: 'success', imagePath: path }
})
