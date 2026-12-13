import { serverSupabaseClient } from '#supabase/server'
import { z } from 'zod'
import useChangeCaseObject from '~/composables/useChangeCaseObject'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

const schema = z.object({
  step: z.string(),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id de la recette dans l'url
  const recipeId = getRequiredUrlParams(event)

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

  // Récupération du body
  const body = await readValidatedBody(event, schema.parse)
  if (!body) {
    throw new Error('payload invalid')
  }

  // Insertion des étapes
  const { data, status, error } = await client
    .from(TableEnum.STEPS_RECIPES)
    .insert({
      recipe_id: recipeId,
      step: body.step,
    })
    .select('*')
    .single()

  if (error) {
    throw error
  }

  return {
    data: useChangeCaseObject(data),
    status,
  }
})
