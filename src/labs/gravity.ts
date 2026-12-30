import * as T from 'three'
import { clamp } from '../timeline'
import type { Controls, Lab } from './catalog'
import { dial, orrery, type Orbit } from './orrery'

type Body = Pick<Orbit, 'x' | 'y' | 'vx' | 'vy' | 'm'>
export function kick(bodies: Body[], dt: number) {
  for (const a of bodies)
    for (const b of bodies) {
      if (a === b) continue
      const dx = b.x - a.x,
        dy = b.y - a.y
      const force = (dt * 0.009 * b.m) / (dx * dx + dy * dy + 0.002) ** 1.5
      a.vx = clamp(a.vx + dx * force, -1, 1)
      a.vy = clamp(a.vy + dy * force, -1, 1)
    }
}
export function create(c: Controls, gpu?: T.WebGLRenderer): Lab {
  const g = c.ctx,
    map = dial(c)
  const { span, project, unproject, right, down, w, h } = map
  const limit = c.mobile ? 24 : 48
  const space = gpu ? orrery(c, gpu, map, limit) : null
  const bodies: Orbit[] = []
  let elapsed = 0,
    tick = 0,
    aim = false
  const start = new T.Vector2(),
    origin = new T.Vector2(),
    velocity = new T.Vector2()
  const p = new T.Vector3()
  function add(
    x: number,
    y: number,
    vx: number,
    vy: number,
    m: number,
    radius: number,
    surface: number,
  ) {
    if (bodies.length >= limit) bodies.splice(1, 1)
    bodies.push({
      x,
      y,
      vx,
      vy,
      m,
      radius,
      surface,
      head: 0,
      used: 0,
      trail: new Float32Array(256),
    })
  }
  function edge(a: Body, axis: T.Vector2, half: number) {
    const d = a.x * axis.x + a.y * axis.y,
      bound = Math.max(1, half * 0.968)
    if (Math.abs(d) < bound) return
    const inv = 1 / axis.lengthSq()
    const gap = (d - Math.sign(d) * bound) * inv
    const dot = a.vx * axis.x + a.vy * axis.y
    a.x -= axis.x * gap
    a.y -= axis.y * gap
    if (dot * d > 0) {
      a.vx -= axis.x * dot * 1.897 * inv
      a.vy -= axis.y * dot * 1.897 * inv
    }
  }
  function advance(system: Body[], dt: number) {
    kick(system, dt * 0.5)
    for (const a of system) {
      a.x += a.vx * dt
      a.y += a.vy * dt
      edge(a, right, 0.5 * w)
      edge(a, down, 0.5 * h)
    }
    kick(system, dt * 0.5)
  }
  function track(b: Orbit, x: number, y: number) {
    b.trail[b.head * 2] = x
    b.trail[b.head * 2 + 1] = y
    b.head = (b.head + 1) % 128
    b.used = Math.min(128, b.used + 1)
  }
  function launch() {
    unproject(start.x - 0.5 * w, start.y - 0.5 * h, origin)
    const dx = c.x * w - start.x,
      dy = c.y * h - start.y
    if (Math.hypot(dx, dy) > 6) unproject(dx, dy, velocity).multiplyScalar(2.61).clampLength(0, 1)
    else {
      const a = c.values.Angle * 0.06283185
      unproject(Math.cos(a), -Math.sin(a), velocity).setLength(c.values.Speed * 0.01)
    }
    const m = 0.039 + c.values.Mass * 0.013
    add(
      origin.x,
      origin.y,
      velocity.x,
      velocity.y,
      m,
      0.009 + 0.027 * Math.sqrt(m),
      (bodies.length % 2) + 1,
    )
    aim = false
  }
  function fallback() {
    for (const b of bodies) {
      project(b.x, b.y, p)
      g.beginPath()
      g.moveTo(p.x, p.y)
      for (let j = 0; j < b.used; j++) {
        const k = ((b.head - j + 127) % 128) * 2
        project(b.trail[k], b.trail[k + 1], p)
        g.lineTo(p.x, p.y)
      }
      g.strokeStyle = '#8ddaef8c'
      g.stroke()
    }
    for (const b of bodies) {
      project(b.x, b.y, p)
      const r = b.radius * span
      const lamp = g.createRadialGradient(p.x - r * 0.4, p.y - r * 0.4, 0, p.x, p.y, r)
      lamp.addColorStop(0, '#fff')
      lamp.addColorStop(0.34, b.surface ? '#84bddc' : '#ffe7ca')
      lamp.addColorStop(0.91, b.surface ? '#112430' : '#ba9081')
      lamp.addColorStop(1, '#fff')
      g.beginPath()
      g.arc(p.x, p.y, r, 0, Math.PI * 2)
      g.fillStyle = lamp
      g.fill()
    }
  }
  return {
    reset() {
      bodies.length = 0
      elapsed = tick = 0
      aim = false
      add(0, 0, 0, 0, 5, 0.063, 0)
      // Circular velocities use the softened law in kick. Cancel the
      // initial total momentum before sampling the pre-launch trails.
      for (const [r, theta, m, size, kind] of [
        [0.149, 2.94, 0.041, 0.009, 2],
        [0.242, 4.247, 0.066, 0.014, 2],
        [0.335, 5.63, 0.094, 0.018, 2],
        [0.461, 1.704, 0.134, 0.048, 1],
      ]) {
        const x = Math.cos(theta) * r,
          y = Math.sin(theta) * r
        const omega = Math.sqrt(0.045 / (r * r + 0.002) ** 1.5)
        add(x, y, -y * omega, x * omega, m, size, kind)
        bodies[0].vx += (y * omega * m) / 5
        bodies[0].vy -= (x * omega * m) / 5
      }
      const history = bodies.map((b) => ({ ...b }))
      for (let i = 127; i >= 0; i--) {
        for (let t = 0; t < 4; t++) advance(history, -1 / 60)
        for (const [j, b] of bodies.entries()) {
          b.used = 128
          b.trail[2 * i] = history[j].x
          b.trail[2 * i + 1] = history[j].y
        }
      }
    },
    act() {
      if (aim) return
      start.set(c.x * w, c.y * h)
      if (c.down) aim = true
      else launch()
    },
    release() {
      if (aim) launch()
    },
    cancel() {
      aim = false
    },
    step(dt) {
      if (tick++ % 4 === 0) for (const b of bodies) track(b, b.x, b.y)
      advance(bodies, dt)
      elapsed += dt
    },
    draw() {
      if (!space || gpu?.getContext().isContextLost()) fallback()
      else space.draw(bodies, elapsed)
      if (!aim) return
      const dx = w * c.x - start.x,
        dy = h * c.y - start.y
      const angle = Math.atan2(dy, dx),
        len = Math.hypot(dx, dy)
      g.translate(start.x, start.y)
      g.rotate(angle)
      g.strokeStyle = '#a9e7ff'
      g.lineWidth = 1.8
      g.fillStyle = '#f5f5f2'
      g.beginPath()
      g.arc(0, 0, span * (0.009 + 0.027 * Math.sqrt(0.039 + c.values.Mass * 0.013)), 0, Math.PI * 2)
      g.stroke()
      if (len > 6) {
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(len, 0)
        g.lineTo(len - 9, -4.8)
        g.moveTo(len, 0)
        g.lineTo(len - 9, 4.8)
        g.stroke()
      }
    },
    dispose() {
      space?.dispose()
      bodies.length = 0
    },
  }
}
