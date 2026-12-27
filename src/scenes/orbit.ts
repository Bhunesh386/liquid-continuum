import { travel } from '../motion'
import { aperture } from '../render/aperture'
import { rail } from '../render/camera'
import { relief } from '../render/relief'
import * as T from 'three'
import { type Pose } from '../timeline'
export async function orbit(signal: AbortSignal) {
  const [res, field] = await Promise.all([fetch('/assets/earth.jpg', { signal }), relief(signal)])
  if (!res.ok) throw Error('Earth map')
  const bitmap = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY' })
  if (signal.aborted) {
    bitmap.close()
    throw signal.reason
  }
  const map = new T.Texture(bitmap)
  map.wrapS = T.RepeatWrapping
  map.needsUpdate = true
  // Azimuth, pitch and log apparent size along the banking approach.
  const flyby = rail(
    [-0.51, 0.075, -2.5],
    [-0.32, 0.19, -1.71],
    [-0.13, 0.32, -0.81],
    [0.056, 0.29, -0.29],
    [0, 0.245, 0],
  )
  const disc = new T.Vector3()
  const uniforms = {
    transit: { value: 0 },
    tilt: { value: new T.Vector4() },
    rim: { value: new T.Vector4() },
    bank: { value: 0 },
    earth: { value: map },
    relief: { value: field },
    approach: { value: 0 },
    params: { value: new T.Vector4() },
    center: { value: new T.Vector2() },
    aperture: { value: 1 },
    fade: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 v;uniform float transit;uniform vec4 tilt,rim;uniform float bank;uniform sampler2D earth,relief;uniform float approach;uniform vec4 params;uniform vec2 center;uniform float aperture,fade;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float terrain(vec2 p){return texture2D(relief,p).r;}
 float clouds(vec2 p){
  vec2 flow=vec2(terrain(p*.28),terrain(p*.32+1.17));
  p+=flow*.10;
  return .61*terrain(p)+.26*terrain(p*4.)+.13*terrain(p*16.);
 }
 void main(){
 vec2 xy=v*vec2(params.x,1.);
 vec2 q=(xy-center)/params.y;
 float d=length(q),h=(1.-d)*params.y;
 vec2 star=(xy+vec2(tilt.x*.19,tilt.y*.124))*320.;
 vec3 col=vec3(.002,.012,.023)+smoothstep(.994,1.,hash(floor(star)))*.86*max(0.,1.-length(fract(star)-.5)*2.);
 // A slower, denser background field separates the far sky from nearby specks.
 vec2 farStar=(xy+tilt.xy*.041)*597.;
 col+=vec3(.58,.81,1.)*smoothstep(.991,1.,hash(floor(farStar)+.3))*.32*(1.-smoothstep(.07,.56,length(fract(farStar)-.5)));
 float facing=smoothstep(-.4,.7,q.y+.5*q.x);
 vec2 sun=xy-vec2(params.w,center.y+sqrt(max(.0,params.y*params.y-pow(abs(params.w-center.x),2.))));
 if(d<=1.){
  vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
  float edge=n.z;
  // Latitude is tilted towards the camera so the inhabited coast rolls into view.
  vec2 c=cos(tilt.xy),s=sin(tilt.xy);
  n.xy=mat2(c.x,s.x,-s.x,c.x)*n.xy;
  n.yz=mat2(c.y,s.y,-s.y,c.y)*n.yz;
  vec2 uv=vec2(atan(n.x,n.z)/6.283+params.z,asin(clamp(n.y,-1.,1.))/3.14159+.5);
  vec3 a=texture2D(earth,uv).rgb;
  float land=smoothstep(-.075,.026,a.g-a.b);
  vec2 p=uv*vec2(9.,5.)+vec2(tilt.z*.0016,0.);
  vec2 eye=mix(vec2(-.3,.805),(.5*vec2(params.x,1.)-center)/params.y,smoothstep(.0,.79,tilt.w));
  vec2 cyclone=(q-eye)*vec2(1.,mix(2.4,1.04,tilt.w))/(1.+tilt.w*1.7);
  float dist=length(cyclone);
  float angle=(5.7+tilt.w*2.9+.1*sin(tilt.z*.28))*exp(-dist*7.4);
  p+=.7*(mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*cyclone-cyclone);
  float arms=cos(atan(cyclone.y,cyclone.x)*4.+angle*2.1);
  float field=clouds(p)+(.26+.105*arms)*exp(-dist*6.)-.49*exp(-dist*112.);
  float wisps=smoothstep(.485,.81,field);
  float shade=smoothstep(.47,.69,clouds(p+vec2(.002,.005)));
  float day=clamp(tilt.w*.86+.13+.92*facing-1.06*sqrt(max(.0,h))+.22*q.x,.07,1.);
  float reliefLight=clamp((field-terrain(p+vec2(.001,.003)))*2.3,-.32,.17);
  col=mix(vec3(.004,.128,.216)+a.b*.06,a*vec3(.81,.97,1.05),land);
  col*=day*(1.-.63*shade);
  // Cluster pin lights in valleys and at the water's edge.
  vec2 city=uv*vec2(16000.,8000.);
  float metro=terrain(uv*25.)*.74+.26*terrain(uv*106.);
  float roads=1.-smoothstep(0.,.052,abs(terrain(uv*59.)-.51));
  float district=smoothstep(.54,.77,metro);
  float lights=(smoothstep(.57,.98,hash(floor(city)))+roads*.55)*district;
  col+=vec3(1.,.73,.41)*land*(1.-day)*(.125*district+lights*3.8);
  col=mix(col,vec3(.82,.935,1.)*(.23+day*.91+reliefLight),wisps);
  col+=vec3(.13,.25,.36)*pow(1.-edge,2.)*facing;
  col+=vec3(.034,.29,.58)*exp(-h*7.)*facing;
  col+=vec3(.83,.89,1.)*exp(-length(sun)*8.)*(1.-land)*(.2+terrain(uv*100.));
 }
 float glow=.17+.83*facing;
 col+=glow*(vec3(.01,.34,.78)*exp(-abs(h)*49.)+vec3(.54,.91,1.)*exp(-abs(h)*293.));
 col+=vec3(1.,.76,.5)*(.012/(length(sun)+.003)+.72*exp(-length(sun)*27.)+.49*exp(-abs(sun.y)*510.-abs(sun.x)*8.));
 for(int i=0;i<2;i++){
  vec2 path=q+vec2(.013,float(i)*.036);
  path.y+=path.x*.056;
  float dist=length(path)-1.04;
  float width=max(.0001,fwidth(dist));
  float dash=i==0?1.:step(.56,fract(path.x*480.));
  float sat=length(vec2(dist,path.x+.46-float(i)*.22-approach*.14))*params.y;
  col+=vec3(.65,.844,1.)*(dash*.42*(1.-smoothstep(0.,width,abs(dist)))+1.4*exp(-sat*340.))*approach;
 }
 // A second turn sweeps behind the planet and catches the grazing sun.
 float phase=transit*3.5;
 vec2 orbit=xy-center;
 orbit.y+=orbit.x*(.54-.39*sin(phase+1.));
 float rr=max(.15,params.y*(2.45-.82*transit));
 vec2 track=orbit/vec2(rr,.37*rr);
 float edge=length(track)-1.;
 float outline=1.-smoothstep(.002,.013,abs(abs(edge)-.015));
 float nearSide=1.-smoothstep(-.1,.1,track.y);
 float strand=smoothstep(.21,.43,transit)*(1.-smoothstep(.62,.88,transit));
 float reflection=pow(.5+.5*cos(track.x*6.+phase),6.);
 col+=strand*max(nearSide,smoothstep(.994,1.002,d))*
    (vec3(.34,.69,.93)*outline+vec3(.93,.98,1.)*reflection*exp(-abs(edge)*26.))*.86;
 if(tilt.w>.05){
   // Nearer banks expand and overtake the storm eye before the whiteout.
   for(int i=0;i<2;i++){
    float layer=float(i),t=tilt.w;
    vec2 nearP=(xy-.5*vec2(params.x,1.))/(.09+t*(.27+.24*layer));
    nearP+=vec2(t*.7-layer,t*.35+layer*.42);
    float density=clouds(nearP*.45);
    vec3 vapor=mix(vec3(.26,.51,.68),vec3(.987,1.,1.),smoothstep(.28,.7,density));
    col=mix(col,vapor,smoothstep(.57-.27*t,.82-.29*t,density)*smoothstep(.05+.16*layer,.87,t));
   }
  }
 vec2 lens=v-rim.xy;lens.y-=lens.x*bank;lens/=rim.zw;
 float mask=1.-smoothstep(aperture-.047,aperture+.04,length(lens));
 gl_FragColor=vec4(col,mask*fade);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  return {
    mesh,
    disc,
    dispose() {
      bitmap.close()
      map.dispose()
      field.dispose()
      material.dispose()
      mesh.geometry.dispose()
    },
    apply({ orbit: o, descent: d }: Pose, w: number, m: boolean, time: number) {
      const arc = flyby(travel(o, 0.19, 0.999, -0.13)),
        dive = travel(d, 0, 0.69, -0.1)
      const horizon = travel(o, 0.575, 1, 0.08),
        reveal = travel(o, 0.15, 0.385)
      const radius =
        Math.exp(arc.z) * (m ? 0.91 : 2.06) * (0.39 + 0.61 * reveal) + dive * (m ? 2.8 : 5.7)
      const rim = aperture(o, m)
      const bank = Math.sin(Math.PI * dive)
      const x =
        w *
        (0.5 +
          0.174 * (1 - reveal) +
          rim.x * (1 - horizon) +
          0.33 * horizon +
          0.35 * dive -
          0.123 * bank)
      const y =
        0.5 +
        0.061 * (1 - reveal) +
        horizon * (m ? 0.06 : 0.115) -
        radius * horizon +
        dive * 0.74 +
        bank * 0.18
      uniforms.approach.value = travel(o, 0.46, 0.97) * (1 - travel(d, 0.05, 0.43))
      uniforms.tilt.value.set(0.348 + arc.x - 0.59 * dive, arc.y + 0.306 * dive, time, dive)
      uniforms.params.value.set(
        w,
        radius,
        0.639 - arc.x / 6.283 + 0.043 * dive + time * 0.00163,
        x + Math.min(w * 0.105, radius * 0.66) * (1 - 2 * travel(o, 0.42, 0.97)) - 0.45 * w * dive,
      )
      disc.set(x, y, radius)
      uniforms.transit.value = o
      uniforms.center.value.set(x, y)
      uniforms.rim.value.set(
        0.5 + rim.x,
        0.5 + rim.y * 0.5,
        0.464 * rim.scale,
        rim.radius * rim.scale * rim.height * 0.5,
      )
      uniforms.bank.value = rim.slope * rim.height * 0.5
      uniforms.aperture.value = travel(o, 0.128, 0.278) * 0.99 + travel(o, 0.39, 0.653) * 6
      uniforms.fade.value = travel(o, 0.154, 0.274)
    },
  }
}
