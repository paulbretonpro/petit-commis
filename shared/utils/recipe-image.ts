/**
 * Recipe images are resized in the browser (Supabase image transformations
 * are only available on the Pro plan) and stored in two sizes.
 */
export const RECIPE_IMAGE_SIZES = {
  full: 1200,
  thumb: 400,
} as const

export type TRecipeImageSize = keyof typeof RECIPE_IMAGE_SIZES

// Taille max acceptée par l'API pour un fichier déjà redimensionné
export const RECIPE_IMAGE_MAX_BYTES = 5 * 1024 * 1024

export const getRecipeImagePath = (
  userId: string,
  recipeId: string | number,
  size: TRecipeImageSize = 'full'
) =>
  size === 'full' ? `${userId}/${recipeId}` : `${userId}/${recipeId}-${size}`
