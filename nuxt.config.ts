import { version } from './package.json'
import { PWA_SPLASH_COLOR, PWA_THEME_COLOR } from './shared/utils/pwa'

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
    '@vite-pwa/nuxt',
  ],
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      // viewport-fit=cover lets env(safe-area-inset-*) report the notch and
      // the home indicator, once the app runs from the home screen
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      meta: [
        // Light and dark values: the pwa-theme-color plugin follows the
        // theme picked in the app when it differs from the system one
        {
          name: 'theme-color',
          content: PWA_THEME_COLOR.light,
          media: '(prefers-color-scheme: light)',
        },
        {
          name: 'theme-color',
          content: PWA_THEME_COLOR.dark,
          media: '(prefers-color-scheme: dark)',
        },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Petit Commis' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon-180x180.png' },
      ],
    },
  },
  ui: {
    experimental: {
      // Only generate the CSS of the Nuxt UI components the app uses
      componentDetection: true,
    },
  },
  runtimeConfig: {
    // Shown on the profile page
    public: { appVersion: version },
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
  pwa: {
    // 'autoUpdate' reloads the page when a new worker takes over, which
    // could wipe a recipe being typed. The worker holds no app code (pages
    // always come from the network), so a new one simply takes over at once.
    registerType: 'prompt',
    manifest: {
      id: '/',
      name: 'Petit Commis',
      short_name: 'Petit Commis',
      description: 'Recettes, planning des repas et liste de courses du foyer',
      lang: 'fr',
      start_url: '/home',
      scope: '/',
      display: 'standalone',
      background_color: PWA_SPLASH_COLOR,
      // Left out on purpose: installed on Android, Chrome paints the system
      // navigation bar with the manifest's theme_color, a single colour for
      // both themes (a light bar under the dark theme). Without it, the bar
      // follows the phone's light or dark mode. The status bar still takes
      // the theme-color meta tags. undefined also drops the plugin's default.
      theme_color: undefined,
      icons: [
        { src: '/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        {
          src: '/maskable-icon-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
      shortcuts: [
        { name: 'Recettes', url: '/recipes' },
        { name: 'Planning', url: '/planning' },
        { name: 'Liste de courses', url: '/shopping-list' },
      ],
    },
    workbox: {
      // Server-rendered app: no single-page shell to fall back to
      navigateFallback: null,
      // Precache only what the offline page needs: the app's own files are
      // cached as they load (below), so installing stays light
      globPatterns: ['*.{png,svg,ico}', 'offline/index.html'],
      // Prerendered payloads hold no user data, but nothing reads them offline
      globIgnores: ['**/_payload.json'],
      cleanupOutdatedCaches: true,
      skipWaiting: true,
      clientsClaim: true,
      // Only same-origin page loads and build files go through the service
      // worker: /api, Supabase (auth, REST, Realtime websockets, signed image
      // URLs) and every other request reach the network untouched.
      runtimeCaching: [
        {
          // Pages are rendered by the server with the signed-in user's data:
          // never serve them from a cache, only fall back to the offline page
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkOnly',
          options: {
            precacheFallback: { fallbackURL: '/offline' },
          },
        },
        {
          // Hashed file names: a new deployment brings new URLs
          urlPattern: ({ url, sameOrigin }) =>
            sameOrigin &&
            (url.pathname.startsWith('/_nuxt/') ||
              url.pathname.startsWith('/_fonts/')) &&
            // App manifest: it changes with each deployment, under one name
            !url.pathname.startsWith('/_nuxt/builds/'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'build-assets',
            expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 },
            cacheableResponse: { statuses: [200] },
          },
        },
      ],
    },
    client: {
      installPrompt: true,
      // Picks up a new deployment while the app stays open on a phone
      periodicSyncForUpdates: 60 * 60,
    },
    devOptions: {
      enabled: false,
    },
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
