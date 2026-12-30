import * as T from 'three'
import { clamp } from '../timeline'
import { field } from './view'
import type { Controls, Lab } from './catalog'

// XY velocity in cells / second, Z curl, W divergence. Pigment has a
// finer independent grid so advected lamellae survive the pressure solve.
const domain = `
 varying vec2 st;
 uniform sampler2D flow,ink,pressure;
 uniform vec2 cell,metric;
 uniform float stepTime,damping,charge,age;
 uniform vec4 nib;
 uniform vec2 previous;
 vec2 perp(vec2 v){return vec2(-v.y,v.x);}
 float gaussian(vec2 p,float width){return exp(-dot(p,p)/width);}
 vec2 current(vec2 p,vec2 center,float amount,float width){
    vec2 d=(p-center)*metric;
    return amount*perp(d)*gaussian(d,width)/metric;
 }
 vec3 brush(vec2 uv){
    vec2 v=(nib.xy-previous)*metric;
    vec2 a=(uv-previous)*metric;
    float t=clamp(dot(a,v)/max(.00001,dot(v,v)),0.,1.);
    vec2 d=a-t*v;
    return vec3(d,charge*gaussian(d,.00231));
 }
 vec2 trace(vec2 p){
    vec2 v=texture2D(flow,p).xy;
    v=texture2D(flow,p-.5*v*cell*stepTime).xy;
    return clamp(p-v*cell*stepTime,.5*cell,1.-.5*cell);
 }
`

// Deterministic initial fold. Future movement comes from the velocity
// field and paint strokes, including after a pause or a single step.
const starting = `
 float noise(vec2 q){
   vec2 p=floor(q);
   vec2 t=fract(q); t=t*t*(3.-2.*t);
   vec4 v=fract(sin(dot(p,vec2(73.23,163.32))+vec4(.0,73.23,163.32,236.55))*21548.);
   return mix(mix(v.x,v.y,t.x),mix(v.z,v.w,t.x),t.y);
 }
 vec2 turn(vec2 p,vec2 center,float a,float w){
    vec2 d=(p-center)*metric;
    float q=a*gaussian(d,w);
    return center+mat2(cos(q),sin(q),-sin(q),cos(q))*d/metric;
 }
 void main(){
    vec2 p=st;
    p=turn(p,vec2(.653,.611),4.041,.012);
    p=turn(p,vec2(.364,.738),-4.714,.018);
    p=turn(p,vec2(.21,.314),-3.02,.011);
    p=turn(p,vec2(.825,.456),5.049,.009);
    p=turn(p,vec2(.723,.655),3.76,.038);
    p=turn(p,vec2(.329,.437),-3.68,.059);
    p=turn(p,vec2(.538,.545),2.86,.037);
    p=turn(p,vec2(.767,.348),-4.131,.026);
    p=turn(p,vec2(.182,.631),3.106,.025);
    p=turn(p,vec2(.427,.763),-2.735,.023);
    p=turn(p,vec2(.132,.312),-2.421,.034);
    p=turn(p,vec2(.854,.539),3.269,.011);
    p.y+=.028*sin(31.*p.x+12.*p.y)+.014*cos(18.*p.y-19.*p.x);
    p.y+=.072*cos(p.x*9.74+1.)+.062*sin(p.x*5.331);
    float wisp=noise(p*16.35);
    p.y+=.071*(wisp-.5)+.021*(noise(p*53.7)-.5);
    p=turn(p,vec2(.73,.587),2.341,.019);
    p=turn(p,vec2(.239,.492),-2.888,.018);
    p.y+=.011*cos(39.*p.x+17.*p.y)*sin(22.*p.y-31.*p.x);
    float x=smoothstep(-.094,.142,p.x)*(1.-smoothstep(.77,1.,p.x));
    float y=p.y-.467;
    float a=exp(-y*y*91.)*(.257+.764*smoothstep(.162,.789,wisp));
    float seam=sin(154.*y+2.*sin(p.x*3.91)-cos(y*53.))*.5+.5;
    float b=exp(-pow(abs(y-.106),2.)*189.)+exp(-pow(abs(y+.114),2.)*122.);
    float c=pow(seam,10.)*(.33+.67*cos(22.*p.x)*cos(22.*p.x));
    float stream=.589+.387*noise(31.*p);
    float hairs=abs(y+.196*cos(4.738*p.x)-.056*sin(14.*p.x));
    float lace=exp(-63.*hairs)*(1.-smoothstep(.65,.85,p.x));
    float torn=smoothstep(.42,.681,noise(52.*p))*smoothstep(.38,.623,wisp);
    gl_FragColor=vec4(a*(.521+.244*seam)+lace*.63,b*stream,c*(a+.423*b)+.211*torn*b+.367*lace,x*(a+.421*b))*x;
 }`
const momentum = `
 uniform float initial;
 void main(){
   vec4 inkling=texture2D(ink,st);
   vec2 v=texture2D(flow,trace(st)).xy*damping;
   if(initial>.5){
     v=(current(st,vec2(.31,.469),-1.67,.052)+
        current(st,vec2(.616,.477),2.381,.065)+
        current(st,vec2(.765,.646),-2.041,.032)+
        current(st,vec2(.519,.782),1.681,.039)+
        current(st,vec2(.189,.636),1.43,.033)+
        current(st,vec2(.761,.294),1.65,.036))/cell;
   }
   vec3 stroke=brush(st);
   vec2 turn=perp(stroke.xy)*1.263/metric;
   v=mix(v,(nib.zw+.722*turn)/cell,min(.692,stroke.z*.613));
   v.y+=stepTime*(.079*inkling.x-.033*inkling.y)/cell.y;
   vec2 stir=current(st,vec2(.489+.136*sin(age*.382),.516+.16*cos(age*.517)),1.452,.068)
             +current(st,vec2(.58+.187*cos(age*.492),.46),-1.211,.033);
   v+=stepTime*inkling.w*stir/cell;
   gl_FragColor=vec4(clamp(v,-.77/cell,.77/cell),0.,0.);
 }`

const divergence = `
 void main(){
   vec2 dx=vec2(cell.x,0.),dy=dx.yx;
   vec2 a=texture2D(flow,st+dx).xy-texture2D(flow,st-dx).xy;
   vec2 b=texture2D(flow,st+dy).xy-texture2D(flow,st-dy).xy;
   float curl=.5*(a.y*metric.y/metric.x-b.x*metric.x/metric.y);
   gl_FragColor=vec4(texture2D(flow,st).xy,curl,.5*(a.x+b.y));
 }`
const jacobi = `
 void main(){
   vec2 dx=vec2(cell.x,0.),dy=dx.yx;
   vec2 sum=vec2(texture2D(pressure,st-dx).x+texture2D(pressure,st+dx).x,
                 texture2D(pressure,st-dy).x+texture2D(pressure,st+dy).x);
   vec2 inv=1./(metric*metric);
   float solved=(dot(sum,inv)-texture2D(flow,st).w)/max(.001,2.*(inv.x+inv.y));
   gl_FragColor=vec4(solved,0.,0.,1.);
 }`
const projection = `
 void main(){
   vec2 dx=vec2(cell.x,0.),dy=dx.yx;
   vec2 grad=vec2(texture2D(pressure,st+dx).x-texture2D(pressure,st-dx).x,
                  texture2D(pressure,st+dy).x-texture2D(pressure,st-dy).x);
   vec4 v=texture2D(flow,st);
   vec2 g=vec2(abs(texture2D(flow,st+dx).z)-abs(texture2D(flow,st-dx).z),
               abs(texture2D(flow,st+dy).z)-abs(texture2D(flow,st-dy).z))/metric;
   vec2 force=-perp(g)*clamp(v.z,-54.,54.)/(length(g)+.162);
   v.xy+=force*stepTime*3.663/metric-.5*grad/(metric*metric);
   v.xy*=smoothstep(vec2(.0),cell*2.791,min(st,1.-st));
   vec2 bound=.872/cell;
   gl_FragColor=vec4(clamp(v.xy,-bound,bound),clamp(v.z,-132.,132.),1.);
 }`
// Reverse the provisional advection and use its error to restore lost
// dye. Limiting against the departure cell keeps the meniscus bounded.
const predict = `void main(){gl_FragColor=texture2D(ink,trace(st));}`
const carry = `
 uniform sampler2D provisional;
 void main(){
   vec2 p=trace(st);
   vec2 v=texture2D(flow,st).xy;
   vec2 back=st+cell*stepTime*texture2D(flow,st+.5*cell*stepTime*v).xy;
   vec4 error=texture2D(ink,st)-texture2D(provisional,back);
   vec2 t=cell*.5;
   vec2 corner=(floor(p/t-.5)+.5)*t;
   vec4 a=texture2D(ink,corner),b=texture2D(ink,corner+vec2(t.x,0.));
   vec4 e=texture2D(ink,corner+vec2(0.,t.y)),f=texture2D(ink,corner+t);
   vec4 color=clamp(texture2D(provisional,st)+.467*error,min(min(a,b),min(e,f)),max(max(a,b),max(e,f)));
   color*=exp(-stepTime*vec4(.041,.062,.076,.052));
   vec3 tap=brush(st);
   float d=length(tap.xy)+.004*sin(113.*st.x+43.*st.y)+.003*cos(129.*st.y+51.*st.x);
   float fine=pow(.5+.5*sin(473.*d-age*2.),5.);
   float band=sin(219.*d+sin(age*1.831));
   vec4 deposit=vec4(.521+.192*band+.095*fine,.412+1.79*d,.367*fine,.742);
   color=mix(color,deposit,min(tap.z*.773,.893));
   gl_FragColor=clamp(color,0.,1.);
 }`
const finish = `
 float depth(vec2 uv){
   vec4 p=texture2D(ink,uv);
   return p.x+.279*p.y+.283*p.z+.213*p.w;
 }
 void main(){
   vec4 pigment=texture2D(ink,st);
   float d=depth(st);
   if(d<.003){gl_FragColor=vec4(.0118,.02745,.0392,1.);return;}
   vec2 dx=vec2(cell.x*.685,0.);
   vec2 dy=dx.yx;
   vec2 slope=vec2(depth(st+dx)-depth(st-dx),depth(st+dy)-depth(st-dy));
   vec3 n=normalize(vec3(-slope/metric,.233));
   float grain=sin(28.8*d+6.417*pigment.y-1.462*pigment.z);
   float glint=pow(.50+.50*grain,9.)*smoothstep(.034,.27,d)*smoothstep(.018,.149,length(slope));
   float key=dot(n,normalize(vec3(-.41,.721,.714)));
   vec3 r=reflect(vec3(0.,0.,-1.),n);
   float window=pow(max(0.,dot(r,normalize(vec3(.218,.533,.796)))),5.);
   float ridge=pow(1.-n.z,1.644);
   float thread=clamp(pigment.z*1.67+.21*glint+.382*ridge,0.,1.);
   vec3 base=vec3(.0118,.02745,.0392);
   vec3 glass=mix(vec3(.017,.056,.093),vec3(.276,.403,.493),pigment.y);
   float milk=smoothstep(.06,.713,pigment.x+.061*pigment.w+.192*thread);
   vec3 color=mix(glass,vec3(.914,.962,.997),milk);
   color*=.546+.384*max(key,0.)+.161*window+.207*thread;
   color+=vec3(.594,.789,.938)*(.226*glint+.196*window+.433*ridge+.281*thread);
   color+=vec3(.043,.119,.204)*pigment.y*(1.-milk);
   vec3 shoulder=max(vec3(.0),color-.73);
   color=color-shoulder+.277*(1.-exp(-shoulder*3.431));
   color=mix(base,color,smoothstep(.003,.193,d));
   gl_FragColor=vec4(color,1.);
 }`

export function marbling(c: Controls, gpu: T.WebGLRenderer): Lab | null {
  const gl = gpu.getContext()
  if (gl.isContextLost() || !gpu.extensions.has('EXT_color_buffer_float')) return null
  const n = c.mobile ? 128 : 256
  const ratio = clamp(c.canvas.width / c.canvas.height, 0.535, 2.71)
  const targets: T.WebGLRenderTarget[] = []
  function target(size: number, scalar = false) {
    const rt = new T.WebGLRenderTarget(size, size, {
      type: T.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
      format: scalar ? T.RedFormat : T.RGBAFormat,
      magFilter: scalar ? T.NearestFilter : T.LinearFilter,
      minFilter: scalar ? T.NearestFilter : T.LinearFilter,
    })
    targets.push(rt)
    return rt
  }
  let speed = target(n),
    scratch = target(n),
    pressure = target(n, true),
    work = target(n, true),
    ink = target(2 * n),
    color = target(2 * n)
  const trial = target(n * 2)
  const clear = () => targets.forEach((t) => t.dispose())
  // Verify both attachment formats on this context before starting.
  const saved = gpu.getRenderTarget()
  try {
    for (const t of targets) {
      gpu.setRenderTarget(t)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        clear()
        return null
      }
    }
  } finally {
    gpu.setRenderTarget(saved)
  }
  const u = {
    flow: { value: speed.texture },
    provisional: { value: trial.texture },
    ink: { value: ink.texture },
    pressure: { value: pressure.texture },
    nib: { value: new T.Vector4() },
    previous: { value: new T.Vector2() },
    stepTime: { value: 0 },
    charge: { value: 0 },
    initial: { value: 0 },
    damping: { value: 1 },
    age: { value: 0 },
    cell: { value: new T.Vector2(1 / n, 1 / n) },
    metric: { value: new T.Vector2(Math.max(1, ratio), Math.max(1, 1 / ratio)) },
  }
  const shaders = [starting, momentum, divergence, jacobi, projection, predict, carry, finish].map(
    (source) =>
      new T.ShaderMaterial({
        uniforms: u,
        depthWrite: false,
        depthTest: false,
        vertexShader: `varying vec2 st;void main(){ st=uv;gl_Position=vec4(position.xy,0.,1.); }`,
        fragmentShader: domain + source,
      }),
  )
  const [fold, advect, div, relax, subtract, forecast, deposit, relight] = shaders
  const camera = new T.Camera(),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), fold)
  quad.frustumCulled = false
  const render = field(c, gpu)
  function pass(program: T.ShaderMaterial, t: T.WebGLRenderTarget) {
    u.flow.value = speed.texture
    u.ink.value = ink.texture
    u.pressure.value = pressure.texture
    gpu.setRenderTarget(t)
    quad.material = program
    gpu.render(quad, camera)
  }
  function velocity(program: T.ShaderMaterial) {
    pass(program, scratch)
    const old = speed
    speed = scratch
    scratch = old
  }
  const background = new T.Color()
  function solve(dt: number, reset = false) {
    const restore = gpu.getRenderTarget(),
      alpha = gpu.getClearAlpha(),
      auto = gpu.autoClear
    gpu.getClearColor(background)
    gpu.autoClear = false
    try {
      if (reset) {
        gpu.setClearColor(0, 0)
        for (const t of targets) {
          gpu.setRenderTarget(t)
          gpu.clear(true, false, false)
        }
        if (c.mode === 1) return
        pass(fold, ink)
      }
      u.age.value += dt
      u.initial.value = reset ? 1 : 0
      u.stepTime.value = dt
      u.damping.value = Math.exp(-dt * (0.192 + c.values.Viscosity * 0.0247))
      velocity(advect)
      if (dt > 0 || reset) {
        velocity(div)
        for (let j = 0; j < 12; j++) {
          pass(relax, work)
          const old = pressure
          pressure = work
          work = old
        }
        velocity(subtract)
      }
      pass(forecast, trial)
      pass(deposit, color)
      const old = ink
      ink = color
      color = old
    } finally {
      gpu.setRenderTarget(restore)
      gpu.setClearColor(background, alpha)
      gpu.autoClear = auto
    }
    u.charge.value = 0
  }
  const last = new T.Vector2()
  function stroke(drag: boolean) {
    const x = c.x,
      y = 1 - c.y
    if (!drag) last.set(x, y)
    const power = 0.092 + 0.0131 * c.values.Strength
    if (!u.charge.value) u.previous.value.copy(last)
    const dx = drag ? clamp((x - last.x) * 13.7, -0.717, 0.717) : 0.158
    const dy = drag ? clamp((y - last.y) * 13.7, -0.717, 0.717) : 0.414
    u.nib.value.set(x, y, dx, dy)
    u.charge.value = power * (drag ? 0.746 : 1.57)
    last.set(x, y)
  }
  function empty() {
    u.charge.value = u.age.value = 0
    last.set(0.5, 0.5)
    solve(0, true)
  }
  return {
    reset: empty,
    act(drag) {
      if (c.mode === 1) empty()
      else stroke(drag)
    },
    step(dt) {
      if (c.down && !u.charge.value) {
        stroke(true)
        u.nib.value.z = 0.078 * Math.sin(2.1 * u.age.value)
        u.nib.value.w = 0.146
        u.charge.value *= 0.263
      }
      solve(dt)
    },
    draw() {
      if (u.charge.value) solve(0)
      u.ink.value = ink.texture
      quad.material = relight
      render(quad, camera)
    },
    dispose() {
      clear()
      shaders.forEach((program) => program.dispose())
      quad.geometry.dispose()
    },
  }
}
