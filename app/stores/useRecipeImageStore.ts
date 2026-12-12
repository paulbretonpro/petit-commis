import { defineStore } from 'pinia'

export interface IRecipeImageCacheEntry {
  url: string
  // Timestamp (ms) après lequel l'URL signée doit être régénérée
  expiresAt: number
}

export const useRecipeImageStore = defineStore('recipe-image', () => {
  return {
    ...useCustomCacheFactory<IRecipeImageCacheEntry>(),
  }
})
