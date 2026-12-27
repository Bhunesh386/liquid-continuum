import * as T from 'three'

// Eye rays intersect a cloud deck, with a second, finer layer close to the horizon.
export function sky(mesh: T.Scene, relief: T.Texture, warm = false) {
  const dome = new T.Mesh(
    new T.SphereGeometry(162, 24, 12),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { relief: { value: relief } },
      defines: warm ? { SUNSET: 1 } : {},
      vertexShader: `varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D relief;
   float field(vec2 p){return texture2D(relief,p).r;}
   void main(){
     vec3 d=normalize(ray);
     float h=abs(d.y);
     vec2 p=d.xz/(.16+h);
     float n=field(p*.086)*.72+field(p*.25)*.28;
     float density=smoothstep(.31,.75,n);
     #ifdef SUNSET
     float s=length(d-normalize(vec3(-.42,.23,-1.)));
     vec3 air=mix(vec3(1.,.861,.603),vec3(.13,.576,.778),smoothstep(-.08,.28,d.y));
     vec3 cloud=mix(vec3(.46,.635,.692),vec3(1.,.958,.803),smoothstep(.33,.64,n));
     vec3 c=mix(air,cloud,max(density,smoothstep(0.,.23,-d.y)));
     c+=vec3(1.,.67,.29)*(.31*exp(-s*2.8)+1.1*exp(-s*18.)+1.-smoothstep(.021,.024,s));
     #else
     vec3 c=mix(vec3(.84,.946,1.),vec3(.055,.238,.37),smoothstep(0.,.54,h));
     c=mix(c,vec3(.96,.99,1.),density*.74);
     // Serrated, snow-lit distant massif, seen through several kilometres of haze.
     float az=atan(d.x,d.z);
     for(int i=0;i<3;i++){
       float k=float(i);
       float ridge=.067+field(vec2(az*.34,k*.2))*.24+field(vec2(az*1.94,k*.31))*.045-k*.057;
       float y=ridge-h;
       float g=field(vec2(az*.68+h*.36,h*.42+k*.15));
       vec3 rock=mix(vec3(.156,.37,.51),vec3(.936,.99,1.),smoothstep(.39,.76,g+.08-y*1.25));
       if(y>0.)c=mix(rock,vec3(.878,.953,1.),.6-k*.18+.27*(1.-smoothstep(.0,.12,h)));
     }
     c+=vec3(.79,.937,1.)*.105*exp(-h*9.);
     #endif
     gl_FragColor=vec4(c,1.);
   }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 10
  mesh.add(dome)
}

export function ice(relief: T.Texture, distance: { value: number }, ground: boolean) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { relief: { value: relief }, distanceTravelled: distance },
    defines: ground ? { FLOOR: 1 } : {},
    vertexShader: `varying vec3 P,N;
   void main(){P=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D relief;uniform float distanceTravelled;varying vec3 P,N;
   float field(vec2 p){return texture2D(relief,p).r;}
   void main(){
    float depth=length(P-cameraPosition);
    vec3 n=normalize(N);
    vec3 air=vec3(.796,.917,.982);
    #ifdef FLOOR
    vec2 uv=P.xz;
    float slope=field(uv*.054);
    float grain=field(uv*.6);
    float ridge=field(uv*vec2(.12,.036)+grain*.012);
    vec3 col=mix(vec3(.346,.578,.725),vec3(.987,1.,1.),clamp(.13+slope*.66+ridge*.43+grain*.14+n.z*.38,.0,1.));
    float track=abs(P.x-1.7*(1.-cos(P.z/17.)))-1.22;
    float rut=1.-smoothstep(.255,.37,abs(track)+grain*.065);
    float edge=1.-smoothstep(.0,.086,abs(abs(track)-.349)+.044*grain);
    float tread=smoothstep(.01,.086,abs(fract(P.z*4.04+abs(track)*1.41)-.5));
    float trail=smoothstep(-.7,.85,P.z+distanceTravelled);
    float scuff=field(uv*vec2(2.7,.8));
    vec2 grad=vec2(field(uv*.6+vec2(.009,0)),field(uv*.6+vec2(0,.009)))-grain;
    col*=1.+clamp(dot(grad,vec2(.52,-.76)),-.17,.14)*(1.-smoothstep(5.,26.,depth));
    col*=1.-trail*(.058+.21*tread+.099*scuff)*rut;
    col+=trail*edge*vec3(.174,.19,.23);
    col+=smoothstep(.86,.99,grain)*.46;
    #else
    vec2 uv=vec2(P.z+P.x*.41+P.y*.12,P.y);
    float ice=field(uv*vec2(.129,.018));
    float chips=field(uv*.58);
    float seam=field(uv*vec2(.26,.029)+chips*.013);
    float ledge=field(uv*vec2(.042,.31)+ice*.029);
    float f=clamp(.28*abs(n.z)+.73*ice+.21*ledge+.21*chips-.32,0.,1.);
    vec3 col=mix(vec3(.008,.08,.126),vec3(.163,.649,.804),f);
    float split=1.-smoothstep(.0,.029,abs(seam-.4));
    col+=vec3(.16,.63,.82)*(.28*split+smoothstep(.58,.83,seam)*.47);
    float dust=smoothstep(.68,.93,.29*ledge+.35*chips+.26*ice+abs(n.y)*.52);
    col=mix(col,vec3(.87,.97,1.),dust);
    col+=vec3(.065,.44,.6)*exp(-abs(P.z+29.)*.41)*ice;
    col=mix(col,air,(1.-smoothstep(0.,3.+chips*3.,P.y))*.68);
    #endif
    gl_FragColor=vec4(mix(col,air,1.-exp(-.00078*depth*depth)),1.);
   }`,
  })
}
