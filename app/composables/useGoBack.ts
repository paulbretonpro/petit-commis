/** Pages that never make sense to go back to once left */
const AUTH_PAGES = ['/login', '/signup', '/confirm']

/**
 * Back button behaviour shared by the whole app: go back in history when the
 * previous page belongs to the app, otherwise (link opened directly, fresh
 * tab, previous page was the login) go to the home page.
 */
export const useGoBack = (fallback = '/home') => {
  const router = useRouter()

  return () => {
    // vue-router stores the previous in-app path in history.state.back:
    // null on the first page of the tab, even if the browser has history
    const back = import.meta.client ? window.history.state?.back : null
    const isAuthPage =
      typeof back === 'string' &&
      AUTH_PAGES.some((page) => back === page || back.startsWith(`${page}?`))

    if (typeof back === 'string' && !isAuthPage) {
      router.back()
    } else {
      navigateTo(fallback, { replace: true })
    }
  }
}
