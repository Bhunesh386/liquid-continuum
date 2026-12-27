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
    [-0.51, 0.075, -2.32],
    [-0.32, 0.19, -1.86],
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

    fade: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 v;uniform float transit;uniform vec4 tilt,rim;uniform float bank;uniform sampler2D earth,relief;uniform float approach;uniform vec4 params;uniform vec2 center;uniform float fade;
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
 vec3 col=vec3(.002,.014,.023)+smoothstep(.996,1.,hash(floor(star)))*.45*max(0.,1.-length(fract(star)-.5)*2.);
 // A slower, denser background field separates the far sky from nearby specks.
 vec2 farStar=(xy+tilt.xy*.041)*597.;
 col+=vec3(.58,.81,1.)*smoothstep(.991,1.,hash(floor(farStar)+.3))*.16*(1.-smoothstep(.07,.56,length(fract(farStar)-.5)));
 float facing=smoothstep(-.4,.7,q.y+.5*q.x);
 vec2 sun=xy-vec2(params.w,center.y+sqrt(max(.0,params.y*params.y-pow(abs(params.w-center.x),2.))));
 if(d<=1.){
  vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
  float edge=n.z;
  // A grazing source drops below the limb as the camera banks toward the
  // storm. Keep the terminator in camera space as longitudes rotate past.
  vec3 sunDir=normalize(vec3((params.w-center.x)/params.y,.61,-.72-approach*.67));
  float cosine=dot(n,sunDir);
  float day=smoothstep(-.19,.33,cosine+tilt.w*1.33);
  float twilight=smoothstep(-.48,.18,cosine);
  float forward=exp(-length(sun)*8.);

  // Latitude is tilted towards the camera so the inhabited coast rolls into view.
  vec2 c=cos(tilt.xy),s=sin(tilt.xy);
  n.xy=mat2(c.x,s.x,-s.x,c.x)*n.xy;
  n.yz=mat2(c.y,s.y,-s.y,c.y)*n.yz;
  vec2 uv=vec2(atan(n.x,n.z)/6.283+params.z,asin(clamp(n.y,-1.,1.))/3.14159+.5);
  vec3 a=texture2D(earth,uv).rgb;
  float land=smoothstep(-.075,.026,a.g-a.b);
  vec2 p=uv*vec2(12.,6.)+vec2(tilt.z*.0016,0.);
  vec2 eye=mix(vec2(-.388,.868),(.5*vec2(params.x,1.)-center)/params.y,smoothstep(.0,.79,tilt.w));
  vec2 cyclone=(q-eye)*vec2(1.,mix(2.4,1.04,tilt.w))/(1.+tilt.w*1.7);
  float dist=length(cyclone);
  float angle=(4.6+tilt.w*2.9+.1*sin(tilt.z*.28))*exp(-dist*7.4);
  p+=.7*(mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*cyclone-cyclone);
  float arms=cos(atan(cyclone.y,cyclone.x)*4.+angle*2.1);
  float field=clouds(p)+(.238+.077*arms)*exp(-dist*7.8)-.52*exp(-dist*106.);
  // Tangential shadow displacement is strongest near the terminator.
  float occluder=terrain(p+vec2(-.004,.012)*(1.35-.78*day));
  float ridge=clamp(3.4*(field-occluder),-.48,.46);
  float wisps=smoothstep(.521,.79,field);
  float shadow=smoothstep(.51,.72,occluder);
  vec3 ocean=vec3(.009,.081,.128)+a.b*vec3(.01,.061,.115);
  vec3 ground=mix(ocean,a*vec3(.79,.87,.83),land);
  vec3 nocturne=vec3(.003,.037,.063)+vec3(.03,.10,.14)*a.b;
  col=mix(nocturne,ground,day)*(1.-.59*shadow);
  // Use continuous UV noise at distance. Resolve individual lights only
  // when the projected district covers several screen pixels.
  vec2 city=uv*vec2(11200.,5600.);
  float metro=terrain(uv*24.)*.68+.32*terrain(uv*96.);
  float roads=1.-smoothstep(.01,.065,abs(terrain(uv*62.)-.51));
  float district=smoothstep(.52,.74,metro);
  float resolved=1.-smoothstep(.92,3.6,length(fwidth(city)));
  float lights=mix(.085*terrain(uv*362.),smoothstep(.74,.988,hash(floor(city))),.32+.68*resolved);
  float lanes=roads*district*terrain(uv*612.);
  float population=(.086*district+.82*lanes+lights*district*4.2);
  col+=vec3(1.,.765,.48)*land*(1.-day)*population*(1.-.64*shadow);
  vec3 vapor=mix(vec3(.056,.126,.184),vec3(.91,.969,1.),clamp(
     (.57+.27*day+.78*ridge)*(.36+.44*twilight+.21*day+tilt.w*.5),0.,1.));
  col=mix(col,vapor,wisps);
  col+=vec3(.16,.31,.48)*pow(1.-edge,3.)*facing;
  col+=vec3(.014,.146,.31)*exp(-h*14.)*facing;
  col+=vec3(1.,.89,.7)*forward*(1.-land)*(.23+terrain(uv*100.));
 }
 float glow=.06+.94*facing;
 col+=glow*(vec3(.008,.23,.56)*exp(-abs(h)*67.)+vec3(.52,.88,1.)*exp(-abs(h)*280.));
 float glare=length(sun);
 float rays=pow(abs(cos(6.*atan(sun.y,sun.x)+.15)),25.);
 col+=vec3(1.,.82,.58)*(.006/(glare+.003)+.85*exp(-glare*36.)+
   .27*rays*exp(-glare*19.)+.33*exp(-abs(sun.y)*480.-abs(sun.x)*14.));
 for(int i=0;i<2;i++){
  vec2 path=q+vec2(.013,float(i)*.036);
  path.y+=path.x*.056;
  float dist=length(path)-1.04;
  float width=max(.0001,fwidth(dist));
  float dash=i==0?1.:step(.56,fract(path.x*480.));
  float sat=length(vec2(dist,path.x+.46-float(i)*.22-approach*.14))*params.y;
  col+=vec3(.65,.844,1.)*(dash*.42*(1.-smoothstep(0.,width,abs(dist)))+1.4*exp(-sat*340.))*approach;
 }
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
 float limb=1.-smoothstep(.996,1.005,d);
 float spill=exp(-max(0.,d-1.)*2.7);
 float breadth=length(lens)*.19;
 float shadow=spill*(1.-smoothstep(.28,.43,transit));
 float mask=max(limb,.49*shadow);
 mask=mix(mask,1.,smoothstep(.155,.305,transit-breadth*.19));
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
      const arc = flyby(travel(o, 0.16, 0.999, -0.31)),
        dive = travel(d, 0, 0.69, -0.1)
      const horizon = travel(o, 0.52, 1, 0.13),
        reveal = travel(o, 0.077, 0.304)
      const radius =
        Math.exp(arc.z) * (m ? 0.91 : 2.06) * (0.39 + 0.61 * reveal) + dive * (m ? 2.8 : 5.7)
      const rim = aperture(o, m)
      const bank = Math.sin(Math.PI * dive)
      const x =
        w *
        (0.5 +
          0.058 * (1 - reveal) +
          rim.x * (1 - horizon) +
          0.33 * horizon +
          0.35 * dive -
          0.123 * bank)
      const y =
        0.5 +
        -0.031 * (1 - reveal) +
        horizon * (m ? 0.06 : 0.096) -
        radius * horizon +
        dive * 0.74 +
        bank * 0.18
      uniforms.approach.value = travel(o, 0.46, 0.97) * (1 - travel(d, 0.05, 0.43))
      uniforms.tilt.value.set(0.348 + arc.x - 0.59 * dive, arc.y + 0.306 * dive, time, dive)
      uniforms.params.value.set(
        w,
        radius,
        0.639 - arc.x / 6.283 + 0.043 * dive + time * 0.00163,
        x + Math.min(w * 0.076, radius * 0.66) * (1 - 2 * travel(o, 0.42, 0.97)) - 0.45 * w * dive,
      )
      disc.set(x, y, radius * travel(o, 0.11, 0.185))
      uniforms.transit.value = o
      uniforms.center.value.set(x, y)
      uniforms.rim.value.set(
        0.5 + rim.x,
        0.5 + rim.y * 0.5,
        rim.span * rim.scale,
        rim.radius * rim.scale * rim.height * 0.5,
      )
      uniforms.bank.value = rim.slope * rim.height * 0.5

      uniforms.fade.value = travel(o, 0.11, 0.185)
    },
  }
}
