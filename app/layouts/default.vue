<script setup lang="ts">
const { isMobile } = useDevice()
const { visible: bottomNav } = useBottomNav()
</script>

<template>
  <div>
    <AppHeader />
    <UMain>
      <UContainer
        v-if="isMobile"
        class="pt-4"
        :class="bottomNav ? 'pb-28' : 'pb-16'"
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
