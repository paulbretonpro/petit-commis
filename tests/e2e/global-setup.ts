import {
  adminClient,
  E2E_EMAIL_PREFIX,
  E2E_OTHER_USER,
  E2E_USER,
} from './support/supabase'

/**
 * Creates the main test users and wipes every test user that earlier runs
 * left behind, so every run starts from the same state. Runs against the
 * local Supabase only.
 */
export default async function globalSetup() {
  const admin = adminClient()

  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 })
  if (error) throw error

  const leftovers = data.users.filter((u) =>
    u.email?.startsWith(E2E_EMAIL_PREFIX)
  )
  for (const user of leftovers) {
    // Cascades to their household memberships, planning and shopping lists
    await admin.from('recipes').delete().eq('owner_id', user.id)
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id)
    if (deleteError) throw deleteError
  }

  for (const user of [E2E_USER, E2E_OTHER_USER]) {
    // The auth trigger gives each new user a personal household
    const { error: createError } = await admin.auth.admin.createUser({
      ...user,
      email_confirm: true,
    })
    if (createError) throw createError
  }
}
