/**
 * Mobile bottom navigation (prototype). `mode` picks how the bar lives with
 * the buttons that pages already fix at the bottom of the screen:
 * - stack: the bar is always there, page buttons float above it
 * - hide: the bar shows on the main pages only, sub-pages keep their own bar
 * - fab: like hide, plus the page's main action as a round button beside it
 */
export type TBottomNavMode = 'stack' | 'hide' | 'fab'

// Sub-pages: they have a back button and their own actions at the bottom
const SUB_PAGES = [
  /^\/recipes\/create$/,
  /^\/recipes\/\d+(\/edit)?$/,
  /^\/shopping-list\/\d+$/,
]

export default function () {
  const route = useRoute()
  const { isMobile } = useDevice()
  const mode = useCookie<TBottomNavMode>('nav-proto', {
    default: () => 'hide',
  })

  const isSubPage = computed(() => SUB_PAGES.some((re) => re.test(route.path)))

  const visible = computed(() => {
    if (!isMobile.value) return false
    if (mode.value === 'stack') return true
    if (mode.value === 'fab') return !isSubPage.value || /^\/shopping-list\/\d+$/.test(route.path)
    return !isSubPage.value
  })

  /** Page buttons fixed at the bottom float above the bar when it shows */
  const stacked = computed(() => visible.value)

  return { mode, visible, stacked, isSubPage }
}
