/** Coming back to the app checks for a new version, at most this often */
const CHECK_INTERVAL = 60 * 1000

/**
 * Tells an app left open that a new version was deployed: its old build files
 * may be gone, and a button that needs one would do nothing.
 *
 * Nuxt already checks every hour. Also check when the user comes back to the
 * app (the usual case on a phone) and when a build file fails to load.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { available, visible } = useNewVersion()
  const { buildId } = useRuntimeConfig().app
  let lastCheck = Date.now()

  const check = async () => {
    lastCheck = Date.now()
    try {
      const latest = await $fetch<{ id: string }>(
        `/_nuxt/builds/latest.json?${lastCheck}`,
        // Vercel's Skew Protection pins an open page to its own deployment
        // with a cookie: without it, the latest one answers
        { credentials: 'omit' }
      )
      // Through Nuxt's own hook: the next page change then loads the new
      // version by itself
      if (latest.id !== buildId && !available.value) {
        await nuxtApp.callHook('app:manifest:update')
      }
    } catch {
      // Offline or unreachable: the next check will tell
    }
  }

  nuxtApp.hook('app:manifest:update', () => {
    if (available.value) return
    available.value = true
    visible.value = true
  })

  // Something the user touched did not load: show the message again, even
  // if it was closed. A network failure alone does not mean a new version.
  nuxtApp.hook('app:chunkError', async () => {
    if (!available.value) await check()
    if (available.value) visible.value = true
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || available.value) return
    if (Date.now() - lastCheck >= CHECK_INTERVAL) check()
  })
})
