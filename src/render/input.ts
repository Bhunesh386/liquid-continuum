import { clamp } from '../timeline'
export class Input {
  x = -5
  y = -5
  private targetX = -5
  private targetY = -5
  rippleX = -5
  rippleY = -5
  speed = 0
  strain = 0
  direction = 0
  age = 1
  pull = 0
  private active = false
  private last = 0
  clear = () => {
    this.targetX = this.targetY = this.x = this.y = -5
    this.last = scrollY
    this.speed = this.pull = this.strain = 0
    this.active = false
    this.age = 1
  }
  constructor() {
    const reset = () => {
      this.active = false
    }
    window.addEventListener('pointermove', (e) => {
      if (e.target instanceof Element && e.target.closest('button,a,dialog,header,input,select')) {
        this.clear()
        return
      }
      this.targetX = e.clientX / innerWidth
      this.targetY = 1 - e.clientY / innerHeight
      this.active = e.pointerType === 'mouse' || !!e.buttons
    })
    window.addEventListener('pointerdown', (e) => {
      this.targetX = e.clientX / innerWidth
      this.targetY = 1 - e.clientY / innerHeight
      if (e.target instanceof Element && e.target.closest('button,a,dialog,header,input,select'))
        return
      this.rippleX = this.targetX
      this.rippleY = this.targetY
      this.age = 0
      this.active = true
    })
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') reset()
    })
    document.addEventListener('pointerleave', reset)
    window.addEventListener('blur', this.clear)
    window.addEventListener('pointercancel', this.clear)
  }
  tick(dt: number) {
    const catchUp = this.x < 0 ? 1 : 1 - Math.exp(-dt * 37)
    const dx = (this.targetX - this.x) * innerWidth,
      dy = (this.y - this.targetY) * innerHeight
    const distance = catchUp === 1 ? 0 : Math.hypot(dx, dy)
    if (distance > 1) this.direction = Math.atan2(dy, dx)
    this.strain += (Math.min(0.38, distance / 240) - this.strain) * (1 - Math.exp(-dt * 26))
    this.x += (this.targetX - this.x) * catchUp
    this.y += (this.targetY - this.y) * catchUp
    this.age = Math.min(1, this.age + dt)
    this.pull += ((this.active ? 1 : 0) - this.pull) * (1 - Math.exp(-dt * 15))
    this.speed = clamp(
      this.speed * Math.exp(-dt * 13) + (scrollY - this.last) / innerHeight,
      -0.12,
      0.12,
    )
    this.last = scrollY
  }
}
