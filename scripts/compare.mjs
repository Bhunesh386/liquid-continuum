// Standalone review viewer. Do not ship captured frames with the website.
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const [
  before = '.cache/v101',
  after = '.cache/v102',
  file = '../Liquid-Continuum-V10.2-comparison.html',
] = process.argv.slice(2)
const rows = [
  [1, 'Hero to EARTH//OS'],
  [3, 'Atmospheric descent'],
  [5, 'Rover tracking'],
  [6, 'Crystal to network'],
  [8, 'Glass portal'],
  [10, 'Waterfall to Lab'],
  [12, 'Fingerprint'],
  [14, 'Seven strands'],
  [16, 'Return to glass'],
]
const indices = [before, after].map(
  (dirname) =>
    new Map(
      JSON.parse(readFileSync(dirname + '/index.json', 'utf8')).records.map((r) => [r.label, r]),
    ),
)
const frames = rows.map(([s]) =>
  ['', 'portrait-'].map((prefix) =>
    [0, 20, 40, 60, 80, 100].map((p) => {
      const filename =
        prefix + 'forward-' + String(s).padStart(2, '0') + '-' + String(p).padStart(3, '0')
      const [a, b] = indices.map((data) => data.get(filename))
      assert.equal(a.width, b.width)
      assert.equal(a.height, b.height)
      assert.ok(Math.abs(a.p - b.p) < 0.003 && a.s === b.s, filename)
      return [before, after].map(
        (dirname) =>
          'data:image/jpeg;base64,' + readFileSync(dirname + '/' + filename + '.jpg', 'base64'),
      )
    }),
  ),
)
writeFileSync(
  file,
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Liquid Continuum · Motion comparison</title>
<style>
*{box-sizing:border-box}body{font:16px/1.42 system-ui;margin:0 auto;padding:3vw;color:#f5f5f2;background:#080a0c;max-width:1740px}h1{font-size:clamp(24px,3.5vw,62px);margin:.14em 0 .42em;letter-spacing:-.047em}small{color:#9bd9ff;font-weight:650;letter-spacing:.09em}nav{display:flex;align-items:center;gap:.7em;flex-wrap:wrap}button,select{padding:.6em 1em;min-height:44px;border:1px solid #496470;border-radius:5em;color:inherit;background:#10212b;font:inherit}button{cursor:pointer}output{font-variant-numeric:tabular-nums;width:3em}input{flex:1;accent-color:#87dafa;height:40px}main{display:flex;gap:1vw;justify-content:center}figure{margin:1.1rem 0;flex:1;text-align:center}figcaption{font-weight:600;margin-bottom:10px}img{width:100%;height:auto;max-height:65vh;object-fit:contain}p{color:#a6b8c2;font-size:.88em}@media(max-width:720px){main:not(.mobile){flex-direction:column}nav{gap:5px}input{flex-basis:70%}button,select{padding:.4rem .8rem}}
</style>
<small>BHUNESH SHARMA &nbsp; / &nbsp; LIQUID CONTINUUM</small>
<h1>Transition comparison</h1>
<nav aria-label="Compare views">
<select id="sequence" aria-label="Sequence">${rows.map(([, name], i) => '<option value="' + i + '">' + name + '</option>').join('')}</select>
<button id="format">Show portrait</button>
<input id="step" aria-label="Scroll progress" type="range" min="0" max="5" step="1" value="2">
<output id="percent" for="step"></output>
</nav>
<main><figure><figcaption>Before · V10.1</figcaption><img alt="Previous composition"></figure>
<figure><figcaption>After · V10.2</figcaption><img alt="Revised composition"></figure></main>
<p>Matched browser captures at six scroll positions per sequence. The walkthroughs show the frames between these landmarks.</p>
<script>
const frames=${JSON.stringify(frames)}
const select=document.querySelector('select'),step=document.querySelector('input'),button=document.querySelector('button')
let portrait=false
function show(){
  const urls=frames[+select.value][+portrait][+step.value]
  document.querySelectorAll('img').forEach((img,i)=>img.src=urls[i])
  document.querySelector('output').value=step.value*20+'%'
  document.querySelector('main').classList.toggle('mobile',portrait)
  button.textContent=portrait?'Show landscape':'Show portrait'
}
button.onclick=()=>{portrait=!portrait;show()}
select.onchange=step.oninput=show
show()
</script></html>`,
)
