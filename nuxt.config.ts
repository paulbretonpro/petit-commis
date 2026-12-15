// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  experimental: {
    payloadExtraction: true,
  },
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  modules: [
    '@nuxt/eslint',
    '@nuxt/test-utils',
    '@nuxtjs/supabase',
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxtjs/color-mode',
    '@formkit/auto-animate/nuxt',
    '@pinia/nuxt',
    '@nuxtjs/mdc',
  ],
  css: ['~/assets/css/main.css'],
  ui: {
    experimental: {
      // Only generate the CSS of the Nuxt UI components the app uses
      componentDetection: true,
    },
  },
  routeRules: {
    '/home': { ssr: false },
    // The old showcase page is gone: the app starts at /home
    '/': { redirect: '/home' },
    '/login': { prerender: true },
    '/signup': { prerender: true },
  },
  supabase: {
    redirect: true,
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      include: undefined,
      exclude: ['/signup'],
      // A join link opened signed out comes back after the login
      saveRedirectToCookie: true,
    },
  },
  imports: {
    dirs: ['composables/**'],
  },
  vite: {
    optimizeDeps: {
      include: [
        '@nuxt/ui > prosemirror-state',
        '@nuxt/ui > prosemirror-transform',
        '@nuxt/ui > prosemirror-model',
        '@nuxt/ui > prosemirror-view',
        '@nuxt/ui > prosemirror-gapcursor',
      ],
    },
  },
})
