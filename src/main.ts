import { directed } from './score'
import { Presentation, travel } from './motion'
import { diagnostic, frozen, record } from './diagnostics'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/inter/wght.css'
import { capabilities } from './ui/end'
import { Input } from './render/input'
import { Adaptive } from './quality'
import { ease, locate, names, pixel, pose, stable, stops, type Position } from './timeline'
import { overlays } from './ui/overlays'

const $ = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
capabilities()
const root = document.documentElement,
  sections = names.map((n) => $('#' + n)),
  settings = $<HTMLDetailsElement>('#settings')
const quality = $<HTMLSelectElement>('#quality'),
  pause = $('#pause'),
  retry = $('#retry')
const reduce = matchMedia('(prefers-reduced-motion:reduce)')
const canvas = document.createElement('canvas')
canvas.id = 'stage'
canvas.ariaHidden = 'true'
document.body.prepend(canvas)
const finePointer = matchMedia('(pointer:fine)')
const compact = matchMedia('(max-width: 700px)')
const header = $('header')
const mainNav = $('header nav')
function layoutMenu() {
  settings.open = false
  if (compact.matches) $('#settings > div').prepend(mainNav)
  else settings.before(mainNav)
  const label = $('#settings summary')
  label.textContent = compact.matches ? 'Menu' : 'Display'
  label.setAttribute(
    'aria-label',
    compact.matches ? 'Menu, display and project navigation' : 'Display and project navigation',
  )
}
layoutMenu()
compact.addEventListener('change', layoutMenu)
const cursor = document.createElement('i')
cursor.className = 'cursor'
document.body.append(cursor)
const input = new Input(),
  adaptive = new Adaptive()
let gpu: ReturnType<typeof import('./render/stage').stage> | undefined
let failed = false,
  paused = reduce.matches,
  playing = false,
  elapsed = 0,
  previous = 0,
  age = 0
let a = stops(innerHeight, false),
  extra: number[] = [],
  pos: Position = { s: 0, p: 0 },
  revision = 0
let ready = false,
  dirty = true,
  active = -1
const direct = () => paused || quality.value === 'Static' || failed
const viewport = document.createElement('div')
viewport.id = 'measure'
document.body.append(viewport)
const exhibits = Array.from(document.querySelectorAll<HTMLElement>('.exhibit'))
const skills = Array.from(document.querySelectorAll<HTMLElement>('#skills button'))
let returning = -1,
  passage = -1
function portal(t: number) {
  passage = t
  root.toggleAttribute('data-return', t >= 0)
  root.style.setProperty(
    '--visit',
    String(t < 0 ? 1 : 1 - travel(t, 0.059, 0.304) + travel(t, 0.69, 0.978)),
  )
}
function cancelReturn() {
  if (returning < 0) return
  returning = -1
  portal(-1)
}
for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown', 'resize'])
  addEventListener(event, cancelReturn, { passive: true })
const presentation = new Presentation()
let desktop = false
const view = (at: Position) => directed(at, desktop && !direct())
const modal = overlays({
  desktop: () => desktop,
  gpu: () => gpu?.renderer,
  capture: () => {
    input.clear()
    return !!gpu?.freezePanel(
      view(pos),
      frozen ? stillTime : age,
      input,
      quality.selectedIndex ? [1, 2, 1, 0][quality.selectedIndex] : adaptive.tier,
    )
  },
  panel: (...args) => !!gpu?.panel(...args),
  freeze: () => ({ pos, y: scrollY, revision }),
  resume: (snap) => {
    window.scrollTo(0, snap.revision === revision ? snap.y : positionY(snap.pos))
    // Resume a wheel stroke interrupted while the camera was settling.
    presentation.reset(desktop && !direct() ? pixel(snap.pos, a) : scrollY)
    dirty = true
  },
  reduce: direct,
})
function positionY(at: Position) {
  if (!direct()) return pixel(at, a)
  const i = pose(at).page
  return sections[i].offsetTop + at.p * Math.max(0, sections[i].offsetHeight - innerHeight)
}
function jump(hash: string, focus = true) {
  const i = names.indexOf(hash.slice(1))
  if (i < 0) return
  cancelReturn()
  modal.interrupt()
  playing = false
  input.clear()
  settings.open = false
  // An anchor moves keyboard focus immediately. Use the matching static
  // composition until its first GPU frame is available.
  if (active !== i && !direct()) root.classList.remove('loaded')
  pos = { s: stable[i], p: 0 }
  dirty = true
  scrollTo(0, positionY(pos))
  paint()
  if (focus) sections[i].focus({ preventScroll: true })
}
function measure() {
  const old = pos
  revision++
  active = -1
  dirty = true
  root.classList.toggle('film', !direct())
  const h = viewport.offsetHeight || innerHeight
  for (const el of document.querySelectorAll<HTMLElement>('h1 span')) {
    el.style.transform = 'none'
    const ratio = Math.min(
      1.84,
      (innerWidth *
        (innerWidth / innerHeight < 0.95
          ? el.textContent === 'BHUNESH'
            ? 0.742
            : 0.816
          : el.textContent === 'BHUNESH'
            ? 0.616
            : 0.575)) /
        el.offsetWidth,
    )
    el.style.transform = 'scaleX(' + ratio + ')'
  }
  extra = sections.map((el) => Math.max(0, el.scrollHeight - innerHeight))
  desktop = !compact.matches && innerWidth / innerHeight >= 0.95
  a = stops(
    h,
    innerWidth <= 700,
    extra.map((v) => (v ? v + h * 0.3 : 0)),
    desktop,
  )
  document.body.style.height = direct() ? '' : a.at(-1)! + innerHeight + 'px'
  if (ready) scrollTo(0, positionY(old))
  paint()
  gpu?.sync()
}
let labReady = false
// Fixed cinematic sections sit inside the browser's lazy-load margin even at the hero.
// Start their requests in Verdant, including on a direct seek past it.
function prepareLab() {
  labReady = true
  root.dataset.labReady = ''
  for (const img of document.querySelectorAll<HTMLImageElement>(
    '#gallery img[data-src], #preview img[data-src]',
  )) {
    img.src = img.dataset.src!
    delete img.dataset.src
  }
}
function paint(y = presentation.reset(scrollY)) {
  if (direct()) {
    const page = Math.max(
      0,
      sections.findLastIndex((el) => el.offsetTop <= scrollY + innerHeight * 0.4),
    )
    const el = sections[page]
    pos = {
      s: stable[page],
      p: Math.max(
        0,
        Math.min(1, (scrollY - el.offsetTop) / Math.max(1, el.offsetHeight - innerHeight)),
      ),
    }
  } else pos = locate(y, a)
  const state = view(pos),
    { page, opacity } = state
  if (!labReady && (direct() || !desktop || state.s >= 9)) prepareLab()
  if (page !== active) {
    active = page
    sections.forEach((el, i) => {
      el.inert = !direct() && i !== page
      el.style.visibility = direct() || i === page ? '' : 'hidden'
      el.style.opacity = ''
      el.style.transform = ''
    })
    root.dataset.scene = names[page]
  }
  root.classList.toggle('dark', state.s === 1 ? state.orbit > 0.46 : [1, 3, 5, 8].includes(page))
  if (!direct()) {
    const el = sections[page],
      travel = extra[page] || 0
    const voyage =
      state.s === 1
        ? 1 - ease(state.orbit, 0.049, 0.174) + ease(state.orbit, 0.729, 0.892)
        : state.s === 3
          ? 1 - ease(state.p, 0.034, 0.176) + ease(state.p, 0.786, 0.951)
          : state.s === 5
            ? 1 - ease(state.p, 0, 0.155)
            : state.s === 6
              ? ease(state.p, 0.764, 0.923)
              : state.s === 8
                ? 1 - ease(state.p, 0.004, 0.092) + ease(state.p, 0.864, 0.987)
                : state.s === 10
                  ? 1 - ease(state.p, 0.011, 0.137) + ease(state.p, 0.867, 0.992)
                  : state.s === 12
                    ? 1 - ease(state.p, 0.009, 0.124) + ease(state.p, 0.833, 0.985)
                    : state.s === 14
                      ? 1 - ease(state.p, 0.04, 0.19) + ease(state.p, 0.646, 0.842)
                      : state.s === 16
                        ? 1 - ease(state.p, 0.041, 0.23) + ease(state.p, 0.721, 0.928)
                        : 1
    header.style.setProperty('--voyage', String(voyage))
    root.toggleAttribute('data-immersed', voyage < 0.1)
    if (page === 0) {
      el.style.setProperty('--divide', String(ease(state.orbit, 0, 0.31)))
      el.style.setProperty('--lift', String(ease(state.orbit, 0.0, 0.189)))
    }
    if (page === 1) el.style.setProperty('--arrival', String(ease(state.orbit, 0.855, 0.985)))
    if (page === 3) {
      const intro = state.s === 6
      const portrait = innerWidth / innerHeight < 0.95
      el.style.setProperty(
        '--sequence',
        String(intro ? ease(state.p, portrait ? 0.767 : 0.688, portrait ? 0.844 : 0.82) : 1),
      )
      el.style.setProperty(
        '--verb',
        String(intro ? ease(state.p, portrait ? 0.805 : 0.754, portrait ? 0.886 : 0.846) : 1),
      )
      el.style.setProperty(
        '--name',
        String(intro ? ease(state.p, portrait ? 0.84 : 0.81, 0.942) : 1),
      )
      el.style.setProperty('--ready', String(intro ? ease(state.p, 0.839, 0.985) : 1))
    }
    if (page === 5) {
      el.style.setProperty('--plates', String(state.s === 12 ? 1 - ease(state.p, 0, 0.031) : 1))
      el.style.setProperty('--words', String(state.s === 10 ? ease(state.p, 0.704, 0.878) : 1))
      el.style.setProperty('--play', String(state.s === 10 ? ease(state.p, 0.844, 0.988) : 1))
    }
    if (page === 6) {
      el.style.setProperty('--heading', String(state.s === 12 ? ease(state.p, 0.711, 0.878) : 1))
      el.style.setProperty('--reading', String(state.s === 12 ? ease(state.p, 0.819, 0.97) : 1))
    }
    if (page === 7) {
      el.style.setProperty(
        '--heading',
        String(
          state.s === 14
            ? ease(state.p, 0.545, 0.682)
            : state.s === 16
              ? 1 - ease(state.p, 0.029, 0.172)
              : 1,
        ),
      )
      el.style.setProperty(
        '--caption',
        String(
          state.s === 14
            ? ease(state.p, 0.81, 0.974)
            : state.s === 16
              ? 1 - ease(state.p, 0, 0.112)
              : 1,
        ),
      )
    }
    if (page === 4)
      el.style.setProperty('--meadow', String(state.s === 8 ? ease(state.p, 0.853, 0.969) : 1))
    el.style.opacity = String(
      page === 7 || (page === 6 && state.s === 12)
        ? 1
        : page === 5 && state.s === 12
          ? 1 - ease(state.p, 0.014, 0.178)
          : page === 5 && state.s === 10
            ? ease(state.p, 0.68, 0.78)
            : page === 4 && state.s === 8
              ? ease(state.p, 0.704, 0.848)
              : page === 4 && state.s === 10
                ? 1 - ease(state.p, 0.013, 0.209)
                : state.s === 8 && page === 3
                  ? 1 - ease(state.p, 0.006, 0.127)
                  : state.s === 6 && page === 3
                    ? 1
                    : opacity,
    )
    el.inert =
      opacity < 0.65 ||
      (state.s === 12 && (page === 5 ? state.p > 0.032 : state.p < 0.898)) ||
      (state.s === 8 && page === 4 && state.p < 0.93) ||
      (state.s === 10 && page === 4 && state.p > 0.079) ||
      (state.s === 1 && page === 1 && state.p < 0.955) ||
      (state.s === 8 && page === 3 && state.p > 0.043) ||
      (state.s === 3 && page === 2 && state.p < 0.932)
    const progress = pos.s === stable[page] ? pos.p : pos.s > stable[page] ? 1 : 0
    if (page === 5)
      exhibits.forEach((card, i) => {
        const stagger = ease(progress, Math.max(0, (i - 2) / 9), Math.min(1, (i + 3) / 9))
        card.style.setProperty('--drift', (0.5 - stagger) * (i % 2 ? 6 : 3) + '%')
      })
    if (page === 7)
      skills.forEach((item, i) => {
        const reveal =
          pos.s === 14
            ? ease(state.p, 0.559 + i * 0.019, 0.702 + i * 0.018)
            : pos.s === 16
              ? 1 - ease(pos.p, 0.012 * i, 0.166 + 0.012 * i)
              : 1
        item.style.setProperty('--row', String(reveal))
      })
    el.style.transform =
      'translateY(' +
      (-progress * travel +
        (pos.s === 12 || page === 7 ? 0 : (1 - opacity) * (pos.s > stable[page] ? -40 : 40))) +
      'px)'
  }
  return state
}
function fallback() {
  cancelReturn()
  failed = true
  input.hit = undefined
  retry.hidden = false
  playing = false
  input.clear()
  gpu?.reset()
  measure()
}
async function enhance() {
  try {
    const { stage, illuminate } = await import('./render/stage')
    await illuminate()
    gpu ??= stage(canvas, fallback)
    failed = false
    retry.hidden = true
    measure()
  } catch (e) {
    console.error(e)
    fallback()
  }
}
function motion() {
  cancelReturn()
  playing = false
  input.clear()
  root.classList.toggle('paused', paused)
  pause.textContent = paused ? 'Resume motion' : 'Pause motion'
  if (direct()) {
    input.hit = undefined
    gpu?.reset()
  }
  measure()
  if (!direct() && !gpu) void enhance()
}
pause.onclick = () => {
  paused = !paused
  motion()
}
quality.onchange = motion
retry.onclick = () => void enhance()
reduce.onchange = () => {
  paused = reduce.matches
  motion()
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  fallback()
})
canvas.addEventListener('webglcontextrestored', () => void enhance())
let raf = 0
let stillTime = 0,
  stillIntro = 1
if (frozen)
  Object.assign(window, {
    seekShot(s: number, p: number, time: number, intro = 1, effect = -1) {
      portal(effect)
      stillTime = time
      stillIntro = intro
      scrollTo(0, Math.round(pixel({ s, p }, a)))
      dirty = true
      return new Promise<void>((resolve) =>
        window.addEventListener('continuum', () => resolve(), { once: true }),
      )
    },
  })
function frame(now: number) {
  raf = requestAnimationFrame(frame)
  const delta = previous ? (now - previous) / 1000 : 0
  previous = now
  const dt = Math.min(0.05, delta)
  if (modal.open) {
    input.clear()
    cursor.hidden = true
    modal.tick(dt)
    return
  }
  if (direct()) {
    if (dirty) paint()
    dirty = false
    cursor.hidden = true
    return
  }
  if (!gpu || (frozen && !dirty && root.classList.contains('loaded'))) return
  if (returning >= 0) {
    const next = Math.min(1, returning + dt / 1.24)
    if (returning < 0.59 && next >= 0.59) {
      history.pushState(null, '', '#hero')
      jump('#hero')
    }
    returning = next
    portal(returning)
    if (returning === 1) cancelReturn()
  }
  if (playing) {
    // First-link and font stalls must not consume the droplet shot before
    // it can be presented. Keep native input cancellation instantaneous.
    if (root.classList.contains('loaded')) elapsed += dt
    if (elapsed >= 2.2) playing = false
  }
  const intro = frozen ? stillIntro : playing ? elapsed / 2.2 : 1
  if (frozen || elapsed !== 3) {
    root.style.setProperty('--furniture', String(travel(intro, 0.769, 0.989)))
    root.style.setProperty('--seat', String(travel(intro, 0.42, 0.91)))
    root.style.setProperty('--first', String(ease(intro, 0.39, 0.65)))
    root.style.setProperty('--last', String(ease(intro, 0.58, 0.82)))
  }
  if (!playing) elapsed = 3
  const target = scrollY
  const moving = presentation.y !== target
  const y = frozen
    ? presentation.reset(target)
    : presentation.follow(target, delta, desktop ? 26 : 42)
  // A fast scroll can outrun an incoming GLB. Hold the entire last frame,
  // including its type, until the corresponding GPU pass is ready.
  const repaint = dirty || moving
  const state = view(repaint ? locate(y, a) : pos)
  dirty = false
  age += dt
  input.tick(dt)
  cursor.hidden = input.pull < 0.2 || !finePointer.matches
  if (!cursor.hidden) {
    const stretch = 1 + input.strain
    cursor.style.transform = `translate(${input.x * innerWidth}px,${(1 - input.y) * innerHeight}px) rotate(${input.direction}rad) scale(${stretch},${1 / stretch})`
  }
  const tier = quality.selectedIndex ? [1, 2, 1, 0][quality.selectedIndex] : adaptive.tier
  try {
    const start = performance.now()
    if (frozen) input.clear()
    const ok = gpu.frame(state, intro, frozen ? stillTime : age, input, frozen ? 1 : tier, passage)
    if (ok && repaint) paint(y)
    if (ok && diagnostic)
      record(gpu.renderer, pos, a, tier, delta, performance.now() - start, target)
    if (!ok) {
      dirty = true
      if (active >= 0 && active !== state.page) sections[active].inert = true
    } else if (!failed) root.classList.add('loaded')
    if (ok && !frozen && delta && quality.selectedIndex === 0) adaptive.sample(delta, desktop)
  } catch (e) {
    console.error(e)
    fallback()
  }
}
document.onvisibilitychange = () => {
  previous = 0
  cancelAnimationFrame(raf)
  if (!document.hidden) raf = requestAnimationFrame(frame)
}
addEventListener(
  'scroll',
  () => {
    dirty = true
    if (scrollY > 0) playing = false
  },
  { passive: true },
)
addEventListener('resize', measure)
addEventListener('click', (e) => {
  const target = e.target as Element
  if (!settings.contains(target)) settings.open = false
  const link = target.closest<HTMLAnchorElement>('a[href^="#"]')
  if (link && names.includes(link.hash.slice(1))) {
    e.preventDefault()
    if (link.closest('#contact') && link.hash === '#hero' && !direct() && !frozen) {
      returning = 0
      input.clear()
      return
    }
    if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    jump(link.hash)
  }
})
addEventListener('popstate', () => jump(location.hash || '#hero'))
addEventListener('hashchange', () => jump(location.hash))
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && settings.open) {
    settings.open = false
    settings.querySelector('summary')?.focus()
  }
  if (e.key === 'Tab') playing = false
})
history.scrollRestoration = 'manual'
const restore = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
let saved: string | null = null
try {
  if (restore?.type === 'reload') saved = sessionStorage.getItem('position')
} catch {
  /* storage may be blocked */
}
addEventListener('pagehide', () => {
  try {
    sessionStorage.setItem('position', JSON.stringify(pos))
  } catch {
    /* hash navigation remains available */
  }
})
motion()
ready = true
if (saved) {
  try {
    const old = JSON.parse(saved)
    if (Number.isInteger(old.s) && old.s >= 0 && old.s < a.length - 1 && old.p >= 0 && old.p <= 1) {
      pos = old
      scrollTo(0, positionY(pos))
    }
  } catch {
    /* ignore corrupt session */
  }
} else if (location.hash) jump(location.hash, false)
else playing = !frozen && !direct() && restore?.type === 'navigate' && !scrollY
document.fonts.ready.then(measure)
raf = requestAnimationFrame(frame)
// Keyboard focus within a long fixed gallery must advance native travel as well.
addEventListener('focusin', (e) => {
  const el = e.target
  if (
    modal.restoring ||
    modal.open ||
    direct() ||
    !(el instanceof HTMLElement) ||
    !el.matches(':focus-visible') ||
    !el.closest('section') ||
    el.tagName === 'SECTION'
  )
    return
  const rect = el.getBoundingClientRect(),
    i = view(pos).page
  if ((rect.top < 62 || rect.bottom > innerHeight) && extra[i]) {
    const start = a[stable[i]],
      end = a[stable[i] + 1]
    scrollTo(
      0,
      Math.max(start, Math.min(end, scrollY + ((rect.top - 75) * (end - start)) / extra[i])),
    )
  }
})
