import { loupe } from './loupe'
import { meniscus } from './meniscus'
import { crossing, crossings } from './crossing'
import * as T from 'three'
import { cutGlass } from './crystal'
export { illuminate } from './crystal'
import { sculpture } from './optics'
import { ease, type Pose } from '../timeline'
import type { Input } from './input'
export interface Pack {
  apply(pose: Pose, aspect: number, mobile: boolean, time: number, level: number): void
  dispose(): void
  mesh: T.Object3D
  camera?: T.Camera
  mist?: T.Texture
  fracture?: T.Texture
  interact?(input: Input): void
  hit?(x: number, y: number): boolean
  sync?(): void
  prepare?(portrait: boolean, level: number): void
  pane?: { mesh: T.Object3D; view(tex: T.Texture | null): void }
  disc?: T.Vector3
  portal?: { surface: T.Mesh; plate(source: T.Texture, world: T.Texture | null): void }
}
const factories: Record<string, (signal: AbortSignal) => Promise<Pack>> = {
  signature: () => import('../scenes/signature').then((m) => m.signature()),
  canyon: (signal) => import('../scenes/canyon').then((m) => m.canyon(signal)),
  neural: (signal) => import('../scenes/neural').then((m) => m.neural(signal)),
  islands: (signal) => import('../scenes/islands').then((m) => m.islands(signal)),
  particles: () => import('../scenes/particles').then((m) => m.particles()),
  orbit: (signal) => import('../scenes/orbit').then((m) => m.orbit(signal)),
}
export function stage(canvas: HTMLCanvasElement, fail: () => void) {
  const blend = crossing()
  const holds = [
    '',
    'orbit',
    'orbit',
    '',
    'canyon',
    'canyon',
    '',
    'neural',
    '',
    'islands',
    '',
    'particles',
    '',
    'signature',
    'signature',
    'signature',
    '',
    '',
  ]
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.autoClear = false
  renderer.info.autoReset = false
  renderer.debug.onShaderError = (gl, prog, vs, fs) => {
    console.error(gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs))
    fail()
  }
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10)
  camera.position.z = 4
  const drawLens = loupe()
  const glass = sculpture()
  const panel = meniscus()
  let frozenView: T.Texture | null = null
  let transmission: T.WebGLRenderTarget | undefined
  let chamber: T.WebGLRenderTarget | undefined
  function captureTransmission(level: number, m: boolean) {
    if (!level) {
      transmission?.dispose()
      transmission = undefined
      return null
    }
    const scale = Math.min(
      level === 2 ? 0.75 : 0.5,
      (m ? 1024 : 1920) / Math.max(canvas.width, canvas.height),
    )
    const w = Math.max(1, Math.floor(canvas.width * scale)),
      h = Math.max(1, Math.floor(canvas.height * scale))
    transmission ??= new T.WebGLRenderTarget(w, h, { depthBuffer: false })
    const target = transmission
    target.setSize(w, h)
    // Downsample the rendered planet without a GPU readback or a second scene pass.
    const gl = renderer.getContext() as WebGL2RenderingContext
    renderer.setRenderTarget(target)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.blitFramebuffer(
      0,
      0,
      canvas.width,
      canvas.height,
      0,
      0,
      w,
      h,
      gl.COLOR_BUFFER_BIT,
      gl.LINEAR,
    )
    renderer.setRenderTarget(null)
    return target.texture
  }
  const packs = new Map<string, Pack>()
  const pending = new Map<string, AbortController>()
  let size = ''
  let linkedBlend = false
  function load(id: string, portrait: boolean, level: number) {
    if (!id || packs.has(id) || pending.has(id)) return
    const controller = new AbortController()
    pending.set(id, controller)
    factories[id](controller.signal)
      .then((pack) => {
        if (controller.signal.aborted) pack.dispose()
        else {
          packs.set(id, pack)
          // Start linking during the preceding reading zone. A cold jump
          // must not block input by synchronously querying incomplete links.
          if (renderer.extensions.has('KHR_parallel_shader_compile')) {
            // Construct tier-dependent geometry before asking Three to
            // compile. An empty pane otherwise links on its first draw.
            pack.prepare?.(portrait, level)
            const jobs = [renderer.compileAsync(pack.mesh, pack.camera ?? camera)]
            if (pack.portal) {
              jobs.push(renderer.compileAsync(pack.portal.surface, camera))
              // The portal also renders the network to a linear target. This
              // uses a different WebGL program key from the canvas variant.
              // Link it at the approach, without submitting a hidden frame.
              const previous = renderer.getRenderTarget()
              const probe = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
              try {
                renderer.setRenderTarget(probe)
                jobs.push(renderer.compileAsync(pack.mesh, pack.camera ?? camera))
              } finally {
                renderer.setRenderTarget(previous)
                probe.dispose()
              }
            }
            if (pack.pane) jobs.push(renderer.compileAsync(pack.pane.mesh, pack.camera ?? camera))
            // The first cloud crossing also needs the full-screen compositor.
            // Link it while preparing the globe, before the canyon is visible.
            if (!linkedBlend) {
              linkedBlend = true
              // Kick off the desktop panel link before the first Explore click.
              // Keep it out of the scene readiness gate and never draw a hidden frame.
              if (!portrait && innerWidth > 700) renderer.compile(panel.surface, camera)
              jobs.push(renderer.compileAsync(blend.surface, camera))
              // The ice sheet and chips are normally hidden in the studio.
              jobs.push(renderer.compileAsync(glass.group, camera))
            }
            return Promise.all(jobs).then(() => undefined)
          }
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          console.error(e)
          fail()
        }
      })
      .finally(() => {
        if (pending.get(id) === controller) pending.delete(id)
      })
  }
  function release(id: string) {
    pending.get(id)?.abort()
    pending.delete(id)
    packs.get(id)?.dispose()
    packs.delete(id)
  }
  const paper = new T.Color(0xf5f5f2),
    ink = new T.Color(0x080a0c),
    background = new T.Color()
  function frame(
    pose: Pose,
    intro: number,
    time: number,
    input: Input,
    level: number,
    passage = -1,
  ) {
    const { s, p } = pose,
      w = innerWidth / innerHeight,
      m = w < 0.95
    cutGlass.value = pose.desktop
    const dpr = Math.min(devicePixelRatio, [1, 1.5, 1.85][level])
    const next = [innerWidth, innerHeight, dpr].join()
    if (size !== next) {
      size = next
      renderer.setPixelRatio(dpr)
      renderer.setSize(innerWidth, innerHeight, false)
      camera.left = -w
      camera.right = w
      camera.updateProjectionMatrix()
      glass.sync()
    }
    const pair = crossings[s]
    const x = pair ? ease(p, pair[2], pair[3]) : 0
    const id = pair ? pair[x === 1 ? 1 : 0] : holds[s]
    const incoming = pair && x > 0 && x < 1 ? pair[1] : ''
    // Keep both sides of a crossing available for immediate scroll reversal.
    const near = pair ? (pair.slice(0, 2) as string[]) : [id]
    if (!pair) {
      const next = crossings[s + 1],
        prior = crossings[s - 1]
      if (s === 0 && (p > 0.18 || (pose.desktop && intro > 0.83))) near.push('orbit')
      if (next && p > 0.35) near.push(next[1])
      if (prior && p <= 0.35) near.push(prior[0])
    }
    for (const n of new Set([...pending.keys(), ...packs.keys()])) if (!near.includes(n)) release(n)
    for (const n of near) load(n, m, level)
    const pack = packs.get(id),
      other = packs.get(incoming)
    // Keep the last complete view until the visible pair can draw.
    // Constrain this gate to the two required packs. Speculative loads
    // must never gate the active scene or stop native scrolling.
    if ((id && (!pack || pending.has(id))) || (incoming && (!other || pending.has(incoming))))
      return false
    renderer.info.reset()
    renderer.setClearColor(0, 0)
    renderer.clear()
    const icePass = level > 0 && ((s === 5 && pose.drive > 0.572) || (s === 6 && p < 0.227))
    const throughIce = s === 6 && other && pack?.pane
    const networkPass =
      level > 0 && (s === 7 || (s === 6 && p > 0.52) || (s === 8 && !other && p < 0.216))
    const roadPass = level > 0 && ((s === 8 && p > 0.216) || s === 9 || s === 10 || s === 11)
    const ridgePass =
      level > 0 && (s === 12 || s === 13 || s === 14 || s === 15 || (s === 16 && p < 0.29))
    const stable =
      s === 0 || s === 2 || s === 4 || s === 7 || s === 9 || s === 13 || s === 15 || s === 17
    function draw(pack: Pack) {
      pack.apply(pose, w, m, time, level)
      pack.interact?.(input)
      // Once the ice fills the lens the network is the scene behind it.
      // Project the actual signal through the same fracture UVs. No terrain,
      // rover or separate full-screen transition is needed inside the ice.
      if (throughIce && pack.pane && pack !== other) {
        renderer.clearDepth()
        pack.pane.view(transmission?.texture ?? null)
        renderer.render(pack.pane.mesh, pack.camera ?? camera)
        return
      }
      renderer.render(pack.mesh, pack.camera ?? camera)
      if (pack.pane) {
        pack.pane.view(
          (icePass || networkPass || roadPass || ridgePass) && pack.pane.mesh.visible
            ? captureTransmission(level, m)
            : null,
        )
        renderer.render(pack.pane.mesh, pack.camera ?? camera)
      }
    }
    const base =
      s === 12
        ? background.copy(ink).lerp(paper, ease(p, 0.21, 0.85))
        : s === 16
          ? background.copy(paper).lerp(ink, ease(p, 0.13, 0.72))
          : s === 10
            ? ink
            : null
    document.documentElement.style.setProperty('--sky', base ? '#' + base.getHexString() : '')
    // Save the outgoing branches once for the moving plane of focus. The
    // full-resolution destination stays on the canvas behind the membrane.
    if (s === 8 && p > 0.018 && pack?.portal && pack.pane) {
      pack.apply(pose, w, m, time, level)
      // Build a focus pyramid from the real outgoing network. Drawing it
      // here also avoids copying sharp subpixel branches before filtering.
      const scale = Math.min(1, (m ? 896 : 1600) / Math.max(canvas.width, canvas.height))
      const width = Math.max(1, Math.floor(canvas.width * scale))
      const height = Math.max(1, Math.floor(canvas.height * scale))
      chamber ??= new T.WebGLRenderTarget(width, height, {
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
      })
      chamber.setSize(width, height)
      renderer.setRenderTarget(chamber)
      renderer.clear()
      renderer.render(pack.mesh, pack.camera ?? camera)
      renderer.setRenderTarget(null)
      const source = chamber.texture
      let world: T.Texture | null = null
      if (other) {
        renderer.clear()
        draw(other)
        world = level ? captureTransmission(level, m) : null
      }
      renderer.clearDepth()
      pack.portal.plate(source, world)
      renderer.render(pack.portal.surface, camera)
      pack.pane.view(level ? source : null)
      renderer.render(pack.pane.mesh, pack.camera ?? camera)
      canvas.dataset.pack = id
      return true
    }
    if (chamber) {
      chamber.dispose()
      chamber = undefined
    }
    // The two streams of water must stay under the nearer droplets.
    // Draw the spray over the landscape before sampling the live spiral
    // and knot. The falling sheet occludes the cliff before its release.
    if (s === 10 && other && pack) {
      draw(pack)
      renderer.clearDepth()
      draw(other)
      canvas.dataset.pack = id
      return true
    }
    // Keep the arriving room behind the converging particles. Refraction
    // then sees the field that actually reached the glass this frame.
    if (s === 12 && other?.pane && pack) {
      other.apply(pose, w, m, time, level)
      renderer.render(other.mesh, camera)
      draw(pack)
      other.pane.view(captureTransmission(level, m))
      renderer.render(other.pane.mesh, camera)
      canvas.dataset.pack = id
      return true
    }
    const composite = other && s !== 12
    if (composite) {
      draw(other)
      const destination = captureTransmission(throughIce && !level ? 0 : level === 2 ? 2 : 1, m)
      if (!throughIce && destination) {
        blend.configure(destination, s, x, w, pack?.mist)
        renderer.clear()
      }
    }
    if (pack) draw(pack)
    if (composite && !throughIce) {
      renderer.render(blend.surface, camera)
    } else if (other && !composite) draw(other)
    const ice = s === 3 || s === 4 || (s === 5 && pose.drive < 0.48)
    const lens =
      icePass || networkPass || roadPass || ridgePass || (composite && (!ice || !level))
        ? null
        : captureTransmission(ice || (id === 'orbit' && pose.orbit > 0.12) ? level : 0, m)
    glass.transmission(
      lens,
      lens ? ease(pose.orbit, 0.123, 0.218) * (0.54 + 0.46 * ease(pose.orbit, 0.42, 0.59)) : 0,
      pack?.disc,
      other?.fracture ?? pack?.fracture,
    )
    if (s <= 2 || ice || s === 17 || (s === 16 && p > 0.33)) {
      glass.apply(pose, w, m, intro, time, input, level, passage)
      renderer.clearDepth()
      renderer.render(glass.group, camera)
    }
    input.hit = stable
      ? s === 0 || s === 2 || s === 4 || s === 17
        ? glass.hit
        : pack?.hit
      : undefined
    if (stable && level > 0 && passage < 0) drawLens(renderer, camera, input)
    canvas.dataset.pack = id || 'studio'
    return true
  }
  return {
    frame,
    freezePanel(current: Pose, age: number, input: Input, level: number) {
      frozenView = null
      if (frame(current, 1, age, input, level))
        frozenView = captureTransmission(2, innerWidth < 700)
      return !!frozenView
    },
    panel(
      from: DOMRect,
      to: DOMRect,
      p: number,
      index: number,
      x: number,
      y: number,
      clock: number,
    ) {
      if (!frozenView) return false
      panel.shape(frozenView, from, to, p, index, x, y, clock)
      renderer.clear()
      renderer.render(panel.surface, camera)
      return true
    },
    sync() {
      glass.sync()
      for (const pack of packs.values()) pack.sync?.()
    },
    renderer,
    reset() {
      for (const id of [...pending.keys(), ...packs.keys()]) release(id)
      frozenView = null
      chamber?.dispose()
      chamber = undefined
      captureTransmission(0, false)
      linkedBlend = false
      size = ''
    },
  }
}
