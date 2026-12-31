import * as T from 'three'
import type { Input } from './input'

// Sample only the small patch beneath the lens, after the displaced wall
// has been drawn. The framebuffer stays on the GPU.
export function loupe() {
  const n = 144
  const sampleMap = new T.FramebufferTexture(n, n)
  const offset = new T.Vector2()
  const u = {
    sampleMap: { value: sampleMap },
    spot: { value: new T.Vector4() },
    footprint: { value: new T.Vector3() },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `uniform vec4 spot; varying vec2 p;
 void main(){p=position.xy;gl_Position=vec4(spot.xy+spot.zw*p,0.,1.);}`,
    fragmentShader: `uniform sampler2D sampleMap; uniform vec3 footprint; varying vec2 p;
 void main(){
   float r=length(p),z=sqrt(max(.0,1.-r*r));
   float chord=1.-z;
   vec2 q=footprint.xy+p*footprint.z*(.75-.24*chord);
   vec4 src=texture2D(sampleMap,q);
   vec3 c=src.rgb+vec3(.13,.277,.36)*(1.-src.a);
   c*=1.-.34*smoothstep(.75,.94,r);
   c+=vec3(.154,.426,.621)*pow(chord,1.71);
   float lamp=max(.0,dot(vec3(p,z),vec3(-.41,.733,.544)));
   float rim=1.-smoothstep(.016,.084,abs(r-.936));
   c+=vec3(.831,.966,1.)*(.82*pow(lamp,33.)+rim*(.48+.41*p.y));
   gl_FragColor=vec4(c,1.-smoothstep(.907,1.,r));
 }`,
  })

  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  mesh.frustumCulled = false
  return function draw(renderer: T.WebGLRenderer, camera: T.Camera, input: Input) {
    if (input.focus < 0.066 || input.x < 0 || document.documentElement.hasAttribute('data-stretch'))
      return
    const { width, height } = renderer.domElement
    if (width < n || height < n) return
    const x = width * input.x,
      y = height * input.y
    const r = input.focus * 27 * renderer.getPixelRatio()
    offset.set(
      Math.round(T.MathUtils.clamp(x - n * 0.5, 0, width - n)),
      Math.round(T.MathUtils.clamp(y - n * 0.5, 0, height - n)),
    )
    renderer.copyFramebufferToTexture(sampleMap, offset)
    u.footprint.value.set((x - offset.x) / n, (y - offset.y) / n, r / n)
    u.spot.value.set(2 * input.x - 1, 2 * input.y - 1, (2 * r) / width, (2 * r) / height)
    renderer.render(mesh, camera)
  }
}
