/** Outcome of a household invitation code, as the database returns it */
export const HOUSEHOLD_INVITE_STATUSES = [
  'ok',
  'joined',
  'invalid',
  'rate_limited',
  'already_member',
  'not_alone',
  'full',
] as const

export type THouseholdInviteStatus = (typeof HOUSEHOLD_INVITE_STATUSES)[number]

/** Most people in one household */
export const HOUSEHOLD_MAX_MEMBERS = 6

export const HOUSEHOLD_INVITE_MESSAGES: Record<
  Exclude<THouseholdInviteStatus, 'ok' | 'joined'>,
  string
> = {
  invalid: 'Code invalide ou expiré',
  rate_limited: 'Trop de codes essayés : réessaie dans une heure',
  already_member: 'Tu fais déjà partie de ce foyer',
  not_alone: "Quitte ton foyer actuel avant d'en rejoindre un autre",
  full: `Ce foyer est complet (${HOUSEHOLD_MAX_MEMBERS} personnes au maximum)`,
}

/** "K7MQ2P" → "K7M-Q2P", easier to read and type */
export const formatHouseholdInviteCode = (code: string) =>
  code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : code
