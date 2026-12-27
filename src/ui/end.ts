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
      'thawline',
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
    if (
      !matchMedia('(prefers-reduced-motion:reduce)').matches &&
      document.documentElement.classList.contains('film')
    )
      preview.querySelector('img')!.animate(
        [
          { clipPath: 'ellipse(9% 6% at 24% 52%)', scale: '1.18', borderRadius: '48%' },
          {
            clipPath: 'ellipse(55% 41% at 42% 50%)',
            scale: '1.045',
            borderRadius: '41% 17% 14% 48% / 48% 19% 11% 42%',
            offset: 0.56,
          },
          { clipPath: 'ellipse(82% 75% at 50% 50%)', scale: '1' },
        ],
        { duration: 445, easing: 'cubic-bezier(.22,.63,.29,1)' },
      )
  }
  data.forEach(([name, line], i) => {
    const b = document.createElement('button')
    b.innerHTML = `<span>0${i + 1}</span>${name}<small>${line}</small>`
    b.onfocus = b.onclick = () => select(b, i)
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') select(b, i)
    }
    list.append(b)
    if (i === 2) select(b, i)
  })
}
