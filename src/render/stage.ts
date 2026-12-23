import * as T from 'three'
import { sculpture } from './optics'
import { ease, type Pose } from '../timeline'
import type { Input } from './input'
export interface Pack {
  apply(pose: Pose, aspect: number, mobile: boolean, time: number, level: number): void
  dispose(): void
  mesh: T.Object3D
  camera?: T.Camera
}
const factories: Record<string, (signal: AbortSignal) => Promise<Pack>> = {
  signature: () => import('../scenes/signature').then((m) => m.signature()),
  canyon: (signal) => import('../scenes/canyon').then((m) => m.canyon(signal)),
  neural: () => import('../scenes/neural').then((m) => m.neural()),
  islands: (signal) => import('../scenes/islands').then((m) => m.islands(signal)),
  particles: () => import('../scenes/particles').then((m) => m.particles()),
  orbit: (signal) => import('../scenes/orbit').then((m) => m.orbit(signal)),
}
function requested({ s, p }: Pose) {
  if (s === 1 || s === 2 || (s === 3 && p < 0.56)) return 'orbit'
  if (s === 3 || s === 4 || s === 5 || (s === 6 && p < 0.48)) return 'canyon'
  if (s === 6 || s === 7 || (s === 8 && p < 0.55)) return 'neural'
  if (s === 8 || s === 9 || (s === 10 && p < 0.66)) return 'islands'
  if (s === 10 || (s === 12 && p < 0.48)) return 'particles'
  if ((s >= 12 && s < 16) || (s === 16 && p < 0.51)) return 'signature'
  return ''
}
export function stage(canvas: HTMLCanvasElement, fail: () => void) {
  const mask = document.createElement('div')
  mask.id = 'mask'
  canvas.before(mask)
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
  const glass = sculpture()
  let transmission: T.WebGLRenderTarget | undefined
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
    transmission.setSize(w, h)
    // Downsample the rendered planet without a GPU readback or a second scene pass.
    const gl = renderer.getContext() as WebGL2RenderingContext
    renderer.setRenderTarget(transmission)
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
    return transmission.texture
  }
  const packs = new Map<string, Pack>()
  const pending = new Map<string, AbortController>()
  let size = ''
  function load(id: string) {
    if (!id || packs.has(id) || pending.has(id)) return
    const controller = new AbortController()
    pending.set(id, controller)
    factories[id](controller.signal)
      .then((pack) => {
        if (controller.signal.aborted) pack.dispose()
        else packs.set(id, pack)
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
  function frame(pose: Pose, intro: number, time: number, input: Input, level: number) {
    const { s, p } = pose,
      w = innerWidth / innerHeight,
      m = w < 0.95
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
    const id = requested(pose)
    const pre = s === 0 && p < 0.25 ? '' : requested({ ...pose, s: Math.min(17, s + 1), p: 0.5 })

    for (const n of new Set([...pending.keys(), ...packs.keys()]))
      if (n !== id && n !== pre) release(n)
    load(id)
    if (s > 0 || p > 0.25) load(pre)
    const pack = packs.get(id)
    if (id && !pack) return false
    renderer.info.reset()
    renderer.setClearColor(0, 0)
    renderer.clear()
    const seam = (
      { 3: 0.56, 6: 0.48, 8: 0.55, 10: 0.66, 12: 0.48, 16: 0.51 } as Record<number, number>
    )[s]
    const veil = seam ? 1 - Math.min(1, Math.max(0, (Math.abs(p - seam) - 0.025) * 5)) : 0
    canvas.style.opacity = String(1 - veil)
    mask.dataset.seam = String(s)
    mask.style.opacity = String(veil)
    mask.style.transform = 'scale(' + (1 + veil * 0.3) + ')'
    // Each veil blends from and to the exact CSS paper or ink at the adjoining hold.
    const paper = new T.Color(0xf5f5f2),
      ink = new T.Color(0x080a0c)
    const base =
      s === 12
        ? ink.lerp(paper, ease(p, 0.19, 0.81))
        : s === 16
          ? paper.lerp(ink, ease(p, 0.2, 0.8))
          : s === 10
            ? ink
            : s === 3
              ? new T.Color(0xd9eff7)
              : s === 6
                ? new T.Color(0x86dfff)
                : s === 8
                  ? new T.Color(0xc8efff)
                  : null
    document.documentElement.style.setProperty('--sky', base ? '#' + base.getHexString() : '')
    if (pack) {
      pack.apply(pose, w, m, time, level)
      renderer.render(pack.mesh, pack.camera ?? camera)
    }
    const lens = captureTransmission(
      id === 'orbit' && pose.orbit > 0.1 && pose.descent < 0.53 ? level : 0,
      m,
    )
    glass.transmission(lens, lens ? ease(pose.orbit, 0.16, 0.44) : 0)
    if (s <= 2 || (s === 3 && p < 0.53) || s >= 16) {
      glass.apply(pose, w, m, intro, time, input, level)
      renderer.clearDepth()
      renderer.render(glass.group, camera)
    }
    canvas.dataset.pack = id || 'studio'
    return true
  }
  return {
    frame,
    sync: glass.sync,
    renderer,
    reset() {
      for (const id of [...pending.keys(), ...packs.keys()]) release(id)
      captureTransmission(0, false)
      size = ''
    },
  }
}
