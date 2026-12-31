import * as T from 'three'
import { travel } from '../motion'
import { mix } from '../timeline'
import { cutGlass, crystal, studioMap } from '../render/crystal'

// A periodic, three-dimensional cage. The narrow arms run back along
// the same path at different depths. The closing turn passes below the
// camera while the thicker shoulder opens around the sunlit view.
const count = 36
export function throat(data: Float32Array, p: number, w: number, m: boolean) {
  const rise = travel(p, 0.117, 0.507),
    emerge = travel(p, 0.412, 0.652)
  const r =
    (0.074 + 0.312 * (p / 0.4) ** 2.809) *
    (m ? 0.513 + 0.437 * emerge : 1 + Math.max(0, w - 1.8) * 0.43 * emerge)
  const wall = (0.029 + 0.011 * rise + 0.086 * r) * (m ? 0.743 : 1)
  const incline = (m ? 0.824 : 0.462) - 0.122 * rise + 0.163 * emerge
  const c = Math.cos(incline),
    s = Math.sin(incline)
  function set(j: number, x: number, y: number, z: number, radius: number) {
    const k = ((j + count) % count) * 4
    data[k] = x * c - y * s
    data[k + 1] = x * s + y * c
    data[k + 2] = z
    data[k + 3] = radius
  }
  const sway = 0.088 * Math.sin(11.904 * p - 1.09)
  for (let j = 9; j <= 27; j++) {
    const a = ((j - 18) * (Math.PI - 0.592)) / 9
    const bulge = 1 + 0.022 * Math.sin(3 * a - 0.8) + 0.012 * Math.cos(4 * a - p * 3)
    const radius = wall * (0.991 - 0.079 * Math.cos(a) + 0.214 * Math.sin(2 * a - p * 3.76))
    set(
      j,
      1.085 * r * Math.cos(a) * bulge,
      r * Math.sin(a) * bulge,
      -0.016 + 0.058 * Math.sin(a - 0.35),
      radius,
    )
  }
  for (const k of [-1, 1]) {
    // Narrow the neck, let two lips almost touch and then carry that
    // volume down the leading tongue. No triangles disappear at the join.
    const back = k > 0
    const l = back ? 1.075 : -0.923
    const q = 1.12 * r,
      n = Math.min(0.219 * r, 1.019 * wall)
    set(-8 * k, -0.994 * r, 0.353 * r * k, 0.028 * l, wall * 1.12)
    set(-7 * k, -q, n * k, 0.069 * l, wall * 1.057)
    set(-6 * k, -q - 0.664 * wall, n * 0.279 * k, 0.082 * l, wall * 0.824)
    set(-5 * k, -q - 0.125, 0.009 * k + 0.018, 0.103 * l, wall * 0.926)
    set(-4 * k, -q - 0.271, 0.019 * k - 0.009 + sway * 0.22, 0.163 * l, 0.061 + 0.174 * wall)
    set(-3 * k, -q - 0.524, 0.031 * k + 0.039 + sway * 1.42, 0.31 * l, 0.143)
    set(-2 * k, -q - 0.971, 0.139 * k - 0.231 + sway, 0.414 * l, 0.289)
    set(-k, -q - 1.832, 0.241 * k - 0.231 + sway, 0.506 * l, 0.312)
  }
  set(0, -2.23 - 1.12 * r, -0.267 + sway, 0, 0.353)
  return {
    r,
    wall,
    x: mix(m ? 0.631 : 0.747, m ? 0.54 : 0.657, rise) - 0.113 * emerge,
    y: mix(m ? 0.589 : 0.607, 0.519, rise) - 0.049 * emerge,
  }
}

// The longitudinal parameter is Blender's normalized arc length. Preserve
// every azimuth on the original mesh, including the section at the UV seam.
export const unfurl = `
uniform vec4 cage[36];
uniform vec4 pupil;
uniform float passage,aspect;
vec4 cell(int i){return cage[(i+36)%36];}
void wrap(inout vec4 eye,inout vec3 n,vec2 station){
 float f=(1.-station.x)*36.,t=fract(f),u=1.-t;
 int i=int(floor(f));
 vec4 a=cell(i-1),b=cell(i),c=cell(i+1),d=cell(i+2);
 vec4 p=(a*u*u*u+b*(4.-6.*t*t+3.*t*t*t)+c*(1.+3.*t+3.*t*t-3.*t*t*t)+d*t*t*t)/6.;
 vec4 du=(b-a)*(.5*u*u)+(c-b)*(.5+u*t)+(d-c)*(.5*t*t);
 vec2 axis=normalize(vec2(du.y,-du.x));
 float q=6.2831853*station.y;
 float x=cos(q),y=sin(q);
 float tilt=sin(18.84956*station.x+passage*.18);
 float z=y*(1.-.063*x*x)+tilt*x*.142+.083*cos(3.*q+passage);
 vec2 point=(pupil.xy-.5)*vec2(aspect,1.)+p.xy+axis*x*p.w;
 float dist=2.04-p.z-.837*p.w*z;
 vec3 aim=vec3(point*dist*2./projectionMatrix[1][1],-dist);
 float bend=.172*tilt+.091*sin(3.*q+passage*.79);
 vec3 surface=normalize(vec3(axis*(x-y*bend),y*.87)-vec3(normalize(du.xy),0.)*(du.w/max(.0001,length(du.xy))));
 float distance=mix(-eye.z,dist,passage);
 eye.xyz=mix(eye.xyz/max(.1,-eye.z),aim/dist,passage)*distance;
 n=mix(n,surface,passage);
}
`

export const skylight = `
uniform vec4 pupil;
uniform float passage,aspect;
uniform vec2 dawn;
vec3 glint(vec2 uv,vec3 n,float band){
 vec2 d=(uv-dawn)*vec2(aspect,1.);
 float dist=length(d)/max(.04,pupil.w);
 float spark=pow(max(.0,.49*n.x+.648*n.y+.578*n.z),23.);
 float fire=exp(-dist*2.723)*3.88+exp(-dist*.876)*(.243+1.37*spark);
 float slit=exp(-abs(d.y+.052*d.x)*496.-dist*.428)+.57*exp(-abs(d.x-.633*d.y)*584.-dist*.623);
 return vec3(1.,.715,.327)*passage*(.43+band*.67)*(fire+.77*slit);
}
`

export function portal() {
  const u = {
    cutGlass,
    studioMap,
    pupil: { value: new T.Vector4() },
    dawn: { value: new T.Vector2() },
    aspect: { value: 1 },
    passage: { value: 0 },
    progress: { value: 0 },
    cage: { value: new Float32Array(count * 4) },
    orchard: { value: null as T.Texture | null },
    chamber: { value: null as T.Texture | null },
    detail: { value: 1 },
  }
  // The outer field and inner view are actual draws of the two environments.
  // The inner aperture is covered by the paired shoulders of the loft.
  const surface = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
    varying vec2 v;
    uniform sampler2D orchard,chamber;
    uniform float progress,detail;
    ${crystal}
    ${skylight}
    vec3 background(vec2 uv,float blur){
      float radius=blur*float(textureSize(chamber,0).y);
      float lod=log2(max(1.,radius*.473));
      vec3 c=textureLod(chamber,uv,lod).rgb;
      if(detail>.5&&radius>1.){
        vec2 delta=vec2(.377*blur/aspect,.377*blur);
        c=.316*c+.171*(textureLod(chamber,uv+delta,lod).rgb+textureLod(chamber,uv-delta,lod).rgb+
           textureLod(chamber,uv+delta*vec2(1.,-1.),lod).rgb+textureLod(chamber,uv+delta*vec2(-1.,1.),lod).rgb);
      }
      return c*(1.+.572*passage*smoothstep(.031,.484,c.b));
    }
    void main(){
      vec2 size=vec2(aspect,1.);
      vec2 q=(v-pupil.xy)*size;
      q.x*=.938;
      float radial=length(q);
      float inside=radial/pupil.z;
      float boundary=radial-pupil.z;
      if(detail<.5&&progress>.216){
        gl_FragColor=vec4(background(v,.0),1.-smoothstep(.216,.344,progress)*(1.-smoothstep(-.346*pupil.w,pupil.w*.19,boundary)));
        return;
      }
      float glide=smoothstep(.371,.526,progress);
      float mixLight=smoothstep(.216,.378,progress);
      float blur=smoothstep(.027,.25,progress)*(.005+.016*smoothstep(.062,.571,radial));
      vec3 scene=background(v,blur);
      if(inside<1.193){
        float h=sqrt(max(.012,1.-inside*inside));
        vec3 n=normalize(vec3(q/pupil.z,h));
        vec3 ray=refract(vec3(.0,.0,-1.),n,1./1.456);
        vec3 exitN=normalize(vec3(n.xy*.78,-.944));
        float iris=1.-smoothstep(.785,1.034,inside);
        vec2 pinch=q*vec2(1.073,1.);
        vec2 direct=pupil.xy+pinch*(.412-2.31*h)/size;
        direct+=vec2(-q.y/aspect,q.x)*.117;
        vec2 anchor=mix(vec2(.568,.594),pupil.xy,glide);
        vec2 address=mix(anchor+pinch*(.812+.383*inside*inside)/size,v,glide);
        vec3 incoming=texture2D(orchard,clamp(address,.001,.999)).rgb;
        vec3 paths=textureLod(chamber,clamp(direct,.001,.999),.849).rgb;
        vec3 field=mix(paths,incoming,mixLight);
        vec3 core=crystal(n,ray,exitN,field,q.xyy,.44,1.14*h);
        core=surroundings(orchard,v,n,exitN,core,mixLight);
        float polish=(1.-glide)*mix(.658+.239*(1.-iris),.034+.39*(1.-iris),mixLight);
        vec3 lens=mix(field,core,polish);
        vec3 reflected=reflect(vec3(0.,0.,-1.),n);
        float fleck=pow(max(0.,dot(reflected,normalize(vec3(.851,.47,.234)))),16.);
        float center=1.-smoothstep(.007,.056,abs(q.y+.094*q.x+.012*reflected.x));
        vec3 beam=textureLod(chamber,clamp(pupil.xy+reflected.xy*.281,.003,.997),.48).rgb;
        lens+=(1.-mixLight)*(vec3(.022,.16,.261)*(.51+.33*center)+beam*vec3(.157,.508,.798)+vec3(.91,.713,.396)*fleck);
        lens+=vec3(1.,.665,.37)*pow(max(.0,dot(n,normalize(vec3(.463,.499,.862)))),106.)*(1.-mixLight);
        lens+=vec3(.03,.271,.381)*pow(clamp(1.-h,0.,1.),4.)*(1.-glide);
        lens+=glint(v,n,.43)*(1.-glide);
        scene=mix(scene,lens,smoothstep(.166,.208,progress)*(1.-smoothstep(-.36*pupil.w,.221*pupil.w,boundary)));
      }
      vec2 sun=(v-dawn)*size;
      scene+=vec3(1.,.617,.202)*exp(-length(sun)*max(12.,2./pupil.w))*.32*smoothstep(.16,.231,progress);
      float alpha=1.;
      // Inside the cleared pupil, expose the full resolution scene already
      // below us, preserving the grass and the joints of the aqueduct.
      alpha*=1.-smoothstep(.51,.632,progress)*(1.-smoothstep(.66,.984,inside));
      gl_FragColor=vec4(scene,alpha);
    }`,
    }),
  )
  surface.frustumCulled = false
  function apply(p: number, w: number, m: boolean, level: number) {
    u.passage.value = travel(p, 0.018, 0.211, 0.116)
    u.progress.value = p
    u.aspect.value = w
    u.detail.value = level
    if (!p) return
    const { x, y, r, wall } = throat(u.cage.value, p, w, m)
    u.pupil.value.set(x, y, r, wall)
    const sweep = 0.637 + 1.893 * travel(p, 0.348, 0.623, -0.139)
    u.dawn.value.set(
      x + ((r + 0.51 * wall) * Math.cos(sweep)) / w,
      y + (r + 0.293 * wall) * Math.sin(sweep),
    )
  }
  function plate(near: T.Texture, far: T.Texture | null) {
    u.chamber.value = near
    u.orchard.value = far
  }
  return { surface, u, apply, plate }
}
