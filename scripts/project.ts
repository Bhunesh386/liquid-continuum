import { exhibition, projects, type Study, type Work } from '../src/ui/studies/catalog.ts'
import { escapeHTML as esc, metadata } from './site.ts'
import owner from '../src/identity.json' with { type: 'json' }

export function projectHTML(template: string, study: Study, home?: string) {
  const index = projects.indexOf(study)
  const next = projects[(index + 1) % projects.length]
  const figure = (asset: Work, lead = false) => {
    const src = `/studies/${study.slug}/${asset.file}`
    return `<figure>
   <a href="${src}" aria-label="Open full size — ${esc(asset.title)}">
    <img src="${src}" width="${asset.width}" height="${asset.height}" alt="${esc(asset.alt)}" ${lead ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>
   </a>
   <figcaption><strong>${esc(asset.kind)}</strong> ${esc(asset.caption)}</figcaption>
  </figure>`
  }
  const chapter = ([title, text]: string[]) =>
    `<div><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`
  const [hero, detail, landscape] = study.assets.filter((a) => a.tabs.includes('Overview'))
  const [render, ...diagrams] = study.assets.filter((a) => a.tabs.includes('Engineering'))
  const title = esc(study.name)
  const content = `<a class="skip" href="#main">Skip to content</a>
 <header><a class="brand" href="/"><img src="/brand/favicon.svg" width="42" height="42" alt="">${esc(owner.site)}</a>
 <a href="/#${study.anchor}">← Back to portfolio</a></header>
 <main id="main">
 <article class="${study.slug}">
 <div class="lead">
   <div>
     <p class="eyebrow">0${index + 1} / 04 &nbsp; · &nbsp; ${esc(study.category)}</p>
     <h1>${title}</h1>
     <p class="by">A project by <a href="/">${esc(owner.name)}</a></p>
   </div>
   ${figure(hero, true)}
 </div>
 <nav aria-label="On this page"><a href="#overview"><span aria-hidden="true">↓</span>Overview</a><a href="#engineering"><span aria-hidden="true">↓</span>Engineering</a><a href="#gallery"><span aria-hidden="true">↓</span>Gallery</a></nav>
 <section id="overview" aria-labelledby="statement">
  <div class="intro"><h2 id="statement">${esc(study.tagline)}</h2><p>${esc(study.deck)}</p></div>
  <div class="pair">${figure(detail)}<div>${chapter(study.story[0])}${chapter(study.story[1])}</div></div>
  <div class="pair flip"><div>${chapter(study.story[2])}${chapter(['Project status', study.status])}</div>${figure(landscape)}</div>
 </section>
 <section id="engineering" aria-labelledby="technical">
  <p class="eyebrow">Engineering</p>
  <div class="intro"><h2 id="technical">${esc(study.engine)}</h2><p>${esc(study.intro)}</p></div>
  <div class="plates">${study.chapters.map((c, i) => `<div>${figure(diagrams[i])}${chapter(c)}</div>`).join('')}</div>
  <div class="pair">${figure(render)}${chapter(study.craft)}</div>
 </section>
 <section id="gallery" aria-labelledby="collection">
  <div class="intro"><h2 id="collection">Gallery</h2><p>Open any image at full size.</p></div>
  <div class="gallery">${exhibition(study)
    .map((asset) => `<div><h3>${esc(asset.title)}</h3>${figure(asset)}</div>`)
    .join('')}</div>
 </section>
 </article>
 <aside><p class="eyebrow">Next project</p><a href="${next.route}">${esc(next.name)} ↗</a></aside>
 </main>
 <footer><a href="/">← Portfolio</a><span>${esc(owner.name)} · ${esc(owner.country)}</span><a href="/#contact">Contact ↗</a></footer>`
  return template
    .replace('<!-- project metadata -->', metadata(home, study))
    .replace('<!-- project content -->', () => content)
}
