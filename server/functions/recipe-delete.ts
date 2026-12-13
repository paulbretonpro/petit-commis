import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Database } from '~~/database.types'
import type { IUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

/**
 * Recipe the signed-in user is allowed to delete.
 *
 * A personal recipe can be deleted by its owner. A recipe shared with the
 * household can only be deleted by its author, like taking it back from the
 * household: other members would lose it from their list and planning.
 */
export const getDeletableRecipe = async (
  client: SupabaseClient<Database>,
  recipeId: number,
  user: User,
  households: IUserHouseholds
) => {
  const { data: recipe, error } = await client
    .from(TableEnum.RECIPES)
    .select('id, name, owner_id, household_id, image_path, has_image')
    .eq('id', recipeId)
    .in('household_id', households.ids)
    .maybeSingle()

  if (error) throw error

  if (!recipe) {
    throw createError({ statusCode: 404, statusMessage: 'Recette introuvable' })
  }

  if (
    recipe.household_id !== households.personal &&
    recipe.owner_id !== user.id
  ) {
    throw createError({
      statusCode: 403,
      statusMessage:
        'Seule la personne qui a créé la recette peut la supprimer du foyer',
    })
  }

  return recipe
}
