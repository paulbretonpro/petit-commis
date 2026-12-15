<script setup lang="ts">
const route = useRoute()
const { visible, mode, isSubPage } = useBottomNav()

// Page buttons stacked above the bar need a taller fade behind them
const tallFade = computed(() => mode.value === 'stack' && isSubPage.value)

const items = computed(() => [
  {
    label: 'Accueil',
    to: '/home',
    icon: 'material-symbols:home-outline-rounded',
    active: route.path === '/home',
  },
  {
    label: 'Recettes',
    to: '/recipes',
    icon: 'material-symbols:cookie-outline',
    active: route.path.startsWith('/recipes'),
  },
  {
    label: 'Planning',
    to: '/planning',
    icon: 'material-symbols:calendar-month-rounded',
    active: route.path.startsWith('/planning'),
  },
  {
    label: 'Courses',
    to: '/shopping-list',
    icon: 'material-symbols:shopping-cart-outline-rounded',
    active: route.path.startsWith('/shopping-list'),
  },
  {
    label: 'Profil',
    to: '/profile',
    icon: 'material-symbols:settings-outline',
    active: route.path.startsWith('/profile'),
  },
])
</script>

<template>
  <nav
    v-if="visible"
    aria-label="Navigation principale"
    class="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
  >
    <div
      aria-hidden="true"
      class="absolute inset-x-0 bottom-0 -z-10 bg-gradient-to-t from-default via-default/80 to-transparent"
      :class="tallFade ? 'h-44' : 'h-28'"
    />
    <div class="pointer-events-auto mx-auto flex max-w-md items-center gap-2">
      <div
        class="flex flex-1 items-center rounded-full border border-default bg-default/90 p-1.5 shadow-lg shadow-black/10 backdrop-blur-xl dark:bg-elevated/90 dark:shadow-black/40"
      >
        <NuxtLink
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          :aria-current="item.active ? 'page' : undefined"
          class="flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium transition-colors"
          :class="
            item.active
              ? 'bg-primary/10 text-primary dark:bg-primary/15'
              : 'text-muted'
          "
        >
          <UIcon :name="item.icon" class="size-6" />
          {{ item.label }}
        </NuxtLink>
      </div>

      <div id="bottom-nav-accessory" class="empty:hidden" />
    </div>
  </nav>
</template>
