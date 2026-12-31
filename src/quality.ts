export class Adaptive {
  tier = 1
  private good = 0
  private poor = 0
  private cooldown = 0
  sample(dt: number, desktop = false) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.poor = dt > (desktop ? 0.036 : 0.024) ? this.poor + dt : Math.max(0, this.poor - 2 * dt)
    this.good = dt < (desktop ? 0.027 : 0.019) ? this.good + dt : 0
    const next = this.poor >= 3 ? 0 : this.good >= 10 ? 2 : this.tier
    if (!this.cooldown && next !== this.tier) {
      this.cooldown = 10
      this.tier = next
      this.poor = this.good = 0
    }
    return this.tier
  }
}
