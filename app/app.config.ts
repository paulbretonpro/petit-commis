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
