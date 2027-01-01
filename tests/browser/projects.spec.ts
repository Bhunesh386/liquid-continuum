import { expect, test } from '@playwright/test'
import { projects } from '../../src/ui/studies/catalog'

test.use({ viewport: { width: 1366, height: 768 } })

test.describe('Initial HTML without scripting', () => {
  test.use({ javaScriptEnabled: false })
  test('portfolio remains readable, contactable and linked to four case studies', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.locator('#hero h1')).toHaveAccessibleName('BHUNESH SHARMA')
    await expect(page.locator('#settings')).toBeHidden()
    await expect(page.locator('#about .identity')).toContainText('Creative Developer')
    await expect(page.locator('#skills small:visible')).toHaveCount(7)
    await expect(page.locator('#email')).toHaveAttribute('href', 'mailto:bhuvanesh8887@gmail.com')
    await expect(page.locator('#contact a[href^="https://"]:visible')).toHaveCount(4)
    for (const study of projects) {
      const section = page.locator('#' + study.anchor)
      await expect(section.locator('.summary')).toContainText(study.story[0][1])
      await expect(section.locator('.case-link')).toHaveAttribute('href', study.route)
      await expect(section.locator('.case-link')).toBeVisible()
    }
    const missing = await page.goto('/projects/no-such-work')
    expect(missing?.status()).toBe(404)
  })
  for (const study of projects)
    test(study.name + ' is a static document with usable history', async ({ page, request }) => {
      const { route, name, assets } = study
      const alias = await request.get(route + '/?from=work', { maxRedirects: 0 })
      expect(alias.status()).toBe(308)
      expect(alias.headers().location).toBe(route + '?from=work')
      const response = await page.goto(route)
      expect(response?.status()).toBe(200)
      expect(await response!.text()).toContain(study.deck)
      await expect(page).toHaveTitle(name + ' — Bhunesh Sharma')
      await expect(page.locator('h1')).toHaveText(name)
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        study.description,
      )
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        'content',
        await page.title(),
      )
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      )
      await expect(page.locator('canvas,script:not([type="application/ld+json"])')).toHaveCount(0)
      await expect(page.locator('#engineering')).toContainText(study.chapters[0][1])
      await expect(page.locator('#gallery img')).toHaveCount(
        assets.filter((a) => a.tabs.includes('Gallery')).length,
      )
      await expect(page.locator('.lead img')).toHaveAttribute('alt', assets[0].alt)
      expect((await page.reload())?.status()).toBe(200)
      await page.keyboard.press('Tab')
      await expect(page.locator('.skip')).toBeFocused()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(page.locator('header a').last()).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL('/#' + study.anchor)
      await page.goBack()
      await expect(page).toHaveURL(route)
      await page.goForward()
      await expect(page).toHaveURL('/#' + study.anchor)
    })
})
test('unavailable WebGL leaves document navigation usable', async ({ page }) => {
  await page.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (type: string, ...args: unknown[]) {
        return type === 'webgl2' ? null : Reflect.apply(native, this, [type, ...args])
      },
    })
  })
  await page.goto('/#earth')
  await expect(page.locator('#retry')).not.toHaveAttribute('hidden', '')
  await expect(page.locator('html')).not.toHaveClass(/film/)
  await page.locator('#earth .case-link').click()
  await expect(page).toHaveURL('/projects/earth-os')
})

test('project pages serve labelled figures and keyboard targets without loading cinematic resources', async ({
  page,
}) => {
  const scripts: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script') scripts.push(r.url())
  })
  for (const study of projects) {
    await page.goto(study.route)
    await page.getByRole('link', { name: 'Gallery', exact: true }).click()
    await expect(page.locator('figure img:not([alt]),figure img[alt=""]')).toHaveCount(0)
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
    const issues = await page.evaluate(async () => {
      const { violations } = await (window as any).axe.run(document)
      return violations
        .filter((v: any) => ['serious', 'critical'].includes(v.impact))
        .map((v: any) => v.id)
    })
    expect.soft(issues).toEqual([])
  }
  expect(scripts).toEqual([])
})
