/**
 * Reads a recipe from a recipe page, using the schema.org `Recipe` that sites
 * such as HelloFresh publish in a `<script type="application/ld+json">` tag.
 *
 * Only HelloFresh links are accepted for now: the server fetches the page, so
 * it must not be pointed at any address.
 */

export interface IImportedRecipe {
  name: string
  description: string | null
  nbPersons: number | null
  /** Total time in minutes, when the page gives it */
  totalTime: number | null
  ingredients: string[]
  steps: string[]
  imageUrl: string | null
  sourceUrl: string
}

const HELLOFRESH_HOST = /(^|\.)hellofresh\.[a-z]{2,3}(\.[a-z]{2})?$/i

/** Returns the URL when it is an https HelloFresh link, null otherwise */
export const parseHelloFreshUrl = (value: string): URL | null => {
  let url: URL
  try {
    url = new URL(value.trim())
  } catch {
    return null
  }

  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    return null
  }

  return HELLOFRESH_HOST.test(url.hostname) ? url : null
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

const decodeEntities = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const value =
        code[1]?.toLowerCase() === 'x'
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10)
      return Number.isNaN(value) ? match : String.fromCodePoint(value)
    }
    return ENTITIES[code.toLowerCase()] ?? match
  })

/** Plain text on one line: no tags, entities decoded, spaces collapsed */
const cleanText = (value: unknown): string => {
  if (typeof value !== 'string') return ''
  return decodeEntities(
    value.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim()
}

const isRecipe = (node: unknown): node is Record<string, unknown> => {
  if (!node || typeof node !== 'object') return false
  const type = (node as Record<string, unknown>)['@type']
  return Array.isArray(type) ? type.includes('Recipe') : type === 'Recipe'
}

/** Every object of a JSON-LD document, `@graph` and arrays flattened */
const flattenJsonLd = (data: unknown): unknown[] => {
  if (Array.isArray(data)) return data.flatMap(flattenJsonLd)
  if (data && typeof data === 'object') {
    const graph = (data as Record<string, unknown>)['@graph']
    return [data, ...(graph ? flattenJsonLd(graph) : [])]
  }
  return []
}

const findRecipe = (html: string) => {
  const scripts = html.matchAll(
    /<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi
  )

  for (const [, json] of scripts) {
    try {
      const recipe = flattenJsonLd(JSON.parse(json!)).find(isRecipe)
      if (recipe) return recipe
    } catch {
      // Un bloc JSON-LD invalide ne doit pas empêcher de lire les suivants
    }
  }

  return null
}

/** "PT45M", "PT1H10M" → minutes */
const parseDuration = (value: unknown): number | null => {
  if (typeof value !== 'string') return null
  const match = value.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i)
  if (!match) return null
  const [, days, hours, minutes] = match.map((part) => Number(part ?? 0))
  const total = days! * 24 * 60 + hours! * 60 + minutes!
  return total > 0 ? total : null
}

/** recipeYield can be 2, "2", "2 personnes" or ["2", "2 portions"] */
const parseYield = (value: unknown): number | null => {
  const first = Array.isArray(value) ? value[0] : value
  const number = parseInt(String(first ?? ''), 10)
  return number >= 1 && number <= 100 ? number : null
}

const parseImage = (value: unknown): string | null => {
  const first = Array.isArray(value) ? value[0] : value
  if (typeof first === 'string') return first
  if (first && typeof first === 'object') {
    const url = (first as Record<string, unknown>).url
    return typeof url === 'string' ? url : null
  }
  return null
}

/** recipeInstructions: strings, HowToStep or HowToSection objects */
const parseSteps = (value: unknown): string[] => {
  if (typeof value === 'string') return [cleanText(value)].filter(Boolean)
  if (Array.isArray(value)) return value.flatMap(parseSteps)
  if (value && typeof value === 'object') {
    const node = value as Record<string, unknown>
    if (node.itemListElement) return parseSteps(node.itemListElement)
    return [cleanText(node.text ?? node.name)].filter(Boolean)
  }
  return []
}

export const parseRecipeFromHtml = (
  html: string,
  sourceUrl: string
): IImportedRecipe | null => {
  const recipe = findRecipe(html)
  if (!recipe) return null

  // HelloFresh ajoute le sous-titre au nom (« Risotto … Préparé avec … ») :
  // le titre de la page (<h1>) n'a que le nom
  const fullName = cleanText(recipe.name)
  const title = cleanText(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1])
  const name = title && fullName.startsWith(title) ? title : fullName
  if (!name) return null

  const ingredients = (
    Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : []
  )
    .map(cleanText)
    .filter(Boolean)

  const steps = parseSteps(recipe.recipeInstructions)
  // Une page de liste (ex. une recette disparue redirigée vers /recipes)
  // déclare aussi un Recipe, mais sans ingrédients ni étapes
  if (!ingredients.length && !steps.length) return null

  return {
    name,
    description: cleanText(recipe.description) || null,
    nbPersons: parseYield(recipe.recipeYield),
    totalTime:
      parseDuration(recipe.totalTime) ??
      parseDuration(recipe.cookTime) ??
      parseDuration(recipe.prepTime),
    ingredients,
    steps,
    imageUrl: parseImage(recipe.image),
    sourceUrl,
  }
}

/** Markdown of the recipe editor: ingredients list, then numbered steps */
export const importedRecipeToContent = (recipe: IImportedRecipe) => {
  const ingredients = recipe.ingredients.length
    ? recipe.ingredients.map((ingredient) => `* ${ingredient}`).join('\n')
    : '*'
  const steps = recipe.steps
    .map((step, index) => `${index + 1}. ${step}`)
    .join('\n')

  return `### Ingrédients :\n\n${ingredients}\n\n### Étapes :\n\n${steps}\n`
}

/** Note of the recipe: the site's description, the time and the source link */
export const importedRecipeToDescription = (recipe: IImportedRecipe) => {
  const lines = [
    recipe.description,
    recipe.totalTime ? `Temps total : ${recipe.totalTime} min` : null,
    `Source : ${recipe.sourceUrl}`,
  ]
  return lines.filter(Boolean).join('\n\n')
}
