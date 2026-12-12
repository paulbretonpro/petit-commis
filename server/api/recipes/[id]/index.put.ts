import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { TableEnum } from '~~/shared/types/database-type'
import { RecipeFormEditSchema } from '~~/app/utils/types/recipes'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  const user = await getUser(event)

  const body = await readValidatedBody(event, RecipeFormEditSchema.parse)

  // Mise à jour uniquement si la recette appartient à l'utilisateur connecté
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
    .eq('owner_id', user.id)

  if (error) {
    throw error
  }

  return {
    status: 'success',
  }
})
