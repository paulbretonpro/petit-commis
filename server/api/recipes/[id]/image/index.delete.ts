import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { BucketStorage, TableEnum } from '~~/shared/types/database-type'
import { getRecipeImagePath } from '~~/shared/utils/recipe-image'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  const user = await getUser(event)

  await client.storage
    .from(BucketStorage.RECIPE_IMAGE)
    .remove([
      getRecipeImagePath(user.id, recipeId, 'full'),
      getRecipeImagePath(user.id, recipeId, 'thumb'),
    ])

  const { error } = await client
    .from(TableEnum.RECIPES)
    .update({ has_image: false })
    .eq('id', recipeId)
    .eq('owner_id', user.id)

  if (error) {
    throw error
  }

  return { status: 'success' }
})
