import { mix } from '../timeline'
import { returnLight } from './return'
import { frozenEdge } from './freeze'
import { receiver } from './receiver'
import { coefficients, shell } from './sweep'
import { glassVertex } from './wall'
import { travel } from '../motion'
import { cutGlass, crystal, studioMap } from './crystal'
import * as T from 'three'
import { ease, type Pose } from '../timeline'
import type { Input } from './input'
export { closingCurve } from './sweep'
function nameMap() {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  const bounds = new T.Vector4()
  const texture = new T.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  function sync() {
    // A GPU texture keeps its allocated dimensions across ordinary
    // uploads. Reallocate the title mask when the viewport changes.
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) texture.dispose()
    canvas.width = innerWidth
    canvas.height = innerHeight
    texture.needsUpdate = true
    if (document.documentElement.dataset.art || !document.fonts.check('100px Anton')) return
    // Measure the resting title even if the viewport changes during yaw.
    const title = document.querySelector('h1')!
    const previous = title.style.transform
    title.style.transform = 'none'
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
    title.style.transform = previous
    texture.needsUpdate = true
  }
  return { texture, sync, bounds }
}

export function sculpture() {
  const group = new T.Group(),
    type = nameMap()
  const u = {
    cutGlass,
    studioMap,
    freeze: { value: 0 },
    plates: { value: null as T.Texture | null },
    sections: { value: null as T.DataTexture | null },
    loose: { value: false },
    beadSize: { value: 0 },
    planet: { value: new T.Vector3() },
    sceneMap: { value: null as T.Texture | null },
    transmit: { value: 0 },
    ink: { value: type.texture },
    size: { value: new T.Vector2() },
    drag: { value: new T.Vector4() },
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
    vertexShader: glassVertex,
    fragmentShader: `
 varying vec3 world,norm;
 varying float thickness;
 varying vec4 rear;uniform sampler2D ink; uniform vec2 origin; uniform float wave; uniform bool loose; uniform float night,letters,alpha,clock;
 uniform vec2 size; uniform vec4 touch;uniform float freeze;uniform sampler2D plates;varying vec2 wall;
 uniform vec3 planet; uniform sampler2D sceneMap;uniform float transmit;
 uniform vec4 bounds;uniform vec3 reveal;
 float imprint(vec2 p){
   bool upper=p.y>bounds.z+.11*reveal.z;
   vec2 row=upper?bounds.xy:bounds.zw;
   p-=reveal.z*(upper?vec2(-.28,.074):vec2(-.385,-.11));
   float y=(row.x-p.y)/max(.001,row.y);
   float depth=upper?y:1.-y;
   float amount=upper?reveal.x:reveal.y;
   return texture2D(ink,p).a*step(0.,y)*step(y,1.)*(1.-smoothstep(amount-.005,amount+.005,depth));
 }

 ${crystal}
 void main(){
 vec2 uv=world.xy/size+.5;
 vec3 n=normalize(norm+(cutGlass?.002:.008)*sin(world.yxz*8.+clock*.66));
 vec2 rad=world.xy-origin;
 float radius=length(rad);
 float crest=radius-wave*.863;
 float impulse=exp(-crest*crest*104.)*(1.-smoothstep(.061,.621,wave));
 n=normalize(n+vec3(rad/(radius+.002)*sin(crest*66.)*impulse*.376,0.));
 // As ice advances, the flowing internal reflection splits along
 // conchoidal planes. Keep the outer wall smooth and the fractures inside it.
 vec3 salt=vec3(0.);
 float pocket=0.;
 if(freeze>0.){
   vec2 grain=vec2(wall.x*.196+wall.y*.306,wall.y*1.89-.353*wall.x);
   vec3 ice=texture2D(plates,grain).rgb;
   vec3 vein=texture2D(plates,vec2(.23,.5)+grain*vec2(-1.19,1.48)+ice.rb*.034).rgb;
   pocket=smoothstep(-.45,.62,wall.x*.41+.38*cos(24.*wall.y)+.98*(ice.b-.49));
   float weight=freeze*(.32+.68*pocket);
   salt=weight*vec3(ice.r-.5,ice.g+.62*vein.g,ice.b*ice.b);
   n=normalize(n+vec3(ice.r-.5,vein.r-.5,0.)*weight*.83);
 }
 const float ior=1.456;
 vec3 inner=refract(vec3(0.,0.,-1.),n,1./ior);
 float chord=max(.0001,rear.w);
 vec3 exitN=normalize(rear.xyz+vec3(inner.xy,0.)*min(.58,.47*chord/max(.001,thickness)));
 vec3 exitRay=refract(inner,-exitN,ior);
 vec2 lens=touch.xy-world.xy;
 float magnify=touch.z*(1.-smoothstep(.015,.118,length(lens)));
 vec2 bend=(inner.xy*chord+exitRay.xy*thickness*.712)/size;
 vec2 sampleAt=uv+bend+lens*magnify*.24/size;
 vec3 base=mix(vec3(.975,.987,.996),vec3(.013,.032,.046),night);
 if(transmit>0.){
   vec4 captured=texture2D(sceneMap,sampleAt);
   base=mix(base, captured.rgb+base*(1.-captured.a),transmit);
 }
 float front=0.;
 if(letters>0.){
   vec3 face=vec3(imprint(sampleAt-.005*bend),imprint(sampleAt),imprint(sampleAt+.005*bend));
   front=imprint(uv)*letters*(1.-smoothstep(.036,.47,reveal.z))*smoothstep(-.025,.04,-world.z+.54*thickness);
   base=mix(base,vec3(.014,.028,.045),face*letters*.88*smoothstep(-.04,.19,world.z));
 }
 vec3 col=crystal(n,inner,exitN,base,world,night,chord);
 col=surroundings(sceneMap,uv,n,exitN,col,sqrt(transmit)*(.985-.49*freeze));
 col+=vec3(.57,.45,.29)*salt.r+vec3(.51,.63,.72)*salt.g+vec3(.21,.23,.24)*salt.b;
 col=mix(col,vec3(.86,.958,1.),salt.b*.49);
 col=mix(col,mix(base,vec3(.94,.975,.99),.43),freeze*.28*smoothstep(.43,.82,n.z));
 col*=1.-night*.24*smoothstep(.0,.35,-world.z);
 float edge=smoothstep(-.023,max(.1,.9*fwidth(n.z)),n.z);
 float boundary=1.-abs(wall.x);
 float cut=1.-freeze*(1.-smoothstep(-.0005,max(.001,fwidth(wall.x)*.61),boundary));
 float behind=smoothstep(.01,.135,-world.z)*(1.-smoothstep(-.002,.002,length(uv*vec2(size.x*.5,1.)-planet.xy)-planet.z));
 gl_FragColor=vec4(col,(loose?1.:alpha)*cut*(1.-behind)*(1.-front)*(.47+.53*edge));
 }`,
  })
  const body = new T.Mesh(new T.BufferGeometry(), material)
  body.frustumCulled = false
  const floor = receiver(type.texture)
  const sunrise = returnLight()
  sunrise.mesh.visible = false
  group.add(sunrise.mesh)
  const ice = frozenEdge()
  group.add(floor.mesh, ice.sheet, body, ice.chips, ice.drops)
  const bead = new T.SphereGeometry(1, 32, 18)
  // On portrait the contact mist spans only a few pixels. Keep the full
  // profile for the larger hero, orbital and return droplets.
  const mist = new T.SphereGeometry(1, 20, 12)
  const drops = Array.from({ length: 4 }, () => {
    const mat = new T.ShaderMaterial({
      uniforms: { ...u, loose: { value: true }, beadSize: { value: 0 } },
      transparent: true,
      vertexShader: glassVertex,
      fragmentShader: material.fragmentShader,
    })
    const obj = new T.Mesh(bead, mat)
    group.add(obj)
    return obj
  })
  let field: ReturnType<typeof coefficients> | undefined
  let quality = ''
  function apply(
    pose: Pose,
    w: number,
    m: boolean,
    intro: number,
    time: number,
    input: Input,
    level: number,
    passage = -1,
  ) {
    const { orbit: o, descent: d, s, p } = pose,
      contact = s >= 16
    const open = contact ? 0 : o
    const width = w * 2
    u.size.value.set(width, 2)
    u.touch.value.set((input.x - 0.5) * width, (input.y - 0.5) * 2, input.pull, input.strain)
    u.drag.value.set(
      (input.holdX - 0.5) * width,
      (input.holdY - 0.5) * 2,
      input.dragX * width,
      input.dragY * 2,
    )
    u.origin.value.set((input.rippleX - 0.5) * width, (input.rippleY - 0.5) * 2)
    u.wave.value = input.age
    u.stretch.value = input.speed * (1 - ease(d, 0.23, 0.51))
    u.clock.value = time
    u.night.value = contact ? 1 : ease(open, 0.396, 0.559) * (1 - ease(d, 0.22, 0.58))
    u.reveal.value.set(ease(intro, 0.39, 0.65), ease(intro, 0.58, 0.82), ease(open, 0, 0.31))
    u.letters.value = contact ? 0 : 1 - ease(open, 0.111, 0.271)
    u.alpha.value = contact ? (s === 16 ? travel(p, 0.63, 0.731) : 1) : 1
    body.visible = u.alpha.value > 0
    sunrise.apply(passage, m)
    if (passage >= 0) {
      u.night.value = 1 - travel(passage, 0.269, 0.613)
      u.letters.value = travel(passage, 0.701, 0.964)
    }
    const drive = s === 4 || s === 5 ? pose.drive : 0
    const cold = !contact && d > 0.249
    const id = String(m) + level + String(cold)
    if (!field || quality !== id) {
      quality = id
      const rows = m ? [144, 192, 216][level] : [192, 264, 336][level]
      const sides = cold
        ? m
          ? [20, 28, 32][level]
          : [28, 42, 52][level]
        : m
          ? [32, 44, 56][level]
          : [36, 52, 68][level]
      body.geometry.dispose()
      field?.map.dispose()
      field = coefficients(rows)
      u.sections.value = field.map
      body.geometry = shell(rows, sides)
    }
    field.update(pose, w, m, intro, passage)
    body.geometry.setDrawRange(0, body.geometry.index!.count * (cold ? 0.5 : 1))
    u.freeze.value =
      ice.apply(field.map, w, contact ? 0 : d, drive, u.sceneMap.value) * (u.plates.value ? 1 : 0)
    floor.apply(intro, contact ? 1 : open, m, time)
    if (passage >= 0) floor.apply(intro, 1 - travel(passage, 0.683, 0.927), m, time)
    if (m && contact)
      floor.night(
        (s === 16 ? travel(p, 0.681, 0.817) : 1) * (1 - travel(passage, 0.021, 0.258)),
        time,
      )
    const orbitDrops = !contact && o > 0.705 && d < 0.36
    const positions = orbitDrops
      ? m
        ? [
            [0.904, 0.327, 0.01],
            [0.075, 0.475, 0.008],
          ]
        : [
            [0.082, 0.655, 0.022],
            [0.72, 0.298, 0.007],
          ]
      : m
        ? [
            [0.929, 0.141, 0.015],
            [0.858, 0.176, 0.014],
            [0.086, 0.415, 0.012],
            [0.82, 0.536, 0.019],
          ]
        : [
            [0.055, 0.468, 0.021],
            [0.762, 0.139, 0.021],
          ]
    drops.forEach((obj, i) => {
      obj.geometry = m && s === 16 ? mist : bead
      if (passage >= 0.164 && passage < 0.793) {
        const soar = travel(passage, 0.208, 0.581)
        const landing = travel(passage, 0.588, 0.793)
        const lead = [0.944, 0.891, 0.913, 0.782][i]
        const x = mix(lead, [0.414, 0.125, 0.736, 0.298][i], soar)
        const y = -0.732 + soar * (0.41 + 0.356 * i)
        obj.position.set((x - 0.5) * width, y + 0.227 * Math.sin(soar * 3.14 + i), 0.3)
        const size =
          (i % 2 ? 0.023 : 0.037) *
          (m ? 0.54 : 1) *
          travel(passage, 0.167 + 0.02 * i, 0.348) *
          (1 - landing)
        obj.visible = size > 0.0001
        obj.scale.setScalar(size)
        obj.material.uniforms.beadSize.value = size
        return
      }
      if (contact) {
        const cast =
          s === 16
            ? travel(p, 0.309 + i * 0.017, 0.516) * (1 - travel(p, 0.554 + i * 0.013, 0.729))
            : 0
        obj.visible = cast > 0.001
        if (!obj.visible) return
        const x = [-0.831, -0.386, 0.72, 0.326][i]
        const arc = [0.419, 0.768, -0.278, -0.436][i]
        obj.position.set(
          (x + 0.143 * (p - 0.5)) * w,
          arc * cast + 0.071 * Math.sin(i * 2.7 + 8 * p),
          0.278,
        )
        const size = cast * (m ? 0.011 : 0.021) * (0.79 + 0.41 * (i % 2))
        obj.scale.set(size, size * (1 + 0.27 * (1 - cast)), size)
        obj.material.uniforms.beadSize.value = size
        return
      }
      obj.visible = !contact && intro > 0.738 && (open < 0.18 || orbitDrops) && i < positions.length
      if (!obj.visible) return
      const [x, y, r] = positions[i]
      obj.position.set((x - 0.5) * width, 1 - y * 2 + 0.005 * Math.sin(time * 0.84 + i), 0.19)
      const radius =
        2 *
        r *
        (orbitDrops
          ? travel(o, 0.705, 0.979) * (1 - travel(d, 0, 0.36))
          : ease(intro, 0.738, 0.995) * (1 - ease(open, 0.015, 0.18)))
      if (orbitDrops) {
        obj.position.x += width * (0.4 * travel(d, 0, 0.36) - 0.18 * (1 - travel(o, 0.705, 1)))
        obj.position.y += 0.25 * travel(d, 0, 0.36)
        obj.position.z = 0.89
      }
      obj.scale.setScalar(radius)
      obj.material.uniforms.beadSize.value = radius
    })
  }
  return {
    group,
    hit(x: number, y: number) {
      return !!field?.hit((x - 0.5) * u.size.value.x, (y - 0.5) * 2)
    },
    apply,
    sync: type.sync,
    transmission(texture: T.Texture | null, amount: number, disc?: T.Vector3, plates?: T.Texture) {
      u.plates.value = plates ?? null
      if (disc) u.planet.value.copy(disc)
      else u.planet.value.set(0, 0, -1)
      u.sceneMap.value = texture
      u.transmit.value = amount
    },
  }
}
