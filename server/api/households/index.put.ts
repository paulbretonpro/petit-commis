import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { HOUSEHOLD_NAME_MAX_LENGTH } from '~~/shared/utils/household-invite'

const BodySchema = z.object({
  name: z.string().trim().min(1).max(HOUSEHOLD_NAME_MAX_LENGTH),
})

/** Renames the user's household */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)
  const { name } = await readValidatedBody(event, BodySchema.parse)

  const { error } = await client.rpc('rename_household', { p_name: name })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { status: 'success', name }
})
