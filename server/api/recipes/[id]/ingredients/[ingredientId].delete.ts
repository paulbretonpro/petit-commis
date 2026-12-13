import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Récupération de l'id de l'ingrédient dans l'url
  const ingredientId = getRequiredUrlParams(event, {
    search: 'ingredientId',
    name: 'ingredient',
  })

  // Récupération de l'utilisateur connecté
  await getUser(event)
  const households = await getUserHouseholds(client)

  // Vérification que la recette appartient à un espace de l'utilisateur
  const { data: recipe } = await client
    .from(TableEnum.RECIPES)
    .select('*')
    .in('household_id', households.ids)
    .eq('id', recipeId)
    .maybeSingle()

  if (recipe === null) {
    throw new Error('user unauthorized')
  }

  // Insertion des étapes
  const { status, error } = await client
    .from(TableEnum.INGREDIENTS_RECIPES)
    .delete()
    .eq('recipe_id', recipeId)
    .eq('ingredient_id', ingredientId)

  if (error) {
    throw error
  }

  return {
    status,
  }
})
