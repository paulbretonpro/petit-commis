<script setup lang="ts">
const props = withDefaults(defineProps<{ label?: string }>(), {
  label: 'Continuer avec Google',
})

const toast = useToast()
const { auth } = useSupabaseClient()
const { public: publicConfig } = useRuntimeConfig()

const loading = ref(false)

// Supabase answers with a raw JSON error page when the provider is off:
// check its public settings first to stay on the page with a clear message
const isGoogleEnabled = async () => {
  try {
    const { url, key } = publicConfig.supabase
    const settings = await $fetch<{ external?: { google?: boolean } }>(
      `${url}/auth/v1/settings`,
      { headers: { apikey: key } }
    )
    return settings.external?.google === true
  } catch {
    // Unknown: let Supabase decide
    return true
  }
}

const onClick = async () => {
  loading.value = true

  if (!(await isGoogleEnabled())) {
    loading.value = false
    toast.add({
      title: 'Indisponible',
      description: "La connexion avec Google n'est pas encore activée.",
      color: 'warning',
    })
    return
  }

  const { error } = await auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/confirm` },
  })

  // On success the browser leaves for Google: keep the button busy
  if (error) {
    loading.value = false
    toast.add({
      title: 'Échec',
      description: 'Impossible de se connecter avec Google, réessayez.',
      color: 'error',
    })
  }
}
</script>

<template>
  <UButton
    :label="props.label"
    :loading
    color="neutral"
    variant="outline"
    size="xl"
    block
    @click="onClick"
  >
    <template #leading>
      <svg
        v-if="!loading"
        viewBox="0 0 48 48"
        class="size-5 shrink-0"
        aria-hidden="true"
      >
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
        />
        <path
          fill="#FF3D00"
          d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
        />
      </svg>
    </template>
  </UButton>
</template>
