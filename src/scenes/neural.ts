import { contactField, flex } from '../render/contactField'
import * as T from 'three'
import signal from './signal.json'
import { portal as passageway, skylight, unfurl } from './portal'
import { travel } from '../motion'
import { crystal } from '../render/crystal'
import { landing, bearing, signalCamera } from './signal'
import type { Pose } from '../timeline'
import { environment, model, release } from './common'

const current = `
 ${flex}
 uniform float phase,propagation,thaw,turn;
 uniform vec3 root;
 float impulse(float t){
   float x=abs(t-propagation);
   float trailing=exp(-x*3.2);
   float head=exp(-x*x*53.);
   float d=sin((t*.87-phase)*1.43);
   return head+.29*trailing+.51*pow(max(.0,d),14.)*smoothstep(.54,.97,thaw);
 }
 // The whole arbor flexes in the same vector field, so neither a junction
 // nor the light travelling across it can drift off the parent strand.
 vec3 tide(vec3 p){
   vec3 q=p-root;
   float pull=dot(q,vec3(.47,.55,.328));
   float weight=min(1.,length(q)*.63);
   vec3 drift=vec3(.034*sin(phase+q.y*.96),.048*sin(phase*1.41+q.x*.851),
       .065*sin(phase*.86+pull))*(.41+.59*thaw);
   vec3 wake=vec3(-.044,.114,.568)*sin(3.4*thaw+pull);
   return p+weight*(drift+(1.-thaw)*wake+turn*vec3(-.08*q.y,.16*q.x,q.z*.91));
 }
`
export async function neural(signalAbort: AbortSignal) {
  const [body, branches, smallFold, fine] = await Promise.all(
    ['axon', 'synapse', 'coil', 'fibre'].map((name) => model(name, signalAbort)),
  )
  const scene = environment(0x03070a, 0x010a11, 0.03)
  const { mesh, camera } = scene
  const dark = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;
   void main(){
     vec2 d=(v-vec2(.69,.69))*vec2(1.53,1.);
     float sky=exp(-5.8*dot(d,d));
     gl_FragColor=vec4(vec3(.005,.009,.013)+sky*vec3(.006,.059,.098),1.);
   }`,
    }),
  )
  dark.renderOrder = -3
  dark.frustumCulled = false
  mesh.add(dark)
  const portal = passageway()
  const contact = contactField()
  const u = {
    ...contact.u,
    ...portal.u,
    root: { value: landing },
    phase: { value: 0 },
    turn: { value: 0 },
    thaw: { value: 1 },
    propagation: { value: 0 },
    gather: { value: 1 },
    height: { value: 720 },
    windowMap: { value: null as T.Texture | null },
    transmit: { value: 0 },
  }
  function pressed(main: boolean) {
    return new T.ShaderMaterial({
      defines: main ? { FOLD: 1 } : {},
      transparent: !main,
      uniforms: u,
      vertexShader: `
    varying vec3 V,N,P;
    varying vec2 channel;
    varying vec4 clip;
    #ifdef FOLD
      ${unfurl}
    #endif
    uniform float gather,height;
    ${current}
    void main(){
      channel=uv;
      vec3 p=tide(position);
      #ifdef FOLD
        // Return wall is already attached to the fork. The second wall
        // draws out and overtakes it before the camera leaves the branch.
        float arc=.5-.5*cos(6.2831853*(uv.x-.737));
        float open=smoothstep(.0,.841,gather*1.23-.328*arc);
        float sway=sin(6.2831853*uv.x+phase);
        p+=normal*(.013*sway+.031*(1.-open)*sin(12.566371*uv.x-phase));
        float spread=smoothstep(.0,.422,gather)*(.84+.16*open);
        vec3 spine=vec3(p.x,root.y+(root.x-p.x)*.397-arc*1.984,root.z-1.416*arc);
        p=mix(root,mix(spine,p,open),.002+.998*spread);
        p.z-=sin(open*3.1415926)*.39;
        p.y+=.069*open*sin(3.1415926*open);
      #endif
      vec4 eye=modelViewMatrix*vec4(p,1.);
      P=p;
      N=normalMatrix*normal;
      #ifdef FOLD
        if(passage>0.)wrap(eye,N,uv);
      #endif
      V=eye.xyz;
      #ifndef FOLD
        // A small lower bound on the projected stem diameter keeps the
        // narrowest stations connected under oblique projection.
        float radius=uv.y*.22;
        float px=2.*abs(eye.z)/(height*projectionMatrix[1][1]);
        eye.xy+=normalize(N).xy*max(.0,px*1.02-radius);
      #endif
      clip=deflect(projectionMatrix*eye);
      gl_Position=clip;
    }`,
      fragmentShader: `
    varying vec3 V,N,P;
    varying vec2 channel;
    varying vec4 clip;
    #ifdef FOLD
      ${skylight}
      uniform sampler2D orchard;
      uniform float progress;
    #endif
    uniform sampler2D windowMap;
    uniform float transmit;
    ${current}
    ${crystal}
    void main(){
      vec3 toward=normalize(-V);
      vec3 east=normalize(cross(vec3(0.,1.,0.),toward));
      vec3 up=cross(toward,east);
      vec3 s=normalize(N);
      vec3 n=normalize(vec3(dot(s,east),dot(s,up),abs(dot(s,toward))));
      float t=channel.x;
      float h=channel.y;
      float rim=1.-n.z;
      float light=impulse(12.*t);
      vec3 base=vec3(.002,.026,.046);
      float path=.26;
      vec3 back=normalize(vec3(n.xy*.402+P.zy*.148,-.98));
      #ifdef FOLD
        vec2 lip=vec2(cos(12.56637*h-37.699*t+.29*phase),sin(18.84956*h+25.13274*t-.417*phase));
        n=normalize(n+vec3(lip*(cutGlass?.021:.052),0.));
        float turn=6.283185*t;
        back=normalize(vec3(.521*n.xy+vec2(.329*cos(3.*turn-6.283185*h),.327*sin(4.*turn+12.56637*h)),-.91));
        float bend=abs(dot(n.xy,back.xy));
        path=.47+.5*smoothstep(.0,.69,n.z)+.16*cos(turn*2.-.49);
        vec2 at=clip.xy/clip.w*.5+.5;
        vec2 offset=(n.xy-.391*back.xy)*vec2(.109,.195)*path;
        vec3 view=texture2D(windowMap,clamp(at-offset,.003,.997)).rgb;
        base+=view*vec3(.715,.856,.979)*transmit;
        base+=vec3(.03,.18,.263)*(.46+.54*bend);
        light=impulse(2.8-2.8*cos(turn-4.64));
      #endif
      vec3 through=refract(vec3(0.,0.,-1.),n,1./1.456);
      vec3 col=crystal(n,through,back,base,P*.362,.942,path);
      float strength=dot(col,vec3(.279,.562,.159));
      float alpha=1.;
      col=mix(col,vec3(strength),.359)*.946;
      float edge=smoothstep(.38,.968,rim);
      float caustic=pow(max(0.,dot(n,normalize(vec3(-.32,.672,.68)))),11.);
      vec3 frozen=vec3(.863,.949,.998);

      #ifdef FOLD
        float surf=sin(6.283185*h*3.+12.56637*t+.28*phase);
        float ribbon=pow(max(0.,surf),9.);
        float focus=1.-smoothstep(.025,.124,abs(dot(through,back)-.895));
        float accent=ribbon*focus;
        col*=.863+.193*cos(t*12.56637-2.91)*rim;
        col+=vec3(.811,.927,1.)*.432*pow(max(0.,dot(n,normalize(vec3(.653,.426,.641)))),63.);
        col+=vec3(.013,.473,.659)*(accent*(.671+.36*light)+.23*caustic);
        col+=frozen*(.184+.232*rim)*edge+.227*caustic;
        float key=.5+.5*cos(6.2831853*t-.813);
        float wash=pow(max(0.,dot(n,normalize(vec3(-.35,.418,.68)))),5.);
        float silk=smoothstep(.532,.74,n.y+.168*n.x)*(1.-smoothstep(.76,.979,n.y-.118*n.x));
        col+=vec3(1.,.969,.927)*((.204*wash*wash*wash+.176*silk*silk)*(.26+.55*key));
        float gather=1.-smoothstep(.12,.48,abs(cos(6.283185*h*4.+4.*t-.32*phase)-.81));
        col+=light*vec3(.023,.208,.289)*(.537*rim+.283*surf+.213);
        col+=(cutGlass?.48:1.)*gather*(.21+focus*.61)*vec3(.014,.372,.516);
        col+=vec3(1.,.914,.819)*(.69*smoothstep(.75,.984,caustic))*(.462+.347*cos(12.56637*t));
        col=mix(col,vec3(.99,.981,.939),.177*smoothstep(.5,.9,col.r));
        col=surroundings(windowMap,at,n,back,col,transmit*.82);
        if(passage>.0){
          vec2 foldUV=clamp(at+(through.xy-.146*back.xy)*.44,.003,.997);
          vec3 horizon=texture2D(orchard,foldUV).rgb;
          float spill=smoothstep(.216,.432,progress);
          vec3 color=mix(view,horizon,spill)*transmit;
          float glaze=.51+.422*(.5+.5*cos(t*37.69+h*11.86+phase*.67));
          vec3 glass=col*vec3(.838,.811,.783)*glaze+color*vec3(.248,.271,.282);
          float jet=smoothstep(.581,.879,sin(h*18.84956+8.*sin(6.2831853*t)-phase*.48));
          float bay=1.-smoothstep(.089,.281,abs(t-.746));
          glass+=bay*(1.-.563*spill)*jet*vec3(.154,.69,.991)*(.44+focus);
          float curl=cos(43.9823*h+56.5487*t+.92*sin(6.2831853*t+phase*.39));
          float flow=pow(clamp(1.-abs(curl-.462),.0,1.),5.);
          glass+=vec3(.31,.769,.982)*flow*max(0.,.47+.63*back.y);
          glass+=vec3(.027,.497,.714)*accent*(.57+.43*cos(56.55*t+.72*phase));
          glass+=vec3(1.,.891,.683)*.218*max(.0,n.z-.398)*pow(1.-abs(curl),3.);
          glass+=vec3(.955,.982,.976)*pow(max(.0,reflect(through,back).y),31.);
          glass+=frozen*(.38*smoothstep(.72,.97,col.r)+.37*accent);
          col=mix(col,glass,passage)+glint(at,n,focus)*smoothstep(.144,.21,progress);
        }
      #else
        float seated=smoothstep(.082,.477,h);
        float pin=pow(max(.0,dot(n,normalize(vec3(-.48,.606,.712)))),31.);
        col+=frozen*(.075+.09*edge+.53*pin);
        col+=vec3(.043,.69,.953)*(.086+.821*light)*(.22+.69*seated+.4*rim);
        float luster=sin(P.y*14.+P.z*4.+P.x*4.+phase*.471);
        float beacon=smoothstep(.176,.487,h);
        float measure=length(fwidth(s));
        alpha=mix(1.,smoothstep(.0,.791,n.z),.738*smoothstep(.091,.696,measure));
        col+=frozen*pow(max(0.,n.x*.63+n.y*.338+n.z*.744),21.);
        col*=.386+.591*smoothstep(-.979,.221,P.z)+.15*light;
        col+=vec3(.383,.926,1.)*beacon*pow(max(0.,n.z),6.)*(.29+.43*light);
        col+=vec3(.07,.307,.42)*smoothstep(.097,.27,h)*.396*luster;
        col=mix(col,frozen,.075*(1.-thaw));
        col+=vec3(.36,.74,1.)*pow(abs(luster),11.)*.236*max(0.,s.y);
        col+=vec3(1.,.933,.798)*pow(max(0.,s.x*.437+s.z*.903),19.)*.324;
      #endif
      gl_FragColor=vec4(max(col,vec3(.003)),alpha);
    }`,
    })
  }
  const arbor = new T.Mesh(branches, pressed(false)),
    fold = new T.Mesh(body, pressed(true))
  arbor.frustumCulled = fold.frustumCulled = false
  mesh.add(arbor)
  // These are light footprints on named tips in the Blender model, not
  // substitutes for the actual tapered, rounded glass at those stations.
  const tips = new T.BufferGeometry()
  tips.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      signal.nodes.flatMap((p) => p.slice(0, 3)),
      3,
    ),
  )
  tips.setAttribute(
    'pulse',
    new T.Float32BufferAttribute(
      signal.nodes.flatMap((p) => p.slice(3)),
      2,
    ),
  )
  const light = new T.Points(
    tips,
    new T.ShaderMaterial({
      uniforms: u,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `
     attribute vec2 pulse;
     uniform float height;
     varying float weight,thickness;
     ${current}
     void main(){
       vec4 eye=modelViewMatrix*vec4(tide(position),1.);
       float power=impulse(pulse.y);
       weight=.832+.91*power;
       thickness=height*projectionMatrix[1][1]/max(.01,-eye.z)*pulse.x;
       eye.z+=pulse.x*1.29;
       gl_Position=deflect(projectionMatrix*eye);
       weight+=1.3*excite(gl_Position)+field.z*.72*exp(-107.*dot(gl_Position.xy/gl_Position.w*.5+.5-field.xy,gl_Position.xy/gl_Position.w*.5+.5-field.xy));
       gl_PointSize=clamp(thickness*4.65,3.,214.);
       thickness=thickness/gl_PointSize;
     }`,
      fragmentShader: `
     varying float weight,thickness;
     void main(){
       float radius=length(gl_PointCoord-.5);
       float flare=exp(-radius*10.7);
       vec2 q=(gl_PointCoord-.5)/max(.01,thickness);
       float caustic=1.-smoothstep(.02,.249,length(q+vec2(.156,.227)));
       float dome=1.-smoothstep(.341,.496,length(q));
       vec3 light=vec3(.083,.593,.907)*(flare+.576*dome)+vec3(.916,.987,1.)*exp(-radius*31.);
       gl_FragColor=vec4(light+.653*caustic,weight);
     }`,
    }),
  )
  light.frustumCulled = false
  light.renderOrder = 2
  mesh.add(light)
  function apply(pose: Pose, w: number, m: boolean, time: number, level: number) {
    const { opening, thaw, peel } = signalCamera(camera, pose, w, m)
    // Keep the high-density joint when it fills the lens. Use matching
    // sparse rails in the portrait pullback and under the outgoing portal.
    const compact = (m || !level) && thaw > 0.763
    fold.geometry = compact ? smallFold : body
    arbor.geometry = compact ? fine : branches
    const wave = travel(thaw, 0.241, 0.842, 0.073)
    u.propagation.value = wave * 7 + opening * 3
    u.gather.value = travel(thaw, 0.541, 0.817, 0.041)
    u.phase.value = time * 0.744 + opening * 2.46
    u.turn.value = peel
    u.height.value = innerHeight
    u.thaw.value = wave
    bearing(arbor, m)
    bearing(fold, m)
    bearing(light, m)
    fold.visible = u.gather.value > 0.05
    portal.apply(opening, w, m, level)
  }
  const point = new T.Vector3()
  return {
    interact: contact.interact,
    hit(x: number, y: number) {
      const v = light.geometry.getAttribute('position')
      for (let i = 0; i < v.count; i++) {
        point.fromBufferAttribute(v, i).applyMatrix4(light.matrixWorld).project(camera)
        if (Math.hypot((point.x * 0.5 + 0.5 - x) * camera.aspect, point.y * 0.5 + 0.5 - y) < 0.041)
          return true
      }
      return false
    },
    ...scene,
    apply,
    portal,
    pane: {
      mesh: fold,
      view(tex: T.Texture | null) {
        u.windowMap.value = tex
        u.transmit.value = tex ? 1 : 0
      },
    },
    dispose() {
      fold.geometry = body
      arbor.geometry = branches
      release(portal.surface)
      fine.dispose()
      smallFold.dispose()
      scene.dispose()
      release(fold)
    },
  }
}
