import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'
import { HOUSEHOLD_SPACES } from '~~/shared/utils/household-space'

const BodySchema = z.object({
  space: z.enum(HOUSEHOLD_SPACES),
})

/**
 * Moves a recipe between the personal space and the household.
 * Ingredients, steps and photo follow: they hang off the recipe.
 */
export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)
  const recipeId = getRequiredUrlParams(event)
  const user = await getUser(event)
  const households = await getUserHouseholds(client)

  const { space } = await readValidatedBody(event, BodySchema.parse)

  const { data: recipe } = await client
    .from(TableEnum.RECIPES)
    .select('id, owner_id, household_id')
    .eq('id', recipeId)
    .in('household_id', households.ids)
    .maybeSingle()

  if (!recipe) {
    throw createError({ statusCode: 404, statusMessage: 'Recette introuvable' })
  }

  if (space === 'shared') {
    if (!households.shared) {
      throw createError({
        statusCode: 400,
        statusMessage: "Tu ne fais partie d'aucun foyer",
      })
    }

    if (recipe.household_id !== households.shared.id) {
      const { error } = await client
        .from(TableEnum.RECIPES)
        .update({ household_id: households.shared.id })
        .eq('id', recipeId)

      if (error) throw error
    }

    return { status: 'success' }
  }

  // Back to the personal space: only the author can take a recipe back
  if (recipe.owner_id !== user.id) {
    throw createError({
      statusCode: 403,
      statusMessage:
        'Seule la personne qui a créé la recette peut la retirer du foyer',
    })
  }

  if (recipe.household_id === households.personal) {
    return { status: 'success' }
  }

  // It would leave a hole in the household planning
  const { count, error: planningError } = await client
    .from(TableEnum.PLANNING)
    .select('id', { count: 'exact', head: true })
    .eq('recipe_id', recipeId)
    .eq('household_id', recipe.household_id)

  if (planningError) throw planningError

  if (count) {
    throw createError({
      statusCode: 409,
      statusMessage:
        'La recette est encore au planning du foyer : retire-la du planning avant',
    })
  }

  const { error } = await client
    .from(TableEnum.RECIPES)
    .update({ household_id: households.personal })
    .eq('id', recipeId)

  if (error) throw error

  return { status: 'success' }
})
