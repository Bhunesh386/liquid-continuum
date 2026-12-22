import { clamp } from '../timeline'
export class Input {
  x = -5
  y = -5
  speed = 0
  age = 1
  pull = 0
  private active = false
  private last = 0
  clear = () => {
    this.x = this.y = -5
    this.speed = this.pull = 0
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
      this.x = e.clientX / innerWidth
      this.y = 1 - e.clientY / innerHeight
      this.active = e.pointerType === 'mouse' || !!e.buttons
    })
    window.addEventListener('pointerdown', (e) => {
      this.x = e.clientX / innerWidth
      this.y = 1 - e.clientY / innerHeight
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
