import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Utilisateur connecté et foyer récupérés en parallèle
  const [, household] = await Promise.all([
    getUser(event),
    getUserHousehold(client),
  ])

  // Vérification que la recette appartient à au foyer de l'utilisateur
  const { data: recipe, error } = await client
    .from(TableEnum.RECIPES)
    .select(
      `
      *,
      category:categories(id, name),
      ingredients:ingredients_recipes(
        unit,
        quantity,
        id:ingredient_id,
        ...ingredients(name)
      ),
      steps:steps_recipes(id, step)
    `
    )
    .eq('household_id', household.id)
    .eq('id', recipeId)
    .single()

  if (recipe === null) {
    throw new Error('user unauthorized')
  }

  if (error) {
    throw error
  }

  return useChangeCaseObject(recipe)
})
