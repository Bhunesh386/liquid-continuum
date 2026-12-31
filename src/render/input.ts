import { clamp } from '../timeline'
type Hit = (x: number, y: number) => boolean

export class Input {
  x = -5
  y = -5
  private targetX = -5
  private targetY = -5
  rippleX = -5
  rippleY = -5
  holdX = -5
  holdY = -5
  dragX = 0
  dragY = 0
  speed = 0
  strain = 0
  direction = 0
  age = 1
  pull = 0
  focus = 0
  hit?: Hit
  private active = false
  private last = 0
  private pointer = -1
  private mouse = false
  private root = document.documentElement
  private release = () => {
    if (this.pointer >= 0) {
      this.pointer = -1
      this.root.removeAttribute('data-stretch')
      this.rippleX = this.holdX + this.dragX
      this.rippleY = this.holdY + this.dragY
      this.age = 0
    }
  }
  clear = () => {
    this.release()
    this.targetX = this.targetY = this.x = this.y = -5
    this.last = scrollY
    this.speed = this.pull = this.focus = this.strain = this.dragX = this.dragY = 0
    this.active = false
    this.root.removeAttribute('data-grip')
    this.age = 1
  }
  constructor() {
    const move = (e: PointerEvent) => {
      if (!e.isPrimary) return
      if (
        this.pointer < 0 &&
        e.target instanceof Element &&
        e.target.closest('button,a,dialog,header,input,select,textarea,[contenteditable]')
      ) {
        this.active = false
        return
      }
      this.mouse = e.pointerType === 'mouse'
      this.targetX = e.clientX / innerWidth
      this.targetY = 1 - e.clientY / innerHeight
      this.active = this.mouse || !!e.buttons
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return
      move(e)
      if (!this.active) return
      this.rippleX = this.targetX
      this.rippleY = this.targetY
      this.age = 0
      // A heading can span the whole view. Keep its actual text selectable
      // and allow a grip in the empty space beside it.
      const label = e.target instanceof Element && e.target.closest('h1,h2,p,small,footer')
      if (label) {
        const range = document.createRange()
        range.selectNodeContents(label)
        for (const rect of range.getClientRects()) {
          if (
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom
          )
            return
        }
      }
      // Never claim touch scrolling, controls or a drag begun off the wall.
      if (this.mouse && this.hit?.(this.targetX, this.targetY)) {
        this.holdX = this.targetX
        this.holdY = this.targetY
        this.dragX = this.dragY = 0
        this.pointer = e.pointerId
        this.root.setAttribute('data-stretch', '')
        e.preventDefault()
      }
    })
    window.addEventListener('pointerup', (e) => {
      if (this.pointer === e.pointerId) this.release()
      if (e.pointerType !== 'mouse') this.active = false
    })
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.release()
    })
    window.addEventListener('scroll', this.release, { passive: true })
    document.addEventListener('pointerleave', this.clear)
    window.addEventListener('blur', this.clear)
    window.addEventListener('pointercancel', this.clear)
  }
  tick(dt: number) {
    const catchUp = this.x < 0 ? 1 : 1 - Math.exp(-dt * 47)
    const dx = (this.targetX - this.x) * innerWidth,
      dy = (this.y - this.targetY) * innerHeight
    const distance = catchUp === 1 ? 0 : Math.hypot(dx, dy)
    if (distance > 1) this.direction = Math.atan2(dy, dx)
    this.strain += (Math.min(0.28, distance / 224) - this.strain) * (1 - Math.exp(-dt * 26))
    this.x += (this.targetX - this.x) * catchUp
    this.y += (this.targetY - this.y) * catchUp
    this.age = Math.min(1, this.age + dt)
    this.pull += ((this.active ? 1 : 0) - this.pull) * (1 - Math.exp(-dt * 21))
    const grab = this.pointer >= 0
    const on = grab || (this.mouse && this.active && !!this.hit?.(this.targetX, this.targetY))
    if (on !== this.root.hasAttribute('data-grip')) this.root.toggleAttribute('data-grip', on)
    this.focus += ((on ? 1 : 0) - this.focus) * (1 - Math.exp(-dt * 27))
    const a = this.targetX - this.holdX,
      b = this.targetY - this.holdY
    const limit = Math.min(innerWidth * 0.102, innerHeight * 0.195)
    const t = Math.hypot(a * innerWidth, b * innerHeight) / Math.max(1, limit)
    const gain = grab ? 1 / Math.sqrt(1 + t * t) : 0
    const settle = 1 - Math.exp(-dt * (grab ? 31 : 18))
    this.dragX += (a * gain - this.dragX) * settle
    this.dragY += (b * gain - this.dragY) * settle
    this.speed = clamp(
      this.speed * Math.exp(-dt * 13) + (scrollY - this.last) / innerHeight,
      -0.12,
      0.12,
    )
    this.last = scrollY
  }
}
