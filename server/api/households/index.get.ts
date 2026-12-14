import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/database.types'
import { getUser } from '~~/server/functions/check-params'
import { getUserHousehold } from '~~/server/functions/household'

export default defineEventHandler(async (event) => {
  const user = await getUser(event)
  const client = await serverSupabaseClient<Database>(event)

  const [household, profiles] = await Promise.all([
    getUserHousehold(client),
    client.rpc('household_member_profiles'),
  ])

  if (profiles.error) {
    throw createError({
      statusCode: 500,
      statusMessage: profiles.error.message,
    })
  }

  return {
    id: household.id,
    name: household.name,
    memberCount: household.memberIds.length,
    members: profiles.data.map((member) => ({
      email: member.email,
      isMe: member.user_id === user.id,
      joinedAt: member.joined_at,
    })),
  }
})
