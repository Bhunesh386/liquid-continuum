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
    if (!document.fonts.check('100px Anton')) return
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
      ctx.fillText(text, 0, 0)
      ctx.restore()
    })
    texture.needsUpdate = true
  }
  return { texture, sync }
}
export function sculpture() {
  const group = new T.Group(),
    type = nameMap()
  const u = {
    ink: { value: type.texture },
    size: { value: new T.Vector2() },
    touch: { value: new T.Vector4() },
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
 varying vec3 world;varying vec3 norm;varying vec2 coord;
 uniform vec2 size;uniform vec4 touch;uniform float wave,stretch,clock;
 void main(){
 vec3 v=(modelMatrix*vec4(position,1.)).xyz;
 vec2 delta=touch.xy-v.xy;
 float r=length(delta), reach=size.x*.115;
 float hover=1.-smoothstep(0.,reach,r);
 v.xy+=delta*hover*.78*touch.z;
 v.xy+=delta/(r+.01)*sin(r*51.-wave*25.)*exp(-r*6.)*.024*(1.-smoothstep(.0,.6,wave));
 v.y+=stretch*.7*v.x/size.x+.003*sin(v.x*5.+clock);
 world=v;coord=uv;norm=normalMatrix*normal;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
    fragmentShader: `
 varying vec3 world;varying vec2 coord;varying vec3 norm;
 uniform sampler2D ink; uniform float night,letters,alpha,clock;
 uniform vec2 size; uniform vec4 touch;
 float streak(float t,float a,float b){return 1.-smoothstep(0.,b,abs(t-a));}
 void main(){
 vec2 uv=world.xy/size+.5;
 vec3 n=normalize(norm+.045*sin(world.yxz*17.+coord.x*43.+clock));
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float fres=pow(1.-abs(n.z),2.);
 float f=r.y+.25*r.x+.18*sin(r.z*6.+world.x*3.)+.08*sin(17.*r.y+world.x*4.);
 float panel=streak(f,.78,.34)+streak(f,-.49,.23)+streak(f,.02,.06);
 float shine=streak(f,.64,.067)+streak(f,-.61,.044)+streak(f,-.17,.031)+streak(f,.22,.02);
 vec3 env=mix(vec3(.035,.075,.13),vec3(.8,.92,.99),.5+.47*sin(f*8.+1.));
 env=mix(env,vec3(.0,.49,.86),streak(f,.34,.26)+streak(f,-.86,.2));
 env+=panel*.54+shine*.84;
 vec2 bend=n.xy*(.055+.06*fres)/size;
 vec2 lens=touch.xy-world.xy;
 float magnify=touch.z*(1.-smoothstep(.02,.078,length(lens)));
 float glyph=texture2D(ink,uv-bend+lens*magnify*.55/size).a*letters;
 float front=texture2D(ink,uv).a*letters*smoothstep(.01,.12,-world.z);
 vec3 base=mix(vec3(.87,.949,.99),vec3(.014,.09,.15),night);
 base=mix(base,vec3(.015,.06,.11),glyph);
 vec3 col=mix(base,env,clamp(.21+fres*1.8+abs(sin(f*5.))*.32+shine+panel*.34,.0,1.));
 col+=vec3(.3,.72,1.)*streak(f,.43,.052);
 gl_FragColor=vec4(col,alpha*(1.-front)*min(1.,.66+fres+shine+panel*.22+letters*.24));
 }`,
  })
  const tube = new T.Mesh(new T.BufferGeometry(), material)
  group.add(tube)
  const bead = new T.SphereGeometry(1, 32, 18)
  const drops = Array.from({ length: 4 }, () => {
    const obj = new T.Mesh(bead, material)
    group.add(obj)
    return obj
  })
  let last = ''
  const anchors = [
    [-0.402, -0.065, 0.06],
    [-0.32, 0.015, 0.11],
    [-0.15, 0.015, 0.15],
    [0.065, 0.02, 0.13],
    [0.28, 0.09, 0.12],
    [0.397, 0.2, 0.08],
    [0.39, 0.321, 0.025],
    [0.32, 0.37, -0.04],
    [0.204, 0.299, -0.12],
    [0.129, 0.143, -0.15],
    [0.039, -0.04, -0.14],
    [-0.058, -0.175, -0.05],
    [-0.207, -0.274, 0.09],
    [-0.339, -0.283, 0.15],
    [-0.401, -0.204, 0.13],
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
      form = ease(intro, 0.14, 0.51)
    const scale = key(open, 1, 1.13, 2.12, 1.34, 1.09, 1)
    const ring = ease(open, 0.05, 0.58)
    const width = w * 2
    u.size.value.set(width, 2)
    u.touch.value.set((input.x - 0.5) * width, (input.y - 0.5) * 2, input.pull, 0)
    u.wave.value = input.age
    u.stretch.value = input.speed
    u.clock.value = time
    u.night.value = contact ? 1 : ease(open, 0.21, 0.46)
    u.letters.value = contact ? 0 : ease(intro, 0.49, 0.77) * (1 - ease(open, 0, 0.2))
    u.alpha.value = contact ? (s === 16 ? ease(p, 0.52, 0.9) : 1) : 1 - ease(d, 0.13, 0.53)
    const id = [w, m, intro, open, d, level, contact].join('/')
    if (last === id) return
    last = id
    const size = Math.min(width * 0.85, 2.6)
    const points = anchors.map(([x, y, z], i) => {
      const a = (-i / anchors.length) * tau + Math.PI * 0.91
      const rx = 0.464 * Math.cos(a),
        ry = 0.198 * Math.sin(a) + rx * 0.39
      const xx = mix(x, rx, ring),
        yy = mix(y, ry, ring)
      return new T.Vector3(
        (xx * scale - key(open, 0, 0.06, 0.22, 0.03, 0, 0)) * width * ease(intro, 0, 0.24),
        (mix(Math.sin(i * 0.45) * 0.035, yy, form) * scale * (m ? 0.99 : 2.03) +
          (m && !contact ? 0.065 : 0) -
          ring * 0.32 -
          (contact ? 0 : d * 1.9)) *
          (contact ? (m ? 0.45 : 0.68) : 1),
        z * form,
      )
    })
    const path = new T.CatmullRomCurve3(points, true)
    const segments = level ? 208 : 112,
      radial = level ? 40 : 22
    const g = new T.TubeGeometry(path, segments, 1, radial, true)
    const attr = g.attributes.position
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        center = path.getPointAt(t),
        b = path.getTangentAt(t)
      const radius =
        size *
        (0.033 + 0.015 * Math.sin(4 * Math.PI * t + 2.7) + 0.004 * Math.sin(t * tau * 5)) *
        scale *
        (1 - ring * 0.34) *
        (contact ? 0.8 : 1)
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j
        const v = new T.Vector3().fromBufferAttribute(attr, k).sub(center)
        const shape =
          1 +
          0.115 * Math.sin((j / radial) * tau * 2 + t * tau * 5) +
          0.015 * Math.cos(t * 33 + (j / radial) * tau * 3)
        v.multiplyScalar(radius * shape)
          .applyAxisAngle(b, t * tau)
          .add(center)
        attr.setXYZ(k, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
    tube.geometry.dispose()
    tube.geometry = g
    tube.visible = intro > 0.07
    const positions = [
      [-0.31, 0.36, 0.021],
      [0.165, -0.36, 0.014],
      [0.103, -0.411, 0.006],
      [0.365, 0.045, 0.008],
    ]
    drops.forEach((obj, i) => {
      const [x, y, r] = positions[i]
      const drop = i === 0 && intro < 0.35
      obj.visible = drop || (!contact && intro > 0.7 && open < 0.38)
      obj.position.set(drop ? 0 : x * width, drop ? 0 : y * (m ? 1.16 : 2), 0.23)
      obj.rotation.z = 0.55
      obj.scale.setScalar(
        drop
          ? 0.082 * (1 - ease(intro, 0.04, 0.33))
          : size * r * ease(intro, 0.7, 1) * (1 - ease(open, 0.05, 0.38)),
      )
      obj.scale.x *= drop ? 1 + intro * 10 : 1.9
      obj.scale.y *= 0.74
    })
  }
  return { group, apply, sync: type.sync }
}
