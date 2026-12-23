import type { Controls, Lab } from './catalog'
import type { RigidBody, World } from '@dimforge/rapier2d-compat'
import { clamp } from '../timeline'
let engine: Promise<typeof import('@dimforge/rapier2d-compat')> | undefined
export async function create(c: Controls): Promise<Lab> {
  const R = await (engine ??= import('@dimforge/rapier2d-compat').then(async (r) => {
    await r.init()
    return r
  }))
  const {
    canvas: { width: w, height: h },
    ctx: g,
  } = c
  const width = (10 * w) / h
  let world: World,
    selected = 0
  const blocks = new WeakSet<RigidBody>()
  const balls: RigidBody[] = []
  function spawn(x: number, y: number) {
    if (balls.length >= (c.mobile ? 25 : 60)) world.removeRigidBody(balls.shift()!)
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(clamp(x, 0.5, width - 0.5), clamp(y, 0.5, 9.5))
        .setCcdEnabled(true),
    )
    const cube = balls.length % 3 === 1
    if (cube) {
      blocks.add(body)
      body.setRotation(balls.length * 0.69, true)
    }
    const collider = cube ? R.ColliderDesc.cuboid(0.436, 0.436) : R.ColliderDesc.ball(0.43)
    world.createCollider(collider.setRestitution(0.75), body)
    selected = balls.push(body) - 1
  }
  return {
    reset() {
      world?.free()
      world = new R.World({ x: 0, y: -10 })
      balls.length = 0
      for (const [x, y, a, b] of [
        [0, -0.5, width, 0.5],
        [0, 10.5, width, 0.5],
        [-0.5, 5, 0.5, 5],
        [width + 0.5, 5, 0.5, 5],
      ])
        world.createCollider(R.ColliderDesc.cuboid(a, b).setTranslation(x, y))
      for (let i = 0; i < 17; i++)
        spawn(width * 0.5 + Math.sin(i * 1.67) * width * 0.29, 1.65 + (i % 8))
    },
    act() {
      const x = c.x * width,
        y = (1 - c.y) * 10
      if (!c.mode) spawn(x, y)
      if (c.mode === 3) selected = (selected + 1) % balls.length
      if (c.mode === 1) {
        let best = Infinity
        balls.forEach((b, i) => {
          const v = b.translation(),
            d = Math.hypot(v.x - x, v.y - y)
          if (d < best) {
            selected = i
            best = d
          }
        })
      }
      if (c.mode === 2) {
        const a = c.values.Direction * 0.06283,
          v = c.values.Force * 0.25
        balls[selected].setLinvel({ x: Math.cos(a) * v, y: Math.sin(a) * v }, true)
      }
    },
    step(dt) {
      world.timestep = dt
      world.step()
    },
    draw() {
      const floor = g.createLinearGradient(0, h * 0.68, 0, h)
      floor.addColorStop(0, '#00000000')
      floor.addColorStop(1, '#76bee04a')
      g.fillStyle = floor
      g.fillRect(0, 0, w, h)
      balls.forEach((b, i) => {
        const v = b.translation(),
          x = (v.x * h) / 10,
          y = h - (v.y * h) / 10
        const fill = g.createRadialGradient(x - 9, y - 9, 2, x, y, 23)
        fill.addColorStop(0, '#fff')
        fill.addColorStop(0.32, '#88c5ea')
        fill.addColorStop(0.49, '#152939')
        fill.addColorStop(0.78, i === selected ? '#004cff' : '#2e5771')
        fill.addColorStop(0.87, '#091620')
        fill.addColorStop(1, '#baf7ff')
        g.fillStyle = fill
        g.beginPath()
        if (blocks.has(b)) {
          g.save()
          g.translate(x, y)
          g.rotate(-b.rotation())
          const grad = g.createLinearGradient(-22, -22, 22, 22)
          for (const [t, color] of [
            [0, '#eefaff'],
            [0.19, '#4b748c'],
            [0.66, '#1d3242'],
            [1, '#b4e3fa'],
          ] as const)
            grad.addColorStop(t, color)
          g.fillStyle = grad
          g.roundRect(-22, -22, 44, 44, 4)
          g.strokeStyle = '#bfefff'
          g.stroke()
          g.fill()
          g.restore()
        } else {
          g.arc(x, y, 0.043 * h, 0, 7)
          g.fill()
        }
        if (i === selected) {
          g.lineWidth = 3
          g.strokeStyle = 'white'
          g.stroke()
        }
      })
    },
    dispose() {
      world?.free()
    },
  }
}
