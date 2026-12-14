import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { throwInviteError } from '~~/server/functions/household'

/**
 * What joining with this code would do: the household and its members,
 * shown before the user confirms. A wrong code counts as a failed attempt.
 */
export default defineEventHandler(async (event) => {
  await getUser(event)
  const client = await serverSupabaseClient<Database>(event)
  const code = getRouterParam(event, 'code') ?? ''

  const { data, error } = await client
    .rpc('preview_household_invite', { p_code: code })
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (data.status === 'invalid' || data.status === 'rate_limited') {
    throwInviteError(data.status)
  }

  // already_member, not_alone and full are returned: the page explains them
  return {
    status: data.status,
    householdName: data.household_name,
    memberCount: data.member_count,
    members: data.member_labels ?? [],
  }
})
