import { it, expect } from 'vitest'
import { metadata, publicOrigin, searchFiles } from '../../scripts/site'

it('leaves domain-dependent fields out of private previews', () => {
  const home = publicOrigin()
  expect(home).toBeUndefined()
  const head = metadata(home)
  expect(head).toContain('noindex, follow')
  expect(head).not.toMatch(/canonical|og:url|og:image|twitter:image|localhost/)
  expect(searchFiles(home).sitemap).toBeUndefined()
  expect(searchFiles(home).robots).not.toContain('Sitemap:')
})
it('requires a bare public HTTPS origin for deployment', () => {
  for (const bad of [
    'http://localhost:4174',
    'https://localhost',
    'https://example.com',
    'https://127.0.0.1/',
    'https://user@github.com',
    'https://github.com/private',
    'https://github.com/?a=b',
    'https://github.com/#test',
  ]) {
    expect(() => publicOrigin(bad)).toThrow()
  }
})
it('keeps the canonical, cards, profile, sitemap and robots on one origin', () => {
  // In-memory fixture only. No production origin is supplied to the build.
  const home = publicOrigin('https://github.com')
  expect(home).toBe('https://github.com/')
  const head = metadata(home)
  expect(head).toContain('rel="canonical" href="' + home + '"')
  expect(head).toContain('property="og:url" content="' + home + '"')
  expect(head).toContain('name="robots" content="index, follow')
  for (const field of ['og:image', 'twitter:image'])
    expect(head).toContain(field + '" content="' + home + 'brand/liquid-continuum.png"')
  expect(head).toContain('og:image:width" content="1200"')
  expect(head).toContain('og:image:height" content="630"')
  const entry = JSON.parse(head.match(/ld\+json">(.+?)<\/script>/)![1])
  expect([entry.url, entry.mainEntity.url, entry.isPartOf.url]).toEqual([home, home, home])
  const { robots, sitemap } = searchFiles(home)
  expect(robots).toContain('Sitemap: ' + home + 'sitemap.xml')
  expect(sitemap?.match(/<loc>[^<]+<\/loc>/g)).toEqual(['<loc>' + home + '</loc>'])
})
