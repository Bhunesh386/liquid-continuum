import * as T from 'three'
import { clamp } from '../timeline'
import type { Controls, Lab } from './catalog'
import { release } from '../scenes/common'
import { field } from './view'
import { landscape, range } from './range'
import { liquid, rosette, weft } from './figures'

export { landscape }

export function create(c: Controls, index: number, gpu?: T.WebGLRenderer): Lab {
  const {
    ctx: g,
    canvas: { width: w, height: h },
  } = c
  const aspect = w / h
  const render = gpu ? field(c, gpu) : null
  const camera = new T.OrthographicCamera(-aspect, aspect, 1, -1, 0.01, 12)
  camera.position.z = 4
  const scene = new T.Scene()
  const glass = gpu && index === 0 ? liquid(c, aspect) : null
  const study = !gpu
    ? null
    : (glass ??
      (index === 3 ? rosette(c, aspect) : index === 5 ? range(c, aspect) : weft(c, aspect)))
  if (study) scene.add(study.mesh)
  let yaw = 0,
    pitch = 0,
    time = 0,
    ripple = 1,
    bend = 0,
    last = ''
  let heights: Float32Array = new Float32Array(0)
  const n = 96
  function fallback() {
    const v = c.values,
      diameter = Math.min(w, h)
    if (index === 5 && last !== c.seed + ',' + v.Roughness) {
      heights = landscape(n, c.seed, v.Roughness)
      last = c.seed + ',' + v.Roughness
    }
    g.lineWidth = index === 0 ? 1 + v.Thickness * 0.142 : 1.462
    for (let j = 0; j < 64; j++) {
      g.strokeStyle = ['#8fdaff', '#d9dfe3', '#358aff'][c.mode]
      g.globalAlpha = 0.314 + 0.569 * (1 + Math.cos(j * 0.222)) * 0.5
      g.beginPath()
      for (let i = 0; i < 220; i++) {
        const a = i / 219,
          t = a * 6.2831853,
          b = j / 64
        if (index === 0) {
          const x = Math.sin(t) * 0.421
          const y = Math.sin(2 * t) * (0.143 + 0.085 * b) + 0.07 * Math.sin(t + 0.34)
          const d = Math.hypot(x - c.x + 0.5, y - c.y + 0.5)
          const wave = 0.047 * (1 - ripple) * Math.sin(d * 29 - 13 * ripple)
          g.lineTo(
            w / 2 + diameter * (x + 0.174 * (c.x - 0.5) * bend + wave),
            h / 2 + diameter * (y + wave + 0.028 * Math.cos(time + 4 * t + 3 * b)),
          )
        } else if (index === 3) {
          const phase = t * 2 + v.Rotation * 0.06283 + time * 0.154 + yaw + b * 0.17
          const r =
            diameter *
            (0.24 +
              Math.sin(t * (3 + 2 * Math.round(v.Symmetry * 0.04)) + c.seed + b) *
                (0.064 + 0.001 * v.Twist))
          g.lineTo(
            w / 2 + Math.cos(phase) * r,
            h / 2 +
              Math.sin(phase) * r * Math.cos(pitch) +
              Math.sin(t * (1 + Math.round(v.Frequency * 0.09)) + time) * diameter * 0.061,
          )
        } else if (index === 5) {
          const value =
            heights[
              Math.floor(b * n) * n + (Math.floor(a * (n - 1) + v.Rotation + (yaw + 20) * 4) % n)
            ]
          g.lineTo(
            w / 2 + diameter * (a - 0.5),
            h * 0.327 + b * h * 0.575 - h * 0.0026 * Math.max(v.Water, value * v.Elevation),
          )
        } else
          g.lineTo(
            a * w,
            b * h + v.Distortion * Math.sin(11 * a + time + b + c.x * 4) * (0.2 + v.Light * 0.008),
          )
      }
      g.stroke()
    }
  }
  return {
    act(drag) {
      if (drag && (index === 3 || index === 5)) {
        yaw += (c.dx ?? 0) * 4.7
        pitch = clamp(
          pitch + (c.dy ?? 0) * 3.1,
          index === 5 ? -0.334 : -1.8,
          index === 5 ? 0.469 : 1.8,
        )
      }
      glass?.act(drag)
      if (!drag) ripple = 0
      bend = 1
    },
    reset() {
      time = yaw = pitch = bend = 0
      ripple = 1
      glass?.reset()
    },
    step(dt) {
      time += dt
      glass?.step(dt)
      ripple = Math.min(1, ripple + dt)
      bend = c.down ? 1 : bend * Math.exp(-dt * 12)
    },
    draw() {
      if (!study || !render || gpu?.getContext().isContextLost()) {
        fallback()
        return
      }
      study.draw(time, yaw, pitch)
      render(scene, camera)
    },
    dispose() {
      if (study && 'dispose' in study) study.dispose()
      release(scene)
    },
  }
}
