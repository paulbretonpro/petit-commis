import { serverSupabaseClient } from '#supabase/server'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

  // Utilisateur connecté et espaces récupérés en parallèle
  const [, households] = await Promise.all([
    getUser(event),
    getUserHouseholds(client),
  ])

  // Vérification que la recette appartient à un espace de l'utilisateur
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
    .in('household_id', households.ids)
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
