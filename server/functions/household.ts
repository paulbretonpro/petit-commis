import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~~/database.types'
import {
  HOUSEHOLD_INVITE_MESSAGES,
  type THouseholdInviteStatus,
} from '~~/shared/utils/household-invite'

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

const INVITE_ERROR_CODES: Record<
  Exclude<THouseholdInviteStatus, 'ok' | 'joined'>,
  number
> = {
  invalid: 404,
  rate_limited: 429,
  already_member: 409,
  not_alone: 409,
  full: 409,
}

/** Throws the HTTP error of a failed invitation status */
export const throwInviteError = (status: string): never => {
  const known = status in INVITE_ERROR_CODES
  const key = (known ? status : 'invalid') as keyof typeof INVITE_ERROR_CODES

  throw createError({
    statusCode: INVITE_ERROR_CODES[key],
    statusMessage: HOUSEHOLD_INVITE_MESSAGES[key],
    data: { status: key },
  })
}
