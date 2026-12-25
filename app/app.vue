<script setup lang="ts">
import { fr } from '@nuxt/ui/locale'
</script>

<template>
  <NuxtPwaManifest />
  <Loader />
  <UApp :locale="fr">
    <AppNewVersion />
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
