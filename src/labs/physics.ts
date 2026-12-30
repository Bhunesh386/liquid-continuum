import type { Controls, Lab } from './catalog'
import type { RigidBody, World } from '@dimforge/rapier2d-compat'
import type { WebGLRenderer } from 'three'
import { clamp } from '../timeline'
import { foundry, type Piece } from './foundry'
let engine: Promise<typeof import('@dimforge/rapier2d-compat')> | undefined

export async function create(c: Controls, gpu?: WebGLRenderer): Promise<Lab> {
  const R = await (engine ??= import('@dimforge/rapier2d-compat').then(async (r) => {
    await r.init()
    return r
  }))
  const { width: w, height: h } = c.canvas
  const width = (11.42 * w) / h - 0.55,
    limit = c.mobile ? 25 : 60
  const scale = Math.min(1, width / 10.7)
  let world: World,
    selected = 0,
    serial = 0
  const pieces: Piece[] = []
  const bench = gpu ? foundry(c, gpu, width, limit) : null
  let held: RigidBody | undefined
  let grabX = 0,
    grabY = 0,
    pickX = 0,
    pickY = 0
  const pointerX = () => c.x * (width + 0.55) - 0.275
  const pointerY = () => (1 - c.y) * 11.42 - 0.94
  function spawn(x: number, y: number, kind: number, r: number, angle = 0, spin = 0) {
    if (pieces.length >= limit) world.removeRigidBody(pieces.shift()!.body)
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(clamp(x, r, width - r), clamp(y, r, 10 - r))
        .setRotation(angle)
        .setAngvel(spin)
        .setAngularDamping(0.156)
        .setLinearDamping(0.073)
        .setCcdEnabled(true),
    )
    const collider =
      kind === 0
        ? R.ColliderDesc.ball(r)
        : kind === 2
          ? R.ColliderDesc.roundTriangle(
              { x: -0.908 * r, y: -0.553 * r },
              { x: 0.908 * r, y: -0.553 * r },
              { x: 0, y: 1.013 * r },
              r * 0.035,
            )
          : R.ColliderDesc.roundCuboid(0.944 * r, 0.944 * r, 0.056 * r)
    world.createCollider(
      collider.setRestitution(kind === 0 ? 0.691 : 0.383).setFriction(0.57),
      body,
    )
    selected = pieces.push({ body, kind, r }) - 1
    serial++
  }
  function select(x: number, y: number) {
    let best = Infinity,
      hit = false
    for (const [i, { body, r }] of pieces.entries()) {
      const p = body.translation()
      const d = Math.hypot(p.x - x, p.y - y) / r
      if (d < best) {
        selected = i
        best = d
        hit = d < 1.38
      }
    }
    return hit
  }
  function toss(body: RigidBody, vx: number, vy: number) {
    const multiplier = Math.min(1, 24 / Math.max(0.001, Math.hypot(vx, vy)))
    body.setLinvel({ x: multiplier * vx, y: multiplier * vy }, true)
    body.setAngvel(clamp((vy * grabX - vx * grabY) * 1.84, -13, 13), true)
  }
  function simplified() {
    const g = c.ctx
    const step = h / 11.42
    for (const [i, { body, kind, r }] of pieces.entries()) {
      const p = body.translation()
      g.save()
      g.translate((p.x + 0.275) * step, h - (p.y + 0.94) * step)
      g.rotate(-body.rotation())
      const s = r * step
      const b = g.createLinearGradient(-s, -s, s, s)
      b.addColorStop(0, '#effaff')
      b.addColorStop(0.27, '#9cafbb')
      b.addColorStop(0.61, i === selected ? '#004cff' : '#192433')
      b.addColorStop(0.94, '#c2d9e5')
      g.fillStyle = b
      g.beginPath()
      if (kind === 0) g.arc(0, 0, s, 0, 2 * Math.PI)
      else if (kind === 2) {
        g.moveTo(-0.93 * s, 0.57 * s)
        g.lineTo(0.93 * s, 0.57 * s)
        g.lineTo(0, -s)
        g.closePath()
      } else g.roundRect(-s, -s, s * 2, s * 2, kind === 1 ? s * 0.07 : s * 0.33)
      g.fill()
      g.lineWidth = i === selected ? 2.7 : 1
      g.strokeStyle = i === selected ? '#a9e7ff' : '#ccd1d4'
      g.stroke()
      g.restore()
    }
  }
  return {
    reset() {
      held = undefined
      world?.free()
      world = new R.World({ x: 0, y: -10 })
      pieces.length = 0
      serial = 0
      grabX = grabY = 0
      for (const [x, y, a, b] of [
        [0, -0.5, width, 0.5],
        [0, 10.5, width, 0.5],
        [-0.5, 5, 0.5, 5],
        [width + 0.5, 5, 0.5, 5],
      ])
        world.createCollider(R.ColliderDesc.cuboid(a, b).setTranslation(x, y))
      for (const [kind, x, y, r, angle, spin] of [
        [0, -5.07, 0.52, 0.49, 0, 0],
        [1, -2.99, 0.81, 0.75, 0.046, 0],
        [1, -1.47, 0.84, 0.66, -0.093, 0.03],
        [3, 3.695, 1.12, 0.894, 1.57, 0.21],
        [1, 1.34, 1.88, 0.86, -0.298, 0.23],
        [1, -0.39, 3.346, 1.086, -0.333, 0.262],
        [0, -3.99, 3.571, 0.881, 0, 1.48],
        [2, 3.163, 5.661, 0.956, -0.649, 0.768],
        [1, -2.19, 5.817, 0.681, 0.627, 0.336],
        [1, 0.681, 6.073, 0.874, 0.516, -0.114],
        [0, 2.23, 8.514, 0.481, 0, 0.614],
        [1, -0.597, 8.763, 0.947, -0.432, 0.412],
      ]) {
        const lift = (y - r) * (1 - scale)
        spawn(width * 0.5 + x * scale, y - lift * 0.321, kind, r * scale, angle, spin)
      }
      selected = -1
    },
    act() {
      const x = pointerX(),
        y = pointerY()
      held = undefined
      if (c.mode === 3) {
        selected = (selected + 1) % pieces.length
        return
      }
      if (c.mode === 2) {
        const angle = c.values.Direction * 0.062832,
          speed = c.values.Force * 0.244
        grabX = 0.043
        grabY = 0.127
        if (selected < 0) selected = 4
        toss(pieces[selected].body, Math.cos(angle) * speed, Math.sin(angle) * speed)
        return
      }
      const hit = c.down && select(x, y)
      if (!c.mode && !hit) {
        const kind = [0, 1, 2, 0, 3, 1][serial % 6]
        const r = (kind === 2 ? 0.81 : kind === 1 ? 0.674 : 0.564) * scale
        spawn(x, y, kind, r, 0.283 * serial, 0.29)
      } else if (!c.down) select(x, y)
      if (c.down && (hit || !c.mode)) {
        held = pieces[selected].body
        const p = held.translation()
        pickX = x
        pickY = y
        grabX = x - p.x
        grabY = y - p.y
        held.wakeUp()
      }
    },
    release() {
      if (!held) return
      const vx = pointerX() - pickX,
        vy = pointerY() - pickY
      if (Math.hypot(vx, vy) > 0.166) {
        const v = held.linvel()
        toss(held, v.x * 0.526 + 1.126 * vx, v.y * 0.526 + 1.126 * vy)
      }
      held = undefined
    },
    cancel() {
      held = undefined
    },
    step(dt) {
      if (held && c.down) {
        const p = held.translation(),
          vel = held.linvel()
        const x = pointerX() - grabX - p.x,
          y = pointerY() - grabY - p.y
        held.setLinvel(
          {
            x: clamp(vel.x * 0.31 + 13.7 * x, -21, 21),
            y: clamp(vel.y * 0.31 + 13.7 * y + 0.179, -21, 21),
          },
          true,
        )
        held.setAngvel(
          held.angvel() * 0.842 + clamp((grabX * y - grabY * x) * 1.64, -2.11, 2.11),
          true,
        )
      }
      world.timestep = dt
      world.step()
    },
    draw() {
      if (bench && !gpu?.getContext().isContextLost()) bench.draw(pieces, selected)
      else simplified()
    },
    dispose() {
      held = undefined
      pieces.length = 0
      world?.free()
      bench?.dispose()
    },
  }
}
