import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Keys from local-review.mjs. Use only production browser captures, never film frames.
const [prior = 'before', current = 'after', base = '5860470', version = 'V10.2L'] =
  process.argv.slice(2)
for (const value of [prior, current, base, version]) assert(/^[a-z0-9_-][a-z0-9_.-]*$/i.test(value))
const labels = [
  'First stretch',
  'Twist',
  'Studio',
  'Opening to Earth',
  'Orbital pass',
  'EARTH//OS',
  'Cloud deck',
  'THAWLINE',
  'Rear track',
  'Side pass',
  'Crystal',
  'LLM Orchestrator',
  'Portal flight',
  'Verdant Skies',
  'Waterfall',
  'Condensation',
  'Fingerprint',
  'Unravelling',
  'Return fold',
  'Contact',
]
const frames = ['desktop', 'portrait'].map((view) =>
  labels.map((_, i) =>
    [prior, current].map((run) => {
      const bytes = readFileSync('.cache/' + run + '/' + view + String(i).padStart(2, '0') + '.jpg')
      assert(bytes[0] === 255 && bytes[1] === 216)
      return 'data:image/jpeg;base64,' + bytes.toString('base64')
    }),
  ),
)
writeFileSync(
  '.cache/' + current + '/comparison.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Liquid Continuum · Windows motion review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#071015;color:#f6f7f4;font:16px system-ui;padding:3vw}header,nav,main{display:flex;align-items:center;gap:14px;flex-wrap:wrap}header{justify-content:space-between}h1{font-size:clamp(22px,3vw,45px);letter-spacing:-.055em;margin:0}p{color:#b5cbd8}button,select{color:inherit;background:#102431;font:inherit;padding:10px;border:1px solid #588ca6;border-radius:5px}button{cursor:pointer}main{display:grid;grid-template-columns:1fr 1fr}figure{margin:0}img{width:100%;height:auto;max-height:72vh;object-fit:contain}figcaption{padding:12px 0;color:#d7ecf6}input{margin:20px 0;width:100%;accent-color:#51c9fb}small{font:14px monospace;color:#63cffd}
@media(max-width:720px){main{grid-template-columns:1fr}img{max-height:54vh}}
</style>
<header><h1>Liquid Continuum</h1><nav><select id="view" aria-label="Viewport"><option>Desktop</option><option>Portrait emulation</option></select><button id="prev" aria-label="Previous key">←</button><select id="key" aria-label="Scene"></select><button id="next" aria-label="Next key">→</button></nav></header>
<p>Matched browser stills at the same timeline positions. Use the two live recordings to judge timing.</p>
<input type="range" aria-label="Timeline key" min="0" max="19" value="2">
<main><figure><figcaption><small>01</small> &nbsp; Before · ${base}</figcaption><img alt="Previous implementation"></figure><figure><figcaption><small>02</small> &nbsp; After · ${version}</figcaption><img alt="Refined implementation"></figure></main>
<script>
const data=${JSON.stringify(frames)},names=${JSON.stringify(labels)},bar=document.querySelector('input'),key=document.querySelector('#key'),view=document.querySelector('#view')
names.forEach((n,i)=>key.add(new Option((i+1)+' · '+n,i)))
function show(i){bar.value=key.value=(Number(i)+names.length)%names.length;document.querySelectorAll('img').forEach((img,j)=>img.src=data[view.selectedIndex][bar.value][j])}
view.onchange=()=>show(bar.value);key.onchange=()=>show(key.value);bar.oninput=()=>show(bar.value)
document.querySelector('#prev').onclick=()=>show(+bar.value-1)
document.querySelector('#next').onclick=()=>show(+bar.value+1)
show(2)
</script></html>`,
)
