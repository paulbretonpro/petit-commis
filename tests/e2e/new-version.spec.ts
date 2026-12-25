import { expect, test, type Page } from '@playwright/test'
import packageJson from '../../package.json' with { type: 'json' }

const message = (page: Page) => page.getByText('Nouvelle version disponible')

/** What an app left open sees once another build is online */
const deployNewVersion = (page: Page) =>
  page.route('**/_nuxt/builds/latest.json*', (route) =>
    route.fulfill({ json: { id: 'another-build', timestamp: 0 } })
  )

/** Coming back to the app: the page becomes visible again */
const comeBack = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

test('proposer la nouvelle version au retour dans l’app', async ({ page }) => {
  await page.clock.install()
  await page.goto('/profile')
  await expect(page.getByText(`Version ${packageJson.version}`)).toBeVisible()
  await page.waitForLoadState('networkidle')

  // Same version online: nothing to say
  await page.clock.fastForward('02:00')
  const checked = page.waitForResponse('**/_nuxt/builds/latest.json*')
  await comeBack(page)
  await checked
  await expect(message(page)).toBeHidden()

  await deployNewVersion(page)
  await page.clock.fastForward('02:00')
  await comeBack(page)
  await expect(message(page)).toBeVisible()

  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Recharger' }).click()
  await reloaded
  await expect(page.getByText(`Version ${packageJson.version}`)).toBeVisible()
  await expect(message(page)).toBeHidden()
})

test('proposer la nouvelle version quand un fichier manque', async ({
  page,
  context,
}) => {
  await page.goto('/profile')
  await page.waitForLoadState('networkidle')
  await deployNewVersion(page)
  // On the context: the service worker is the one fetching build files
  await context.route('**/_nuxt/*.js', (route) =>
    route.fulfill({ status: 404 })
  )

  // The QR code scanner is only loaded when this opens
  await page.getByRole('button', { name: 'Rejoindre un foyer' }).click()
  await expect(message(page)).toBeVisible()

  // It stays usable above the open modal
  const reloaded = page.waitForEvent('load')
  await context.unroute('**/_nuxt/*.js')
  await page.getByRole('button', { name: 'Recharger' }).click()
  await reloaded
})
