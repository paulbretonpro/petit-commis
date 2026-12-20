import z from 'zod'
import { getUser } from '~~/server/functions/check-params'
import {
  parseHelloFreshUrl,
  parseRecipeFromHtml,
  type IImportedRecipe,
} from '~~/shared/utils/recipe-import'

const BodySchema = z.object({ url: z.string().min(1) })

// Les pages de recettes refusent parfois les clients sans User-Agent
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Accept-Language': 'fr-FR,fr;q=0.9',
}

const TIMEOUT_MS = 10_000
const IMAGE_MAX_BYTES = 8 * 1024 * 1024
const IMAGE_HOST = /(^|\.)hellofresh\.com$/i
const MAX_REDIRECTS = 3

/**
 * Fetches a page, following redirects by hand so that each hop is checked:
 * the server must never be led to another site (or to an internal address).
 */
const fetchHelloFreshPage = async (start: URL) => {
  let url = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(url, {
      headers: HEADERS,
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location) {
      const next = parseHelloFreshUrl(new URL(location, url).toString())
      if (!next) throw new Error('redirect outside HelloFresh')
      url = next
      continue
    }

    if (!response.ok) throw new Error(`HelloFresh answered ${response.status}`)
    return response.text()
  }
  throw new Error('too many redirects')
}

/**
 * Downloads the recipe photo so the browser can resize and upload it like a
 * photo picked by hand (HelloFresh images can't be read from the browser).
 */
const fetchImage = async (imageUrl: string | null) => {
  if (!imageUrl) return null

  try {
    const url = new URL(imageUrl)
    if (url.protocol !== 'https:' || !IMAGE_HOST.test(url.hostname)) {
      return null
    }

    const response = await fetch(url, {
      headers: HEADERS,
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const type = response.headers.get('content-type') ?? ''
    if (!response.ok || !type.startsWith('image/')) return null

    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.byteLength > IMAGE_MAX_BYTES) return null

    return `data:${type.split(';')[0]};base64,${buffer.toString('base64')}`
  } catch {
    return null
  }
}

/**
 * Reads a HelloFresh recipe page and returns what the recipe form needs.
 * Nothing is saved: the user checks the form, then creates the recipe.
 */
export default defineEventHandler(
  async (event): Promise<IImportedRecipe & { imageData: string | null }> => {
    await getUser(event)

    const { url: rawUrl } = await readValidatedBody(event, BodySchema.parse)

    const url = parseHelloFreshUrl(rawUrl)
    if (!url) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Seuls les liens HelloFresh sont acceptés',
      })
    }

    let html: string
    try {
      html = await fetchHelloFreshPage(url)
    } catch {
      throw createError({
        statusCode: 502,
        statusMessage: 'Impossible de lire la page HelloFresh',
      })
    }

    const recipe = parseRecipeFromHtml(html, url.toString())
    if (!recipe) {
      throw createError({
        statusCode: 422,
        statusMessage: 'Aucune recette trouvée sur cette page',
      })
    }

    return { ...recipe, imageData: await fetchImage(recipe.imageUrl) }
  }
)
