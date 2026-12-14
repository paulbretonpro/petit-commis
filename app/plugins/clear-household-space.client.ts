/**
 * The Perso / Foyer switch is gone: drop the cookie that stored the space
 * picked with it. Safe to remove once every browser has run it.
 */
export default defineNuxtPlugin(() => {
  const cookie = useCookie('pc-household-space')
  if (cookie.value) cookie.value = null
})
