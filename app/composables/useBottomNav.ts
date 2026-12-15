// Sub-pages: they keep their own action buttons at the bottom of the screen
const SUB_PAGES = [
  /^\/recipes\/create$/,
  /^\/recipes\/\d+(\/edit)?$/,
  /^\/shopping-list\/\d+$/,
]

/**
 * Mobile bottom navigation bar. It shows on every page on a phone: buttons
 * that pages fix at the bottom of the screen float just above it, with
 * BOTTOM_NAV_STACK_CLASS.
 */
export default function () {
  const route = useRoute()
  const { isMobile } = useDevice()

  const isSubPage = computed(() =>
    SUB_PAGES.some((pattern) => pattern.test(route.path))
  )

  return { visible: isMobile, isSubPage }
}

/** Position of a page's bottom buttons when they float above the bar */
export const BOTTOM_NAV_STACK_CLASS =
  'fixed inset-x-0 z-40 mx-auto max-w-md px-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] [&_button]:shadow-lg'
