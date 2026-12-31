import { drift } from '../score'
import { travel } from '../motion'
import { aperture } from '../render/aperture'
import { rail } from '../render/camera'
import { relief } from '../render/relief'
import * as T from 'three'
import { type Pose } from '../timeline'
export async function orbit(signal: AbortSignal) {
  const [res, field, weather] = await Promise.all([
    fetch('/assets/earth.jpg', { signal }),
    relief(signal),
    relief(signal, 'atmosphere'),
  ])
  if (!res.ok) {
    field.dispose()
    weather.dispose()
    throw Error('Earth map')
  }
  const bitmap = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY' })
  if (signal.aborted) {
    bitmap.close()
    field.dispose()
    weather.dispose()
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
    atmosphere: { value: weather },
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
 varying vec2 v;uniform float transit;uniform vec4 tilt,rim;uniform float bank;uniform sampler2D earth,relief,atmosphere;uniform float approach;uniform vec4 params;uniform vec2 center;uniform float fade;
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
  vec3 sunDir=normalize(vec3((params.w-center.x)/params.y,.70,-.25-.48*transit-.84*approach));
  float cosine=dot(n,sunDir);
  float day=smoothstep(-.37,.49,cosine+tilt.w*1.33);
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
  vec2 eye=mix(vec2(.196,.492),vec2(-.046,.858),approach);
  if(params.x<.95)eye=mix(eye,vec2(-.071,.881),approach);
  eye=mix(eye,(.5*vec2(params.x,1.)-center)/params.y,smoothstep(.0,.81,tilt.w));
  vec2 cyclone=(q-eye)*vec2(1.,mix(1.46+approach*.21,1.04,tilt.w))/(1.+tilt.w*.89);
  float dist=length(cyclone);
  float angle=.31*approach+2.4*tilt.w+.008*tilt.z;
  vec2 flow=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*cyclone;
  vec2 stormUV=clamp(flow*vec2(.5,1.)/(.689-.199*approach)+vec2(.25,.5),vec2(.003),vec2(.497,.997));
  float vort=texture2D(atmosphere,stormUV).r;
  float field=clouds(p+flow*.12);
  float width=.336-.085*approach;
  float envelope=1.-smoothstep(width*.26,width,dist);
  float layer=mix(field,.4+vort*.358+.155*(field-.5),envelope);
  vec2 pen=vec2(-.004,.012)*(1.42-.77*day);
  float occluder=mix(terrain(p+flow*.12+pen),.4+.358*texture2D(atmosphere,stormUV+pen*.36).r,envelope);
  float ridge=clamp(4.3*(layer-occluder),-.53,.47);
  float wisps=smoothstep(.475,.754,layer);
  float shadow=smoothstep(.51,.72,occluder);
  vec3 ocean=vec3(.008,.099,.179)+a.b*vec3(.017,.128,.236);
  vec3 ground=mix(ocean,vec3(.022,.102,.153)+a*vec3(.57,.64,.63),land);
  vec3 nocturne=vec3(.005,.045,.078)+vec3(.03,.13,.166)*a.b;
  col=mix(nocturne,ground,day)*(1.-.59*shadow);
  // Use continuous UV noise at distance. Resolve individual lights only
  // when the projected district covers several screen pixels.
  vec2 city=uv*vec2(11200.,5600.);
  float metro=terrain(uv*24.)*.68+.32*terrain(uv*96.);
  float roads=1.-smoothstep(.01,.065,abs(terrain(uv*62.)-.51));
  float district=smoothstep(.458,.685,metro);
  float resolved=1.-smoothstep(.92,3.6,length(fwidth(city)));
  float lights=mix(.085*terrain(uv*362.),smoothstep(.74,.988,hash(floor(city))),.32+.68*resolved);
  float lanes=roads*district*terrain(uv*612.);
  float population=(.066*district+1.2*lanes+lights*district*4.85);
  col+=vec3(1.,.729,.39)*land*(1.-.82*day)*population*(1.-.59*shadow)*1.52;
  vec3 vapor=mix(vec3(.056,.126,.184),vec3(.91,.969,1.),clamp(
     (.66+.17*day+.54*ridge+vort*.189)*(.522+.33*twilight+.18*day+tilt.w*.5),0.,1.));
  col=mix(col,vapor,wisps);
  col+=vec3(.101,.285,.48)*pow(1.-edge,2.61)*facing;
  col+=vec3(.016,.171,.353)*exp(-h*9.)*facing;
  col+=vec3(1.,.89,.7)*forward*(1.-land)*(.23+terrain(uv*100.));
 }
 float glow=.06+.94*facing;
 col+=glow*(vec3(.008,.23,.56)*exp(-abs(h)*67.)+vec3(.52,.88,1.)*exp(-abs(h)*280.));
 float glare=length(sun);
 float rays=pow(abs(cos(6.*atan(sun.y,sun.x)+.15)),25.);
 col+=vec3(1.,.82,.58)*(.0048/(glare+.003)+.79*exp(-glare*38.)+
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
   // Slip through the upper atmosphere at a tangent to the rotating limb.
   vec2 nearUV=vec2(.75,.43)+(v-vec2(.57,.53))*vec2(.45,.91)/(1.+.63*tilt.w);
   nearUV.y+=.286*tilt.w+.13*(.5-v.x);
   nearUV.x-=.021*tilt.w;
   nearUV=clamp(nearUV,vec2(.509,.013),vec2(.996,.981));
   float bank=texture2D(atmosphere,nearUV).r;
   float relief=texture2D(atmosphere,nearUV+vec2(.002,.012)).r;
   float angle=.56*(1.-v.x)+v.y;
   float amount=smoothstep(.08,.63,tilt.w)*smoothstep(.24,.79,bank);
   vec3 mist=mix(vec3(.18,.353,.475),vec3(.93,.977,1.),clamp(bank*1.12+.23+.91*(bank-relief),0.,1.));
   col=mix(col,mist,amount*(1.-smoothstep(.56,.957,angle-.36*tilt.w)));
 }
 // The leading edge of the world moves down the inside of the eye.
 // Keep the outside of the sculpture in the original studio until the
 // camera crosses its wall. The wide band hides the last of the seam.
 vec2 lens=v-rim.xy;
 lens.y-=lens.x*bank;
 lens/=rim.zw;
 float radius=length(lens);
 float exposure=v.x+.36*(v.y-.42)+transit*3.72;
 float iris=smoothstep(1.061,1.286,exposure);
 float footprint=1.-smoothstep(.87,1.035,radius);
 float pass=smoothstep(.441,.481,transit);
 float clear=1.-smoothstep(.97+pass*3.56,1.05+pass*3.56,radius);
 float mask=mix(footprint,clear,smoothstep(.29,.395,transit))*iris;
 gl_FragColor=vec4(col,mask*fade);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  return {
    mesh,
    disc,
    mist: weather,
    dispose() {
      bitmap.close()
      map.dispose()
      field.dispose()
      weather.dispose()
      material.dispose()
      mesh.geometry.dispose()
    },
    apply({ desktop, s, p, orbit: o, descent: d }: Pose, w: number, m: boolean, time: number) {
      const coast = !desktop ? 0 : drift(s, p, 2)
      const arc = flyby(travel(o, 0.12, 1, -0.13))
      const dive = travel(d, 0, 0.69, -0.1)
      const rim = aperture(o, m)
      const retreat = travel(o, 0.156, 0.411, 0.09)
      const approach = travel(o, 0.397, 0.769, 0.23)
      const settle = travel(o, 0.624, 1, 0.21)
      const bank = Math.sin(Math.PI * dive)
      // At first only a grazing slice of the limb is in the eye of the
      // glass. The pullback reveals the whole globe. Once the camera has
      // crossed the near wall, steer by the tangent point on the horizon.
      const distant = m ? 0.129 : 0.244
      const radius =
        distant +
        (m ? 0.326 : 0.708) * (1 - retreat) +
        (m ? 0.396 : 0.867) * approach +
        (m ? 0.385 : 0.954) * settle +
        dive * (m ? 1.32 : 1.7) +
        coast * 0.142
      const x =
        w *
        (0.555 +
          (m ? 0.213 : 0.341) * (1 - retreat) +
          0.166 * approach +
          (m ? 0.06 : 0.173) * settle +
          0.048 * coast +
          0.2 * dive -
          0.042 * bank)
      const top =
        0.554 +
        (distant - 0.055) * retreat +
        (m ? 0.12 : 0.09) * approach -
        (m ? 0.163 : 0.154) * settle
      const y = top - radius + 0.042 * coast + 0.44 * dive + bank * 0.053
      const sun =
        x +
        Math.min(w * (m ? 0.11 : 0.145), radius * 0.74) * (0.91 - 1.45 * settle) -
        0.076 * w * dive
      uniforms.approach.value = travel(o, 0.512, 0.974) * (1 - travel(d, 0.076, 0.499))
      uniforms.tilt.value.set(
        0.316 + arc.x - 0.061 * coast - 0.59 * dive,
        arc.y + 0.068 * coast + 0.306 * dive,
        time,
        dive,
      )
      uniforms.params.value.set(
        w,
        radius,
        0.782 - arc.x / 6.283 + 0.043 * dive + 0.022 * coast + time * 0.00163,
        sun,
      )
      disc.set(x, y, radius * travel(o, 0.45, 0.568))
      uniforms.transit.value = o
      uniforms.center.value.set(x, y)
      uniforms.rim.value.set(rim.cx, rim.cy, rim.span, rim.radius)
      uniforms.bank.value = rim.slope
      uniforms.fade.value = travel(o, 0.101, 0.183)
    },
  }
}
