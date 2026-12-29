import * as T from 'three'
import { ease } from '../timeline'

// All windows are local to existing scroll segments. Outside a window the
// destination renders directly, without an intermediate framebuffer.
export const crossings: Record<number, [string, string, number, number]> = {
  3: ['orbit', 'canyon', 0.262, 0.697],
  6: ['canyon', 'neural', 0.24, 0.711],
  8: ['neural', 'islands', 0.216, 0.668],
  10: ['islands', 'particles', 0.394, 0.762],
  12: ['particles', 'signature', 0.312, 0.802],
  16: ['signature', '', 0.34, 0.79],
}

export function crossing() {
  const uniforms = {
    cloudMap: { value: null as T.Texture | null },
    destination: { value: null as T.Texture | null },
    progress: { value: 0 },
    sceneId: { value: 0 },
    aspect: { value: 1 },
    lens: { value: 0 },
    focus: { value: new T.Vector2() },
  }
  const surface = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
    varying vec2 v;
    uniform sampler2D destination,cloudMap;
    uniform float progress,sceneId,aspect,lens;
    uniform vec2 focus;
    float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float cloud(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      float t=progress,envelope=4.*t*(1.-t);
      vec2 uv=v;
      vec2 xy=(v-focus)*vec2(aspect,1.);
      float d=length(xy),mask=t,beads=0.,inset=0.;
      vec3 glint=vec3(0.);
      if(sceneId==10.){
        // A single bead suspended in the falling sheet becomes the pupil.
        vec2 axis=vec2(.5+.067*envelope,.5+.107*envelope*(1.-2.*t));
        vec2 q=(v-axis)*vec2(aspect,1.);
        q.y*=1.-.28*envelope*(1.-t);
        float r=.15*smoothstep(0.,.27,t)+pow(t,3.4)*length(vec2(aspect,1.))*.68;
        float theta=atan(q.y,q.x);
        float delta=length(q)-r*(1.+.083*envelope*sin(3.*theta-t*5.));
        float fresnel=exp(-abs(delta)*82.);
        float shell=exp(-abs(delta+.023)*94.);
        float warp=clamp(length(q)/max(.001,r),0.,1.);
        uv=axis+(v-axis)*(1.+envelope*(.74-.89*warp*warp));
        mask=(1.-smoothstep(-.012,.012,delta))*smoothstep(.0,.12,t);
        glint=(vec3(.69,.93,1.)*fresnel+vec3(.18,.46,.58)*shell)*envelope;
        // Released satellites stay in the same falling sheet as the primary bead.
        for(int i=0;i<5;i++){
          float k=float(i);
          vec2 offset=vec2(sin(3.8*k+1.)*(.18+.29*t),.36-.14*k+.23*t-.6*t*t);
          float edge=length(q-offset)-(.013+.004*k)*envelope;
          float bead=(1.-smoothstep(-.002,.003,edge))*envelope*(1.-mask);
          vec2 normal=(q-offset)/max(.001,(.013+.004*k)*envelope);
          glint+=bead*(vec3(.14,.35,.47)+vec3(.84,.95,1.)*(exp(-abs(edge)*256.)+exp(-length(normal-vec2(-.34,.43))*6.)));
          beads=max(beads,bead);
        }
      }else if(sceneId==8.){
        float radius=lens*smoothstep(0.,.125,t)+t*t*t*length(vec2(aspect,1.))*.51+.0001;
        float angle=atan(xy.y,xy.x);
        float edge=d-radius*(1.+envelope*(.032*sin(angle*3.+t*5.)+.017*cos(angle*5.-t*8.)));
        float rim=exp(-abs(edge)*63.);
        inset=d/radius;float bend=clamp(inset,0.,1.);
        // A convex center opens first. Roll the internal reflection along the moving rim.
        float sag=sqrt(max(0.,1.-bend*bend));
        uv=focus+(v-focus)*(1.-envelope*(.12+.44*sag+.11*rim));
        uv+=vec2(-xy.y/aspect,xy.x)*sag*envelope*.13;
        mask=(1.-smoothstep(-.018,.018,edge))*smoothstep(0.,.037,t);
        float sun=pow(max(0.,cos(angle-1.68+1.19*t)),21.);
        glint=(vec3(.16,.39,.56)*rim+vec3(.15,.32,.43)*exp(-abs(edge+.028)*142.)
               +vec3(1.,.94,.78)*sun*exp(-abs(edge)*21.)*1.42)*envelope;
      }else{
        vec2 p=xy*vec2(4.,3.)+t*.21;

        float grain=cloud(p)*.52+cloud(p*3.)*.29+cloud(p*9.)*.14+cloud(p*23.)*.05;
        float cut=t+(grain-.5)*envelope;
        if(sceneId==6.){
          vec2 ray=(v-mix(vec2(.5),focus,smoothstep(.0,.64,t)))*vec2(aspect,1.);
          float vein=abs(sin(atan(ray.y,ray.x)*4.5+grain*3.1+length(ray)*2.));
          float root=exp(-length(ray)*6.);
          cut+=envelope*(.33-.59*length(ray)-.21*vein+.4*root);
          glint=vec3(.09,.56,.7)*exp(-vein*19.)*envelope;
          uv+=ray*vec2(1./aspect,1.)*envelope*(.17*grain-.3*root);
          glint+=vec3(.18,.69,.94)*root*envelope*.8;
        }
        mask=smoothstep(.04,.97,cut);
        if(sceneId==3.){
          // The camera clears one bank at a time. The crest line advances
          // diagonally with the glass, retaining a crescent of space above it.
          vec2 q=(v-.5)*vec2(aspect,1.);
          vec2 drift=vec2(-.08,.14)*t;
          vec2 wind=q/(1.94+1.67*t)+drift;
          float fig=texture2D(cloudMap,clamp(wind*vec2(.5,.94)+vec2(.75,.45),vec2(.504,.016),vec2(.997,.977))).r;
          vec2 flow=(q+vec2(-.15,.32))/(1.94+1.91*t)+vec2(-.17,.30)*t;
          vec2 lookup=clamp(flow*vec2(.5,.94)+vec2(.77,.281),vec2(.509,.02),vec2(.995,.985));
          float low=texture2D(cloudMap,lookup).r;
          float light=texture2D(cloudMap,lookup+vec2(.002,.009)).r;
          float shelf=1.-v.y-.49*(1.-v.x);
          float crossT=t*1.84-.503+shelf*(.85-.28*t);
          float border=smoothstep(-.117,.12,shelf-.107+.35*smoothstep(.321,.508,t));
          float cover=smoothstep(-.056,.239,crossT+(fig-.5)*.51)*smoothstep(0.,.16,t)*border;
          float gaps=smoothstep(.13,.45,crossT+(fig-.5)*.34+(low-.5)*.42);
          float near=smoothstep(.412,.761,low+.11*(grain-.5));
          vec3 mist=mix(vec3(.193,.362,.507),vec3(.974,.997,1.),
                         clamp(.15+.86*low+.86*(low-light)+.21*(grain-.5),0.,1.));
          vec2 offset=(vec2(.5)-v)*.031*envelope;
          vec3 canyon=texture2D(destination,v+offset).rgb;
          float bank=near*(1.-smoothstep(.44,.94,t))*.94;
          float crest=smoothstep(.537,.934,v.y+fig*.129);
          float veil=crest*(1.-smoothstep(.628,.917,t));
          float roll=smoothstep(.395,.653,t+.115*(low-.5));
          vec3 world=mix(mist,canyon,gaps*(1.-bank)*(1.-veil));
          gl_FragColor=vec4(world,max(cover,roll));
          return;
        }
        uv+=envelope*(grain-.5)*.029;
      }
      vec4 img=texture2D(destination,uv);
      if(sceneId==8.){
        vec2 dispersion=(v-focus)*envelope*.006;
        img.r=texture2D(destination,uv-dispersion).r;
        img.b=texture2D(destination,uv+dispersion).b;
        img.rgb*=1.-envelope*.68*exp(-abs(inset-.93)*44.);
      }
      if(sceneId==10.)img.rgb+=vec3(.003,.012,.018);
      gl_FragColor=vec4(img.rgb+glint,clamp(mask+.72*beads+glint.g*.38,0.,1.));
    }`,
    }),
  )
  surface.frustumCulled = false
  return {
    surface,
    track(center: T.Vector3) {
      uniforms.focus.value.set(center.x, center.y)
      uniforms.lens.value = center.z
    },
    configure(texture: T.Texture, s: number, p: number, w: number, mist?: T.Texture) {
      uniforms.sceneId.value = s
      uniforms.cloudMap.value = mist ?? null
      uniforms.aspect.value = w
      uniforms.progress.value = p
      uniforms.destination.value = texture
      const m = w < 0.95,
        reach = 1 - ease(p, 0, 0.68)
      uniforms.focus.value.set(0.5 + (m ? 0.043 : 0.194) * reach, 0.5 + (m ? 0.23 : 0.095) * reach)
    },
  }
}
