import { clamp } from './timeline'

// Closed form of a critically damped spring under a held native scroll target.
export class Presentation {
  y = 0
  velocity = 0
  reset(y: number) {
    this.velocity = 0
    return (this.y = y)
  }
  follow(target: number, dt: number) {
    const difference = this.y - target,
      rate = 42
    // Drop outgoing momentum when input crosses the current view.
    const v = difference * this.velocity > 0 ? 0 : this.velocity
    const decay = Math.exp(-rate * dt),
      impulse = rate * difference + v
    const remaining = (difference + impulse * dt) * decay
    if (Math.abs(remaining) < 0.12 || remaining * difference <= 0) return this.reset(target)
    this.velocity = (v - rate * impulse * dt) * decay
    return (this.y = target + remaining)
  }
}

// Quintic, with optional bias of the peak speed toward entry or exit.
export function travel(progress: number, start = 0, end = 1, bias = 0) {
  const p = clamp((progress - start) / (end - start))
  const t = p + bias * p * (1 - p)
  // Nested travel can round above one at the end of a curve and invalidate arc lookup.
  return clamp(t * t * t * (10 + t * (6 * t - 15)))
}
