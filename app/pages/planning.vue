<script setup lang="ts">
const { isMobile } = useDevice()
</script>

<template>
  <div class="space-y-4">
    <PageHeader title="Planning" />
    <LazyPlanningMobile v-if="isMobile" />
    <LazyPlanningDesktop v-else />
  </div>
</template>
