import { adminClient, E2E_OTHER_USER, E2E_USER } from './support/supabase'

/**
 * Creates the test users and wipes what earlier runs left behind, so every
 * run starts from the same state. Runs against the local Supabase only.
 */
export default async function globalSetup() {
  const admin = adminClient()

  const { data, error } = await admin.auth.admin.listUsers()
  if (error) throw error

  for (const user of [E2E_USER, E2E_OTHER_USER]) {
    const existing = data.users.find((u) => u.email === user.email)
    if (existing) {
      // Cascades to their households, planning and shopping lists
      await admin.from('recipes').delete().eq('owner_id', existing.id)
      const { error: deleteError } = await admin.auth.admin.deleteUser(
        existing.id
      )
      if (deleteError) throw deleteError
    }

    // The auth trigger gives each new user a personal household
    const { error: createError } = await admin.auth.admin.createUser({
      ...user,
      email_confirm: true,
    })
    if (createError) throw createError
  }
}
