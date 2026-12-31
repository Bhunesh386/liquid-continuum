import '../labs/field.css'
import { Session } from './session'
import { exhibits, shuffle } from '../labs/catalog'
import type { WebGLRenderer } from 'three'
import { ease } from '../timeline'
import type { Position } from '../timeline'
type Snapshot = { pos: Position; y: number; revision: number }
type Host = {
  gpu: () => WebGLRenderer | undefined
  capture: () => boolean
  panel: (from: DOMRect, to: DOMRect, p: number, i: number, x: number, y: number) => boolean
  freeze: () => Snapshot
  resume: (s: Snapshot) => void
  reduce: () => boolean
}
const descriptions = [
  [
    'Orbital approach',
    'Blue Marble imagery curves into a sunlit horizon.',
    'NASA imagery from May 2004. This illustration uses historical data and simulated light.',
  ],
  [
    'Across the glacier',
    'Six wheels follow the canyon floor into a field of crystals.',
    'The portfolio links wheel rotation and snow tracks to a single route.',
  ],
  [
    'Inside the network',
    'Pulses of light trace a path between glass junctions.',
    'The strands illustrate connections. No requests are sent to an AI provider.',
  ],
  [
    'Above the falls',
    'A chain of suspended islands rises above the mist.',
    'Seeded geometry gives each island a repeatable silhouette.',
  ],
]
export function overlays(host: Host) {
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-labelledby', 'modal-title')
  document.body.append(dialog)
  const memory = descriptions.map(() => ({ tab: 0, slide: 0, scroll: 0 }))
  let opener: HTMLElement,
    snapshot: Snapshot,
    expanded = false,
    closing = false,
    index = -1
  let tick = (_dt: number) => {},
    cleanup = () => {}
  let x = -250,
    y = -250,
    redraw = false
  let amount = 0,
    animating = false
  const root = document.documentElement
  function clearGlass() {
    root.classList.remove('under-glass')
    root.style.removeProperty('--source')
    root.style.removeProperty('--dim')
    root.style.removeProperty('--softness')
    dialog.classList.remove('membrane')
    animating = false
  }
  const resize = new ResizeObserver(() => {
    redraw = true
  })
  // Keep the specular patch on the dialog surface, away from the frozen scene input.
  dialog.addEventListener('pointermove', (e) => {
    if (index < 0 || host.reduce() || closing || e.pointerType !== 'mouse') return
    x = e.clientX
    y = e.clientY
    redraw = true
    const rect = dialog.getBoundingClientRect()
    dialog.style.setProperty('--shine-x', (100 * (e.clientX - rect.left)) / rect.width + '%')
    dialog.style.setProperty('--shine-y', (100 * (e.clientY - rect.top)) / rect.height + '%')
  })
  let passage: Animation | undefined
  function enlarge(open: boolean, complete: () => void) {
    const prior = passage
    const start = prior ? getComputedStyle(dialog).clipPath : null
    prior?.cancel()
    const anchor = opener.querySelector('img') ?? opener
    const b = anchor.getBoundingClientRect(),
      box = dialog.getBoundingClientRect()
    const x = b.left - box.left + b.width * 0.5,
      y = b.top - box.top + b.height * 0.5
    const dx = box.width * 0.5 - x,
      dy = box.height * 0.5 - y
    // Expand around the selected image. A different x/y trajectory
    // lets the near shoulder reach the screen edge before the far one.
    const frames = Array.from({ length: 15 }, (_, i) => {
      const t = (open ? i : 14 - i) / 14,
        u = t * t * (3 - 2 * t)
      const ax = x + dx * u,
        ay = y + dy * u
      const r = b.width * 0.46 + (box.width * 0.829 - b.width * 0.46) * u
      const h = b.height * 0.361 + (box.height * 0.846 - b.height * 0.361) * u
      return {
        clipPath: `ellipse(${r * (0.43 + 0.57 * t)}px ${h * (0.288 + 0.712 * u)}px at ${ax}px ${ay}px)`,
      }
    })
    if (start && start !== 'none') frames[0].clipPath = start
    const anim = dialog.animate(frames, {
      duration: open ? 604 : 431,
      easing: 'cubic-bezier(.32,.04,.23,.997)',
    })
    passage = anim
    anim.onfinish = () => {
      if (passage !== anim) return
      passage = undefined
      complete()
    }
  }
  const body = () => dialog.querySelector<HTMLElement>('.inside')!
  function transition(open: boolean, complete: () => void) {
    if (host.reduce()) {
      complete()
      return
    }
    if (dialog.classList.contains('experiment')) {
      try {
        enlarge(open, complete)
      } catch {
        complete()
      }
      return
    }
    const finishWithoutGlass = () => {
      clearGlass()
      tick = () => {}
      complete()
    }
    try {
      if (open) {
        amount = 0
        if (!host.capture()) return finishWithoutGlass()
        dialog.classList.add('membrane')
        root.classList.add('under-glass')
        resize.observe(dialog)
      } else if (!dialog.classList.contains('membrane')) return finishWithoutGlass()
      const from = opener.getBoundingClientRect()
      animating = true
      tick = (dt) => {
        if (!animating && !redraw) return
        redraw = false
        if (host.reduce()) return finishWithoutGlass()
        amount = Math.max(0, Math.min(1, amount + (open ? dt / 0.85 : -dt / 0.6)))
        try {
          if (!host.panel(from, dialog.getBoundingClientRect(), amount, index, x, y))
            return finishWithoutGlass()
        } catch {
          return finishWithoutGlass()
        }
        root.style.setProperty('--source', String(1 - ease(amount, 0.052, 0.202)))
        root.style.setProperty('--dim', String(1 - ease(amount, 0.166, 0.723) * 0.819))
        root.style.setProperty('--softness', 3.65 * ease(amount, 0.163, 0.558) + 'px')
        dialog.style.setProperty('--title', String(ease(amount, 0.641, 0.814)))
        dialog.style.setProperty('--read', String(ease(amount, 0.715, 0.911)))
        dialog.style.setProperty('--progress', String(amount))
        if (open ? amount === 1 : amount === 0) {
          animating = false
          complete()
        }
      }
      tick(0)
    } catch {
      finishWithoutGlass()
    }
  }
  function show(button: HTMLElement, title: string, html: string) {
    opener = button
    snapshot = host.freeze()
    dialog.innerHTML = `<div class="bar"><h2 id="modal-title">${title}</h2><button autofocus aria-label="Close" data-op="close">×</button></div>${html}`
    document.documentElement.classList.add('locked')
    dialog.showModal()
    transition(true, () => {})
  }
  function finish() {
    passage?.cancel()
    passage = undefined
    resize.disconnect()
    clearGlass()
    x = y = -250
    tick = () => {}
    dialog.close()
    delete dialog.dataset.exhibit
    dialog.classList.remove('experiment', 'expanded')
    dialog.replaceChildren()
    dialog.removeAttribute('style')
    delete dialog.dataset.project
    document.documentElement.classList.remove('locked')
    host.resume(snapshot)
    opener.focus({ preventScroll: true })
    closing = false
    index = -1
  }
  function close() {
    if (closing) return
    if (expanded) {
      expanded = false
      render()
      dialog.querySelector<HTMLButtonElement>('[data-op="expand"]')?.focus()
      return
    }
    closing = true
    if (index >= 0) memory[index].scroll = body().scrollTop
    cleanup()
    tick = () => {}
    transition(false, finish)
  }
  function interrupt() {
    if (!dialog.open) return
    expanded = false
    if (!closing) cleanup()
    tick = () => {}
    finish()
  }
  function render() {
    const m = memory[index],
      desc = descriptions[index]
    const tabs = dialog.querySelectorAll<HTMLButtonElement>('[role=tab]')
    tabs.forEach((b, i) => {
      b.ariaSelected = String(i === m.tab)
      b.tabIndex = i === m.tab ? 0 : -1
    })
    body().setAttribute('aria-labelledby', 'tab' + m.tab)
    const media = `<figure><div class="art ${m.slide ? 'detail' : ''}"><img alt="${desc[1]}" src="/fallbacks/${['earth', 'thawline', 'ai', 'verdant'][index]}.webp"></div><figcaption>Illustrative concept · ${m.slide ? 'Detail' : 'Wide view'} · Original project media pending</figcaption></figure>`
    body().innerHTML = [
      `${media}<h3>${desc[0]}</h3><p>${desc[1]}</p><p>Project contribution, features and status await confirmation.</p>`,
      `<h3>Inside the illustration</h3><p>${desc[2]}</p><p>Built for this portfolio with Three.js and WebGL2. Project technologies, design decisions, challenges and limitations await verification.</p>`,
      `<div class="controls"><button data-op="prev">← Previous</button><span aria-live="polite">${m.slide + 1} / 2</span><button data-op="next">Next →</button><button data-op="expand">${expanded ? 'Back to gallery' : 'Expand'}</button></div>${media}`,
    ][m.tab]
    dialog.classList.toggle('expanded', expanded)
  }
  function project(button: HTMLButtonElement, i: number) {
    index = i
    dialog.dataset.project = String(i)
    const m = memory[i]
    show(
      button,
      button.closest('section')!.querySelector('h2')!.textContent!,
      `<div role="tablist" aria-label="Project details">${['Overview', 'Engineering', 'Gallery'].map((t, j) => `<button id="tab${j}" role="tab" aria-controls="inside" data-tab="${j}">${t}</button>`).join('')}</div><div class="inside" id="inside" role="tabpanel" tabindex="0"></div>`,
    )
    render()
    body().scrollTop = m.scroll
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.onclick = (e) => {
    const button = (e.target as Element).closest('button')
    if (!button || closing) return
    const { op, tab } = button.dataset
    if (op === 'close') {
      close()
      return
    }
    if (index < 0 || (animating && amount < 0.73)) return
    const m = memory[index]
    if (tab) {
      m.tab = +tab
      expanded = false
    } else if (op === 'expand') expanded = !expanded
    else if (op) m.slide = 1 - m.slide
    else return
    render()
    if (!host.reduce())
      body().animate(
        [
          { clipPath: 'ellipse(12% 4% at 36% 0%)', opacity: 0.46 },
          { clipPath: 'ellipse(128% 128% at 36% 0%)', opacity: 1 },
        ],
        { duration: 322, easing: 'cubic-bezier(.18,.69,.31,1)' },
      )
    body().scrollTop = 0
    if (op) dialog.querySelector<HTMLElement>('[data-op=' + op + ']')?.focus()
  }
  dialog.onkeydown = (e) => {
    const el = e.target as HTMLElement
    if (el.dataset.tab && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      const next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? 2
            : (+el.dataset.tab + (e.key === 'ArrowRight' ? 1 : 2)) % 3
      const target = dialog.querySelector<HTMLButtonElement>('#tab' + next)!
      e.preventDefault()
      target.focus()
      target.click()
    }
  }
  document.querySelectorAll<HTMLButtonElement>('.explore').forEach((b, i) => {
    b.hidden = false
    b.onclick = () => project(b, i)
  })
  let deck: number[] = []
  const generation = new Session()
  function experiment(button: HTMLElement, id: number) {
    const current = generation.begin()
    dialog.classList.add('experiment')
    dialog.dataset.exhibit = String(id + 1).padStart(2, '0')
    show(button, exhibits[id], '<div class="inside"></div>')
    cleanup = () => {
      generation.cancel()
    }
    import('../labs/host')
      .then(({ mount }) => {
        if (!current()) return
        const lab = mount(body(), id, host.reduce(), host.gpu())
        tick = lab.tick
        cleanup = () => {
          generation.cancel()
          lab.dispose()
        }
      })
      .catch(() => {
        if (current()) body().textContent = 'Experiment unavailable. Close and retry.'
      })
  }
  const gallery = document.querySelector('#gallery')!
  exhibits.forEach((name, i) => {
    const el = document.createElement('button')
    el.className = 'exhibit'
    el.innerHTML = `<img loading="lazy" src="/fallbacks/lab${i}.webp" alt=""><span>0${i + 1} — ${name} →</span>`
    el.onpointermove = (e) => {
      if (host.reduce() || e.pointerType !== 'mouse') return
      const box = el.getBoundingClientRect()
      el.style.setProperty('--lens-x', e.clientX - box.left + 'px')
      el.style.setProperty('--lens-y', e.clientY - box.top + 'px')
      el.style.setProperty('--pull-x', ((e.clientX - box.left) / box.width - 0.5) * 7 + '%')
      el.style.setProperty('--pull-y', ((e.clientY - box.top) / box.height - 0.5) * 8 + '%')
    }
    el.onclick = () => experiment(el, i)
    gallery.append(el)
  })
  const surprise = document.querySelector<HTMLButtonElement>('#surprise')!
  surprise.onclick = () => {
    if (!deck.length) deck = shuffle(8)
    experiment(surprise, deck.pop()!)
  }
  return {
    interrupt,
    get restoring() {
      return closing
    },
    get open() {
      return dialog.open
    },
    tick(dt: number) {
      tick(dt)
    },
  }
}
