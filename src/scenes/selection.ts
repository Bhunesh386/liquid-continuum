import * as T from 'three'
import { clamp, ease, mix } from '../timeline'
import { travel } from '../motion'
import { crystal, studioMap } from '../render/crystal'

// The final seven ends land at the actual baselines, including the added
// description under an expanded touch target. Keep the HTML in the flow.
export function selection() {
  const section = document.querySelector<HTMLElement>('#capabilities')!
  const list = section.querySelector<HTMLElement>('#skills')!
  const preview = section.querySelector<HTMLElement>('#preview')!
  const buttons = Array.from(list.querySelectorAll('button'))
  const y = new Float32Array(buttons.length)
  const u = {
    current: { value: null as T.Texture | null },
    previous: { value: null as T.Texture | null },
    now: { value: new T.Vector4() },
    then: { value: new T.Vector4() },
    studioMap,
    center: { value: new T.Vector2() },
    age: { value: 0 },
    change: { value: 1 },
    open: { value: 0 },
    flip: { value: 1 },
  }
  const slices = 88
  const g = new T.PlaneGeometry(1, 1, slices, 1)
  const pos = g.getAttribute('position')
  const mat = new T.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    depthTest: false,
    side: T.DoubleSide,
    vertexShader: `
 varying vec2 sheet;
 varying vec2 P;
 void main(){
   sheet=uv;
   P=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec2 sheet;
 varying vec2 P;
 uniform sampler2D current,previous;
 uniform vec4 now,then;
 uniform vec2 center;
 uniform float age,change,open,flip;
 ${crystal}
 vec2 crop(vec2 q,vec4 plate){return clamp((q-.5)*plate.xy+plate.zw,.001,.999);}
 void main(){
   vec2 d=2.*sheet-1.;
   d.x=min(1.,2.*sheet.x/.738-1.);
   float x=sheet.x/.738;
   float roll=pow(abs(d.y),4.);
   float moving=1.-smoothstep(.02,.57,x);
   float wave=.014*sin(3.15*P.x+age*.431+3.4*P.y);
   float front=x+.052*d.y*d.y+.018*sin(6.36*d.y+age*.42)-mix(-.23,1.28,change);
   float seam=exp(-121.*front*front);
   vec2 shape=vec2(-flip*(.49*moving+.568*seam),.507*d.y*roll);
   vec3 n=normalize(vec3(shape+vec2(wave,-wave),max(.24,1.-.527*length(shape))));
   vec2 ray=refract(vec3(0.,0.,-1.),n,1./1.46).xy;
   // Plane projection keeps the subject upright as both rims move.
   // The shoulders and the narrow neck refract into the image.
   float h=clamp(.5+(P.y-center.x)*center.y,0.,1.);
   vec2 q=vec2(.5+.5*d.x*flip,mix(h,sheet.y,.161*moving));
   q+=ray*(.174+.073*moving+.083*seam)+vec2(0.,wave*(moving+.23*roll));
   vec3 a=texture2D(current,crop(q,now)).rgb;
   vec3 b=texture2D(previous,crop(q,then)).rgb;
   vec3 col=mix(a,b,smoothstep(-.073,.053,front));
   vec3 lamp=studioLight(reflect(vec3(0.,0.,-1.),n),vec3(P,.15));
   float curl=roll*(.73+.27*sin(12.852*P.x+age*.36));
   vec3 silver=mix(vec3(.302,.526,.654),vec3(.924,.972,1.),.5+.5*sin(6.28*(1.18*d.y+.29*x)+age*.76));
   col=mix(col,silver,clamp(.819*moving+.52*curl+.172*seam+.27*(1.-open),0.,1.));
   col+=lamp*(.079+.38*curl+.12*seam);
   col+=vec3(.683,.911,1.)*(pow(seam,9.)*.325+smoothstep(.935,1.,abs(d.y))*.31);
   gl_FragColor=vec4(col,1.);
 }`,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  const layout = {
    y,
    start: 0,
    end: 0,
    scroll: 0,
    active: 2,
    top: 0,
    bottom: 0,
    stacked: false,
    revision: 0,
  }
  let image: HTMLImageElement | undefined,
    startTime = -10,
    lastTime = 0
  let previousY = 0,
    activeY = 0,
    offset = 0
  const events = new AbortController()
  function sync() {
    const h = 2 / innerHeight
    const origin = section.getBoundingClientRect(),
      strip = list.getBoundingClientRect()
    const area = preview.querySelector('img')!.getBoundingClientRect()
    const height = (a: number) => 1 - (a - origin.top) * h
    const x = (v: number) => (v - innerWidth * 0.5) * h
    buttons.forEach((b, k) => {
      y[k] = height(b.getBoundingClientRect().bottom)
    })
    layout.start = x(strip.left)
    layout.end = x(strip.right)
    layout.scroll = Math.max(0, section.scrollHeight - innerHeight) * h
    layout.stacked = area.top >= strip.bottom - 1
    layout.top = height(area.top)
    layout.bottom = height(area.bottom)
    layout.active = buttons.findIndex((b) => b.getAttribute('aria-pressed') === 'true')
    layout.revision++
  }
  function change() {
    previousY = activeY - offset
    sync()
    const carrier = preview.querySelector('img')!
    if (!image) previousY = y[layout.active]
    image = carrier
    startTime = lastTime
    function present() {
      if (carrier !== image || !carrier.naturalWidth) return
      const next = new T.Texture(carrier)
      next.needsUpdate = true
      if (u.previous.value !== u.current.value) u.previous.value?.dispose()
      u.previous.value = u.current.value ?? next
      u.current.value = next
      layout.revision++
      preview.dataset.optical = ''
    }
    if (carrier.complete) present()
    else carrier.addEventListener('load', present, { once: true, signal: events.signal })
    carrier.addEventListener(
      'error',
      () => {
        if (carrier === image) {
          delete preview.dataset.optical
          layout.revision++
        }
      },
      { once: true, signal: events.signal },
    )
  }
  change()
  list.addEventListener('skillchange', change, { signal: events.signal })
  // Occupied half-width and centre vary independently. At the neck both
  // derivatives vanish, matching the selected divider's tangent.
  let anchor = 0,
    exit = 0,
    mid = 0,
    half = 0,
    neck = 0,
    opening = 0,
    roll = 0,
    surge = 0
  function edge(t: number, side: number, v: T.Vector4) {
    // Close the advancing front with a quarter ellipse. At full reach
    // the turn is just outside the viewport.
    const angle = clamp((t - 0.738) / 0.262) * Math.PI * 0.5
    const q = (Math.min(0.738, t) + ((0.262 * 2) / Math.PI) * Math.sin(angle)) / 0.738
    const f = clamp(q) * clamp(q) * (3 - 2 * clamp(q))
    const dist = travel(q, 0.003, 0.963, 0.561)
    const tension = Math.sin(Math.PI * t)
    const bulge = (0.039 + 0.053 * surge) * tension
    const lift = 0.035 * tension * tension * Math.sin(6.19 * t + opening * 5.31 + roll * 3.76)
    const center = mix(neck, mid, dist) + half * lift
    const breadth =
      half * (mix(dist, f, 0.163) + bulge * t * t + 0.018 * f * Math.sin(7 * t + 1.194 * side))
    return v.set(
      mix(anchor, exit, q),
      center + side * breadth * Math.cos(angle),
      0.12 + 0.025 * tension,
      Math.min(0.024, half * 0.094) *
        (0.83 + 0.41 * tension + 0.19 * Math.sin(t * 8.1 + side)) *
        opening,
    )
  }
  const knot = new T.Vector4()
  function cord(t: number, v: T.Vector4) {
    const x = layout.end,
      dx = anchor - x
    const turn = ease(t, 0.62, 1)
    v.set(
      x + dx * (turn + 0.969 * Math.sin(Math.PI * t)),
      mix(activeY, neck, ease(t, 0, 0.966)),
      0.146,
      0.0034 * opening,
    )
  }
  function crop(tex: T.Texture, v: T.Vector4) {
    const pic = tex.image as HTMLImageElement
    const ratio =
      (((Math.abs(exit - anchor) * 0.5) / Math.max(0.01, half)) * pic.naturalHeight) /
      pic.naturalWidth
    const truck = pic.src.includes('tracking')
    const zoom = truck && !layout.stacked ? 0.744 : 1
    const width = Math.min(1, ratio) * zoom
    const h = Math.min(1, 1 / ratio) * zoom
    const focusX = truck ? 0.316 : pic.src.includes('earth') ? 0.621 : 0.51
    const focusY = truck ? 0.456 : pic.src.includes('earth') ? 0.431 : 0.5
    v.set(
      width,
      h,
      T.MathUtils.clamp(focusX, width * 0.5, 1 - width * 0.5),
      T.MathUtils.clamp(focusY, h * 0.5, 1 - h * 0.5),
    )
  }
  function update(s: number, p: number, w: number, time: number, advance: number) {
    roll = advance
    lastTime = time
    const enter = s === 14 ? travel(p, 0.686, 0.952) : s === 15 || s === 16 ? 1 : 0
    const progress = clamp((time - startTime) / 0.364)
    u.change.value = travel(progress, 0, 1, 0.19)
    offset = layout.scroll * (s === 15 ? p : s === 16 ? 1 : 0)
    activeY = mix(previousY, y[layout.active], ease(progress, 0, 0.759)) + offset
    surge = 4 * progress * (1 - progress)
    opening = enter * (s === 16 ? 1 - travel(p, 0.009, 0.228) : 1)
    u.age.value = time
    u.open.value = opening
    const { stacked, top, bottom } = layout
    u.flip.value = stacked ? -1 : 1
    mesh.visible = opening > 0.0001 && !!u.current.value && preview.hasAttribute('data-optical')
    if (mesh.visible) {
      anchor = layout.end + (stacked ? 0.044 * w : 0)
      exit = mix(anchor, (stacked ? -1 : 1) * w * 1.033, opening)
      neck = stacked ? (top + bottom) * 0.5 + offset : activeY
      const y0 = (top + bottom) * 0.5 + offset
      mid = mix(neck, y0 + 0.062 * roll, opening)
      half = Math.max(0.001, (top - bottom) * 0.5 * opening * (1 + 0.107 * roll - 0.113 * surge))
      u.center.value.set(mid, 0.5 / half)
      crop(u.current.value!, u.now.value)
      crop(u.previous.value!, u.then.value)
      for (let k = 0; k <= slices; k++) {
        edge(k / slices, 1, knot)
        pos.setXYZ(k, knot.x, knot.y, 0)
        edge(k / slices, -1, knot)
        pos.setXYZ(k + slices + 1, knot.x, knot.y, 0)
      }
      pos.needsUpdate = true
    }
    return { offset, opening: mesh.visible ? opening : 0, progress }
  }
  return {
    mesh,
    layout,
    sync,
    edge,
    cord,
    update,
    dispose() {
      events.abort()
      delete preview.dataset.optical
      if (u.previous.value !== u.current.value) u.previous.value?.dispose()
      u.current.value?.dispose()
      mat.dispose()
      g.dispose()
    },
  }
}
