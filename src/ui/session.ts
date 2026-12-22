// Every pending module belongs to one dialog opening.
export class Session {
  private number = 0
  begin() {
    const id = ++this.number
    return () => id === this.number
  }
  cancel() {
    this.number++
  }
}
