// Rebuild the technical plates with node scripts/study-figures.mjs.
// All coordinates are page space. The examples are illustrative, except
// for the supplied checkpoint counts and the portfolio pulse function.
import { writeFileSync } from 'node:fs'

const blue = '#004cff',
  ink = '#080a0c',
  ice = '#a9e7ff',
  white = '#f5f5f2'
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const round = (x) => +x.toFixed(2)
const curve = (n, fn) =>
  'M' +
  Array.from({ length: n + 1 }, (_, i) =>
    fn(i / n)
      .map(round)
      .join(' '),
  ).join('L')
const path = (d, stroke = ice, width = 2, fill = 'none', attrs = '') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" ${attrs}/>`
const dot = (x, y, r, color = white, stroke = 'none', w = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" stroke="${stroke}" stroke-width="${w}" fill="${color}"/>`
const label = (x, y, t, c = white, size = 29, align = 'start') =>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${align}">${t}</text>`
const dash = 'stroke-dasharray="8 10"',
  faint = 'opacity=".32"'
const { sin, cos, PI, exp } = Math
const tau = 2 * PI
const star = (x, y) => dot(x, y, 24, 'none', ice) + dot(x, y, 13, blue, white, 3)
function write(folder, name, title, drawing, light = false) {
  const base = light ? '#e4edf0' : '#08111a',
    type = light ? '#183345' : ice
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="1000" height="600" font-family="Arial, sans-serif">
<title>${title}</title>
<defs>
<linearGradient id="facet" x2=".78" y2="1"><stop stop-color="#eefaff" stop-opacity=".88"/><stop offset=".4" stop-color="#82cde9" stop-opacity=".18"/><stop offset="1" stop-color="#184969" stop-opacity=".69"/></linearGradient>
<radialGradient id="planet" cx=".78" cy=".23" r=".8"><stop stop-color="#277db1"/><stop offset=".65" stop-color="#0c364f"/><stop offset="1" stop-color="#05090f"/></radialGradient>
<pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><circle cx="24" cy="24" r="1.6" fill="${type}" opacity=".23"/></pattern>
</defs>
<path fill="${base}" d="M0 0H1000V600H0z"/><path fill="url(#grid)" d="M0 0H1000V600H0z"/>
<g font-family="monospace" letter-spacing="2">${label(40, 49, title, type, 23)}${path('M40 72H960', type, 1.2, 'none', faint)}</g>
${drawing}
</svg>`
  writeFileSync('public/studies/' + folder + '/' + name + '.svg', svg)
}

function globe(cx, cy, r, show) {
  const p = (a, b) => [cx + r * cos(b) * sin(a), cy - r * sin(b)]
  return `<g transform="rotate(-15 ${cx} ${cy})">${dot(cx, cy, r, 'url(#planet)', ice, 3)}
${repeat(17, (i) =>
  path(
    curve(48, (t) => p(((i - 8) * PI) / 18, (t - 0.5) * PI)),
    ice,
    1.6,
    'none',
    faint,
  ),
)}
${repeat(15, (i) =>
  path(
    curve(2, (t) => p((t - 0.5) * PI, ((i - 7) * PI) / 18)),
    ice,
    1.6,
    'none',
    faint,
  ),
)}
${
  show
    ? path(
        curve(64, (t) => p(PI / 6, (t - 0.5) * PI)),
        white,
        4,
      ) +
      path(
        curve(2, (t) => p((t - 0.5) * PI, PI / 9)),
        ice,
        4,
      ) +
      star(...p(PI / 6, PI / 9))
    : ''
}</g>`
}
write(
  'earth',
  'fix',
  '01   /   ANGULAR POSITION',
  globe(337, 334, 219, true) +
    path('M417 235L594 167H952M458 368L625 425H945', ice, 2, 'none', dash) +
    label(637, 145, '20° N   /   latitude') +
    label(637, 407, '30° E   /   longitude') +
    label(950, 548, 'Example coordinate', ice, 24, 'end'),
)
write(
  'earth',
  'layers',
  '02   /   REGISTRATION',
  repeat(3, (i) => {
    const y = 447 - 132 * i
    return `<g transform="translate(55 ${y})">
${path('M10 0L263 -87L625 -22L354 92Z', ice, 2, 'url(#facet)')}
${
  i === 0
    ? repeat(13, (j) =>
        path(
          curve(36, (t) => [
            69 + t * 274 + j * 17,
            6 + t * 59 - j * 5.55 + 7 * sin(t * 12 + j * 0.32) + 3 * cos(t * 26),
          ]),
          white,
          1.6,
        ),
      )
    : ''
}
${
  i === 1
    ? [
        [212, -31],
        [244, -16],
        [257, 12],
        [395, 6],
        [496, -8],
        [449, 22],
      ]
        .map(([x, y]) => dot(x, y, 9, blue, ice))
        .join('')
    : ''
}
${i === 2 ? star(395, 6) : ''}
${path('M632 -22H675', ice)}${label(701, -13, ['Imagery', 'Event locations', 'Selection'][i])}</g>`
  }) + path('M450 189V453', white, 2, 'none', dash),
)
write(
  'earth',
  'replay',
  '03   /   ILLUSTRATIVE REPLAY',
  repeat(2, (j) => {
    const y = 241 + j * 216,
      x = j ? 782 : 398
    return (
      label(64, y - 89, j ? 'Later' : 'Earlier', ice, 29) +
      path(`M66 ${y}H940`, '#476581') +
      path(`M66 ${y}H${x}`, ice, 4) +
      [78, 110, 209, 219, 232, 303, 374, 432, 517, 541, 612, 640, 658, 683, 764, 811, 863, 906]
        .map((a, i) => {
          const b = y - 14 - ((i * 13) % 4) * 17
          return (
            path(`M${a} ${y}V${b}`, a < x ? ice : '#375067') +
            dot(a, b, 7, a < x ? white : '#375067')
          )
        })
        .join('') +
      path(`M${x} ${y - 111}v139`, blue, 6) +
      label(x + 13, y + 36, 'cursor', ice, 24)
    )
  }) +
    label(66, 555, 'Time', white) +
    path('M154 546H933l-21 -12m21 12l-21 12'),
)
write(
  'earth',
  'outputs',
  '04   /   SHARING THE VIEW',
  globe(224, 331, 162, false) +
    path('M390 331H509V190H628M509 331V469H628', ice, 3) +
    dot(509, 331, 9, blue, white) +
    `<g fill="none" stroke="${ice}" stroke-width="10" transform="rotate(-31 715 190)"><rect x="652" y="165" width="82" height="50" rx="25"/><rect x="706" y="165" width="82" height="50" rx="25"/></g>` +
    path('M655 424H792V514H655Z', white, 4) +
    path('M657 509Q696 431 790 462L790 512H657Z', ice, 2, 'url(#facet)') +
    label(820, 191, 'Link') +
    label(820, 473, 'PNG'),
)

// THAWLINE. Matched contours, clearance, replay and reported checks.
const graphite = '#183345'
const snow = (name, title, drawing) => write('thawline', name, title, drawing, true)
const contour = (cx, cy, r, a) =>
  curve(96, (t) => {
    const b = t * tau,
      k = r * (1 + 0.12 * sin(3 * b + a) + 0.1 * cos(4 * b + 2 * a) + 0.04 * sin(7 * b))
    return [cx + k * cos(b), cy + k * sin(b) * 1.15]
  }) + 'Z'
snow(
  'seeds',
  '01   /   SEED AND TERRAIN',
  repeat(3, (i) => {
    const cx = 185 + i * 315,
      n = i === 2 ? 8 : 3
    return (
      repeat(13, (j) =>
        path(
          contour(cx + j * 0.7, 289 - j * 1.8, 113 - 8 * j, n + j * 0.06),
          j % 4 ? graphite : blue,
          j % 4 ? 1.6 : 3,
          '#e4edf0',
        ),
      ) +
      label(cx, 501, 'Seed ' + n, graphite, 31, 'middle') +
      label(cx, 549, ['Original', 'Repeat', 'Change'][i], blue, 24, 'middle')
    )
  }),
)
snow(
  'tether',
  '02   /   CLEARANCE',
  repeat(6, (j) =>
    path(contour(460, 330, 120 - j * 17, 3), graphite, j ? 1.5 : 4, j ? 'none' : '#b9cbd0'),
  ) +
    path('M70 518C326 518 172 133 475 133S714 308 851 308', graphite, 4, 'none', dash) +
    path('M186 458L851 308', blue, 6) +
    dot(186, 458, 18, white, blue, 5) +
    dot(851, 308, 18, blue) +
    path('M431 385l32 32m0 -32l-32 32', ink, 8) +
    path('M447 415V501H535', ink) +
    label(115, 411, 'Relic', ink) +
    label(841, 263, 'Leader', ink, 'middle') +
    label(552, 513, 'Conflict', ink) +
    label(389, 326, 'Obstacle', ink),
)
const route = (t, delta) => [
  76 + 840 * t,
  331 + 56 * cos(t * 7) - 50 * sin(t * 15) + delta * Math.max(t - 0.5, 0) ** 1.3,
]
snow(
  'trace',
  '03   /   ILLUSTRATIVE REPLAY',
  repeat(12, (i) => path(`M${76 + (840 * i) / 11} 169V504`, graphite, 1, 'none', faint)) +
    path(
      curve(96, (t) => route(t, 400)),
      graphite,
      4,
      'none',
      dash,
    ) +
    path(
      curve(96, (t) => route(t, -275)),
      blue,
      5,
    ) +
    repeat(
      13,
      (i) =>
        dot(...route(i / 12, -275), 8, white, blue, 3) +
        (i > 6 ? dot(...route(i / 12, 400), 8, white, graphite, 3) : ''),
    ) +
    path('M496 154V511', ink, 2, 'none', dash) +
    label(496, 139, 'Last shared position', ink, 27, 'middle') +
    label(75, 555, 'Input order   →', ink) +
    label(917, 188, 'Run A', blue, 29, 'end') +
    label(920, 566, 'Run B', ink, 29, 'end'),
)
snow(
  'checks',
  '04   /   REPORTED CHECKPOINT',
  label(45, 303, '6,365', blue, 180) +
    label(59, 358, 'Generated map checks', ink, 34) +
    path('M54 421H946', graphite) +
    repeat(
      3,
      (i) =>
        label(57 + 310 * i, 505, ['110', '70', '24'][i], ink, 73) +
        label(
          60 + 310 * i,
          552,
          ['Replay traces', 'Unit tests passed', 'Chrome tests passed'][i],
          graphite,
          25,
        ),
    ),
)

// LLM Orchestrator. A hypothetical review exercise and the optical shader.
const optical = (name, title, body) => write('orchestrator', name, title, body)
const guide = (d) => path(d, '#154773', 17) + path(d, blue, 8) + path(d, white, 2)
optical(
  'handoff',
  '01   /   INPUTS TO A REVIEW',
  path('M711 121L780 158V522L711 559Z', ice, 2, 'url(#facet)') +
    repeat(3, (i) => {
      const y = 180 + i * 156
      return (
        label(56, y + 10, ['Question', 'Source', 'Draft'][i]) +
        guide(`M213 ${y} C486 ${y} 445 ${282 + i * 56} 715 ${282 + i * 56}`) +
        dot(212, y, 10, ice) +
        star(714, 282 + i * 56)
      )
    }) +
    label(804, 350, 'Review', ice, 33),
)
optical(
  'absence',
  '02   /   EVIDENCE AVAILABLE',
  repeat(2, (i) => {
    const y = 198 + 224 * i
    return (
      label(65, y + 12, 'Draft', white, 39) +
      guide(`M232 ${y}H670`) +
      star(670, y) +
      label(711, y + 10, i ? 'Check claim' : 'Check wording', ice, 32) +
      (i
        ? label(65, y + 127, 'Source', white, 39) +
          guide(`M232 ${y + 113}C445 ${y + 113} 460 ${y} 605 ${y}`)
        : '')
    )
  }) + path('M62 310H936', ice, 1, 'none', faint),
)
optical(
  'uncertainty',
  '03   /   ILLUSTRATIVE LANGUAGE TEST',
  label(59, 162, 'Source', ice) +
    label(55, 269, 'Output', white, 90) +
    label(353, 269, 'may', ice, 90) +
    label(553, 269, 'rise.', white, 90) +
    path('M354 295H531L545 162H931', ice, 3) +
    label(610, 147, 'Possibility', ice) +
    label(59, 409, 'Draft', ice) +
    label(55, 517, 'Output rose.', white, 90) +
    path('M353 541H548L612 399H935', ice, 3) +
    label(625, 382, 'Claim', ice),
)
// At zero thaw the additional oscillatory contribution is gated off.
const front = (t, core = true) => {
  const d = Math.abs(t - 0.5)
  return [70 + t * 860, 506 - 295 * ((core ? exp(-53 * d * d) : 0) + 0.29 * exp(-3.2 * d))]
}
optical(
  'pulse',
  '04   /   LIGHT BEFORE OSCILLATION',
  path('M69 116V506H940', ice, 2) +
    path('M500 109V506', ice, 2, 'none', dash) +
    path(curve(150, (t) => front(t)) + 'V506H70Z', ice, 3, 'url(#facet)') +
    path(
      curve(150, (t) => front(t, false)),
      white,
      3,
      'none',
      dash,
    ) +
    label(97, 151, 'Intensity', ice, 25) +
    label(933, 551, 'Branch position', ice, 26, 'end') +
    path('M504 120L612 182H935', ice) +
    label(620, 166, 'Combined peak') +
    path('M583 444L672 364H937', white) +
    label(676, 348, 'Exponential term'),
)

// Verdant Skies. Spatial studies of the portfolio scene.
const grove = '#164d43',
  leaf = '#407b60'
const landscape = (name, title, body) => write('verdant', name, title, body, true)
const arch = (x, y, w, h) =>
  path(
    `M${x} ${y}v-${h}h${w}v${h}h-${w * 0.13}v-${h * 0.42}a${w * 0.37} ${w * 0.37} 0 0 0 -${w * 0.74} 0v${h * 0.42}Z`,
    grove,
    2,
    leaf,
  )
const tree = (
  x,
  y,
  k,
) => `<g transform="translate(${x} ${y}) scale(${k})">${path('M0 0Q-11 -51 4 -108M-2 -59L-34 -105M-4 -41L33 -93', grove, 10)}
${repeat(11, (i) => dot(36 * sin(i * 2.4), -106 + 26 * cos(i * 2.4), 26, i % 3 ? grove : leaf))}</g>`
landscape(
  'distance',
  '01   /   PARALLAX',
  repeat(3, (i) => {
    const x = 268 + 280 * i
    return (
      path(`M${x - 92} 459V${124 + i * 45}l184 -27V430Z`, leaf, 1, 'url(#facet)') +
      label(x, 526, ['Foreground', 'Crossing', 'Skyline'][i], grove, 29, 'middle')
    )
  }) +
    path('M68 388L925 233M68 388L925 335', blue, 2, 'none', dash) +
    dot(68, 388, 12, blue) +
    tree(267, 400, 1.52) +
    repeat(3, (i) => arch(462 + 54 * i, 354, 54, 90)) +
    repeat(5, (i) => {
      const h = [45, 68, 31, 90, 43][i]
      return path(`M${762 + i * 29} 310v-${h}l13 -24l13 24v${h}Z`, grove, 2, leaf)
    }),
)
landscape(
  'spans',
  '02   /   RHYTHM AND ROTATION',
  path('M51 483H954M51 297H656', grove, 5) +
    repeat(5, (i) => arch(54 + 120 * i, 480, 120, 172)) +
    path('M694 480L729 221L785 158L841 221L883 480Z', grove, 4, 'url(#facet)') +
    dot(785, 242, 142, 'none', leaf) +
    repeat(
      4,
      (i) =>
        `<g transform="rotate(${i * 90 + 35} 785 242)">${path('M785 242V102H816V207H785', grove, 4, leaf)}</g>`,
    ) +
    dot(785, 242, 13, blue) +
    label(74, 246, 'Span module', grove) +
    path('M70 276H174M70 269V283M174 269V283', blue, 4) +
    path('M798 243L932 355V511', blue, 2, 'none', dash) +
    label(950, 552, 'Sail hub', grove, 27, 'end'),
)
const plane = (x, y, a, k, c) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${path('M0 0Q-77 -36 0 -138Q72 -42 0 0Z', grove, 2, c)}${path('M0 0L0 -112', white, 2)}</g>`
landscape(
  'canopy',
  '03   /   INSTANCING',
  path('M107 180H254V398H107Z M107 398L254 180', blue, 2, 'none', dash) +
    plane(181, 398, 0, 1.59, leaf) +
    path('M303 289H431l-16 12m16 -12l-16 -12', blue, 4) +
    repeat(86, (i) => {
      const a = i * 2.4,
        r = 18 * Math.sqrt(i)
      return plane(
        711 + cos(a) * r,
        302 + sin(a) * r * 0.6,
        a * 57.3 + 24,
        0.38 + 0.39 * (1 + sin(2.1 * i)) * 0.5,
        [leaf, '#90bb87', grove][i % 3],
      )
    }) +
    label(183, 526, 'Shared plane', grove, 29, 'middle') +
    label(716, 526, 'Instance transforms', grove, 29, 'middle'),
)
landscape(
  'water',
  '04   /   WATER IN SECTION',
  repeat(36, (i) =>
    path(
      `M${61 + 4 * i} ${182 + i * 1.2} C${245 + 5 * i} ${182 + i * 1.2} ${126 + 5 * i} 346 ${145 + 5 * i} 478`,
      i % 6 ? leaf : graphite,
      2,
    ),
  ) +
    repeat(90, (i) =>
      dot(
        429 + ((i * 47) % 157) + 25 * sin(i * 0.39),
        165 + ((i * 53) % 292),
        2 + (i % 5),
        i % 5 ? blue : leaf,
      ),
    ) +
    repeat(23, (i) =>
      path(
        curve(60, (t) => [
          808 + 69 * sin(t * 6.9 + 0.5) + i * 2.7 * cos(t * 4),
          139 + 320 * t + i * 0.7,
        ]),
        i % 6 ? graphite : blue,
        i % 6 ? 1 : 3,
      ),
    ) +
    repeat(3, (i) =>
      label(192 + i * 312, 544, ['Falling sheet', 'Spray', 'Glass ribbon'][i], grove, 29, 'middle'),
    ),
)
