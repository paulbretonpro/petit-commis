<script setup lang="ts">
// Phone navigation: a floating bar at the bottom of every page, within
// thumb reach. Home is the header's logo, the profile a button at its right. Buttons that pages fix at the bottom float just above it
// (BOTTOM_NAV_STACK_CLASS).
const route = useRoute()
const { visible, isSubPage } = useBottomNav()

const items = computed(() => [
  {
    label: 'Recettes',
    to: '/recipes',
    icon: 'material-symbols:cookie-outline',
    active:
      route.path.startsWith('/recipes') && route.path !== '/recipes/create',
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
    label: 'Créer',
    to: '/recipes/create',
    icon: 'material-symbols:add-rounded',
    active: route.path === '/recipes/create',
    // The main action: its icon sits in a filled circle
    action: true,
  },
])
</script>

<template>
  <template v-if="visible">
    <!-- Fades the page out behind the bar (and the page's own buttons on
         sub-pages), so text never runs under them. Below their z-index. -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-default via-default/80 to-transparent"
      :class="
        isSubPage
          ? 'h-[calc(11rem+env(safe-area-inset-bottom))]'
          : 'h-[calc(7rem+env(safe-area-inset-bottom))]'
      "
    />

    <nav
      aria-label="Navigation principale"
      class="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
    >
      <div
        class="pointer-events-auto mx-auto flex max-w-md items-center rounded-full border border-default bg-default/90 p-1.5 shadow-lg shadow-black/10 backdrop-blur-xl dark:bg-elevated/90 dark:shadow-black/40"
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
          <span
            v-if="item.action"
            class="flex size-6 items-center justify-center rounded-full bg-primary text-inverted"
          >
            <UIcon :name="item.icon" class="size-5" />
          </span>
          <UIcon v-else :name="item.icon" class="size-6" />
          {{ item.label }}
        </NuxtLink>
      </div>
    </nav>
  </template>
</template>
