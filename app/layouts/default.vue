<script setup lang="ts">
const { isMobile } = useDevice()
</script>

<template>
  <div>
    <AppHeader />
    <UMain>
      <!-- Room at the bottom for the navigation bar -->
      <UContainer
        v-if="isMobile"
        class="pt-4 pb-[calc(7rem+env(safe-area-inset-bottom))]"
      >
        <slot />
      </UContainer>

      <UContainer v-else class="py-6 min-h-[calc(100vh-100px))] relative">
        <slot />
      </UContainer>
    </UMain>
    <AppBottomNav />
  </div>
</template>
