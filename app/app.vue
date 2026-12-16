<script setup lang="ts">
import { fr } from '@nuxt/ui/locale'
</script>

<template>
  <NuxtPwaManifest />
  <Loader />
  <UApp :locale="fr">
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
