<script setup lang="ts">
definePageMeta({
  layout: 'empty',
})

const user = useSupabaseUser()
const route = useRoute()
const redirect = useSupabaseCookieRedirect()

const error = ref(false)

onMounted(() => {
  // Google sends the user back here with an error when they cancel or it
  // fails. Read on the client: the page is prerendered
  error.value =
    'error' in route.query || window.location.hash.includes('error=')

  // Leave only once the app is mounted: navigating while this prerendered
  // page hydrates leaves the next page without its payload (blank /home)
  watch(
    user,
    () => {
      if (user.value) {
        // Back to the page that asked for the login (a household join link)
        navigateTo(redirect.pluck() || '/home', {
          replace: true,
        })
      }
    },
    { immediate: true }
  )
})
</script>

<template>
  <AuthShell
    v-if="error"
    title="Connexion interrompue"
    description="La connexion n'a pas pu aboutir."
  >
    <UButton
      to="/login"
      label="Retour à la connexion"
      icon="material-symbols:arrow-back-rounded"
      color="neutral"
      variant="outline"
      size="xl"
      block
    />
  </AuthShell>

  <div v-else class="flex h-dvh items-center justify-center gap-2 text-muted">
    <UIcon
      name="material-symbols:progress-activity"
      class="size-5 animate-spin"
    />
    Connexion en cours…
  </div>
</template>
