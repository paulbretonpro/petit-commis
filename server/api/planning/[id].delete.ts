import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getRequiredUrlParams, getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'
import { TableEnum } from '~~/shared/types/database-type'

export default defineEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  // Récupération de l'id du planning
  const planningId = getRequiredUrlParams(event)

  // Récupération de l'utilisateur connecté
  await getUser(event)
  const household = await getUserHousehold(client)

  // Uniquement dans au foyer de l'utilisateur
  const { error } = await client
    .from(TableEnum.PLANNING)
    .delete()
    .eq('id', planningId)
    .eq('household_id', household.id)

  if (error) {
    throw error
  }

  return {
    status: 'success',
  }
})
