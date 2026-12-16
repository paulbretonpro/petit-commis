export default defineAppConfig({
  ui: {
    colors: {
      primary: 'terracotta',
      secondary: 'sage',
      neutral: 'stone',
    },
    button: {
      slots: {
        base: 'cursor-pointer',
      },
    },
    selectMenu: {
      slots: {
        base: 'cursor-pointer',
      },
    },
    header: {
      slots: {
        // Installed app: clears the status bar and, in landscape, the notch
        root: 'h-[calc(var(--ui-header-height)+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]',
        title: 'font-display text-2xl font-semibold text-primary',
      },
    },
    card: {
      slots: {
        root: 'rounded-xl',
      },
    },
    pageCard: {
      slots: {
        root: 'rounded-xl',
      },
    },
    authForm: {
      slots: {
        title: 'font-display text-2xl',
        leadingIcon: 'text-primary',
      },
    },
  },
})
