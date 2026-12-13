import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'
import { RecipeFormEditSchema } from '~~/app/utils/types/recipes'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  await getUser(event)
  const households = await getUserHouseholds(client)

  const body = await readValidatedBody(event, RecipeFormEditSchema.parse)

  // Mise à jour uniquement si la recette appartient à un espace de l'utilisateur
  const { error } = await client
    .from(TableEnum.RECIPES)
    .update({
      name: body.name,
      description: body.description,
      nb_persons: body.nbPersons,
      category_id: body.category,
      ...(body.mealType !== undefined ? { meal_type: body.mealType } : {}),
      ...(body.content !== undefined ? { content: body.content } : {}),
    })
    .eq('id', recipeId)
    .in('household_id', households.ids)

  if (error) {
    throw error
  }

  return {
    status: 'success',
  }
})
