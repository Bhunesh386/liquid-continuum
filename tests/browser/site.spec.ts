import { test, expect, type Page } from '@playwright/test'
import { names } from '../../src/timeline'
import { exhibits } from '../../src/labs/catalog'
const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  errors.set(page, [])
  page.on('pageerror', (error) => errors.get(page)!.push(error.message))
})
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]))
async function anchor(page: Page, name: string) {
  await page.evaluate((n) => (location.hash = n), name)
  await expect(page.locator('html')).toHaveAttribute('data-scene', name)
}
async function motionless(page: Page, hash = 'hero') {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#' + hash)
  await expect(page.locator('html')).toHaveAttribute('data-scene', hash)
}
test('navigation, native history, reload, preferences and direct return', async ({ page }) => {
  await page.goto('/?diagnostic=still#hero')
  await expect(page.locator('html')).toHaveClass(/loaded/)
  for (const [label, name] of [
    ['Work', 'earth'],
    ['Lab', 'lab'],
    ['About', 'about'],
    ['Contact', 'contact'],
  ]) {
    await page.getByRole('link', { name: label, exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-scene', name)
  }
  await page.goBack()
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'about')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'about')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('html')).not.toHaveClass(/film/)
  await anchor(page, 'contact')
  await page.getByText(/Back to top/i).click()
  await expect(page.locator('#hero')).toBeFocused()
  await expect(page.locator('#start-project')).toBeEnabled()
  await expect(page.locator('#copy-email')).toBeEnabled()
  await expect(page.locator('#profile')).toHaveAttribute('href', 'https://github.com/Bhunesh386')
})
test('all project cards, media, keyboard, cancellation and exact restore', async ({ page }) => {
  await motionless(page)
  for (const id of names.slice(1, 5)) {
    await anchor(page, id)
    const btn = page.locator('#' + id + ' .explore')
    await btn.scrollIntoViewIfNeeded()
    const y = await page.evaluate(() => scrollY)
    await btn.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    const panel = page.getByRole('tabpanel')
    await panel.getByRole('button', { name: /Read the story/ }).click()
    await expect(panel).toBeFocused()
    expect(await panel.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
    await page.getByRole('tab', { name: 'Overview' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Engineering' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await page.keyboard.press('ArrowRight')
    await page.getByText('Next →', { exact: true }).click()
    const slides = page.locator('.filmstrip button')
    const count = await slides.count()
    expect(count).toBeGreaterThan(4)
    await expect(page.getByText('2 / ' + count)).toBeVisible()
    await slides.last().click()
    await page.keyboard.press('ArrowRight')
    await expect(slides.first()).toHaveAttribute('aria-pressed', 'true')
    const expand = page.getByText('Expand', { exact: true })
    await expand.click()
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByText(count + ' / ' + count)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(expand).toBeFocused()
    await expect(slides.last()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(btn).toBeFocused()
    expect(Math.abs(y - (await page.evaluate(() => scrollY)))).toBeLessThanOrEqual(1)
  }
})
test('portrait menu supports keyboard dismissal, jump and landscape resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await motionless(page)
  const toggle = page.locator('#settings summary')
  const work = page.getByRole('link', { name: 'Work', exact: true })
  await toggle.click()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Index', exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(work).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(work).toBeHidden()
  await toggle.click()
  await work.click()
  await expect(page.locator('#earth')).toBeFocused()
  await expect(work).toBeHidden()
  await page.setViewportSize({ width: 920, height: 590 })
  await expect(work).toBeVisible()
  await expect(page.locator('header nav')).toHaveCount(1)
})

test('responsive layouts and text enlargement', async ({ page }) => {
  await motionless(page)
  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width > 700 ? 800 : 720 })
    for (const zoom of [1, 2]) {
      await page.evaluate((z) => (document.body.style.fontSize = z + 'em'), zoom)
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('button,a,h1 span,h2,summary,p')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return (
              r.width && (r.right > innerWidth + 2 || r.left < -2) && !el.closest('#settings>div')
            )
          })
          .map((e) => e.textContent!.slice(0, 35)),
      )
      expect.soft(bad, width + ' at ' + zoom).toEqual([])
    }
  }
})
test('mobile Lab, keyboard, seeded reset, touch, pause and repeat-free surprise', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (e) => {
    throw e
  })
  await page.goto('/#lab')
  const seen = new Set()
  for (let i = 0; i < 8; i++) {
    await page.locator('#surprise').tap()
    const surface = page.locator('dialog canvas[data-ready]')
    await surface.waitFor()
    const title = await page.locator('dialog h2').innerText()
    seen.add(title)
    await expect(page.locator('#toggle')).toHaveText('Resume')
    await surface.tap({ position: { x: 45, y: 100 } })
    await surface.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.locator('#step').tap()
    await page.locator('#reset').tap()
    await page.locator('#reset').tap()
    await page.locator('#toggle').tap()
    await page.locator('#toggle').tap()
    await page.getByRole('button', { name: 'Close' }).tap()
    await expect(page.locator('#surprise')).toBeFocused()
  }
  expect(seen.size).toBe(exhibits.length)
  await page.close()
})
test('capabilities work from keyboard and pointer', async ({ page }) => {
  await motionless(page, 'capabilities')
  for (let i = 0; i < 7; i++) {
    const el = page.locator('#skills button').nth(i)
    await el.focus()
    await expect(el).toHaveAttribute('aria-pressed', 'true')
    await el.hover()
    await expect(page.locator('#preview p')).not.toBeEmpty()
  }
})
test('axe serious and critical scans in static flow and dialogs', async ({ page }) => {
  await motionless(page, 'earth')
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const scan = async () => {
    const findings = await page.evaluate(async () => {
      const a = await (window as any).axe.run(document)
      return a.violations
        .filter((v: any) => ['serious', 'critical'].includes(v.impact))
        .map((v: any) => [v.id, v.nodes.map((n: any) => n.target)])
    })
    expect.soft(findings).toEqual([])
  }
  await scan()
  await page.locator('#earth button').click()
  await scan()
  await page.keyboard.press('Escape')
  await anchor(page, 'lab')
  await page.locator('#surprise').click()
  await page.locator('dialog canvas[data-ready]').waitFor()
  await scan()
})
test('blocked texture degrades to functional document', async ({ page }) => {
  await page.route('**/earth.jpg', (r) => r.abort())
  await page.goto('/#earth')
  await expect(page.locator('html')).not.toHaveClass(/film/)
  await page.locator('#earth button').click()
  await expect(page.getByRole('dialog')).toBeVisible()
})
test('context loss, retry and reduced motion at runtime', async ({ page }) => {
  await page.goto('/?diagnostic=still#hero')
  await expect(page.locator('html')).toHaveClass(/loaded/)
  await page.evaluate(() => {
    const gl = document.querySelector('canvas')!.getContext('webgl2')!
    const ext = gl.getExtension('WEBGL_lose_context')!
    ext.loseContext()
    setTimeout(() => ext.restoreContext(), 1800)
  })
  await expect(page.locator('html')).not.toHaveClass(/film/)
  await expect(page.locator('html')).toHaveClass(/film/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('html')).not.toHaveClass(/film/)
})
test('resize mid-flight and portrait overlay, restore semantic position', async ({ page }) => {
  await page.goto('/?diagnostic=still#hero')
  await page.waitForFunction(() => !!(window as any).continuum)
  await page.evaluate(() => scrollTo(0, innerHeight * 1.9))
  await page.waitForFunction(() => (window as any).continuum.s === 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => (window as any).continuum.stops[1] < 700)
  const at = await page.evaluate(() => (window as any).continuum)
  expect(at.s).toBe(1)
  expect(at.p).toBeCloseTo(0.5, 2)
  await anchor(page, 'earth')
  await page.locator('#earth button').click()
  await page.getByRole('tab', { name: 'Gallery' }).click()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.getByRole('tab', { name: 'Gallery' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).not.toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'earth')
})

test('contact opens a correctly addressed draft and confirms only successful writes', async ({
  page,
}) => {
  await motionless(page, 'contact')
  const address = 'bhuvanesh8887@gmail.com'
  const start = page.getByRole('link', { name: 'Start a Project' })
  const draft = new URL((await start.getAttribute('href'))!)
  expect(draft.protocol).toBe('mailto:')
  expect(draft.pathname).toBe(address)
  expect(draft.searchParams.get('subject')).toBe('Project Inquiry — Liquid Continuum')
  expect(draft.searchParams.get('body')).toContain('Hi Bhunesh,\r\n\r\n')
  expect(draft.searchParams.get('body')).toContain('Expected timeline')
  expect([...draft.searchParams.keys()]).toEqual(['subject', 'body'])
  const copy = page.locator('#copy-email')
  const status = page.locator('#copy-result')
  // Resolve the browser write on demand, leaving the user's clipboard untouched.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: (value: string) =>
          new Promise<void>((resolve) => {
            Reflect.set(window, 'written', value)
            Reflect.set(window, 'completeWrite', resolve)
          }),
      },
    }),
  )
  await copy.focus()
  await page.keyboard.press('Enter')
  await expect(status).toBeEmpty()
  expect(await page.evaluate(() => Reflect.get(window, 'written'))).toBe(address)
  await page.evaluate(() => Reflect.get(window, 'completeWrite')())
  await expect(copy).toHaveAttribute('data-copied', '')
  await expect(status).toHaveText('Email copied')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new DOMException('Denied', 'NotAllowedError')
        },
      },
    }),
  )
  await copy.click()
  await expect(copy).not.toHaveAttribute('data-copied', '')
  await expect(status).toContainText('Copy unavailable')
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(address)
  await expect(page.locator('#email')).toHaveAttribute('href', 'mailto:' + address)
})

test('public identity and approved profiles are in the initial document', async ({ page }) => {
  const profiles = [
    'https://github.com/Bhunesh386',
    'https://www.linkedin.com/in/bhunesh-sharma-935055318',
    'https://www.instagram.com/bhunesh_5/',
    'https://x.com/SharmaBhun66129',
  ]
  const response = await page.request.get('/')
  expect(response.status()).toEqual(200)
  const html = await response.text()
  expect(html).not.toContain('{{')
  const fields = await page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html')
    const urls = [...doc.querySelectorAll('a[href^="https:"]')]
    return {
      title: doc.title,
      links: urls.map((a) => [
        a.getAttribute('href'),
        a.getAttribute('target'),
        a.getAttribute('rel'),
      ]),
      schema: JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!),
      headings: doc.querySelectorAll('h1').length,
      skills: doc.querySelectorAll('#skills button small').length,
      blank: doc.querySelectorAll('a:not([href]),a[href=""],a[href="#"]').length,
      card: doc.querySelector('meta[name="twitter:card"]')?.getAttribute('content'),
    }
  }, html)
  expect(fields.title).toContain('Bhunesh Sharma')
  expect(fields.headings).toBe(1)
  expect(fields.blank).toBe(0)
  expect(fields.skills).toBe(7)
  expect(fields.card).toBe('summary_large_image')
  expect(fields.links).toEqual(profiles.map((link) => [link, '_blank', 'noopener noreferrer']))
  expect(fields.schema.mainEntity).toMatchObject({
    '@type': 'Person',
    name: 'Bhunesh Sharma',
    sameAs: profiles,
    homeLocation: { name: 'India' },
  })
  expect(fields.schema.isPartOf['@type']).toBe('WebSite')
})

test('missing paths have a lightweight noindex 404 and keyboard route home', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/missing-page', '/work/lost/?from=test', '/missing.html', '/404.html']) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(404)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    await expect(page.locator('script, canvas')).toHaveCount(0)
    await expect(page.getByRole('heading')).toHaveAccessibleName(/404.*lost in the continuum/i)
    await expect(page.locator('.orbit img')).toHaveCSS('animation-name', 'none')
  }
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: /return to reality/i })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/')
  await expect(page.locator('h1')).toHaveAccessibleName('BHUNESH SHARMA')
})
test('interrupting a live glass opening restores the project anchor', async ({ page }) => {
  await page.goto('/?diagnostic=trace#earth')
  await page.waitForFunction(() => Reflect.get(window, 'continuum')?.s === 2)
  const y = await page.evaluate(() => scrollY)
  const open = page.locator('#earth .explore')
  await open.click()
  await expect(page.locator('dialog.membrane')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toBeHidden()
  await expect(open).toBeFocused()
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThanOrEqual(1)
  await expect(page.locator('html')).not.toHaveClass(/locked|under-glass/)
})
