<script setup lang="ts">
import background from '~/assets/images/background-login-2.png'

defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="min-h-dvh lg:grid lg:grid-cols-2">
    <!-- Photo: a banner on mobile, the left half of the screen on desktop -->
    <div
      class="relative h-40 overflow-hidden sm:h-56 lg:sticky lg:top-0 lg:h-dvh"
    >
      <img
        :src="background"
        alt=""
        class="absolute inset-0 size-full object-cover"
      />
      <div
        class="absolute inset-0 bg-linear-to-t from-black/75 via-black/35 to-black/10"
      />
      <div
        class="absolute inset-0 bg-primary-900/20 mix-blend-multiply"
        aria-hidden="true"
      />

      <div
        class="relative flex h-full flex-col justify-between p-5 text-white sm:p-8 lg:p-12"
      >
        <NuxtLink to="/" class="flex items-center gap-2 self-start">
          <UIcon
            name="material-symbols:chef-hat-outline-rounded"
            class="size-7 text-primary-300"
          />
          <span class="font-display text-2xl font-semibold">Petit commis</span>
        </NuxtLink>

        <div class="hidden max-w-md space-y-4 lg:block">
          <p class="font-display text-4xl leading-tight font-semibold">
            Vos recettes, votre planning et vos courses, au même endroit.
          </p>
          <ul class="space-y-2 text-white/85">
            <li class="flex items-center gap-2">
              <UIcon
                name="material-symbols:menu-book-outline-rounded"
                class="size-5 text-primary-300"
              />
              Rangez toutes vos recettes
            </li>
            <li class="flex items-center gap-2">
              <UIcon
                name="material-symbols:calendar-month-outline-rounded"
                class="size-5 text-primary-300"
              />
              Planifiez les repas de la semaine
            </li>
            <li class="flex items-center gap-2">
              <UIcon
                name="material-symbols:shopping-cart-outline-rounded"
                class="size-5 text-primary-300"
              />
              Générez la liste de courses en un clic
            </li>
          </ul>
        </div>

        <p class="text-sm text-white/85 lg:hidden">
          Vos recettes, votre planning et vos courses, au même endroit.
        </p>
      </div>
    </div>

    <!-- Form: rises over the banner on mobile -->
    <div
      class="relative -mt-5 flex justify-center rounded-t-3xl bg-default px-5 pt-7 pb-8 sm:px-8 lg:mt-0 lg:items-center lg:rounded-none lg:p-12"
    >
      <div class="w-full max-w-sm space-y-6 lg:space-y-8">
        <div class="space-y-1 lg:space-y-2">
          <h1 class="text-2xl lg:text-3xl font-semibold text-highlighted">
            {{ title }}
          </h1>
          <p v-if="description" class="text-muted">{{ description }}</p>
        </div>

        <slot />
      </div>
    </div>
  </div>
</template>
