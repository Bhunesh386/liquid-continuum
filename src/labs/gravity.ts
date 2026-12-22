import { clamp } from '../timeline'
import type { Controls, Lab } from './catalog'
type Body = { x: number; y: number; vx: number; vy: number; m: number; trail: number[][] }
export function kick(bodies: Body[], dt: number) {
  for (const a of bodies)
    for (const b of bodies) {
      if (a === b) continue
      const dx = b.x - a.x,
        dy = b.y - a.y,
        force = (dt * 0.009 * b.m) / (dx * dx + dy * dy + 0.002) ** 1.5
      a.vx = clamp(a.vx + dx * force, -1, 1)
      a.vy = clamp(a.vy + dy * force, -1, 1)
    }
}
export function create(c: Controls): Lab {
  const {
    canvas: { width: w, height: h },
    ctx: g,
  } = c
  const bodies: Body[] = []
  function add(x: number, y: number, vx: number, vy: number, m: number) {
    if (bodies.length >= (c.mobile ? 24 : 48)) bodies.splice(1, 1)
    bodies.push({ x, y, vx, vy, m, trail: [] })
  }
  return {
    reset() {
      bodies.length = 0
      add(0.5, 0.5, 0, 0, 5)
      add(0.78, 0.5, 0, 0.4, 0.34)
      add(0.32, 0.5, 0, -0.5, 0.25)
    },
    act() {
      const a = c.values.Angle * 0.06283,
        v = c.values.Speed * 0.01
      add(c.x, c.y, Math.cos(a) * v, -Math.sin(a) * v, c.values.Mass * 0.04 + 0.05)
    },
    step(dt) {
      kick(bodies, dt * 0.5)
      for (const a of bodies) {
        a.x += a.vx * dt
        a.y += a.vy * dt
        if (a.x < 0.02 || a.x > 0.98) a.vx *= -1
        if (a.y < 0.03 || a.y > 0.97) a.vy *= -1
        a.x = clamp(a.x, 0.02, 0.98)
        a.y = clamp(a.y, 0.03, 0.97)
        a.trail.push([a.x, a.y])
        if (a.trail.length > 128) a.trail.shift()
      }
      kick(bodies, dt * 0.5)
    },
    draw() {
      for (const a of bodies) {
        g.beginPath()
        a.trail.forEach(([x, y]) => g.lineTo(x * w, y * h))
        g.strokeStyle = '#49b4ff'
        g.stroke()
        g.beginPath()
        g.arc(a.x * w, a.y * h, 5 + 6 * Math.sqrt(a.m), 0, 7)
        g.shadowColor = '#72c7ff'
        g.shadowBlur = 16
        g.fillStyle = '#effaff'
        g.fill()
      }
    },
  }
}
