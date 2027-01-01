import earth from './earth.json'
import thawline from './thawline.json'
import orchestrator from './orchestrator.json'
import verdant from './verdant.json'
import './study.css'

const projects = [earth, thawline, orchestrator, verdant]
type Study = typeof earth
type Work = Study['assets'][number]

const exhibition = (project: Study) =>
  project.assets
    .filter((asset) => asset.tabs.includes('Gallery'))
    .sort((a, b) => a.galleryOrder - b.galleryOrder)
export const gallerySize = (index: number) => exhibition(projects[index]).length

function image(project: Study, asset: Work, eager = false, thumb = false) {
  return `<img width="${asset.width}" height="${asset.height}" loading="${eager ? 'eager' : 'lazy'}" src="/studies/${project.slug}/${asset.file}" alt="${thumb ? '' : asset.alt}">`
}

function plate(project: Study, asset: Work, eager = false) {
  return `<figure>${image(project, asset, eager)}<figcaption><span>${asset.kind}</span> ${asset.caption}</figcaption></figure>`
}

function chapter([title, copy]: string[], number?: number) {
  return `<div class="chapter">${number ? `<span class="folio">0${number}</span>` : ''}<h3>${title}</h3><p>${copy}</p></div>`
}

function overview(project: Study) {
  const [lead, close, wide] = project.assets.filter((asset) => asset.tabs.includes('Overview'))
  const { category, tagline, deck, story, status } = project
  return `<article class="essay ${project.slug}">
    <div class="spread opening">
      ${plate(project, lead, true)}
      <div class="headline"><span class="folio">${category}</span><h3>${tagline}</h3><p>${deck}</p><button data-op="read">Read the story ↓</button></div>
    </div>
    <div class="spread feature">
      <div>${chapter(story[0], 1)}${chapter(story[1], 2)}</div>
      ${plate(project, close)}
    </div>
    <div class="spread horizon">
      ${plate(project, wide)}
      <div>${chapter(story[2], 3)}
        <div class="provenance"><span class="folio">Project status</span><p>${status}</p></div>
      </div>
    </div>
  </article>`
}

function engineering(project: Study) {
  const [render, ...plates] = project.assets.filter((asset) => asset.tabs.includes('Engineering'))
  const { engine, intro, chapters, craft } = project
  return `<article class="essay technical ${project.slug}">
    <div class="spread opening">
      ${plate(project, plates[0], true)}
      <div class="headline"><h3>${engine}</h3><p>${intro}</p><button data-op="read">Explore the details ↓</button></div>
    </div>
    <div class="spread preface">${chapter(chapters[0])}</div>
    <div class="spread diptych">
      ${[1, 2].map((i) => `<div>${plate(project, plates[i])}${chapter(chapters[i])}</div>`).join('')}
    </div>
    <div class="spread feature">${chapter(chapters[3])}${plate(project, plates[3])}</div>
    <div class="spread horizon">${plate(project, render)}${chapter(craft)}</div>
  </article>`
}

function gallery(project: Study, slide: number, expanded: boolean) {
  const works = exhibition(project)
  const current = works[slide]
  const choices = expanded
    ? ''
    : `<div class="filmstrip" role="group" aria-label="Select an image">${works
        .map(
          (work, i) =>
            `<button data-op="view${i}" aria-pressed="${i === slide}" aria-label="${i + 1}. ${work.title}">${image(project, work, false, true)}</button>`,
        )
        .join('')}</div>`
  return `<div class="exhibition">
    <figure>
      <div class="art">${image(project, current, true)}</div>
      <figcaption aria-live="polite" aria-atomic="true"><span class="folio">${current.kind}</span><strong>${current.title}</strong> ${current.caption}</figcaption>
    </figure>
    ${choices}
    <div class="turn">
      <button data-op="prev">← Previous</button><span>${slide + 1} / ${works.length}</span>
      <button data-op="next">Next →</button>
      <button data-op="expand">${expanded ? 'Back to gallery' : 'Expand'}</button>
    </div>
  </div>`
}

export function renderStudy(index: number, tab: number, slide: number, expanded: boolean) {
  const project = projects[index]
  return tab === 0
    ? overview(project)
    : tab === 1
      ? engineering(project)
      : gallery(project, slide, expanded)
}
