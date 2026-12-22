import * as T from 'three'
import { key, ease, type Pose } from '../timeline'
export async function orbit(signal: AbortSignal) {
  const res = await fetch('/assets/earth.jpg', { signal })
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
 varying vec2 v;uniform sampler2D earth;uniform vec4 params;uniform vec2 center;uniform float aperture,fade;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float clouds(vec2 q){
 float a=.55,s=0.;for(int j=0;j<6;j++){s+=a*noise(q);q=mat2(1.65,1.23,-1.23,1.65)*q+2.;a*=.51;}return s;}
 void main(){
 vec2 xy=v*vec2(params.x,1.);
 vec2 q=(xy-center)/params.y;
 float d=length(q),h=(1.-d)*params.y;
 vec2 star=xy*420.;
 vec3 col=vec3(.004,.023,.038)+smoothstep(.995,1.,hash(floor(star)))*.64*max(0.,1.-length(fract(star)-.5)*2.);
 if(d<=1.){
 vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
 n.yz=mat2(.48,.877,-.877,.48)*n.yz;
 vec2 uv=vec2(atan(n.z,n.x)/6.283+params.z,asin(n.y)/3.14159+.5);
 vec3 albedo=texture2D(earth,uv).rgb;
 float land=smoothstep(-.04,.09,albedo.g-albedo.b);
 vec2 p=uv*vec2(51.,26.);
 float field=clouds(p+clouds(p*.6)*1.8);
 float wisps=smoothstep(.51,.76,field);
 float day=clamp(.96-1.43*sqrt(max(.0,h))+.35*q.x,.075,1.);
 float lights=step(.915,hash(floor(uv*vec2(3100.,1550.))))*smoothstep(.47,.73,noise(uv*160.));
 col=mix(vec3(.018,.21,.37)*(.62+albedo.b),albedo*vec3(.88,1.06,1.1),land);
 col=mix(col,vec3(.83,.915,.99),wisps)*day+vec3(1.,.77,.42)*lights*land*(1.-day)*2.;
 col+=vec3(.025,.225,.4)*exp(-h*6.);
 }
 col+=vec3(.05,.47,1.)*exp(-abs(h)*57.)+vec3(.7,1.,1.)*exp(-abs(h)*330.);
 vec2 sun=xy-vec2(params.w,center.y+sqrt(max(.0,params.y*params.y-pow(abs(params.w-center.x),2.))));
 col+=vec3(1.,.73,.46)*(.018/(length(sun)+.003)+.69*exp(-length(sun)*17.)+.51*exp(-abs(sun.y)*440.-abs(sun.x)*6.));
 vec2 lens=(v-.5)*vec2(params.x,1.);lens.y-=lens.x*.32;
 float mask=1.-smoothstep(aperture-.015,aperture+.02,length(lens*vec2(.58,1.)));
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
      material.dispose()
      mesh.geometry.dispose()
    },
    apply({ orbit: o, descent: d }: Pose, w: number, m: boolean) {
      const radius =
        key(o, 0.025, 0.063, 0.144, 0.32, 0.72, m ? 1.03 : 2.28) + key(d, 0, 0.7, 2, 3, 4, 5)
      const x = w * (key(o, 0.68, 0.62, 0.5, 0.55, 0.665, 0.83) + d * 0.65)
      const y =
        key(o, 0.56, 0.515, 0.5, 0.55, 0.61, m ? 0.56 : 0.615) -
        radius * ease(o, 0.58, 1) +
        d * 0.42
      uniforms.params.value.set(w, radius, 0.3 + o * 0.09 + d * 0.25, w * (0.75 + d * 0.72))
      uniforms.center.value.set(x, y)
      uniforms.aperture.value = key(o, -0.1, 0.056, 0.43, 2, 2, 2)
      uniforms.fade.value = 1 - ease(d, 0.4, 0.6)
    },
  }
}
