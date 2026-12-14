import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~~/database.types'

export interface IUserHousehold {
  id: string
  name: string
  /** Ids of every member, the signed-in user included */
  memberIds: string[]
}

/**
 * Household of the signed-in user. Every user belongs to exactly one: alone,
 * it only has them as a member. RLS only returns that one.
 */
export const getUserHousehold = async (
  client: SupabaseClient<Database>
): Promise<IUserHousehold> => {
  const { data, error } = await client
    .from('households')
    .select('id, name, members:household_members(user_id)')
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (!data) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Foyer introuvable',
    })
  }

  return {
    id: data.id,
    name: data.name,
    memberIds: data.members.map((member) => member.user_id),
  }
}
