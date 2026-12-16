<script setup lang="ts">
// Offers to add Petit Commis to the home screen. Chrome and Edge (Android,
// desktop) hand us an install prompt; Safari on iPhone has none, so explain
// the Share menu there. Hidden once the app runs installed.
const { $pwa } = useNuxtApp()

const isIos = ref(false)
const isStandalone = ref(false)

onMounted(() => {
  isIos.value =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // iPadOS reports itself as a Mac
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  isStandalone.value =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
})

const canPrompt = computed(() => !!$pwa?.showInstallPrompt)
const visible = computed(
  () =>
    !isStandalone.value &&
    !$pwa?.isPWAInstalled &&
    (canPrompt.value || isIos.value)
)
</script>

<template>
  <ClientOnly>
    <UCard v-if="visible">
      <div class="flex items-start gap-3">
        <UIcon
          name="material-symbols:install-mobile-outline-rounded"
          class="size-6 shrink-0 text-primary"
        />
        <div class="flex-1 space-y-3 text-sm">
          <p class="font-medium">Installer Petit Commis</p>
          <p class="text-muted">
            Ajoutez l'application à votre écran d'accueil pour l'ouvrir en plein
            écran, comme une vraie app.
          </p>
          <UButton
            v-if="canPrompt"
            icon="material-symbols:download-rounded"
            label="Installer l'application"
            @click="$pwa?.install()"
          />
          <p v-else class="text-muted">
            Dans Safari, touchez
            <UIcon
              name="material-symbols:ios-share"
              class="size-4 align-text-bottom"
              aria-label="Partager"
            />
            puis « Sur l'écran d'accueil ».
          </p>
        </div>
      </div>
    </UCard>
  </ClientOnly>
</template>
