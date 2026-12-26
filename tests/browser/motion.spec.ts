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
  await expect(page.locator('.seam')).toHaveCSS('opacity', '0')
  expect(await page.evaluate(() => scrollY)).toBe(0)
})
