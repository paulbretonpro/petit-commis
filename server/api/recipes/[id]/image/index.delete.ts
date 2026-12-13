import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { BucketStorage, TableEnum } from '~~/shared/types/database-type'
import {
  getRecipeImageSizePath,
  resolveRecipeImagePath,
} from '~~/shared/utils/recipe-image'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  const user = await getUser(event)
  const households = await getUserHouseholds(client)

  const { data: recipe } = await client
    .from(TableEnum.RECIPES)
    .select('id, owner_id, image_path, has_image')
    .eq('id', recipeId)
    .in('household_id', households.ids)
    .maybeSingle()

  if (!recipe) {
    throw createError({ statusCode: 404, statusMessage: 'Recette introuvable' })
  }

  const path = resolveRecipeImagePath(
    { id: recipe.id, imagePath: recipe.image_path, hasImage: recipe.has_image },
    recipe.owner_id ?? user.id
  )

  if (path) {
    await client.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .remove([path, getRecipeImageSizePath(path, 'thumb')])
  }

  const { error } = await client
    .from(TableEnum.RECIPES)
    .update({ image_path: null, has_image: false })
    .eq('id', recipeId)
    .in('household_id', households.ids)

  if (error) {
    throw error
  }

  return { status: 'success' }
})
