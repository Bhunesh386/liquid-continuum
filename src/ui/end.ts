export async function copyEmail(email: string, clipboard: Pick<Clipboard, 'writeText'>) {
  if (!email) return 'Email unavailable'
  try {
    await clipboard.writeText(email)
    return 'Copied ✓'
  } catch {
    return 'Copy unavailable. Select the address.'
  }
}
export function capabilities() {
  const list = document.querySelector('#skills')!,
    preview = document.querySelector<HTMLElement>('#preview')!
  const buttons = [...list.querySelectorAll('button')]
  function select(button: HTMLButtonElement) {
    if (button.getAttribute('aria-pressed') === 'true') return
    const img = document.createElement('img'),
      caption = document.createElement('figcaption'),
      line = document.createElement('p')
    const src = '/fallbacks/' + button.dataset.image + '.webp'
    if (document.documentElement.hasAttribute('data-lab-ready')) img.src = src
    else img.dataset.src = src
    img.alt = ''
    caption.textContent = button.dataset.caption!
    line.textContent = button.querySelector('small')!.textContent
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
    preview.replaceChildren(img, caption, line)
    list.dispatchEvent(new Event('skillchange'))
  }
  buttons.forEach((b, i) => {
    b.disabled = false
    b.onkeydown = (e) => {
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (!step) return
      e.preventDefault()
      buttons[(i + step + buttons.length) % buttons.length].focus()
    }
    b.onfocus = b.onclick = () => select(b)
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') select(b)
    }
    if (i === 2) select(b)
  })
}

export function contactActions() {
  const copy = document.querySelector<HTMLButtonElement>('#copy-email')!
  const address = document.querySelector<HTMLAnchorElement>('#email')!
  const status = document.querySelector<HTMLElement>('#copy-result')!
  document.querySelector('#year')!.textContent = String(new Date().getFullYear())
  copy.hidden = false
  let pending = false
  copy.onclick = async () => {
    if (pending) return
    pending = true
    copy.removeAttribute('data-copied')
    status.textContent = ''
    const message = await copyEmail(address.textContent!, navigator.clipboard)
    pending = false
    const ok = message === 'Copied ✓'
    copy.toggleAttribute('data-copied', ok)
    status.textContent = ok
      ? 'Email copied'
      : 'Copy unavailable. Copy the selected address manually.'
    if (!ok) {
      const range = document.createRange()
      range.selectNodeContents(address)
      const selection = getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
    }
  }
}
