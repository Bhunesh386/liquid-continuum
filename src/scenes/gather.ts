import * as T from 'three'
import { travel } from '../motion'
import { random } from '../timeline'
import { studioMap, crystal } from '../render/crystal'
import { easel, rows } from './ridge'

// Only the two closing gallery plates take part in the transition.
// The live state of a closed experiment never enters the narrative.
const flow = `
 uniform float turn,aspect,age;
 uniform vec4 sheet[2];
 vec2 focus(){return vec2(.013*aspect,.043);}
 vec2 location(vec2 tile,int plate,float part){
   vec4 rect=sheet[plate];
   vec2 start=rect.xy+(tile-.5)*rect.zw;
   float phase=plate==0?.134:-.312;
   float side=plate==0?-1.:1.;
   float arc=part*(1.-part)*4.;
   vec2 bow=vec2(side*.122*aspect,sin(tile.x*4.2+phase)*.243-.088);
   return mix(start,focus(),part)+arc*bow;
 }`
export async function gather(mesh: T.Group) {
  const camera = easel(),
    sample = new T.Vector4()
  const lab = document.querySelector<HTMLElement>('#lab')!
  const cards = Array.from(lab.querySelectorAll<HTMLImageElement>('.exhibit img')).slice(-2)
  const sheets = [new T.Vector4(), new T.Vector4()]
  const loader = new T.TextureLoader()
  const sources = await Promise.all(
    cards.map((img) => loader.loadAsync(img.currentSrc || img.src).catch(() => null)),
  )
  const scale = { value: 1 }
  let last = ''
  function sync() {
    scale.value = innerHeight / 637
    const root = lab.getBoundingClientRect()
    cards.forEach((card, i) => {
      const box = card.parentElement!.getBoundingClientRect()
      const w = card.offsetWidth,
        h = card.offsetHeight
      const ratio = Math.min(1, (h * 1.674) / w)
      const top = box.top - root.top + card.offsetTop - Math.max(0, lab.scrollHeight - innerHeight)
      sheets[i].set(
        ((box.left + box.width * 0.5) * 2 - innerWidth) / innerHeight,
        1 - (2 * (top + h * (0.5 - (i ? 0.03 : 0.015)))) / innerHeight,
        (2 * w * ratio) / innerHeight,
        (2 * h) / innerHeight,
      )
    })
    last = ''
  }
  sync()
  const uniforms = {
    sheet: { value: sheets },
    aspect: { value: 1 },
    age: { value: 0 },
    turn: { value: 0 },
    scale,
    plateA: { value: sources[0] },
    plateB: { value: sources[1] },
    studioMap,
  }
  const posters = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 56, 32),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
      varying vec2 tile;
      varying float id,erosion;
      ${flow}
      void main(){
        tile=uv;
        id=float(gl_InstanceID);
        float head=mix(uv.x,1.-uv.x,id);
        float start=.049+(1.-head)*.144;
        float part=smoothstep(start,start+.177,turn);
        vec2 xy=location(uv,gl_InstanceID,part);
        erosion=part;
        gl_Position=vec4(xy/vec2(aspect,1.),.1,1.);
      }`,
      fragmentShader: `
      varying vec2 tile;
      varying float id,erosion;
      uniform sampler2D plateA,plateB;
      uniform float turn;
      void main(){
        vec3 c=id<.5?texture2D(plateA,tile).rgb:texture2D(plateB,tile).rgb;
        float mask=1.-smoothstep(.371,.538,length(tile-.5));
        float grain=fract(sin(dot(floor(tile*394.),vec2(49.768,71.23)))*73513.93);
        float tear=smoothstep(.06,.764,erosion+.257*grain*erosion);
        float line=smoothstep(.043,.462,erosion);
        float alpha=smoothstep(.0,.031,turn)*mask*(1.-tear);
        gl_FragColor=vec4(c*(1.+.52*line),alpha);
      }`,
    }),
    2,
  )
  posters.frustumCulled = false
  mesh.add(posters)
  const max = 2740,
    rng = random(105)
  const start = new T.BufferAttribute(new Float32Array(max * 3), 3)
  const ends = new T.BufferAttribute(new Float32Array(max * 4), 4)
  const g = new T.BufferGeometry()
  const drift = new Float32Array(max * 2)
  for (let i = 0; i < max; i++) {
    start.setXYZ(i, rng(), rng(), rng())
    const spread = start.getZ(i) ** 5
    drift[2 * i] = 0.347 * spread * Math.sin(i)
    drift[2 * i + 1] = 0.511 * spread * Math.cos(i)
  }
  g.setAttribute('position', start)
  g.setAttribute('arrival', ends)
  const dust = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `
     attribute vec4 arrival;
     uniform float scale;
     varying float opacity,weight;
     ${flow}
     void main(){
       vec3 seed=position;
       float z=seed.z;
       float id=mod(float(gl_VertexID),4.);
       float side=mod(id,2.);
       vec2 xy=location(vec2(seed.x,.321+seed.y*.393+.137*sin(seed.x*8.947)),int(side),0.);
       float angle=.37+id*1.571+seed.x*.549-.192*seed.y;
       vec2 spoke=vec2(cos(angle)*aspect,sin(angle));
       if(id>1.5)xy=focus()+vec2(mix(-1.,1.,side)*aspect*(.626+.531*seed.x),.664+.325*sin(5.617*seed.x)+.123*z);
       float part=smoothstep(.019+.151*seed.y,.173+.193*seed.y,turn);
       float reach=smoothstep(.19+.103*z,.347+.084*z,turn);
       float d=1.-part;
       float ripple=sin(z*161.67+age*1.251+turn*13.72);
       float a=angle+4.712*d+turn*1.731;
       vec2 arm=normalize(xy-focus()+vec2(.0001));
       vec2 tangent=vec2(-arm.y,arm.x);
       vec2 gather=mix(xy,focus(),part);
       gather+=tangent*d*part*(.531*sin(6.12*seed.y+id)+.166*ripple+.227*sin(14.39*seed.y+id));
       gather+=spoke*(.168*cos(a+age*.149)+.011*ripple)*(1.-part);
       vec2 target=arrival.xy;
       vec2 direction=mix(gather,target,reach);
       float scatter=4.*reach*(1.-reach);
       direction+=vec2(cos(a),sin(a))*(.182+.194*z)*scatter;
       float size=pow(z,7.);
       float extinction=mix(turn<=.19?0.:arrival.w,smoothstep(.405,.59,turn),smoothstep(.84,.958,z));
       opacity=smoothstep(.016+.05*seed.x,.128+.042*seed.x,turn)*(1.-extinction);
       float near=mix(.32+z*.759,arrival.z+.201*(z-.5),reach);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(direction,near,1.);
       gl_PointSize=scale*(2.243+size*mix(6.14,21.401,reach))*(.861+.427*ripple*ripple);
       weight=size;
     }`,
      fragmentShader: `
      varying float opacity,weight;
      ${crystal}
      void main(){
        vec2 xy=2.*gl_PointCoord-1.;
        float a=dot(xy,xy);
        if(a>1.||opacity<.003)discard;
        vec3 n=vec3(xy.x,-xy.y,sqrt(1.-a));
        float lamp=pow(max(0.,dot(n,normalize(vec3(-.451,.469,.617)))),14.);
        vec3 c=vec3(.86,.959,1.)*(1.52-1.15*a);
        if(weight>.091){
          vec3 l=studioLight(reflect(vec3(0.,0.,-1.),n),n);
          vec3 shell=vec3(.029,.082,.124)+.321*l+vec3(.486,.711,.956)*smoothstep(.35,.97,a);
          c=mix(c,shell,smoothstep(.1,.51,weight))+vec3(1.8)*lamp;
        }
        gl_FragColor=vec4(c,opacity*(1.-smoothstep(.56,1.,a)));
      }`,
    }),
  )
  dust.frustumCulled = false
  dust.renderOrder = 3
  mesh.add(dust)
  const star = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 v;
     uniform float aspect;
     void main(){v=position.xy;gl_Position=vec4(vec2(.013,.043)+v*vec2(.764/aspect,.764),0.,1.);}`,
      fragmentShader: `varying vec2 v;
     uniform float turn;
     void main(){
       float r=length(v),slant=v.y-v.x*.286;
       float light=exp(-r*6.84)*.538+1.663*exp(-r*32.);
       light+=.663*exp(-abs(slant)*147.-abs(v.x)*4.046)+.576*exp(-abs(v.x+.267*v.y)*124.-abs(v.y)*4.37);
       float amount=exp(-pow(abs(turn-.219)*20.63,2.));
       gl_FragColor=vec4(mix(vec3(.114,.452,.684),vec3(1.),exp(-r*42.)),light*amount*2.23);
     }`,
    }),
  )
  star.frustumCulled = false
  star.renderOrder = 4
  mesh.add(star)
  function apply(p: number, w: number, m: boolean, time: number) {
    posters.visible = sources.every(Boolean) && p > 0.001 && p < 0.361
    dust.visible = p > 0.016 && p < 0.59
    star.visible = p > 0.102 && p < 0.36
    uniforms.age.value = time
    uniforms.turn.value = p
    uniforms.aspect.value = w
    // Before reach begins, the shader only uses the gallery coordinates.
    if (!dust.visible) return
    const count = m ? 990 : max
    g.setDrawRange(0, count)
    if (p <= 0.19) return
    const key = [p, w, m].join()
    if (last === key) return
    last = key
    const spread = 1 - travel(p, 0.217, 0.514)
    camera.camera(p, w, m, 0)
    for (let i = 0; i < count; i++) {
      const row = i % rows,
        t = start.getX(i)
      const a = sample,
        front = camera.form(a, row, t, p)
      ends.setXYZW(i, a.x + drift[2 * i] * spread, a.y + drift[2 * i + 1] * spread, a.z, front)
    }
    ends.needsUpdate = true
  }
  return {
    sync,
    apply,
    dispose() {
      sources.forEach((t) => t?.dispose())
    },
  }
}
