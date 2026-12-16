/**
 * The theme-color tags follow the system theme. When the user picks the
 * other theme in the app, give both tags its colour, so the status bar of
 * the installed app (and Android's browser bar) matches the page.
 */
export default defineNuxtPlugin(() => {
  const colorMode = useColorMode()

  watch(
    () => colorMode.value,
    (mode) => {
      const color =
        mode === 'dark' ? PWA_THEME_COLOR.dark : PWA_THEME_COLOR.light
      document
        .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
        .forEach((meta) => meta.setAttribute('content', color))
    },
    { immediate: true }
  )
})
