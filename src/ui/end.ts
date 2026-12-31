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
  const data = [
    [
      'Creative Development',
      'Connect type, motion and interaction in a single scroll sequence.',
      'hero',
      'Liquid Continuum',
    ],
    [
      'Web Development',
      'Build responsive interfaces that still work with graphics switched off.',
      'earth',
      'EARTH//OS illustration',
    ],
    [
      'Game Development',
      'Design movement and terrain around a player’s route.',
      'tracking',
      'THAWLINE illustration',
    ],
    [
      'Artificial Intelligence',
      'Map how information moves between language models.',
      'ai',
      'LLM Orchestrator illustration',
    ],
    [
      'Interactive 3D',
      'Compose landscapes from geometry, light and camera paths.',
      'verdant',
      'Verdant Skies illustration',
    ],
    [
      'Open Source',
      'Share reproducible tools and document the decisions behind them.',
      'lab3',
      'Generative Geometry',
    ],
    [
      'Automation',
      'Turn repeatable inputs into new scenes and assets.',
      'lab5',
      'Procedural Terrain',
    ],
  ]
  const list = document.querySelector('#skills')!,
    preview = document.querySelector<HTMLElement>('#preview')!
  function select(button: HTMLButtonElement, i: number) {
    if (button.getAttribute('aria-pressed') === 'true') return
    const [, line, img, caption] = data[i]
    list
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
    preview.innerHTML = `<img src="/fallbacks/${img}.webp" alt=""><figcaption>${caption}</figcaption><p>${line}</p>`
    list.dispatchEvent(new Event('skillchange'))
  }
  data.forEach(([name, line], i) => {
    const b = document.createElement('button')
    b.innerHTML = `<span>0${i + 1}</span>${name}<small>${line}</small>`
    b.setAttribute('aria-controls', 'preview')
    b.onkeydown = (e) => {
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (!step) return
      e.preventDefault()
      list.querySelectorAll('button')[(i + step + data.length) % data.length].focus()
    }
    b.onfocus = b.onclick = () => select(b, i)
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') select(b, i)
    }
    list.append(b)
    if (i === 2) select(b, i)
  })
}

// Keep unverified destinations out of the interface. The draft is memory
// only, with no submission endpoint or persistent visitor data.
export function contactActions(
  show: (button: HTMLElement, title: string, html: string) => HTMLElement,
  email = '',
  github = '',
) {
  const start = document.querySelector<HTMLButtonElement>('#start-project')!
  const copy = document.querySelector<HTMLButtonElement>('#copy-email')!
  const profile = document.querySelector<HTMLButtonElement>('#profile')!
  const note = document.querySelector<HTMLElement>('#availability')!
  let brief = ''
  start.onclick = () => {
    const body = show(
      start,
      'Start a project',
      `<div class="inside">
     <label for="outline">What would you like to make?</label>
     <textarea id="outline" maxlength="5000" rows="6" aria-describedby="draft-hint"></textarea>
     <p id="draft-hint">Local draft only. Nothing is sent. Reloading clears this draft.</p>
     <button class="liquid" disabled>Copy draft</button>
     <output aria-live="polite"></output>
   </div>`,
    )
    const area = body.querySelector('textarea')!,
      button = body.querySelector('button')!,
      status = body.querySelector('output')!
    area.value = brief
    button.disabled = !brief.trim()
    area.oninput = () => {
      brief = area.value
      status.value = ''
      button.disabled = !brief.trim()
      button.removeAttribute('data-copied')
    }
    button.onclick = async () => {
      const version = area.value
      try {
        await navigator.clipboard.writeText(version)
        if (!body.isConnected || area.value !== version) return
        status.value = 'Draft copied'
        button.dataset.copied = ''
      } catch {
        if (!body.isConnected) return
        area.select()
        status.value = 'Copy unavailable. Copy the selected draft manually.'
      }
    }
  }
  if (email) {
    note.textContent = email
    copy.disabled = false
    copy.onclick = async () => {
      const message = await copyEmail(email, navigator.clipboard)
      const ok = message === 'Copied ✓'
      copy.toggleAttribute('data-copied', ok)
      note.textContent = ok ? 'Email copied' : email + ' · ' + message
      if (!ok) {
        const range = document.createRange()
        range.setStart(note.firstChild!, 0)
        range.setEnd(note.firstChild!, email.length)
        const selection = getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
    }
  }
  if (github.startsWith('https://github.com/')) {
    profile.disabled = false
    profile.onclick = () => location.assign(github)
  }
}
