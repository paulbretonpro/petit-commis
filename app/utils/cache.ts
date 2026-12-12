import type { Ref } from 'vue'

export function useCustomCacheFactory<T>() {
  const cache: Ref<Map<string, T>> = ref(new Map())

  const resetCacheKey = (key: string) => {
    cache.value.delete(key)
  }

  const setCacheKey = (key: string, value: T) => {
    cache.value.set(key, value)
  }

  const clearCache = () => cache.value.clear()

  return {
    cache,
    clearCache,
    resetCacheKey,
    setCacheKey,
  }
}
