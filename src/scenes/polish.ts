import * as T from 'three'
import { cutGlass, crystal, studioMap } from '../render/crystal'
import { rows } from './ridge'

// Share a single strip, including rounded menisci, across the separately
// drawn ridges. A row in this atlas is a live optical centreline, not a
// baked image. Adjacent stations supply the local tangent and taper.
export function flutes(steps: number, sides: number, common: Record<string, T.IUniform>) {
  const data = new Float32Array((steps + 1) * rows * 4)
  const path = new T.DataTexture(data, steps + 1, rows, T.RGBAFormat, T.FloatType)
  const cap = 4,
    ringCount = steps + 1 + 2 * cap
  const sections = new Float32Array(ringCount * sides * 3)
  const tips = new Float32Array(ringCount * sides * 2)
  const index = []
  for (let j = 0; j < ringCount; j++) {
    const a = Math.asin(1) * ((j < cap ? j - cap : Math.max(0, j - cap - steps)) / cap)
    for (let k = 0; k < sides; k++) {
      const theta = (k * Math.PI * 2) / sides
      const i = j * sides + k,
        q = j * sides + ((k + 1) % sides)
      sections.set([Math.cos(theta), Math.sin(theta), Math.max(0, Math.min(steps, j - cap))], 3 * i)
      tips.set([Math.sin(a), Math.cos(a)], i * 2)
      if (j + 1 < ringCount) index.push(i, q, i + sides, i + sides, q, q + sides)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(sections, 3))
  g.setAttribute('uv', new T.BufferAttribute(tips, 2))
  g.setIndex(index)
  const uniforms = {
    ...common,
    path: { value: path },
    steps: { value: steps },
    incoming: { value: null as T.Texture | null },
    sampled: { value: 0 },
    grip: { value: new T.Vector4() },
    pulse: { value: new T.Vector3() },
    pull: { value: new T.Vector3(-9, -9, 0) },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.FrontSide,
    vertexShader: `
      uniform highp sampler2D path;
      uniform int steps;
      uniform float age,macro,flow;
      uniform vec3 pull,pulse; uniform vec4 grip;
      varying vec3 P,N;
      varying vec4 chord;
      varying vec2 screen;
      vec4 pointAt(int k){return texelFetch(path,ivec2(clamp(k,0,steps),gl_InstanceID),0);}
      void main(){
        int k=int(position.z);
        vec4 a=pointAt(k-1),b=pointAt(k),d=pointAt(k+1);
        vec3 change=d.xyz-a.xyz;
        vec3 T=change/max(.00001,length(change));
        vec3 B=normalize(vec3(-T.y,T.x,.000001));
        vec3 U=cross(T,B);
        float taper=(d.w-a.w)/max(.00001,length(change));
        float s=position.z/float(steps);
        float turn=s*9.793+1.771*float(gl_InstanceID)-age*.731;
        float flute=.094*sin(turn)+.063*cos(1.32*turn+age);
        vec2 crossSection=position.xy;
        vec3 beam=vec3(crossSection*uv.y,uv.x);
        float liquid=.023*sin(turn+3.424*s)+.018*sin(2.673*turn);
        float radius=b.w*(1.+liquid*(.743+.71*macro+flow));
        float breadth=1.+flute;
        vec3 stretch=B*beam.x*breadth+U*(beam.y/breadth+.139*beam.x*cos(turn*.614))+T*beam.z;
        vec3 n=(beam.x/breadth-.139*beam.y*cos(turn*.614))*B+U*beam.y*breadth+T*(beam.z-.625*taper*uv.y);
        vec3 p=b.xyz+stretch*radius;
        float dist=length(p.xy-pull.xy);
        float lift=pull.z*exp(-dist*dist*29.);
        vec2 centre=p.xy-grip.xy;
        float drag=exp(-32.*dot(centre,centre));
        vec2 ripple=p.xy-pulse.xy;
        float d1=length(ripple)-.84*pulse.z;
        float impulse=exp(-148.*d1*d1)*cos(d1*41.)*(1.-smoothstep(.08,.66,pulse.z));
        p.xy+=grip.zw*drag*.71+(pull.xy-p.xy)*lift*.137+impulse*.016*normalize(ripple+.0001);
        n.xy+=drag*centre*1.27*length(grip.zw)+.33*ripple*impulse;
        p.z+=lift*.073;
        n.xy+=lift*(p.xy-pull.xy)*1.53;
        N=normalize(n);
        P=p;
        chord=vec4(s,float(gl_InstanceID),radius,beam.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        screen=gl_Position.xy*.5+.5;
      }`,
    fragmentShader: `
      uniform float age,day,macro,flow,sampled;
      uniform vec2 picked;
      uniform sampler2D incoming;
      varying vec3 P,N;
      varying vec4 chord;
      varying vec2 screen;
      ${crystal}
      void main(){
        if(chord.z<.00017)discard;
        vec3 n=normalize(N);
        n.z=abs(n.z);
        float s=chord.x,j=chord.y;
        float wave=sin(10.873*s+age*.869+j*1.823);
        vec2 stria=vec2(wave,cos(14.616*s+j*.391-age*.446));
        n=normalize(n+(cutGlass?.007:.016)*vec3(stria,0.)*(.36+n.z));
        vec3 ray=refract(vec3(.0,.0,-1.),n,1./1.456);
        vec3 rear=normalize(vec3(n.xy*(.459+.093*wave)+.109*stria,-.879));
        float pathLength=chord.z*(1.18+.91*n.z)/max(.283,dot(ray,rear));
        vec2 bend=ray.xy*(.362*pathLength+.019);
        vec3 projected=texture2D(incoming,clamp(screen+bend,vec2(.001),vec2(.999))).rgb;
        vec3 room=mix(vec3(.013,.038,.051),vec3(.96,.962,.95),day);
        vec3 source=mix(room,projected,sampled*.841);
        vec3 direction=reflect(vec3(.0,.0,-1.),n);
        float edge=1.-n.z;
        vec3 probe=P*.77+vec3(stria,.0)*.811;
        vec3 body=crystal(n,ray,rear,source,probe,1.-day,.734+pathLength);
        body=surroundings(incoming,screen,n,rear,body,.21*sampled);
        vec3 lantern=studioLight(direction,probe);
        // Vary the reflected softbox and black flags over each curved
        // shoulder. The blue line sits inside the critical angle.
        float aa=clamp(fwidth(n.z),.004,.371);
        float flag=exp(-abs(.482-n.z+.057*wave)/(.049+aa*.29));
        float dark=exp(-abs(n.z-.742+.124*stria.y)/(.043+aa*.19));
        float window=exp(-abs(n.z-.257+.042*wave)/(.043+aa*.237));
        float pool=exp(-abs(n.z-.831-.156*wave)*33.);
        float hot=pow(max(.0,dot(direction,normalize(vec3(-.42,.752,.562)))),51.);
        float shallow=pow(max(0.,direction.y*.873+.421*direction.x),6.);
        float luminance=dot(body,vec3(.262,.66,.078));
        float clear=smoothstep(.683,.984,n.z-.061*stria.x);
        
        float sweep=.5+.5*sin(15.871*s+j*1.623-age*.653);
        vec3 col=mix(vec3(luminance),body,.318+.131*sweep);
        col=mix(col*vec3(.933,.981,1.012),source,clear*(.311+.376*sweep));
        col*=.461+.548*smoothstep(.107,.821,luminance);
        col=mix(col,source*vec3(.861,.942,.986),.097*day*n.z);
        col*=1.-(.34+.46*day)*(.537*dark+.71*flag);
        col+=vec3(.017,.044,.061)*(.386+.78*edge);
        col+=vec3(.784,.916,.996)*window*.571;
        col+=vec3(.968,.987,1.)*(hot+.122*shallow+.561*pool);
        col+=vec3(.014,.376,.563)*pow(max(.0,.79*wave+.192),4.)*(flag+.62*dark);
        float current=pow(max(.0,-direction.x*.622+direction.y*.469+direction.z*.526),8.);
        col+=vec3(.014,.431,.624)*current*(.37+.68*sweep);
        float pin=pow(max(.0,cos(s*27.16+j+.73*age)),14.);
        float film=smoothstep(.211,.588,n.z)*smoothstep(.0,.487,1.-n.z);
        col+=vec3(.847,.932,1.)*pin*film*.43;
        col+=.091*lantern;
        col*=1.-.304*day*smoothstep(.627,.938,edge);
        float cut=1.-smoothstep(.013,.158+.781*aa,n.z);
        col=mix(col,source,cut*.792);
        vec3 high=max(col-.82,vec3(.0));
        col=col-high+.209*(1.-exp(-4.4*high));
        float contact=step(abs(j-picked.x),.05)*picked.y*smoothstep(.969,.999,s);
        col=mix(col,vec3(.001,.298,.999)+.19*window,contact);
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const mesh = new T.InstancedMesh(g, mat, rows)
  mesh.frustumCulled = false
  function view(tex: T.Texture | null) {
    uniforms.incoming.value = tex
    uniforms.sampled.value = tex ? 1 : 0
  }
  return {
    data,
    path,
    mesh,
    view,
    u: uniforms,
    dispose() {
      path.dispose()
      mesh.dispose()
      g.dispose()
      mat.dispose()
    },
  }
}

// The caustic tracks the low point of the same curves through the turn.
// Its bright, shallow patches tighten as the glass approaches the floor.
export function plinth() {
  const u = {
    cutGlass,
    studioMap,
    age: { value: 0 },
    picked: { value: new T.Vector2(-1, 0) },
    macro: { value: 0 },
    day: { value: 1 },
    flow: { value: 0 },
    foot: { value: new T.Vector4() },
    aspect: { value: 1 },
    room: { value: 0 },
    volume: { value: 1 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 plane;uniform float aspect;
     void main(){plane=position.xy*vec2(aspect,1.);gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader: `
     varying vec2 plane;
     uniform vec4 foot;
     uniform sampler2D studioMap;
     uniform float day,age,room,volume;
     void main(){
       vec2 d=plane-foot.xy;
       float size=max(.08,foot.z);
       vec2 q=vec2(d.x,d.y*5.971)/size;
       float pool=exp(-dot(q,q)*.831);
       float contact=exp(-3.68*dot(q*vec2(1.,2.53),q*vec2(1.,2.53)));
       vec2 v=vec2(.462+.382*q.x*(1.+.141*q.y),.383+.372*q.y+.052*sin(q.x*4.+age*.61));
       v+=vec2(.011*cos(age*.532+q.y*3.),.01*sin(3.*q.x+age*.657));
       vec3 c=texture2D(studioMap,vec2(clamp(v.x,.005,.995),.671+.323*clamp(v.y,.012,.984))).rgb;
       vec2 skew=v+vec2(.037*sin(4.*q.x+q.y*6.),.076*sin(q.x*4.116+.648*age));
       vec2 flicker=vec2(.5)+mat2(.68,-.409,.269,.814)*(skew-.5);
       vec3 filigree=texture2D(studioMap,vec2(clamp(flicker.x,.005,.995),.671+.323*clamp(flicker.y,.012,.984))).rgb;
       float light=dot(c*c,vec3(1.,.458,.16))+.812*dot(filigree*filigree,vec3(.876,.443,.21));
       light*=1.-smoothstep(.363,.528,max(abs(v.x-.5),abs(v.y-.5)));
       float halo=exp(-1.06*dot(plane*.743,plane*.743));
       vec3 dusk=mix(vec3(.008,.017,.024),vec3(.078,.146,.193),halo);
       vec3 studio=mix(vec3(.249,.306,.365),vec3(.717,.81,.882),halo);
       studio+=vec3(.22,.179,.16)*smoothstep(.582,1.,-plane.y)*halo;
       vec3 sky=mix(mix(dusk,studio,room),vec3(.961,.961,.949),day);
       float weight=foot.w*pool;
       sky=mix(sky,vec3(.239,.388,.461),(.612*pool+.366*contact)*foot.w);
       sky+=vec3(.154,.521,.621)*weight*light;
       sky=mix(sky,vec3(.991,1.,1.),weight*smoothstep(.213,.941,light));
       gl_FragColor=vec4(mix(vec3(.03137,.03922,.04706),sky,(volume-.13)/.87),1.);
     }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  mesh.frustumCulled = false
  return {
    mesh,
    u,
    dispose() {
      mesh.geometry.dispose()
      mat.dispose()
    },
  }
}
