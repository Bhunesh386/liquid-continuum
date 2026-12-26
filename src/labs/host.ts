import { clamp } from '../timeline'
import { specs, type Controls, type Lab } from './catalog'
import type { WebGLRenderer } from 'three'
export function mount(panel: HTMLElement, i: number, paused: boolean, gpu?: WebGLRenderer) {
  const [help, action, modes, defaults] = specs[i]
  const mobile = innerWidth < 720
  panel.innerHTML = `<div class="field"><canvas width="${mobile ? 540 : 900}" height="520" tabindex="0" aria-label="${help} Arrow keys move. Enter applies."></canvas></div>
 <p class="help">${help} Arrows move the cursor. Enter applies.</p>
 <div class="controls"><button id="apply">${action}</button>
 ${modes.length ? '<select aria-label="Mode">' + modes.map((m) => '<option>' + m + '</option>').join('') + '</select>' : ''}
 ${i === 7 ? '<button id="select">Select next</button><button id="throw">Throw</button>' : ''}
 ${i === 4 ? '<button id="clear">Clear</button>' : ''}
 <button id="toggle"></button><button id="step">Step</button><button id="reset">Reset</button></div>
 <div class="knobs">${Object.entries(defaults)
   .map(
     ([label, value]) =>
       `<label>${label}<input type="range" name="${label}" value="${value}"></label>`,
   )
   .join('')}</div>
 <p role="status">Loading experiment…</p>`
  const canvas = panel.querySelector('canvas')!,
    ctx = canvas.getContext('2d')!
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
  }
  let ring = 1,
    tapX = 0,
    tapY = 0
  let lab: Lab | undefined,
    live = true,
    acc = 0,
    dirty = true
  const button = (name: string) => panel.querySelector<HTMLButtonElement>('#' + name)!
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
    if (!drag && (i === 3 || i === 5)) c.seed++
    if (i === 6 && !drag) {
      c.x = (c.x + 0.23) % 1
      c.y = (c.y + 0.27) % 1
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
    apply()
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
  button('reset').onclick = () => {
    c.x = c.y = 0.5
    ring = 1
    c.seed = 17
    c.down = false
    setMode(0)
    c.values = { ...defaults }
    panel.querySelectorAll('input').forEach((el) => (el.value = String(defaults[el.name])))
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
    if (el instanceof HTMLInputElement) c.values[el.name] = +el.value
    dirty = true
  }
  function move(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    c.x = clamp((e.clientX - box.left) / box.width)
    c.y = clamp((e.clientY - box.top) / box.height)
    dirty = true
  }
  canvas.onpointerdown = (e) => {
    c.down = true
    canvas.setPointerCapture(e.pointerId)
    move(e)
    apply()
  }
  canvas.onpointermove = (e) => {
    move(e)
    if (c.down && ![2, 7].includes(i)) apply(true)
  }
  canvas.onlostpointercapture = canvas.onpointercancel = () => {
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
    e.preventDefault()
    c.x = clamp(c.x + (e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowLeft' ? -0.05 : 0))
    c.y = clamp(c.y + (e.key === 'ArrowDown' ? 0.05 : e.key === 'ArrowUp' ? -0.05 : 0))
    dirty = true
  }
  async function load() {
    if (i === 7) return (await import('./physics')).create(c)
    if (i === 4) return (await import('./fluid')).create(c)
    if (i === 2) return (await import('./gravity')).create(c)
    if (i === 1) return (await import('./particles')).create(c)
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
      msg.textContent = ''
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
        acc = Math.min(0.05, acc + dt)
        while (acc >= 1 / 60) {
          ring = Math.min(1, ring + 1 / 32)
          lab.step(1 / 60)
          acc -= 1 / 60
          dirty = true
        }
      }
      if (!dirty) return
      ctx.fillStyle = '#020a11'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.save()
      lab.draw()
      ctx.restore()
      if (ring < 1 && !paused) {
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
      if (document.activeElement === canvas) {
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
