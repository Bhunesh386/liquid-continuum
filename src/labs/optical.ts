import { silver } from '../render/silver'
import * as T from 'three'
import { random } from '../timeline'
import type { Controls, Lab } from './catalog'
import { release } from '../scenes/common'
export function landscape(n: number, seed: number, roughness: number) {
  const r = random(seed),
    heights = new Float32Array(n * n)
  for (let octave = 0; octave < 6; octave++) {
    const count = 4 << octave
    const cells = Float32Array.from({ length: (count + 1) ** 2 }, r)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * count) / n,
          y = (j * count) / n,
          a = x % 1,
          b = y % 1,
          k = Math.floor(x) + (count + 1) * Math.floor(y)
        const lerp = (x: number, y: number, s: number) => x + (y - x) * s * s * (3 - 2 * s)
        heights[j * n + i] +=
          lerp(
            lerp(cells[k], cells[k + 1], a),
            lerp(cells[k + count + 1], cells[k + count + 2], a),
            b,
          ) *
          (0.27 + 0.0045 * roughness) ** octave
      }
  }
  return heights
}
export function create(c: Controls, index: number, gpu?: T.WebGLRenderer): Lab {
  const {
    ctx: g,
    canvas: { width: w, height: h },
    mobile,
  } = c
  let time = 0,
    ripple = 1,
    bend = 0,
    origin = new T.Vector2(),
    last = ''
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, w / h, 0.1, 50)
  camera.position.z = 7
  const uniforms = {
    time: { value: 0 },
    cursor: { value: new T.Vector2() },
    power: { value: 0 },
    light: { value: 0 },
    mode: { value: 0 },
    wave: { value: 1 },
    center: { value: origin },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `uniform vec2 cursor,center;uniform float power,time,wave;varying vec3 pos,N;varying vec2 v;
 void main(){vec3 p=position;
 ${
   index === 0
     ? `float d=distance(center,p.xy);
 p.xy+=power*(cursor-p.xy)*exp(-distance(cursor,p.xy)*1.8);
 p.z+=.24*sin(d*12.-wave*22.)*(1.-smoothstep(.0,.6,wave))*exp(-d);
 p.y+=sin(p.x*3.+time)*.035;`
     : index === 6
       ? `p.z=power*(.32*sin(p.x*4.+time)+.26*cos(p.y*5.+time+p.x*.71));`
       : ''
 }
 v=uv;N=normalMatrix*normal;pos=(modelViewMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*vec4(pos,1.);}`,
    fragmentShader: `varying vec3 pos,N;varying vec2 v;uniform vec2 cursor;uniform float light,mode;
 uniform float time,power;
 ${silver}
 void main(){
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 ${
   index === 6
     ? `
   float shift=.137*power*(sin(v.x*6.8+time)+.68*cos(v.x*9.4-time+v.y*3.));
   float f=(v.y+shift)*39.;
   float line=1.-smoothstep(.039,.07+fwidth(f),abs(fract(f)-.5));
   float z=exp(-length(pos.xy-cursor)*.38)*light;
   vec3 tint=mode<.5?vec3(.07,.61,.97):mode<1.5?vec3(.72,.86,.93):vec3(.003,.23,.98);
   vec3 col=mix(tint,vec3(.89,1.,1.),.39*pow(.5+.5*sin(2.6*pos.x+shift*4.+time),3.));
   gl_FragColor=vec4(col*line*(.42+z),1.);`
     : `
   vec3 base=vec3(.022,.086,.131);
   vec3 col=silverGlass(n,base,pos.xy*.34,.93);
   vec3 r=reflect(normalize(pos),n);
   col+=light*pow(max(0.,dot(r,normalize(vec3(cursor-pos.xy,2.)))),18.);
   gl_FragColor=vec4(col*1.17,.91);`
 }
 }`,
    transparent: true,
  })
  const shape = new T.Mesh<T.BufferGeometry, T.Material>(new T.BufferGeometry(), mat)
  scene.add(shape)
  const ground = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true })
  const sun = new T.DirectionalLight(0xfff6cb, 2.7)
  sun.position.set(4, 5, -1)
  scene.add(sun, new T.HemisphereLight(0xcdeeff, 0x42556b, 1.6))
  let heights: Float32Array = new Float32Array(0)
  const n = mobile ? 96 : 160
  function build() {
    const v = c.values,
      id = JSON.stringify([
        c.seed,
        v.Thickness,
        v.Twist,
        v.Frequency,
        v.Symmetry,
        v.Roughness,
        v.Elevation,
        v.Water,
      ])
    if (last === id) return
    last = id
    shape.geometry.dispose()
    if (index === 0) {
      const path = new T.CatmullRomCurve3(
        Array.from({ length: 120 }, (_, i) => {
          const t = (i * Math.PI) / 60
          return new T.Vector3(
            (mobile ? 1.9 : 2.81) * Math.sin(t),
            1.13 * Math.sin(t * 2) + 0.54 * Math.sin(t),
            0.61 * Math.cos(t),
          )
        }),
        true,
      )
      shape.geometry = new T.TubeGeometry(
        path,
        mobile ? 184 : 256,
        0.123 + v.Thickness * 0.005,
        mobile ? 20 : 36,
        true,
      )
    }
    if (index === 3) {
      const p = Math.round(v.Symmetry * 0.05) + 2.038,
        q = Math.round(v.Frequency * 0.09) + 1
      const path = new T.CatmullRomCurve3(
        Array.from({ length: 300 }, (_, i) => {
          const t = (i * Math.PI) / 15,
            d = 1.28 + 0.62 * Math.cos(q * t + c.seed)
          return new T.Vector3(
            Math.cos(t * p) * d,
            Math.sin(t * p) * d,
            Math.sin(t * q) * (0.2 + v.Twist * 0.012),
          )
        }),
        true,
      )
      shape.geometry = new T.TubeGeometry(path, mobile ? 1200 : 1980, 0.012, mobile ? 4 : 6, true)
    }
    if (index === 5) {
      const plane = new T.PlaneGeometry(5.3, 5.3, n - 1, n - 1),
        colors = []
      heights = landscape(n, c.seed, v.Roughness)
      for (let j = 0; j < n * n; j++) {
        const z = heights[j] * v.Elevation * 0.021 - 0.81,
          water = v.Water * 0.018 - 0.7
        plane.attributes.position.setZ(j, Math.max(z, water))
        colors.push(
          ...new T.Color(
            z <= water ? 0x026f99 : z > 0.71 ? 0xf4ffff : z > 0.44 ? 0x9c997f : 0x6a862b,
          ).toArray(),
        )
      }
      plane.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      plane.computeVertexNormals()
      shape.geometry = plane
      shape.material = ground
    }
    if (index === 6)
      shape.geometry = new T.PlaneGeometry(11, 7, mobile ? 64 : 128, mobile ? 64 : 128)
  }
  function fallback() {
    g.lineWidth = index === 0 ? 3 + c.values.Thickness * 0.35 : 1.5
    for (let j = 0; j < 64; j++) {
      g.strokeStyle = ['#8fdaff', '#d9dfe3', '#358aff'][c.mode]
      g.beginPath()
      for (let i = 0; i < 220; i++) {
        const a = i / 219,
          t = a * 6.283,
          b = j / 64,
          v = c.values
        if (index === 0 || index === 3) {
          const phase =
            t * (index === 0 ? 2 : 2 + Math.round(v.Symmetry / 20)) +
            time * 0.2 +
            (v.Rotation || 0) * 0.06283
          const r =
            130 +
            Math.sin(t * (index === 0 ? 3 : 1 + Math.round(v.Frequency * 0.09)) + c.seed + b) *
              ((v.Twist ?? 45) + 20)
          g.lineTo(
            w / 2 + Math.cos(phase) * r + (c.x - 0.5) * bend * 90,
            h / 2 + Math.sin(phase) * r + Math.sin(time + t) * 20 * ripple,
          )
        } else if (index === 5) {
          const value = heights[Math.floor(b * n) * n + (Math.floor(a * (n - 1) + v.Rotation) % n)]
          g.lineTo(a * w, 120 + b * 390 - Math.max(v.Water, value * v.Elevation))
        } else
          g.lineTo(
            a * w,
            b * h + v.Distortion * Math.sin(11 * a + time + b + c.x * 4) * (0.2 + v.Light * 0.008),
          )
      }
      g.stroke()
    }
  }
  return {
    act() {
      origin.set(((c.x - 0.5) * 5 * w) / h, (0.5 - c.y) * 5)
      ripple = 0
      bend = 1
    },
    reset() {
      time = bend = 0
      ripple = 1
      last = ''
    },
    step(dt) {
      time += dt
      ripple = Math.min(1, ripple + dt)
      bend = c.down ? 1 : bend * Math.exp(-dt * 12)
    },
    draw() {
      build()
      if (!gpu || gpu.getContext().isContextLost()) {
        fallback()
        return
      }
      const v = c.values
      uniforms.time.value = time * (v.Speed ?? 40) * 0.04
      uniforms.wave.value = ripple
      uniforms.cursor.value.set(((c.x - 0.5) * 5 * w) / h, (0.5 - c.y) * 5)
      uniforms.power.value = (v.Distortion ?? 0) * 0.016 * (index === 0 ? bend : 1)
      uniforms.mode.value = c.mode
      uniforms.light.value = (v.Light ?? 60) * 0.028
      shape.scale.setScalar(index === 3 ? 1.16 : 1)
      shape.rotation.set(
        index === 5 ? -0.91 : index === 3 ? 0.6 + 0.14 * Math.sin(0.51 * time) : 0,
        index === 0
          ? 0.29 * Math.sin(time * 0.61)
          : index === 5
            ? 0.065 * Math.sin(time * 0.23)
            : 0,
        (v.Rotation || 0) * 0.06283 + (index === 3 ? time * 0.21 : 0),
      )
      const old = gpu.getRenderTarget(),
        view = gpu.getViewport(new T.Vector4()),
        scissor = gpu.getScissor(new T.Vector4()),
        test = gpu.getScissorTest()
      try {
        gpu.setRenderTarget(null)
        gpu.setViewport(
          0,
          0,
          gpu.domElement.width / gpu.getPixelRatio(),
          gpu.domElement.height / gpu.getPixelRatio(),
        )
        gpu.setScissorTest(false)
        gpu.clear()
        gpu.render(scene, camera)
        g.drawImage(gpu.domElement, 0, 0, w, h)
      } finally {
        gpu.setRenderTarget(old)
        gpu.setViewport(view)
        gpu.setScissor(scissor)
        gpu.setScissorTest(test)
      }
    },
    dispose() {
      release(scene)
      mat.dispose()
      ground.dispose()
    },
  }
}
