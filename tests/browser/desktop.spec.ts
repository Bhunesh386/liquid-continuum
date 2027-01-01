import { projects } from '../../src/ui/studies/catalog'
import { test, expect } from '@playwright/test'

test('desktop optics stay on the same camera through every project and expanded view', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto('/?diagnostic=trace#earth')
  for (const [s, name] of [
    [2, 'earth'],
    [4, 'thawline'],
    [7, 'ai'],
    [9, 'verdant'],
  ] as const) {
    await page.evaluate((n) => (location.hash = n), name)
    await page.waitForFunction((s) => Reflect.get(window, 'continuum')?.s === s, s)
    await page.mouse.wheel(0, 120)
    await page.waitForFunction((s) => {
      const { s: now, p, stops } = Reflect.get(window, 'continuum')
      return (
        now === s && p > 0.1 && Math.abs(stops[s] + p * (stops[s + 1] - stops[s]) - scrollY) < 0.001
      )
    }, s)
    const position = () =>
      page.evaluate(() => {
        const { s, p } = Reflect.get(window, 'continuum')
        return {
          s,
          p,
          y: scrollY,
          pack: document.querySelector('#stage')!.getAttribute('data-pack'),
        }
      })
    const at = await position()
    const trigger = page.locator('#' + name + ' .explore')
    await trigger.click()
    const panel = page.locator('dialog.membrane')
    await expect(panel).toHaveCSS('--progress', '1')
    const link = panel.locator('.full-study')
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute(
      'href',
      projects.find((project) => project.anchor === name)!.route,
    )
    for (const tab of ['Overview', 'Engineering', 'Gallery']) {
      await page.getByRole('tab', { name: tab }).click()
      await expect(page.getByRole('tabpanel')).toHaveAccessibleName(tab)
    }
    await page.getByText('Expand', { exact: true }).click()
    await expect(panel).toHaveClass(/expanded/)
    await expect(panel.locator('.art img')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).not.toHaveClass(/expanded/)
    expect(await position()).toEqual(at)
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toBeHidden()
    await expect(trigger).toBeFocused()
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    )
    expect(await position()).toEqual(at)
  }
  expect(errors).toEqual([])
})

test('Lab surprise remains a keyboard control after the waterfall', async ({ page }) => {
  await page.goto('/?diagnostic=trace#lab')
  await page.waitForFunction(() => Reflect.get(window, 'continuum')?.s === 11)
  const button = page.locator('#surprise')
  await button.focus()
  await expect(button).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('dialog.experiment canvas[data-ready]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toBeHidden()
  await expect(button).toBeFocused()
})
