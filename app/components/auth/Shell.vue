<script setup lang="ts">
import background from '~/assets/images/background-login-2.png'

defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="min-h-dvh lg:grid lg:grid-cols-2">
    <!-- Photo: desktop only, the form stays alone on a phone -->
    <div
      class="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-dvh"
    >
      <img
        :src="background"
        alt=""
        class="absolute inset-0 size-full object-cover"
      />
      <div
        class="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-black/10"
      />
      <p
        class="absolute inset-x-12 bottom-12 max-w-md font-display text-4xl leading-tight font-semibold text-white"
      >
        Vos recettes, votre planning et vos courses, au même endroit.
      </p>
    </div>

    <div
      class="flex min-h-dvh flex-col px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:justify-center lg:px-12"
    >
      <div class="mx-auto w-full max-w-sm space-y-8">
        <div class="space-y-6 text-center">
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-2 text-highlighted"
          >
            <UIcon
              name="material-symbols:chef-hat-outline-rounded"
              class="size-8 text-primary"
            />
            <span class="font-display text-2xl font-semibold">
              Petit commis
            </span>
          </NuxtLink>

          <div class="space-y-1">
            <h1 class="text-2xl font-semibold text-highlighted">
              {{ title }}
            </h1>
            <p v-if="description" class="text-muted">{{ description }}</p>
          </div>
        </div>

        <slot />
      </div>
    </div>
  </div>
</template>
