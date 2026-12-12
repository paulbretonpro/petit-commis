import type { IIngredient } from '~~/server/api/ingredients/type'

export default function () {
  const { data, refresh } = useFetch<IIngredient[]>('/api/ingredients', {
    key: 'ingredients',
    default: () => [],
    server: false,
    // Reuse ingredients already fetched in this session instead of calling
    // the API again on every mount. A manual `refresh()` or
    // `refreshNuxtData('ingredients')` still bypasses the cache.
    // Returning `undefined` (nothing fetched yet, or the last call failed)
    // triggers a fetch.
    getCachedData(key, nuxtApp, ctx) {
      if (ctx.cause === 'refresh:manual' || ctx.cause === 'refresh:hook') {
        return undefined
      }
      return nuxtApp.payload.data[key] as IIngredient[] | undefined
    },
  })

  return {
    ingredients: data,
    refresh,
  }
}
