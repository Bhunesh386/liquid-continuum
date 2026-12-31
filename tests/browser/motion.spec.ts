import { test, expect } from '@playwright/test'

test('native reversal settles and the return portal can be canceled before the seam', async ({
  page,
}) => {
  await page.goto('/?diagnostic=trace#hero')
  await page.waitForFunction(() => Reflect.get(window, 'continuum')?.stops)
  const y = await page.evaluate(async () => {
    const a = Reflect.get(window, 'continuum').stops
    for (const p of [0.08, 0.48, 0.15, 0.76, 0.3, 0.37]) {
      scrollTo(0, Math.round(a[1] + (a[2] - a[1]) * p))
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    return scrollY
  })
  await page.waitForFunction((y) => {
    const { s, p, stops } = Reflect.get(window, 'continuum')
    return s === 1 && Math.abs(stops[1] + (stops[2] - stops[1]) * p - y) < 0.1
  }, y)
  await page.evaluate(() => (location.hash = 'contact'))
  await page.waitForFunction(() => Reflect.get(window, 'continuum').s === 17)
  const back = page.getByText(/Back to top/i)
  await back.evaluate((button) => {
    if (button instanceof HTMLElement) button.click()
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: -1 }))
  })
  await page.waitForTimeout(980)
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'contact')
  await back.click()
  await expect(page.locator('#hero')).toBeFocused()
  await expect(page.locator('html[data-return]')).toHaveCount(0)
  await expect(page.locator('main')).toHaveCSS('opacity', '1')
  await expect(page.locator('#stage')).toHaveCSS('transform', 'none')
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('a cold descent keeps live lettering paired with the rendered scene', async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/gorge.glb', async (route) => {
    await gate
    await route.continue()
  })
  await page.goto('/?diagnostic=still#hero')
  await page.waitForFunction(() => Reflect.get(window, 'continuum')?.stops)
  const request = page.waitForRequest('**/gorge.glb')
  await page.evaluate(() => scrollTo(0, Reflect.get(window, 'continuum').stops[4] + 5))
  await request
  try {
    await expect(page.locator('#stage')).toHaveAttribute('data-pack', 'studio')
    await expect(page.locator('html')).toHaveAttribute('data-scene', 'hero')
    await expect(page.locator('#thawline')).toBeHidden()
  } finally {
    release()
  }
  await expect(page.locator('#stage')).toHaveAttribute('data-pack', 'canyon')
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thawline')
  await expect(page.locator('#thawline')).toBeVisible()
})
