// Only stills generated from the portfolio scenes, with their own captions.
const plates = [
  [
    ['earth', 'Blue Marble imagery curves into a sunlit horizon.'],
    ['stratus', 'Spiralling clouds over the curved horizon.'],
  ],
  [
    ['tracking', 'A rover follows its tyre tracks through an ice canyon.'],
    ['prism', 'The rover passes a fractured blue ice wall.'],
  ],
  [
    ['ai', 'A glass loop branches into a network of lit junctions.'],
    ['junction', 'Fine branching tips meet the lower fold of glass.'],
  ],
  [
    ['verdant', 'A suspended island and castle above the mist.'],
    ['cascade', 'A glass path curls towards a waterfall.'],
  ],
]
export function illustration(project: number, slide: number) {
  const [key, alt] = plates[project][slide]
  return `<figure><div class="art"><img src="/fallbacks/${key}.webp" alt="${alt}"></div><figcaption>Illustrative concept · ${slide ? 'Detail' : 'Wide view'} · Original project media pending</figcaption></figure>`
}
export function gallery(project: number, slide: number, expanded: boolean) {
  const choices = plates[project]
    .map(
      ([key, desc], i) =>
        `<button data-op="view${i}" aria-pressed="${i === slide}" aria-label="${desc}"><img alt="" src="/fallbacks/${key}.webp"></button>`,
    )
    .join('')
  return `<div class="views">${illustration(project, slide)}${expanded ? '' : '<div class="choices">' + choices + '</div>'}</div>
 <div class="controls"><button data-op="prev">← Previous</button><span aria-live="polite">${slide + 1} / 2</span><button data-op="next">Next →</button><button data-op="expand">${expanded ? 'Back to gallery' : 'Expand'}</button></div>`
}
// In the orbit plate, separate the three components that actually form
// this portfolio illustration. No project data or inferred architecture.
export function engineering(project: number) {
  if (project !== 0) return illustration(project, 1)
  const lines = Array.from({ length: 9 }, (_, i) => {
    const q = (Math.PI * (i + 1)) / 20
    return `<ellipse cx="238" cy="137" rx="${78 * Math.sin(q)}" ry="98"/>
   <path d="M${238 - 78 * Math.sin(q)} ${137 + 98 * Math.cos(q)}q${78 * Math.sin(q)} 18 ${156 * Math.sin(q)} 0M${238 - 78 * Math.sin(q)} ${137 - 98 * Math.cos(q)}q${78 * Math.sin(q)} 18 ${156 * Math.sin(q)} 0"/>`
  }).join('')
  return `<figure><svg class="orbital" role="img" aria-label="Illustration layers. Surface texture, sphere mesh and cloud detail." viewBox="0 0 502 274">
 <defs>
 <clipPath id="planet-slice"><circle cx="114" cy="137" r="96"/></clipPath>
 <clipPath id="cloud-slice"><ellipse cx="393" cy="137" rx="53" ry="88"/></clipPath>
 <radialGradient id="shade" cx=".27" cy=".25" r=".76"><stop stop-color="#bfdfff" stop-opacity=".09"/><stop offset=".64" stop-color="#031821" stop-opacity=".28"/><stop offset="1" stop-color="#03080c"/></radialGradient>
 </defs>
 <image href="/assets/earth.jpg" x="-133" y="28" width="471" height="235" clip-path="url(#planet-slice)"/>
 <circle cx="114" cy="137" r="96" fill="url(#shade)" stroke="#a9e7ff"/>
 <image href="/fallbacks/stratus.webp" width="392" height="233" x="112" y="18" clip-path="url(#cloud-slice)"/>
 <ellipse cx="393" cy="137" rx="53" ry="88" fill="url(#shade)" stroke="#a9e7ff"/>
 <g fill="none" stroke="#a9e7ff" stroke-width=".79"><path d="M116 139H462" stroke-dasharray="4 6"/><g transform="rotate(12 238 137)" opacity=".76">${lines}</g>
 <path d="M121 171v45l28 35h54M242 61l40-47h54M385 151l38 86h41"/></g>
 <g fill="#a9e7ff"><circle cx="121" cy="171" r="4"/><circle cx="242" cy="61" r="4"/><circle cx="385" cy="151" r="4"/></g></svg>
 <figcaption>Illustration layers · Surface, mesh and cloud detail</figcaption></figure>`
}
