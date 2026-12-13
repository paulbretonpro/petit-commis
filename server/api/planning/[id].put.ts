import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHouseholds } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

const BodySchema = z.object({
  note: z.string(),
})

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id du planning
  const planningId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  await getUser(event)
  const households = await getUserHouseholds(client)

  const body = await readValidatedBody(event, BodySchema.parse)

  // Uniquement dans un espace de l'utilisateur
  const { error } = await client
    .from(TableEnum.PLANNING)
    .update({
      note: body.note,
    })
    .eq('id', planningId)
    .in('household_id', households.ids)

  if (error) {
    throw error
  }

  return {
    status: 'success',
  }
})
