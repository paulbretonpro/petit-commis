<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: string
    error?: boolean
  }>(),
  {
    description: undefined,
    icon: 'material-symbols:inbox-outline-rounded',
    error: false,
  }
)
</script>

<template>
  <div
    class="flex flex-col items-center justify-center gap-3 p-8 text-center"
    :role="error ? 'alert' : undefined"
  >
    <div
      class="flex items-center justify-center size-14 rounded-full"
      :class="
        error
          ? 'bg-error/10 text-error'
          : 'bg-primary-50 text-primary dark:bg-primary-950'
      "
    >
      <UIcon :name="icon" class="size-7" />
    </div>

    <div class="space-y-1">
      <div class="font-display text-lg font-semibold">{{ title }}</div>
      <p v-if="description" class="text-sm text-muted max-w-xs mx-auto">
        {{ description }}
      </p>
    </div>

    <div v-if="$slots.default" class="flex flex-wrap justify-center gap-2 mt-1">
      <slot />
    </div>
  </div>
</template>
