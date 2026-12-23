import { relief } from '../render/relief'
import * as T from 'three'
import { key, ease, type Pose } from '../timeline'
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
  const uniforms = {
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
 varying vec2 v;uniform sampler2D earth,relief;uniform float approach;uniform vec4 params;uniform vec2 center;uniform float aperture,fade;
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
 vec2 star=xy*320.;
 vec3 col=vec3(.002,.012,.023)+smoothstep(.994,1.,hash(floor(star)))*.86*max(0.,1.-length(fract(star)-.5)*2.);
 float facing=smoothstep(-.4,.7,q.y+.5*q.x);
 vec2 sun=xy-vec2(params.w,center.y+sqrt(max(.0,params.y*params.y-pow(abs(params.w-center.x),2.))));
 if(d<=1.){
  vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
  float edge=n.z;
  // Latitude is tilted towards the camera so the inhabited coast rolls into view.
  n.xy=mat2(.94,.341,-.341,.94)*n.xy;
  n.yz=mat2(.97,.243,-.243,.97)*n.yz;
  vec2 uv=vec2(atan(n.x,n.z)/6.283+params.z,asin(n.y)/3.14159+.5);
  vec3 a=texture2D(earth,uv).rgb;
  float land=smoothstep(-.075,.026,a.g-a.b);
  vec2 p=uv*vec2(9.,5.);
  vec2 cyclone=(q-vec2(-.3,.805))*vec2(1.,2.4);
  float dist=length(cyclone);
  float angle=3.4*exp(-dist*11.);
  p+=.7*(mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*cyclone-cyclone);
  float field=clouds(p)+.19*exp(-dist*7.)-.31*exp(-dist*175.);
  float wisps=smoothstep(.485,.81,field);
  float shade=smoothstep(.47,.69,clouds(p+vec2(.002,.005)));
  float day=clamp(.13+.92*facing-1.49*sqrt(max(.0,h))+.22*q.x,.07,1.);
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
 vec2 lens=v-vec2(.488,.5);lens.y-=lens.x*(params.x<.95?.167:.395);lens/=vec2(.704,params.x<.95?.193:.279);
 float mask=1.-smoothstep(aperture-.105,aperture+.10,length(lens));
 gl_FragColor=vec4(col,mask*fade);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  return {
    mesh,
    dispose() {
      bitmap.close()
      map.dispose()
      field.dispose()
      material.dispose()
      mesh.geometry.dispose()
    },
    apply({ orbit: o, descent: d }: Pose, w: number, m: boolean) {
      const radius =
        key(o, 0.025, 0.063, 0.144, 0.32, 0.74, m ? 1.03 : 2.06) + key(d, 0, 0.7, 2, 3, 4, 5)
      const x = w * (key(o, 0.68, 0.655, 0.5, 0.55, 0.665, 0.83) + d * 0.65)
      const y =
        key(o, 0.56, 0.56, 0.5, 0.55, 0.61, m ? 0.56 : 0.615) - radius * ease(o, 0.58, 1) + d * 0.42
      uniforms.approach.value = ease(o, 0.6, 1) * (1 - ease(d, 0, 0.37))
      uniforms.params.value.set(
        w,
        radius,
        0.746 - o * 0.107 + d * 0.04,
        x + Math.min(w * 0.105, radius * 0.66) * (1 - 2 * ease(o, 0.45, 0.96)),
      )
      uniforms.center.value.set(x, y)
      uniforms.aperture.value = key(o, -0.22, 0.632, 1, 3, 6, 6)
      uniforms.fade.value = 1 - ease(d, 0.49, 0.69)
    },
  }
}
