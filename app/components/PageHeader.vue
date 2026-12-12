<script setup lang="ts">
defineProps<{
  title?: string | undefined
}>()

const router = useRouter()
const handleGoBack = () => router.back()
</script>

<template>
  <div class="flex gap-2 items-center">
    <UButton
      icon="material-symbols:arrow-left-alt-rounded"
      variant="ghost"
      size="xl"
      @click="handleGoBack"
    />
    <div
      v-if="title"
      class="font-display text-2xl font-semibold truncate"
      @click="handleGoBack"
    >
      {{ title }}
    </div>

    <div class="ml-auto">
      <slot />
    </div>
  </div>
</template>
