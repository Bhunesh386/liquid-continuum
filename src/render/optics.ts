import studio from './studio.json'
import { aperture } from './aperture'
import { travel } from '../motion'
import { filament } from './filament'
import { crystal } from './crystal'
import * as T from 'three'
import { ease, mix, type Pose } from '../timeline'
import type { Input } from './input'
const tau = 2 * Math.PI
function soften(points: T.Vector3[], sigma: number) {
  const count = points.length,
    source = points.map((p) => p.clone())
  const extent = Math.min(Math.floor(count / 2), Math.ceil(sigma * 3.5))
  let total = 1
  for (let offset = 1; offset <= extent; offset++) {
    const weight = Math.exp(-0.5 * (offset / sigma) ** 2)
    for (let i = 0; i < count; i++)
      points[i]
        .addScaledVector(source[(i + offset) % count], weight)
        .addScaledVector(source[(i + count - offset) % count], weight)
    total += 2 * weight
  }
  for (const point of points) point.divideScalar(total)
}
function nameMap() {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  const bounds = new T.Vector4()
  const texture = new T.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  function sync() {
    canvas.width = innerWidth
    canvas.height = innerHeight
    texture.needsUpdate = true
    if (document.documentElement.dataset.art || !document.fonts.check('100px Anton')) return
    document.querySelectorAll('h1 span').forEach((el, i) => {
      const box = el.getBoundingClientRect(),
        css = getComputedStyle(el)
      const [dx = 0, dy = 0] =
        css.translate === 'none' ? [] : css.translate.split(' ').map(parseFloat)
      const top = box.top - dy
      bounds.setComponent(2 * i, 1 - top / innerHeight)
      bounds.setComponent(2 * i + 1, box.height / innerHeight)
      ctx.save()
      ctx.font = css.fontSize + ' Anton'
      ctx.letterSpacing = css.letterSpacing
      const text = el.textContent!,
        m = ctx.measureText(text)
      ctx.translate(
        box.left - dx,
        top + box.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      )
      ctx.scale(box.width / m.width, 1)
      ctx.lineWidth = parseFloat(css.webkitTextStrokeWidth)
      ctx.strokeText(text, 0, 0)
      ctx.fillText(text, 0, 0)
      ctx.restore()
    })
    texture.needsUpdate = true
  }
  return { texture, sync, bounds }
}
const { anchors, portrait, closure } = studio
// All seven loose filaments contract onto this same center line.
export function closingCurve(w: number, m: boolean) {
  return new T.CatmullRomCurve3(
    closure.map(
      ([x, y, z]) =>
        new T.Vector3(x * 2 * w, y * 2.03 * (m ? 0.307 : 0.72) + (m ? 0.006 : 0.132), z),
    ),
    true,
  )
}
export function sculpture() {
  const group = new T.Group(),
    type = nameMap()
  const u = {
    planet: { value: new T.Vector3() },
    sceneMap: { value: null as T.Texture | null },
    transmit: { value: 0 },
    ink: { value: type.texture },
    size: { value: new T.Vector2() },
    touch: { value: new T.Vector4() },
    origin: { value: new T.Vector2() },
    wave: { value: 0 },
    stretch: { value: 0 },
    bounds: { value: type.bounds },
    reveal: { value: new T.Vector3() },
    letters: { value: 1 },
    alpha: { value: 1 },
    night: { value: 0 },
    clock: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    vertexShader: `
 varying float thickness;varying vec3 world;varying vec3 norm;varying vec2 coord;
 attribute float radius; attribute vec4 farWall; varying vec4 rear; uniform vec2 size,origin;uniform vec4 touch;uniform float wave,stretch,clock;
 void main(){
 vec3 v=(modelMatrix*vec4(position,1.)).xyz;
 vec2 delta=touch.xy-v.xy;
 float r=length(delta), reach=size.x*.115;
 float hover=1.-smoothstep(0.,reach,r);
 v.xy+=delta*hover*(.27+.12*touch.w)*touch.z;
 vec2 ripple=origin-v.xy;r=length(ripple);
 float pulse=exp(-pow(abs(r-wave*.84)*13.,2.))*(1.-smoothstep(.05,.68,wave));
 v.xy+=ripple/(r+.01)*sin(r*51.-wave*40.)*pulse*.021;
 v+=normal*radius*(.029*sin(18.84956*uv.x-clock*1.13)+.023*sin(31.416*uv.x+clock*.81));
 v.y+=stretch*.7*v.x/size.x+.003*sin(v.x*5.+clock);
 rear=vec4(normalMatrix*farWall.xyz,farWall.w);thickness=radius;world=v;coord=uv;norm=normalMatrix*normal+vec3(delta*hover*touch.z*.82+ripple*pulse*.45,0.);gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
    fragmentShader: `
 varying float thickness;varying vec3 world;varying vec2 coord;varying vec3 norm;
 varying vec4 rear;uniform sampler2D ink; uniform float night,letters,alpha,clock;
 uniform vec2 size; uniform vec4 touch;
 uniform vec3 planet; uniform sampler2D sceneMap;uniform float transmit;
 uniform vec4 bounds;uniform vec3 reveal;
 float imprint(vec2 p){
   bool upper=p.y>bounds.z+.11*reveal.z;
   vec2 row=upper?bounds.xy:bounds.zw;
   p-=reveal.z*(upper?vec2(-.09,.12):vec2(.12,-.11));
   float y=(row.x-p.y)/max(.001,row.y);
   float depth=upper?y:1.-y;
   float amount=upper?reveal.x:reveal.y;
   return texture2D(ink,p).a*step(0.,y)*step(y,1.)*(1.-smoothstep(amount-.005,amount+.005,depth));
 }
 ${crystal}
 void main(){
 vec2 uv=world.xy/size+.5;
 vec3 n=normalize(norm+.009*sin(world.yxz*8.+coord.x*25.13274+clock*.66));
 vec3 inner=refract(vec3(0.,0.,-1.),n,.70);
 // Steer the rear normal toward the ray as it traverses the curved back wall.
 float chord=max(.0001,rear.w);
 vec3 exitN=normalize(rear.xyz+vec3(inner.xy,0.)*min(1.8,chord/max(.001,thickness)));
 vec3 exitRay=refract(inner,-exitN,1./.70);
 vec2 lens=touch.xy-world.xy;
 float magnify=touch.z*(1.-smoothstep(.015,.118,length(lens)));
 vec2 bend=(inner.xy*chord+exitRay.xy*thickness*.85)/size;
 vec2 sampleAt=uv+bend+lens*magnify*.24/size;
 vec3 face=vec3(imprint(sampleAt-.009*bend),imprint(sampleAt),imprint(sampleAt+.011*bend));
 float front=imprint(uv)*letters*smoothstep(-.015,.045,-world.z+.71*thickness);
 vec3 base=mix(vec3(.94,.968,.978),vec3(.016,.037,.058),night);
 if(transmit>0.)base=mix(base,texture2D(sceneMap,sampleAt).rgb,transmit);
 base=mix(base,vec3(.012,.021,.028),face*letters*.72*smoothstep(-.04,.17,world.z));
 vec3 col=crystal(n,inner,exitN,base,world,night);
 // The back of the aperture only catches the edge of the key light.
 col*=1.-night*.3*smoothstep(.0,.35,-world.z);
 float edge=smoothstep(.0,.21,n.z);
 float behind=smoothstep(.015,.135,-world.z)*(1.-smoothstep(-.003,.003,length(uv*vec2(size.x*.5,1.)-planet.xy)-planet.z));
 gl_FragColor=vec4(col,alpha*(1.-behind)*(1.-front)*(.51+.49*edge));
 }`,
  })
  const tube = new T.Mesh(new T.BufferGeometry(), material)
  const turns = [filament(material, true), filament(material, false)]
  group.add(tube, ...turns.map((turn) => turn.mesh))
  const bead = new T.SphereGeometry(1, 32, 18)
  bead.setAttribute(
    'radius',
    new T.BufferAttribute(new Float32Array(bead.attributes.position.count).fill(0.021), 1),
  )
  const beadRear = new T.BufferAttribute(new Float32Array(bead.attributes.position.count * 4), 4)
  bead.setAttribute('farWall', beadRear)
  for (let i = 0; i < beadRear.count; i++) {
    const { x, y, z } = new T.Vector3().fromBufferAttribute(bead.attributes.normal, i)
    beadRear.setXYZW(i, x, y, -z, 0.044 * Math.abs(z))
  }
  const drops = Array.from({ length: 4 }, () => {
    const obj = new T.Mesh(bead, material)
    group.add(obj)
    return obj
  })
  const profile = (knots: number[][], channel: number) =>
    new T.SplineCurve(
      [...knots.slice(-1), ...knots, knots[0], knots[1]].map(
        (k, i) => new T.Vector2(i, k[channel] ?? 0),
      ),
    )
  const profiles = [anchors, portrait, closure].map((rail) =>
    [3, 4, 5].map((ch) => profile(rail, ch)),
  )
  let last = ''
  function apply(
    pose: Pose,
    w: number,
    m: boolean,
    intro: number,
    time: number,
    input: Input,
    level: number,
  ) {
    const { orbit: o, descent: d, s, p } = pose,
      contact = s >= 16
    const open = contact ? 0 : o,
      draw = travel(intro, 0.015, 0.356, 0.22),
      form = travel(intro, 0.153, 0.473),
      settle = travel(intro, 0.483, 0.921),
      recoil = Math.sin((intro - 0.41) * 16) * form * (1 - settle)
    const rim = aperture(open, m),
      scale = rim.scale
    const ring = travel(open, 0.018, 0.309, 0.18)
    const uncoil = Math.sin(ring * Math.PI)
    const pull = Math.sin(settle * Math.PI)
    const width = w * 2
    u.size.value.set(width, 2)
    u.touch.value.set((input.x - 0.5) * width, (input.y - 0.5) * 2, input.pull, input.strain)
    u.origin.value.set((input.rippleX - 0.5) * width, (input.rippleY - 0.5) * 2)
    u.wave.value = input.age
    u.stretch.value = input.speed
    u.clock.value = time
    u.night.value = contact ? 1 : ease(open, 0.215, 0.365)
    u.reveal.value.set(ease(intro, 0.39, 0.65), ease(intro, 0.58, 0.82), ease(open, 0, 0.31))
    u.letters.value = contact ? 0 : 1 - ease(open, 0, 0.27)
    u.alpha.value = contact ? (s === 16 ? travel(p, 0.541, 0.748) : 1) : 1 - ease(d, 0.13, 0.46)
    const gather = s === 16 ? 1 - travel(p, 0.53, 0.753) : 0
    // Descent translates the entire seated aperture. Leave the sweep and
    // both walls resident instead of re-uploading them every frame.
    tube.position.y = contact ? 0 : -travel(d, 0, 0.58) * 1.25
    const id = [w, m, intro, open, level, contact, gather].join('/')
    if (last === id) return
    last = id
    for (const turn of turns) turn.apply(open, w, m, u.planet.value)
    const size = Math.min(width * 0.85, 2.6)
    const knots = contact ? closure : m ? portrait : anchors
    const points = knots.map(([x, y, z], i) => {
      const phase = (i * tau) / knots.length
      // Carry the long shoulder first. Leave enough material on the return
      // for the smaller lobe to unwind underneath, instead of folding in place.
      const advance = m ? -0.22 * Math.sin(phase) : 0.71 * Math.sin(phase - 0.27) + 0.15
      const a = Math.PI - phase - advance * (1 - travel(open, 0.23, 0.52)) + 0.38 * rim.sweep
      const rx = rim.span * Math.cos(a),
        ry = rim.radius * Math.sin(a) + rx * rim.slope
      const xx = mix(x, rx, ring) + 0.024 * uncoil * Math.cos(phase * 2 - 0.8),
        yy =
          mix(y, ry, ring) + uncoil * (0.055 * Math.sin(phase * 2 - 0.68) - 0.03 * Math.sin(phase))
      // A nearly closed spindle stretches sideways, twists in depth, then
      // relaxes from a symmetric figure eight into the asymmetric type fold.
      // Spread the turn over a rounded cap, then advance the right crest
      // ahead of the returning strand so it can fold without reversing.

      const angle = phase + form * (advance + 0.13)
      const along = -Math.cos(angle),
        turn = Math.sin(angle)
      const cap = turn / Math.sqrt(0.019 + 0.981 * turn * turn)
      const silk = mix(0.014, width * 0.418, draw) * along
      const lift = mix(
        0.009 * turn,
        0.039 * cap + 0.106 * along ** 3 - 0.164 * Math.sin(3.4 * along + draw * 2.4),
        draw,
      )
      const flowX =
        mix(silk, width * 0.415 * along, form) +
        width * 0.092 * Math.sin(Math.PI * draw) * (1 - form)
      const flowY = mix(lift, (0.338 * Math.sin(2 * angle) + 0.133 * along) * (m ? 0.69 : 1), form)
      const X = (xx * scale + rim.x) * width
      const Y =
        (yy * scale * (m && !contact ? mix(2, 1.45, ring) : mix(2, 2.03, ring)) + rim.y) *
          (contact ? (m ? 0.307 : 0.72) : 1) +
        (contact ? (m ? 0.006 : 0.132) : 0)
      // The leading shoulder seats first. A capillary wave returns down the slack side.
      const lag = 0.031 * Math.sin(phase - 0.35)
      const blend = travel(intro, 0.462 - lag, 0.898 - lag) + 0.025 * recoil
      if (intro === 1)
        return new T.Vector3(
          X,
          Y,
          mix(z, -0.42 * Math.sin(a + 0.19) + 0.57 * rim.horizon, ring) +
            0.21 * uncoil * Math.cos(phase * 2 - 0.52),
        )
      return new T.Vector3(
        mix(flowX, X, blend) + 0.021 * recoil * Math.sin(2 * a),
        mix(flowY, Y, blend) + 0.034 * recoil * Math.cos(a),
        mix(
          (m ? -1 : 1) * 0.22 * turn * form,
          mix(z, -0.42 * Math.sin(a + 0.19) + 0.57 * rim.horizon, ring) +
            0.21 * uncoil * Math.cos(phase * 2 - 0.52),
          settle,
        ),
      )
    })
    // Let surface tension redistribute tight turns while under load.
    // Cyclic diffusion preserves the centroid and never reads the previous frame.
    const load = m ? 0.6 * uncoil : Math.max(uncoil, pull)
    if (!m && load > 0) {
      // Pull the heel down before the toe lifts. The two ends of the
      // overhang must pass each other in depth before the curl is released.
      for (let i = 0; i < points.length; i++) {
        const k = i / points.length
        const offset = (k - 0.78) * 22
        const arc = offset * Math.exp(-offset * offset * 0.31)
        points[i].y += load * (0.38 * arc - 0.057 * Math.cos(k * tau * 2))
        points[i].z += load * 0.47 * Math.sin((k - 0.14) * tau * 2)
      }
    }
    if (load > 0) soften(points, load * Math.sqrt(0.42 * (m ? 8 : 29 + 80 * ring)))
    const path = new T.CatmullRomCurve3(points, true, 'catmullrom')
    const segments = m ? 192 : [160, 256, 314][level],
      radial = m ? 42 : [32, 46, 58][level]
    // Keep the index, UVs and GPU buffers throughout the shot.
    if (tube.geometry.attributes.position?.count !== (segments + 1) * (radial + 1)) {
      tube.geometry.dispose()
      tube.geometry = new T.TubeGeometry(path, segments, 1, radial, true)
      tube.geometry.setAttribute(
        'radius',
        new T.BufferAttribute(new Float32Array((segments + 1) * (radial + 1)), 1),
      )
      tube.geometry.setAttribute(
        'farWall',
        new T.BufferAttribute(new Float32Array((segments + 1) * (radial + 1) * 4), 4),
      )
      for (const key of ['position', 'normal', 'radius', 'farWall']) {
        const attr = tube.geometry.getAttribute(key)
        if (attr instanceof T.BufferAttribute) attr.setUsage(T.DynamicDrawUsage)
      }
      tube.frustumCulled = false
    }
    const g = tube.geometry,
      attr = g.attributes.position,
      radii = g.attributes.radius
    const point = new T.Vector3(),
      tangent = new T.Vector3(),
      section = new T.Vector2(),
      axis = new T.Vector3(),
      side = new T.Vector3(),
      v = new T.Vector3()
    const cross = Array.from({ length: radial + 1 }, (_, j) => [
      Math.cos((tau * j) / radial),
      Math.sin((tau * j) / radial),
    ])
    const [breadth, relief, shear] = profiles[contact ? 2 : m ? 1 : 0]
    const seat = contact ? 0 : settle * (1 - ring) * (1 - load)
    // Invert arc length so taper and folds stay aligned during the orbit.
    const lengths = path.getLengths(knots.length * 32)
    let cursor = 1
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const distance = t * lengths[lengths.length - 1]
      while (cursor < lengths.length - 1 && lengths[cursor] < distance) cursor++
      const knot =
        (cursor -
          1 +
          (distance - lengths[cursor - 1]) /
            Math.max(0.000001, lengths[cursor] - lengths[cursor - 1])) /
        32
      // Keep sections near the tight meniscus even when its arc is shorter
      // than one uniform step. Redistribute by distance as the loop opens.
      const u = mix(t, knot / knots.length, form)
      const center = path.getPoint(u, point)
      const b = path.getTangent(u, tangent)
      const targetRadius =
        size *
        mix(
          ring === 1 ? 0 : breadth.getPoint((knot + 1) / (knots.length + 2), section).y,
          0.033 + 0.023 * Math.cos(t * tau * 2 - 0.06 + (1 - open) * 5.2) + 0.028 * rim.sweep,
          ring,
        ) *
        scale *
        (1 - ring * 0.13 - 0.22 * load) *
        (contact ? 1.08 - 0.71 * gather : 1)
      const radius =
        (1 - 0.45 * load * Math.pow(b.z, 4)) *
        mix(
          mix(
            m ? 0.052 : 0.069,
            (m ? 0.034 : 0.043) + (m ? 0.026 : 0.064) * form + 0.024 * Math.cos(2 * t * tau),
            draw,
          ),
          targetRadius,
          settle,
        )
      // The section becomes circular as it faces the lens. Its apparent
      // rotation is then independent of the projected tangent at the pole.
      const round = load * Math.min(1, b.z * b.z * 1.8)
      axis.set(-b.y, b.x, 0).normalize()
      side
        .crossVectors(axis, b)
        .lerp(v.set(0, 0, -1), seat)
        .normalize()
      const key = (knot + 1) / (knots.length + 2)
      const depth =
        seat === 0 ? radius : mix(radius, relief.getPoint(key, section).y * size * scale, seat)
      const roll = mix(
        0.59 * Math.sin(t * tau * 3 + intro * 3 + open * 4) * draw,
        seat === 0 ? 0 : shear.getPoint(key, section).y,
        seat,
      )
      const flute = draw * (0.09 + 0.07 * Math.cos(t * tau * 4 + open * 4))
      const drift = 2 * Math.sin(t * tau * 3 + intro)
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j
        const [x, y] = cross[j]
        // The shallow flute moves across the belly as the glass is drawn.
        const crest = mix(
          y * (1 + draw * (0.25 * x - 0.32 * x * x)) +
            roll * x +
            0.11 * draw * (2 * x * x - 1) +
            flute * (x * x - 1) * (1 - 4 * x * x + drift * x),
          y,
          round,
        )
        v.copy(center)
          .addScaledVector(axis, radius * x)
          .addScaledVector(side, depth * crest)
        radii.setX(k, radius)
        attr.setXYZ(k, v.x, v.y, v.z)
      }
    }
    attr.needsUpdate = radii.needsUpdate = true
    // Central differences along the material grid include the taper and twist.
    // Wrap both seams so duplicate vertices get identical normals without
    // accumulating triangle normals or allocating temporary weld vectors.
    const rear = g.attributes.farWall,
      n = g.attributes.normal,
      p3 = attr.array
    const row = 3 * (radial + 1)
    for (let i = 0; i <= segments; i++) {
      const back = ((i + segments - 1) % segments) * row
      const front = ((i + 1) % segments) * row
      const start = (i % segments) * row
      for (let j = 0; j <= radial; j++) {
        const offset = (j % radial) * 3
        const a = back + offset,
          b = front + offset
        const c = start + ((j + radial - 1) % radial) * 3,
          d = start + ((j + 1) % radial) * 3
        const ax = p3[b] - p3[a],
          ay = p3[b + 1] - p3[a + 1],
          az = p3[b + 2] - p3[a + 2]
        const bx = p3[d] - p3[c],
          by = p3[d + 1] - p3[c + 1],
          bz = p3[d + 2] - p3[c + 2]
        v.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize()
        // The opposite face is the reflected column of the same section.
        const k = i * (radial + 1) + j
        const other = k + radial - 2 * j
        n.setXYZ(k, v.x, v.y, v.z)
        rear.setXYZW(other, v.x, v.y, v.z, Math.abs(p3[k * 3 + 2] - p3[other * 3 + 2]))
      }
    }
    n.needsUpdate = true
    rear.needsUpdate = true

    const positions = m
      ? [
          [0.423, 0.368, 0.043],
          [0.349, 0.317, 0.039],
          [-0.418, 0.101, 0.029],
          [0.327, -0.081, 0.051],
        ]
      : [
          [-0.303, 0.371, 0.021],
          [0.165, -0.34, 0.014],
          [0.103, -0.411, 0.006],
          [0.397, 0.052, 0.009],
        ]
    drops.forEach((obj, i) => {
      const [x, y, r] = positions[i]
      obj.visible = !contact && intro > 0.7 && open < 0.19
      obj.position.set(x * width, y * 2, 0.23)
      obj.rotation.z = 0.55
      obj.scale.setScalar(size * r * ease(intro, 0.7, 1) * (1 - ease(open, 0.05, 0.19)))
      obj.scale.x *= m ? 1 : 1.9
      obj.scale.y *= m ? 1 : 0.74
    })
  }
  return {
    group,
    apply,
    sync: type.sync,
    transmission(texture: T.Texture | null, amount: number, disc?: T.Vector3) {
      if (disc) u.planet.value.copy(disc)
      else u.planet.value.set(0, 0, -1)
      u.sceneMap.value = texture
      u.transmit.value = amount
    },
  }
}
