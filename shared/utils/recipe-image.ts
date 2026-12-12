/**
 * Recipe images are resized in the browser (Supabase image transformations
 * are only available on the Pro plan) and stored in two sizes.
 *
 * Each upload gets a new path, saved in `recipes.image_path`, so a replaced
 * photo never comes back from a cache. The thumbnail sits next to the
 * full-size image with a `-thumb` suffix.
 */
export const RECIPE_IMAGE_SIZES = {
  full: 1200,
  thumb: 400,
} as const

export type TRecipeImageSize = keyof typeof RECIPE_IMAGE_SIZES

// Taille max acceptée par l'API pour un fichier déjà redimensionné
export const RECIPE_IMAGE_MAX_BYTES = 5 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

export const buildRecipeImagePath = (
  userId: string,
  recipeId: string | number,
  mimeType?: string
) =>
  `${userId}/${recipeId}/${Date.now()}.${EXTENSIONS[mimeType ?? ''] ?? 'img'}`

export const getRecipeImageSizePath = (
  path: string,
  size: TRecipeImageSize = 'full'
) => (size === 'full' ? path : path.replace(/(\.[a-z0-9]+)?$/i, `-${size}$1`))

/**
 * Path of the recipe image, or undefined when it has none.
 * Recipes saved before `image_path` existed use the fixed path {userId}/{id}.
 */
export const resolveRecipeImagePath = (
  recipe: { id: number; imagePath?: string | null; hasImage?: boolean },
  userId: string
) =>
  recipe.imagePath ?? (recipe.hasImage ? `${userId}/${recipe.id}` : undefined)
