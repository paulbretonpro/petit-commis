import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { getDeletableRecipe } from '~~/server/functions/recipe-delete'
import { BucketStorage, TableEnum } from '~~/shared/types/database-type'
import {
  getRecipeImageSizePath,
  resolveRecipeImagePath,
} from '~~/shared/utils/recipe-image'

/**
 * Deletes a recipe.
 *
 * Ingredients, steps and planning entries go with it through the
 * `ON DELETE CASCADE` foreign keys, including the planning of other members
 * that the user cannot see. The photo is removed first: the storage policy
 * only lets members of the recipe's household reach it, which is no longer
 * true once the row is gone.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  const recipeId = getRequiredUrlParams(event)
  const user = await getUser(event)
  const households = await getUserHouseholds(client)

  const recipe = await getDeletableRecipe(client, recipeId, user, households)

  const imagePath = resolveRecipeImagePath(
    { id: recipe.id, imagePath: recipe.image_path, hasImage: recipe.has_image },
    recipe.owner_id ?? user.id
  )

  if (imagePath) {
    const { error } = await client.storage
      .from(BucketStorage.RECIPE_IMAGE)
      .remove([imagePath, getRecipeImageSizePath(imagePath, 'thumb')])

    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage: "Impossible de supprimer l'image de la recette",
      })
    }
  }

  const { data: deleted, error } = await client
    .from(TableEnum.RECIPES)
    .delete()
    .eq('id', recipeId)
    .in('household_id', households.ids)
    .select('id')

  if (error || !deleted?.length) {
    // The photo is already gone: keep the recipe consistent without it
    if (imagePath) {
      await client
        .from(TableEnum.RECIPES)
        .update({ image_path: null, has_image: false })
        .eq('id', recipeId)
    }

    throw createError({
      statusCode: 500,
      statusMessage: "La recette n'a pas pu être supprimée",
    })
  }

  return { status: 'success' }
})
