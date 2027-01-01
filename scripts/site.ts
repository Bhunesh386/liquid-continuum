import { exhibits } from '../src/labs/catalog.ts'
import owner from '../src/identity.json' with { type: 'json' }
import { projects, type Study } from '../src/ui/studies/catalog.ts'

export const escapeHTML = (text: string) =>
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
    experiments: exhibits.join(' · '),
    name: owner.name,
    email: owner.email,
    country: owner.country,
    identity: owner.identity,
    availability: owner.availability,
    year: String(new Date().getFullYear()),
    inquiry: inquiry(),
    ...Object.fromEntries(
      projects.flatMap((s) => [
        [s.slug, s.story[0][1]],
        [s.slug + 'Link', s.route],
      ]),
    ),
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
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...projects.map((p) => p.route)].map((path) => '<url><loc>' + escapeHTML(new URL(path, home).href) + '</loc></url>').join('\n')}</urlset>
`
      : undefined,
  }
}

export function metadata(home?: string, project?: Study) {
  const { name, identity, profiles, site, country } = owner
  const title = project ? project.name + ' — ' + name : owner.title
  const description = project?.description ?? owner.description
  const canonical = home && new URL(project?.route ?? '/', home).href
  const alt = project
    ? project.name + ' by ' + name + '. Concept artwork. ' + project.assets[0].alt
    : `${name} in white lettering threaded through a silver and blue glass sculpture on black.`
  const image =
    home && home + (project ? 'brand/' + project.slug + '.jpg' : 'brand/liquid-continuum.png')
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
  const schema = project
    ? {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: project.name,
        description,
        url: canonical,
        image,
        author: person,
        genre: project.category,
        mainEntityOfPage: canonical,
      }
    : {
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
    ...(canonical && image
      ? [
          `<link rel="canonical" href="${escapeHTML(canonical)}">`,
          meta('property', {
            'og:url': canonical,
            'og:image': image,
            'og:image:type': project ? 'image/jpeg' : 'image/png',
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

export const icons = `<meta name="theme-color" content="#080A0C" />
    <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
    <link rel="icon" href="/brand/favicon-16.png" sizes="16x16" type="image/png" />
    <link rel="icon" href="/brand/favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="icon" href="/brand/favicon.svg" sizes="any" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180" />
    <link rel="manifest" href="/site.webmanifest" />`
