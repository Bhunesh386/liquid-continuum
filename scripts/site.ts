import owner from '../src/identity.json' with { type: 'json' }
import earth from '../src/ui/studies/earth.json' with { type: 'json' }
import thawline from '../src/ui/studies/thawline.json' with { type: 'json' }
import orchestrator from '../src/ui/studies/orchestrator.json' with { type: 'json' }
import verdant from '../src/ui/studies/verdant.json' with { type: 'json' }

const studies = [earth, thawline, orchestrator, verdant]
const escapeHTML = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

function inquiry() {
  const subject = `Project Inquiry — ${owner.site}`
  const body = [
    'Hi Bhunesh,',
    "I'd like to discuss a potential project or collaboration.",
    'Project overview',
    'What I’m looking for',
    'Expected timeline',
    'Additional details',
    'Thanks!',
  ].join('\r\n\r\n')
  return `mailto:${owner.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function portfolio(html: string) {
  const fields: Record<string, string> = {
    ...owner.profiles,
    name: owner.name,
    email: owner.email,
    country: owner.country,
    identity: owner.identity,
    availability: owner.availability,
    year: String(new Date().getFullYear()),
    inquiry: inquiry(),
    ...Object.fromEntries(studies.map((s) => [s.slug, s.story[0][1]])),
  }
  return html.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(fields, key)) throw Error('Unknown portfolio field ' + key)
    return escapeHTML(fields[key])
  })
}

// Only a deployment can supply the public origin. A local request host is never canonical.
export function publicOrigin(input?: string) {
  if (!input?.trim()) return
  const url = new URL(input)
  const name = url.hostname.toLowerCase()
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    url.href !== url.origin + '/' ||
    !name.includes('.') ||
    /(^|\.)(localhost|local|test|invalid|example|example\.(com|net|org))$/.test(name) ||
    !/\.[a-z]{2,}$/.test(name)
  ) {
    throw new Error(
      'SITE_URL must be the confirmed public HTTPS origin without a path, query or fragment.',
    )
  }
  return url.href
}

export function searchFiles(home?: string) {
  return {
    robots: 'User-agent: *\nAllow: /\n' + (home ? 'Sitemap: ' + home + 'sitemap.xml\n' : ''),
    sitemap: home
      ? `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeHTML(home)}</loc></url></urlset>
`
      : undefined,
  }
}

export function metadata(home?: string) {
  const { name, identity, profiles, site, title, description, country } = owner
  const alt = `${name} in white lettering threaded through a silver and blue glass sculpture on black.`
  const image = home && home + 'brand/liquid-continuum.png'
  const person = {
    '@type': 'Person',
    name,
    description: identity,
    url: home,
    homeLocation: { '@type': 'Country', name: country },
    sameAs: Object.values(profiles),
    knowsAbout: [
      'Creative development',
      'Game development',
      'Interactive 3D',
      'Artificial intelligence',
      'Automation',
    ],
  }
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    name: title,
    description,
    url: home,
    mainEntity: person,
    isPartOf: { '@type': 'WebSite', name: site, url: home },
  }
  const meta = (attr: 'name' | 'property', fields: Record<string, string>) =>
    Object.entries(fields)
      .map(([field, content]) => `<meta ${attr}="${field}" content="${escapeHTML(content)}">`)
      .join('\n')
  return [
    `<title>${escapeHTML(title)}</title>`,
    meta('name', {
      description,
      author: name,
      robots: home ? 'index, follow, max-image-preview:large' : 'noindex, follow',
    }),
    meta('property', {
      'og:title': title,
      'og:description': description,
      'og:type': 'website',
      'og:site_name': site,
    }),
    meta('name', {
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:creator': '@' + new URL(profiles.X).pathname.slice(1),
    }),
    ...(home && image
      ? [
          `<link rel="canonical" href="${escapeHTML(home)}">`,
          meta('property', {
            'og:url': home,
            'og:image': image,
            'og:image:type': 'image/png',
            'og:image:width': '1200',
            'og:image:height': '630',
            'og:image:alt': alt,
          }),
          meta('name', { 'twitter:image': image, 'twitter:image:alt': alt }),
        ]
      : []),
    `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`,
  ].join('\n')
}
