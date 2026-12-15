<script setup lang="ts">
const props = defineProps<{
  title?: string | undefined
  /** Let a long title wrap instead of cutting it with an ellipsis */
  wrapTitle?: boolean
  /**
   * A page of the bottom navigation bar: no back button on a phone, the
   * bar already leads to the other pages
   */
  root?: boolean
}>()

const handleGoBack = useGoBack()
const { isMobile } = useDevice()
const withBack = computed(() => !(props.root && isMobile.value))
</script>

<template>
  <div class="flex gap-2" :class="wrapTitle ? 'items-start' : 'items-center'">
    <UButton
      v-if="withBack"
      icon="material-symbols:arrow-left-alt-rounded"
      variant="ghost"
      size="xl"
      aria-label="Retour"
      @click="handleGoBack"
    />
    <div
      v-if="title"
      class="font-display text-2xl font-semibold"
      :class="
        wrapTitle ? 'leading-tight pt-1.5 break-words min-w-0' : 'truncate'
      "
      @click="withBack && handleGoBack()"
    >
      {{ title }}
    </div>

    <div v-if="$slots.default" class="ml-auto">
      <slot />
    </div>
  </div>
</template>
