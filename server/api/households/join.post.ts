import { serverSupabaseClient } from '#supabase/server'
import z from 'zod'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { throwInviteError } from '~~/server/functions/household'

const BodySchema = z.object({
  code: z.string().min(1).max(20),
})

/**
 * Joins the household of an invitation code. The user's recipes, planning
 * and shopping lists move with them.
 */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)
  const { code } = await readValidatedBody(event, BodySchema.parse)

  const { data, error } = await client
    .rpc('join_household', { p_code: code })
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (data.status !== 'joined') {
    throwInviteError(data.status)
  }

  return { status: 'joined', householdId: data.household_id }
})
