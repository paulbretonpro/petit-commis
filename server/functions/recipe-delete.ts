import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Database } from '~~/database.types'
import type { IUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

/**
 * Recipe the signed-in user is allowed to delete.
 *
 * Alone in their household, a user can delete any of its recipes. In a
 * household of several members, only the author can: the others would lose
 * it from their list and planning.
 */
export const getDeletableRecipe = async (
  client: SupabaseClient<Database>,
  recipeId: number,
  user: User,
  household: IUserHousehold
) => {
  const { data: recipe, error } = await client
    .from(TableEnum.RECIPES)
    .select('id, name, owner_id, household_id, image_path, has_image')
    .eq('id', recipeId)
    .eq('household_id', household.id)
    .maybeSingle()

  if (error) throw error

  if (!recipe) {
    throw createError({ statusCode: 404, statusMessage: 'Recette introuvable' })
  }

  if (household.memberIds.length > 1 && recipe.owner_id !== user.id) {
    throw createError({
      statusCode: 403,
      statusMessage:
        'Seule la personne qui a créé la recette peut la supprimer du foyer',
    })
  }

  return recipe
}
