<script setup lang="ts">
defineProps<{
  title?: string | undefined
  /** Let a long title wrap instead of cutting it with an ellipsis */
  wrapTitle?: boolean
}>()

const router = useRouter()
const handleGoBack = () => router.back()
</script>

<template>
  <div class="flex gap-2" :class="wrapTitle ? 'items-start' : 'items-center'">
    <UButton
      icon="material-symbols:arrow-left-alt-rounded"
      variant="ghost"
      size="xl"
      @click="handleGoBack"
    />
    <div
      v-if="title"
      class="font-display text-2xl font-semibold"
      :class="
        wrapTitle ? 'leading-tight pt-1.5 break-words min-w-0' : 'truncate'
      "
      @click="handleGoBack"
    >
      {{ title }}
    </div>

    <div v-if="$slots.default" class="ml-auto">
      <slot />
    </div>
  </div>
</template>
