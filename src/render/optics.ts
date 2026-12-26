import { aperture } from './aperture'
import { travel } from '../motion'
import { silver } from './silver'
import * as T from 'three'
import { ease, key, mix, type Pose } from '../timeline'
import type { Input } from './input'
const tau = 2 * Math.PI
function nameMap() {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  function sync() {
    canvas.width = innerWidth
    canvas.height = innerHeight
    texture.needsUpdate = true
    if (document.documentElement.dataset.art || !document.fonts.check('100px Anton')) return
    document.querySelectorAll('h1 span').forEach((el) => {
      const box = el.getBoundingClientRect(),
        css = getComputedStyle(el)
      ctx.save()
      ctx.font = css.fontSize + ' Anton'
      ctx.letterSpacing = css.letterSpacing
      const text = el.textContent!,
        m = ctx.measureText(text)
      ctx.translate(
        box.left,
        box.top + box.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      )
      ctx.scale(box.width / m.width, 1)
      ctx.lineWidth = parseFloat(css.webkitTextStrokeWidth)
      ctx.strokeText(text, 0, 0)
      ctx.fillText(text, 0, 0)
      ctx.restore()
    })
    texture.needsUpdate = true
  }
  return { texture, sync }
}
// Screen-space knots, depth and section radius. The fold doubles back across
// the second line. Its throat needs less volume than the two outer shoulders.
const anchors = [
  [-0.361, -0.132, 0.168, 0.068],
  [-0.303, -0.015, 0.188, 0.036],
  [-0.207, 0.027, 0.19, 0.021],
  [-0.041, 0.014, 0.18, 0.012],
  [0.116, 0.023, 0.186, 0.008],
  [0.286, 0.116, 0.146, 0.012],
  [0.388, 0.212, 0.102, 0.055],
  [0.361, 0.339, 0.026, 0.047],
  [0.283, 0.384, -0.087, 0.034],
  [0.169, 0.279, -0.19, 0.057],
  [0.17, 0.084, -0.21, 0.055],
  [-0.115, -0.099, -0.163, 0.017],
  [-0.193, -0.235, 0.148, 0.019],
  [-0.036, -0.171, 0.193, 0.028],
  [0.086, -0.212, 0.201, 0.031],
  [0.081, -0.293, 0.156, 0.014],
  [-0.019, -0.294, 0.11, 0.018],
  [-0.166, -0.317, 0.144, 0.063],
  [-0.324, -0.296, 0.167, 0.054],
  [-0.395, -0.231, 0.175, 0.037],
]
// All seven loose filaments contract onto this same center line.
export function closingCurve(w: number, m: boolean) {
  return new T.CatmullRomCurve3(
    anchors.map(
      ([x, y, z]) =>
        new T.Vector3(x * 2 * w, y * 2.03 * (m ? 0.328 : 0.69) + (m ? -0.031 : 0.132), z),
    ),
    true,
  )
}
export function sculpture() {
  const group = new T.Group(),
    type = nameMap()
  const u = {
    sceneMap: { value: null as T.Texture | null },
    transmit: { value: 0 },
    ink: { value: type.texture },
    size: { value: new T.Vector2() },
    touch: { value: new T.Vector4() },
    origin: { value: new T.Vector2() },
    wave: { value: 0 },
    stretch: { value: 0 },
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
 attribute float radius; uniform vec2 size,origin;uniform vec4 touch;uniform float wave,stretch,clock;
 void main(){
 vec3 v=(modelMatrix*vec4(position,1.)).xyz;
 vec2 delta=touch.xy-v.xy;
 float r=length(delta), reach=size.x*.115;
 float hover=1.-smoothstep(0.,reach,r);
 v.xy+=delta*hover*.78*touch.z;
 vec2 ripple=origin-v.xy;r=length(ripple);
 float pulse=exp(-pow(abs(r-wave*.84)*13.,2.))*(1.-smoothstep(.05,.68,wave));
 v.xy+=ripple/(r+.01)*sin(r*51.-wave*40.)*pulse*.021;
 v+=normal*radius*(.029*sin(18.84956*uv.x-clock*1.13)+.023*sin(31.416*uv.x+clock*.81));
 v.y+=stretch*.7*v.x/size.x+.003*sin(v.x*5.+clock);
 thickness=radius;world=v;coord=uv;norm=normalMatrix*normal+vec3(delta*hover*touch.z*.82+ripple*pulse*.45,0.);gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
    fragmentShader: `
 varying float thickness;varying vec3 world;varying vec2 coord;varying vec3 norm;
 uniform sampler2D ink; uniform float night,letters,alpha,clock;
 uniform vec2 size; uniform vec4 touch;
 uniform sampler2D sceneMap;uniform float transmit;
 ${silver}
 void main(){
 vec2 uv=world.xy/size+.5;
 vec3 n=normalize(norm+.018*sin(world.yxz*8.+coord.x*25.13274+clock*.66));
 vec3 inner=refract(vec3(0.,0.,-1.),n,.68493);
 vec2 lens=touch.xy-world.xy;
 float magnify=touch.z*(1.-smoothstep(.015,.118,length(lens)));
 float depth=thickness*(2.45+1.48*max(0.,n.z));
 vec2 bend=inner.xy*depth/size;
 vec2 sampleAt=uv+bend+lens*magnify*.56/size;
 vec3 face=vec3(texture2D(ink,sampleAt-.018*bend).a,texture2D(ink,sampleAt).a,texture2D(ink,sampleAt+.022*bend).a);
 float front=texture2D(ink,uv).a*letters*smoothstep(.045,.118,-world.z+.8*thickness);
 vec3 base=mix(vec3(.955,.969,.971),vec3(.016,.037,.058),night);
 if(transmit>0.)base=mix(base,texture2D(sceneMap,sampleAt).rgb,transmit);
 base=mix(base,vec3(.012,.021,.028),face*letters);
 vec3 col=silverGlass(n,base,world.xy,night);
 float edge=smoothstep(.015,.16,n.z);
 gl_FragColor=vec4(col,alpha*(1.-front)*(.56+.44*edge));
 }`,
  })
  const tube = new T.Mesh(new T.BufferGeometry(), material)
  group.add(tube)
  const bead = new T.SphereGeometry(1, 32, 18)
  bead.setAttribute(
    'radius',
    new T.BufferAttribute(new Float32Array(bead.attributes.position.count).fill(0.021), 1),
  )
  const drops = Array.from({ length: 4 }, () => {
    const obj = new T.Mesh(bead, material)
    group.add(obj)
    return obj
  })
  let last = ''
  const portrait = [
    [-0.38, -0.065, 0.13, 0.078],
    [-0.28, 0.01, 0.16, 0.062],
    [-0.16, 0.014, 0.18, 0.034],
    [0.01, 0.011, 0.21, 0.018],
    [0.18, 0.057, 0.19, 0.009],
    [0.33, 0.139, 0.11, 0.014],
    [0.393, 0.225, 0.08, 0.06],
    [0.32, 0.291, -0.07, 0.044],
    [0.22, 0.296, -0.14, 0.025],
    [0.145, 0.253, -0.16, 0.061],
    [0.063, 0.151, -0.17, 0.058],
    [0.017, 0.058, -0.16, 0.03],
    [-0.031, -0.026, -0.12, 0.018],
    [-0.08, -0.107, 0.04, 0.026],
    [-0.102, -0.163, 0.14, 0.062],
    [-0.218, -0.212, 0.15, 0.069],
    [-0.33, -0.212, 0.16, 0.052],
    [-0.388, -0.191, 0.15, 0.048],
    [-0.421, -0.155, 0.15, 0.035],
    [-0.412, -0.123, 0.15, 0.034],
  ]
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
      form = travel(intro, 0.146, 0.555),
      settle = travel(intro, 0.39, 0.847),
      recoil = Math.sin((intro - 0.41) * 16) * form * (1 - settle)
    const rim = aperture(open, m),
      scale = rim.scale
    const ring = travel(open, 0.036, 0.302, 0.32)
    const width = w * 2
    u.size.value.set(width, 2)
    u.touch.value.set((input.x - 0.5) * width, (input.y - 0.5) * 2, input.pull, 0)
    u.origin.value.set((input.rippleX - 0.5) * width, (input.rippleY - 0.5) * 2)
    u.wave.value = input.age
    u.stretch.value = input.speed
    u.clock.value = time
    u.night.value = contact ? 1 : ease(open, 0.21, 0.46)
    u.letters.value = contact ? 0 : ease(intro, 0.42, 0.65) * (1 - ease(open, 0.05, 0.33))
    u.alpha.value = contact ? (s === 16 ? travel(p, 0.541, 0.748) : 1) : 1 - ease(d, 0.13, 0.46)
    const gather = s === 16 ? 1 - travel(p, 0.53, 0.753) : 0
    const id = [w, m, intro, open, d, level, contact, gather].join('/')
    if (last === id) return
    last = id
    const size = Math.min(width * 0.85, 2.6)
    const knots = m && !contact ? portrait : anchors
    const points = knots.map(([x, y, z], i) => {
      const a = (-i / knots.length) * tau + Math.PI * 1.081
      const rx = 0.464 * Math.cos(a),
        ry = rim.radius * Math.sin(a) + rx * rim.slope
      const xx = mix(x, rx, ring),
        yy = mix(y, ry, ring)
      // A nearly closed spindle stretches sideways, twists in depth, then
      // relaxes from a symmetric figure eight into the asymmetric type fold.
      // Spread the turn over a rounded cap, then advance the right crest
      // ahead of the returning strand so it can fold without reversing.
      const phase = (i * tau) / knots.length
      const angle =
        phase + form * (0.104 + 0.674 * Math.sin(phase * 0.5) ** 2 + 0.152 * Math.sin(phase))
      const along = -Math.cos(angle),
        turn = Math.sin(angle)
      const cap = turn / Math.sqrt(0.08 + 0.92 * turn * turn)
      const silk = mix(0.014, width * 0.418, draw) * along
      const lift = mix(0.009 * turn, 0.046 * cap + 0.14 * along ** 3, draw)
      const flowX = mix(silk, width * 0.415 * along, form)
      const flowY = mix(lift, (0.23 * Math.sin(2 * angle) + 0.192 * along) * (m ? 0.69 : 1), form)
      const X = (xx * scale + rim.x) * width
      const Y =
        (yy * scale * (m ? mix(1.86, 1.45, ring) : 2.03) +
          (m && !contact ? 0.035 * (1 - ring) : 0) +
          rim.y -
          (contact ? 0 : travel(d, 0, 0.58) * 1.25)) *
          (contact ? (m ? 0.328 : 0.69) : 1) +
        (contact ? (m ? -0.031 : 0.132) : 0)
      const blend = settle + 0.04 * recoil
      if (intro === 1) return new T.Vector3(X, Y, mix(z, 0.3 * Math.sin(a + 0.35), ring))
      return new T.Vector3(
        mix(flowX, X, blend) + 0.021 * recoil * Math.sin(2 * a),
        mix(flowY, Y, blend) + 0.034 * recoil * Math.cos(a),
        mix(0.19 * turn * form, mix(z, 0.3 * Math.sin(a + 0.35), ring), settle),
      )
    })
    const path = new T.CatmullRomCurve3(points, true)
    const segments = m ? 192 : level ? 314 : 160,
      radial = m ? 42 : level ? 58 : 32
    // Keep the index, UVs and GPU buffers throughout the shot.
    if (tube.geometry.attributes.position?.count !== (segments + 1) * (radial + 1)) {
      tube.geometry.dispose()
      tube.geometry = new T.TubeGeometry(path, segments, 1, radial, true)
      tube.geometry.setAttribute(
        'radius',
        new T.BufferAttribute(new Float32Array((segments + 1) * (radial + 1)), 1),
      )
      tube.frustumCulled = false
    }
    const g = tube.geometry,
      attr = g.attributes.position,
      radii = g.attributes.radius
    const axis = new T.Vector3(),
      side = new T.Vector3(),
      v = new T.Vector3()
    const cross = Array.from({ length: radial + 1 }, (_, j) => [
      Math.cos((tau * j) / radial),
      Math.sin((tau * j) / radial),
    ])
    const profile = new T.SplineCurve(
      [...knots.slice(-1), ...knots, knots[0], knots[1]].map((k, i) => new T.Vector2(i, k[3])),
    )
    // Invert arc length so taper and folds stay aligned during the orbit.
    const lengths = path.getLengths(knots.length * 32)
    let cursor = 1
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        center = path.getPointAt(t),
        b = path.getTangentAt(t)
      const distance = t * lengths[lengths.length - 1]
      while (cursor < lengths.length - 1 && lengths[cursor] < distance) cursor++
      const knot =
        (cursor -
          1 +
          (distance - lengths[cursor - 1]) /
            Math.max(0.000001, lengths[cursor] - lengths[cursor - 1])) /
        32
      const targetRadius =
        size *
        mix(
          profile.getPoint((knot + 1) / (knots.length + 2)).y,
          0.032 + 0.019 * Math.sin(t * tau * 2 + 0.45),
          ring,
        ) *
        scale *
        (1 - ring * 0.21) *
        (contact ? 1.08 - 0.71 * gather : 1)
      const radius = mix(
        mix(m ? 0.052 : 0.069, 0.035 + 0.047 * form + 0.015 * Math.cos(2 * t * tau), draw),
        targetRadius,
        settle,
      )
      axis.set(-b.y, b.x, 0).normalize()
      side.crossVectors(axis, b)
      const twist = t * tau * 2 + 0.64 * Math.sin(t * tau * 3 + open * 4) + intro * 2
      const sin = Math.sin(twist),
        cos = Math.cos(twist)
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j
        const [x, y] = cross[j]
        const shape =
          1 +
          draw *
            (0.128 * ((x * x - y * y) * cos - 2 * x * y * sin) + 0.035 * (x * x - 3 * y * y) * x)
        v.copy(center)
          .addScaledVector(axis, radius * x * shape)
          .addScaledVector(side, radius * y * shape)
        radii.setX(k, radius)
        attr.setXYZ(k, v.x, v.y, v.z)
      }
    }
    attr.needsUpdate = radii.needsUpdate = true
    g.computeVertexNormals()
    const n = g.attributes.normal
    function weld(a: number, b: number) {
      const v = new T.Vector3()
        .fromBufferAttribute(n, a)
        .add(new T.Vector3().fromBufferAttribute(n, b))
        .normalize()
      for (const i of [a, b]) n.setXYZ(i, v.x, v.y, v.z)
    }
    for (let j = 0; j <= radial; j++) weld(j, segments * (radial + 1) + j)
    for (let i = 0; i <= segments; i++) weld(i * (radial + 1), i * (radial + 1) + radial)

    const positions = [
      [-0.303, 0.365, 0.016],
      [0.165, -0.34, 0.014],
      [0.103, -0.411, 0.006],
      [0.365, 0.045, 0.008],
    ]
    drops.forEach((obj, i) => {
      const [x, y, r] = positions[i]
      obj.visible = !contact && intro > 0.7 && open < 0.38
      obj.position.set((m && i === 0 ? -0.416 : x) * width, y * (m ? 1.52 : 2), 0.23)
      obj.rotation.z = 0.55
      obj.scale.setScalar(size * r * ease(intro, 0.7, 1) * (1 - ease(open, 0.05, 0.38)))
      obj.scale.x *= 1.9
      obj.scale.y *= 0.74
    })
  }
  return {
    group,
    apply,
    sync: type.sync,
    transmission(texture: T.Texture | null, amount: number) {
      u.sceneMap.value = texture
      u.transmit.value = amount
    },
  }
}
