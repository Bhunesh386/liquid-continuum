import * as T from 'three'
import { random } from '../timeline'
import { travel } from '../motion'

export function wake(mesh: T.Scene, rover: T.Group, texture: T.Texture) {
  const rng = random(516)
  const field = { value: texture },
    clock = { value: 0 },
    mileage = { value: 0 },
    strength = { value: 0 }
  function seeds(size: number) {
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(Array.from({ length: size * 3 }, rng), 3),
    )
    return geo
  }
  // Each flake has a world position in a translating window. Changing the
  // viewing angle or driving past it cannot attach it to the vehicle.
  const flurry = new T.Points(
    seeds(671),
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      vertexShader: `
     uniform float clock;
     varying float fade;
     void main(){
       vec3 wind=vec3(.63*clock+.47*sin(clock*.431+position.y*11.),
                    -(1.4+1.18*position.z)*clock,clock*1.63);
       vec3 box=vec3(24.,16.,25.);
       vec3 world=mod(position*box+wind-cameraPosition+.5*box,box)-.5*box;
       vec4 eye=viewMatrix*vec4(world+cameraPosition,1.);
       fade=(1.-smoothstep(.31,.49,max(abs(world.x)/24.,abs(world.y)/16.)))*
          smoothstep(.3,1.6,-eye.z)*(1.-smoothstep(8.,12.,-eye.z));
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp((23.+54.*position.z)/max(.39,-eye.z),1.,24.);
     }`,
      fragmentShader: `
     varying float fade;
     void main(){
       vec2 q=gl_PointCoord-.5;
       q.x+=q.y*.46;
       gl_FragColor=vec4(.942,.988,1.,.82*fade*(1.-smoothstep(.0,.5,length(q*vec2(1.65,1.)))));
     }`,
    }),
  )
  flurry.frustumCulled = false
  flurry.renderOrder = 4
  mesh.add(flurry)
  // Chunky snow and the broad fine plume use the same wheel origins.
  // Age is integrated in arc length, so a reversal replays the impulse.
  const spray = new T.Points(
    seeds(1940),
    new T.ShaderMaterial({
      uniforms: { mileage, strength },
      transparent: true,
      depthWrite: false,
      vertexShader: `
    uniform float mileage,strength;
    varying float fade;
    void main(){
      float side=sign(position.z-.5);
      float front=step(position.y,.207);
      float u=fract(position.x+mileage/(2.138+4.12*position.y));
      float pull=u*(1.72-.72*u);
      float inner=abs(2.*position.z-1.);
      float drift=(inner-.376)*1.63+.121*sin(17.*position.y+3.*u);
      float reach=1.-front*.73;
      vec3 p=vec3(side*(1.281+.688*(inner-.5)+pull*drift*reach),
       .114+u*(1.-u)*(1.23+5.03*position.y*position.y)*reach+.26*inner*(1.-u),
       1.613-3.136*front+pull*(.417+3.701*position.y)*reach);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      fade=strength*(1.-u*u)*smoothstep(.0,.19,u)*(.62+.34*inner)*smoothstep(.82,2.41,-eye.z);
      gl_PointSize=clamp((14.+39.*position.x*position.x)/max(.1,-eye.z),1.,28.);
      gl_Position=projectionMatrix*eye;
    }`,
      fragmentShader: `varying float fade;
     void main(){
       float r=length(gl_PointCoord-.5);
       gl_FragColor=vec4(.832,.94,1.,fade*(1.-smoothstep(.171,.5,r)));
     }`,
    }),
  )
  spray.frustumCulled = false
  spray.renderOrder = 3
  rover.add(spray)
  const plumes = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { mileage, strength, field },
      depthWrite: false,
      transparent: true,
      vertexShader: `
     uniform float mileage,strength;
     varying vec2 st,tex;
     varying float fade;
     void main(){
       float j=float(gl_InstanceID);
       float side=mod(j,2.)*2.-1.;
       float front=1.-step(10.,j);
       float k=fract(j*.7548776);
       float u=fract(j*.618034+mileage/(6.15+1.94*k));
       float curl=sin(18.*k+3.*u);
       float v=u*(1.432-.432*u);
       float grow=1.-.691*front;
       vec3 p=vec3((1.35+v*(.331+1.411*k)*grow)*side,
         .169+.083*curl+u*(1.-u)*(.647+2.721*k)*grow,
         1.643-3.136*front+v*(2.51+2.16*k)*grow);
       vec4 eye=modelViewMatrix*vec4(p,1.);
       vec2 span=vec2(.71, .426)+vec2(3.045,1.256)*sqrt(u)*grow;
       eye.xy+=position.xy*span;
       gl_Position=projectionMatrix*eye;
       st=uv;
       tex=uv*.74+vec2(k, .31*u-.21*j);
       fade=(.337-.094*front)*strength*smoothstep(.015,.17,u)*(1.-smoothstep(.23,1.,u))*smoothstep(1.06,2.76,-eye.z);
     }`,
      fragmentShader: `
     uniform sampler2D field;
     varying vec2 st,tex;
     varying float fade;
     void main(){
       float grain=texture2D(field,tex).r;
       float dust=texture2D(field,tex*2.78).r;
       float volume=clamp(1.34-length(st-.5)*2.68+(grain-.51)*1.29+.37*(dust-.49),0.,1.);
       vec3 lit=mix(vec3(.239,.404,.546),vec3(.972,.988,1.),smoothstep(.147,.93,st.y+grain*.415));
       gl_FragColor=vec4(lit,volume*fade*smoothstep(.13,.71,grain*.7+dust*.3));
     }`,
    }),
    48,
  )
  plumes.frustumCulled = false
  plumes.renderOrder = 2
  rover.add(plumes)
  return function update(t: number, d: number, time: number, mobile: boolean, level: number) {
    clock.value = time
    mileage.value = d
    strength.value = travel(t, 0, 0.179) * (1 - travel(t, 0.867, 1))
    spray.visible = plumes.visible = strength.value > 0.001
    flurry.geometry.setDrawRange(0, mobile ? (spray.visible ? 282 : 401) : level ? 671 : 366)
    spray.geometry.setDrawRange(0, mobile ? 706 : level ? 1940 : 940)
    plumes.count = mobile || !level ? 30 : 48
  }
}
