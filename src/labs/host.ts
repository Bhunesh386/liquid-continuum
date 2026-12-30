import { clamp } from '../timeline'
import { specs, type Controls, type Lab } from './catalog'
import type { WebGLRenderer } from 'three'
export function mount(panel: HTMLElement, i: number, paused: boolean, gpu?: WebGLRenderer) {
  const [help, action, modes, defaults] = specs[i]
  const mobile = innerWidth < 720
  const orbit = i === 3 || i === 5
  panel.innerHTML = `<div class="field"><canvas width="${mobile ? 540 : 900}" height="520" tabindex="0" aria-label="${help} Arrow keys move. Enter applies."></canvas></div>
 <div class="tools"><p class="help">${help} <span>Arrows move the cursor. Enter applies.</span></p>
 <div class="controls"><button id="apply">${action}</button>
 ${modes.length ? '<select aria-label="Mode">' + modes.map((m) => '<option>' + m + '</option>').join('') + '</select>' : ''}
 ${i === 7 ? '<button id="select">Select next</button><button id="throw">Throw</button>' : ''}
 ${i === 4 ? '<button id="clear">Clear</button>' : ''}
 ${orbit ? '<button id="turnL" aria-label="Rotate left">↶</button><button id="turnR" aria-label="Rotate right">↷</button>' : ''}
 <button id="toggle"></button><button id="step">Step</button><button id="reset">Reset</button></div>
 <div class="knobs">${orbit ? '<label class="seed">Seed<input name="seed" type="number" min="1" max="9999" step="1" value="17"></label>' : ''}${Object.entries(
   defaults,
 )
   .map(
     ([label, value]) =>
       `<label>${label}<input type="range" name="${label}" value="${value}"></label>`,
   )
   .join('')}</div>
 <p role="status">Loading experiment…</p></div>`
  const canvas = panel.querySelector('canvas')!,
    ctx = canvas.getContext('2d')!
  const bar = panel.parentElement?.querySelector('.bar')
  const title = bar?.querySelector('h2')
  if (title) title.dataset.index = String(i + 1).padStart(2, '0')
  const resetButton = panel.querySelector<HTMLButtonElement>('#reset')!
  if (bar) bar.insertBefore(resetButton, bar.lastElementChild)
  // Match the art surface to the actual usable field, including the
  // portrait shelf and the height of this experiment's controls.
  const width = canvas.offsetWidth || 900,
    height = canvas.offsetHeight || 520
  const density = Math.min(devicePixelRatio, 1.5, (mobile ? 984 : 1590) / Math.max(width, height))
  canvas.width = Math.round(width * density)
  canvas.height = Math.round(height * density)
  const c: Controls = {
    canvas,
    ctx,
    mobile,
    mode: 0,
    values: { ...defaults },
    seed: 17,
    x: 0.5,
    y: 0.5,
    down: false,
    reveal: paused ? 1 : 0,
  }
  let ring = 1,
    tapX = 0,
    tapY = 0
  let lab: Lab | undefined,
    live = true,
    acc = 0,
    dirty = true
  const button = (name: string) => panel.querySelector<HTMLButtonElement>('#' + name)!
  const seed = panel.querySelector<HTMLInputElement>('input[name=seed]')
  const msg = panel.querySelector<HTMLElement>('[role=status]')!
  const mode = panel.querySelector('select')
  const label = () => {
    button('toggle').textContent = paused ? 'Resume' : 'Pause'
  }
  label()
  const setMode = (n: number) => {
    c.mode = n
    if (mode) mode.selectedIndex = n
  }
  function apply(drag = false) {
    if (!lab) return
    if (!drag && seed) {
      c.seed = (c.seed % 9999) + 1
      seed.value = String(c.seed)
    }
    if (!drag && !paused) {
      ring = 0
      tapX = c.x
      tapY = c.y
    }
    lab.act(drag)
    dirty = true
  }
  button('apply').onclick = () => {
    if (i === 7) setMode(0)
    if (i === 6) {
      c.x = (c.x + 0.23) % 1
      c.y = (c.y + 0.27) % 1
    }
    apply()
  }
  if (orbit)
    for (const [id, sign] of [
      ['turnL', -1],
      ['turnR', 1],
    ] as const)
      button(id).onclick = () => {
        c.dx = sign * 0.072
        c.dy = 0
        apply(true)
      }
  if (seed)
    seed.onblur = () => {
      seed.value = String(c.seed)
    }
  button('toggle').onclick = () => {
    paused = !paused
    label()
    acc = 0
  }
  button('step').onclick = () => {
    paused = true
    label()
    lab?.step(1 / 60)
    dirty = true
  }
  resetButton.onclick = () => {
    c.x = c.y = 0.5
    ring = 1
    c.seed = 17
    c.hover = false
    c.dx = c.dy = 0
    c.reveal = 1
    c.down = false
    setMode(0)
    c.values = { ...defaults }
    panel
      .querySelectorAll('input')
      .forEach((el) => (el.value = String(el === seed ? c.seed : defaults[el.name])))
    lab?.reset()
    dirty = true
    acc = 0
  }
  if (i === 4)
    button('clear').onclick = () => {
      c.mode = 1
      apply()
      c.mode = 0
    }
  if (i === 7) {
    button('select').onclick = () => {
      c.mode = 3
      apply()
      setMode(1)
    }
    button('throw').onclick = () => {
      setMode(2)
      apply()
    }
  }
  if (mode)
    mode.onchange = () => {
      c.mode = mode.selectedIndex
      dirty = true
    }
  panel.oninput = (e) => {
    const el = e.target
    if (el instanceof HTMLInputElement) {
      if (el === seed) {
        if (el.value && el.validity.valid) c.seed = el.valueAsNumber
      } else c.values[el.name] = +el.value
    }
    dirty = true
  }
  function move(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    const x = clamp((e.clientX - box.left) / box.width),
      y = clamp((e.clientY - box.top) / box.height)
    c.dx = c.hover ? x - c.x : 0
    c.dy = c.hover ? y - c.y : 0
    c.x = x
    c.y = y
    c.hover = true
    dirty = true
  }
  canvas.onpointerleave = () => {
    if (!c.down) c.hover = false
  }
  canvas.onpointerdown = (e) => {
    c.down = true
    canvas.setPointerCapture(e.pointerId)
    move(e)
    c.dx = c.dy = 0
    apply(orbit || i === 6)
  }
  canvas.onpointermove = (e) => {
    move(e)
    if (c.down && ![1, 2, 7].includes(i)) apply(true)
  }
  canvas.onpointerup = (e) => {
    move(e)
    c.down = false
    if (e.pointerType !== 'mouse') c.hover = false
    lab?.release?.()
    dirty = true
  }
  canvas.onlostpointercapture = canvas.onpointercancel = () => {
    if (c.down) {
      c.hover = false
      lab?.cancel?.()
    }
    c.down = false
    dirty = true
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      apply()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    c.hover = true
    e.preventDefault()
    c.dx = e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowLeft' ? -0.05 : 0
    c.dy = e.key === 'ArrowDown' ? 0.05 : e.key === 'ArrowUp' ? -0.05 : 0
    c.x = clamp(c.x + c.dx)
    c.y = clamp(c.y + c.dy)
    if (orbit) apply(true)
    dirty = true
  }
  async function load() {
    if (i === 7) return (await import('./physics')).create(c)
    if (i === 4) return (await import('./fluid')).create(c, gpu)
    if (i === 2) return (await import('./gravity')).create(c, gpu)
    if (i === 1) return (await import('./particles')).create(c, gpu)
    const optical = await import('./optical')
    if (!live) return
    return optical.create(c, i, gpu)
  }
  load()
    .then((result) => {
      if (!live) {
        result?.dispose?.()
        return
      }
      lab = result
      lab?.reset()
      msg.textContent = canvas.dataset.detail === 'simplified' || !gpu ? 'Simplified view' : ''
      dirty = true
      canvas.dataset.ready = 'true'
    })
    .catch((e) => {
      console.error(e)
      msg.textContent = 'Unable to load. Close and reopen to retry.'
    })
  return {
    tick(dt: number) {
      if (!lab) return
      if (!paused) {
        c.reveal = Math.min(1, (c.reveal ?? 1) + dt / 0.937)
        acc = Math.min(0.05, acc + dt)
        while (acc >= 1 / 60) {
          ring = Math.min(1, ring + 1 / 32)
          lab.step(1 / 60)
          acc -= 1 / 60
          dirty = true
        }
      }
      if (!dirty) return
      ctx.fillStyle = '#03070a'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.save()
      lab.draw()
      ctx.restore()
      if (i === 7 && ring < 1 && !paused) {
        ctx.beginPath()
        ctx.arc(
          tapX * canvas.width,
          tapY * canvas.height,
          11 + 74 * (1 - (1 - ring) ** 3),
          0,
          Math.PI * 2,
        )
        ctx.strokeStyle = `rgba(162,230,255,${(1 - ring) ** 2})`
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
      if (i === 1 && (c.hover || c.down)) {
        const x = c.x * canvas.width,
          y = c.y * canvas.height
        ctx.save()
        ctx.lineWidth = 1.6 * density
        ctx.strokeStyle = '#a9e7ff'
        ctx.shadowColor = '#004cff'
        ctx.shadowBlur = 14 * density
        ctx.beginPath()
        ctx.moveTo(x - 14 * density, y)
        ctx.lineTo(x + 14 * density, y)
        ctx.moveTo(x, y - 14 * density)
        ctx.lineTo(x, y + 14 * density)
        ctx.stroke()
        ctx.stroke()
        ctx.restore()
      }
      if (document.activeElement === canvas && canvas.matches(':focus-visible')) {
        ctx.beginPath()
        ctx.arc(c.x * canvas.width, c.y * canvas.height, 11, 0, 7)
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      dirty = false
    },
    dispose() {
      live = false
      lab?.dispose?.()
      lab = undefined
    },
  }
}
