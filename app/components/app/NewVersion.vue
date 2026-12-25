<script setup lang="ts">
// Never reloads by itself: it could wipe a recipe being typed
const { visible } = useNewVersion()

const reloading = ref(false)

const reload = () => {
  reloading.value = true
  window.location.reload()
}
</script>

<template>
  <!-- In the body, above the modals and drawers, which turn off pointer
       events on the page: the file that failed to load may belong to one of
       them. Always there, empty: they hide everything else from screen
       readers but the live regions already in the page -->
  <ClientOnly>
    <Teleport to="body">
      <div
        aria-live="polite"
        class="pointer-events-auto fixed inset-x-0 z-[60] mx-auto w-full max-w-md px-3 top-[calc(var(--ui-header-height)+env(safe-area-inset-top)+0.5rem)]"
      >
        <div
          v-if="visible"
          class="flex items-start gap-3 rounded-xl bg-default p-4 shadow-lg ring ring-default"
        >
          <UIcon
            name="material-symbols:refresh-rounded"
            class="size-6 shrink-0 text-primary"
          />
          <div class="flex-1 space-y-3 text-sm">
            <div class="space-y-1">
              <p class="font-medium text-highlighted">
                Nouvelle version disponible
              </p>
              <p class="text-muted">
                Terminez votre saisie en cours, puis rechargez l'application.
              </p>
            </div>
            <UButton label="Recharger" :loading="reloading" @click="reload" />
          </div>
          <UButton
            icon="material-symbols:close-rounded"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Fermer"
            @click="visible = false"
          />
        </div>
      </div>
    </Teleport>
  </ClientOnly>
</template>
