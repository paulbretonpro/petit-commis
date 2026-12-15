/**
 * Client-only pages (/home, /confirm) get no session from the server, and
 * @nuxtjs/supabase only fills it from an async auth event: its redirect
 * middleware then sees no session on a reload and sends the user to /login.
 * Read the session stored in the cookies before the first navigation.
 */
export default defineNuxtPlugin({
  name: 'supabase-session',
  dependsOn: ['supabase'],
  async setup() {
    const session = useSupabaseSession()
    if (session.value) return

    const { data } = await useSupabaseClient().auth.getSession()
    if (data.session) {
      session.value = data.session
      useSupabaseUser().value = data.session.user
    }
  },
})
