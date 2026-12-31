import * as T from 'three'
import { random, type Pose } from '../timeline'
import { travel } from '../motion'
import { relief } from '../render/relief'
import { model, batch, environment } from './common'
import { air, illumination, daybreak, landscape } from './daybreak'
import { flight } from './flight'
import { rill } from './rill'

function orchard(tree: T.BufferGeometry, u: ReturnType<typeof illumination>) {
  const group = new T.Group()
  const ground = new T.Group()
  group.add(ground)
  const trunk = new T.Mesh(tree, landscape(u))
  group.add(trunk)
  const r = random(74)
  // Framing garden in three scales. Anchor individual sprays to the root
  // and both leaders. Fast parallax carries the whole ledge out of view.
  const cards: number[][] = []
  for (let i = 0; i < 116; i++) {
    const x = -2.686 + 2.782 * r()
    const y = 1.428 + 0.447 * r() + 0.125 * x - 0.112 * Math.cos(4.525 * x)
    const s = 0.229 + 0.464 * r()
    cards.push([x, y, -3.713 + 0.829 * r(), s, s, i % 3 ? 2 : i % 2, r() - 0.5, 0.627 + r() * 0.56])
  }
  for (let i = 0; i < 356; i++) {
    const x = -3.1 + 6.2 * r(),
      z = -4.39 + 1.513 * r()
    const y = -1.114 + 0.671 * Math.cos(0.922 * (x + 2.931)) + 0.32 * r() - 0.16
    const a = 0.242 + 0.911 * r()
    cards.push([x, y, z, a, a * (0.692 + 0.53 * r()), i % 2, 1.54 * r() - 0.74, 0.323 + 0.81 * r()])
  }
  for (let i = 0; i < 55; i++) {
    const x = -2.61 + 5.527 * r()
    const y = -0.856 + 0.589 * Math.cos(0.922 * (x + 2.931)) + 0.163 * r()
    const a = 0.133 + 0.369 * r()
    cards.push([x, y, -3.31 + 0.361 * r(), a, a, 4, 0.62 * r() - 0.27, 0.68 + 0.42 * r()])
  }
  const limb = cards.splice(0, 116)
  for (let j = 0; j < 103; j++) {
    const i = r()
    const tx = -2.337 + 0.47 * i - 0.113 * Math.sin(i * Math.PI)
    const s = 0.09 + 0.239 * r()
    cards.push([
      tx - 0.187 + r() * 0.263,
      0.821 * i - 0.063,
      -3.069 + r() * 0.042,
      s,
      s,
      3,
      r() - 0.5,
      0.184 + 0.267 * r(),
    ])
  }
  function arrange(cards: number[][], root: T.Group) {
    const geo = new T.PlaneGeometry(),
      data = new Float32Array(cards.length * 2)
    const mat = landscape(u, true)
    mat.vertexShader =
      'attribute vec2 species;\n' +
      mat.vertexShader
        .replace(
          'v=uv;',
          `
    v=vec2((mod(species.x,3.)+.016+.968*uv.x)/3.,(floor(species.x/3.)+.985-.97*uv.y)/2.);`,
        )
        .replace('sqrt(color.rgb)', 'vec3(species.y)')
    geo.setAttribute('species', new T.InstancedBufferAttribute(data, 2))
    const leaves = new T.InstancedMesh(geo, mat, cards.length)
    const o = new T.Object3D()
    cards.forEach(([x, y, z, w, h, id, a, light], i) => {
      data[i * 2] = id
      data[i * 2 + 1] = light
      o.position.set(x, y, z)
      o.rotation.set(0.24 * (r() - 0.5), a * 0.573, a + (id === 2 ? Math.PI : 0.0))
      o.scale.set(w, h, 1)
      o.updateMatrix()
      leaves.setMatrixAt(i, o.matrix)
    })
    root.add(leaves)
  }
  const above = new T.Group()
  group.add(above)
  arrange(limb, above)
  arrange(cards, ground)
  function sway(narrow: boolean) {
    above.position.y = narrow ? 1.326 : 0
    trunk.scale.y = narrow ? 2.016 : 1
    ground.position.y = narrow ? -0.48 : 0
    trunk.position.y = narrow ? -0.159 : 0
  }
  return { group, sway }
}

function weirs(u: ReturnType<typeof illumination>) {
  const geometry = new T.PlaneGeometry(1, 1, 12, 24)
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    vertexShader: `
     uniform float age;
     varying vec2 v;
     varying vec3 P;
     void main(){
        v=uv;
        float f=1.-uv.y;
        float stagger=instanceMatrix[3].x+instanceMatrix[3].z*4.873;
        float a=age*3.27+stagger;
        vec3 p=vec3(position.x*(1.+f*f*.49),-f*f*7.21,.026+.939*f-.819*exp(-f*22.));
        p.x+=f*(.087*sin(9.*f-a)+.137*sin(18.*f-a+uv.x*6.));
        p.z+=.061*sin(uv.x*31.+a+7.*f)+.209*cos(position.x*5.231)-.105;
        P=(instanceMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
     }`,
    fragmentShader: `
     varying vec2 v;
     varying vec3 P;
     uniform float plunge;
     ${air}
     void main(){
       float f=1.-v.y;
       float a=age*.147+.317*P.z;
       float x=v.x+.028*sin(v.x*12.+f*13.-age*4.);
       float pull=heightAt(vec2(x*.941,-f*1.9+a*7.384));
       x+=(pull-.49)*(.098+.226*f);
       float sheet=heightAt(vec2(x*1.748+.0067*age,-f*.883+a*3.27));
       float thread=heightAt(vec2(x*6.282+.044*sheet,-f*.73+a*2.713));
       float spray=heightAt(vec2(x*1.37,-f*2.63+a*4.79));
       float lace=heightAt(vec2(x*9.188,-f*3.846+a*14.053));
       float bubbles=heightAt(vec2(P.x*5.72+P.z*8.18,P.y*2.89+age*7.89));
       float aeration=heightAt(vec2(v.x*21.+sheet*.154,-f*12.36+a*44.99));
       float charge=clamp(.397*sheet+.479*thread+.383*spray+.236*lace-.098+
         plunge*(.661*bubbles+.38*aeration-.616),0.,1.);
       float cover=1.-smoothstep(.253,.493,abs(x-.5)+.162-.199*charge);
       float strength=.24+.74*smoothstep(.29,.732,charge);
       vec3 c=mix(vec3(.144,.416,.591),vec3(.97,1.,1.),smoothstep(.304,.778,charge+.16*f));
       c+=vec3(.235,.286,.281)*smoothstep(.47,.836,lace);
       c+=vec3(.254,.15,.083)*pow(abs(1.-v.x),4.);
       gl_FragColor=vec4(haze(c,P),cover*strength*(1.-smoothstep(.692,.997,f))*(1.-plunge*.285));
     }`,
  })
  return { geometry, material }
}

export async function islands(signal: AbortSignal) {
  const [[heath, aerie, grove, holm, sails, oak, spur], stone, cloud, flora] = await Promise.all([
    Promise.all(
      ['heath', 'aerie', 'grove', 'holm', 'sails', 'oak', 'spur'].map((name) =>
        model(name, signal),
      ),
    ),
    relief(signal),
    relief(signal, 'nimbus'),
    relief(signal, 'bough'),
  ])
  const scene = environment(0x70b4df, 0xfff6df, 0.022),
    { mesh, camera } = scene
  const u = illumination(stone, cloud, flora)
  daybreak(mesh, camera, u)
  const rock = landscape(u)
  const mill = new T.Mesh(holm, rock),
    vanes = new T.Mesh(sails, rock)
  const plants = landscape(u, true)
  // The ground contact under the western approach is steeper than
  // the other terraces. Seat its canopies into the ledge, and break up
  // the repeated edge of the trailing vines along the stonework.
  const coords = grove.getAttribute('position'),
    leafUV = grove.getAttribute('uv')
  for (let j = 0; j < coords.count; j++) {
    const x = coords.getX(j),
      z = coords.getZ(j)
    const ivy = leafUV.getY(j) > 0.5 && leafUV.getX(j) < 0.334
    if (x < -6.8 && z > -9) coords.setY(j, coords.getY(j) - 0.417)
    if (ivy) coords.setX(j, x + 0.029 * Math.sin(17.12 * coords.getY(j) + x * 3.2))
  }
  const hillside = new T.Mesh(grove, plants)
  const garden = orchard(oak, u)
  mesh.add(new T.Mesh(heath, rock), new T.Mesh(aerie, rock), hillside, mill, vanes, garden.group)
  const scraps = [
    [-8.06, 8.084, -45.38, 3.461],
    [-3.225, 6.74, -43.735, 1.47],
    [-12.7, 4.317, -37.06, 1.61],
    [11.181, 8.32, -42.186, 1.358],
    [15.066, 8.682, -44.76, 1.758],
    [23.416, 7.934, -38.071, 0.813],
    [16.133, -2.31, -28.132, 1.394],
    [-21.589, 1.313, -32.076, 3.095],
  ]
  const outcrops = batch(
    mesh,
    spur,
    scraps.length,
    (o, i) => {
      const [x, y, z, r] = scraps[i]
      o.position.set(x, y, z)
      o.rotation.y = 1.713 * i
      o.scale.set(r, r * (0.823 + 0.231 * Math.sin(i * 0.813)), r * 0.91)
      return 0xffffff
    },
    rock,
  )
  // Wind-clipped grasses belong to the headland and recede with it.
  const hedge = new T.PlaneGeometry()
  const green = landscape(u, true)
  green.vertexShader = green.vertexShader.replace(
    'v=uv;',
    `
    v=vec2((.019+.962*uv.x)/3.,(.978-.956*uv.y)/2.);`,
  )
  const rng = random(1938)
  const hedges = batch(
    mesh,
    hedge,
    102,
    (o, i) => {
      const [x, y, z, r] = scraps[i % scraps.length]
      const a = i * 2.4
      o.position.set(x + 0.764 * r * Math.cos(a), y + 0.081 * r, z + r * 0.63 * Math.sin(a))
      o.scale.setScalar((0.149 + 0.246 * rng()) * r)
      return 0xffffff
    },
    green,
  )
  // A single bounding sphere across both valley walls intersects the
  // lens even when every island is above it. Bound each cluster with
  // its own wind margin, without altering instance order or detail.
  spur.computeBoundingSphere()
  const local = new T.Matrix4()
  const ledges = scraps.map(([x, y, z, r], i) => {
    outcrops.getMatrixAt(i, local)
    return spur
      .boundingSphere!.clone()
      .applyMatrix4(local)
      .union(new T.Sphere(new T.Vector3(x, y, z), 1.16 * r + 0.14))
  })
  const frustum = new T.Frustum()
  const clip = new T.Matrix4()
  hedges.frustumCulled = false
  const rim = batch(
    mesh,
    hedge,
    76,
    (o, i) => {
      const f = i * 2.367
      o.position.set(2.171 * Math.cos(f), 0.066 + 0.18 * rng(), 1.483 * Math.sin(f))
      o.scale.setScalar(0.212 + rng() * 0.77)
      return 0xffffff
    },
    green,
  )
  const { geometry, material } = weirs(u)
  const falls = batch(
    mesh,
    geometry,
    4,
    (o, i) => {
      const swath = i % 2
      o.position.set(swath ? 1.803 : 0.779, 1.38, -16.271 + (i > 1 ? 0.162 : 0))
      o.scale.x = (swath ? 1.146 : 0.828) * (i > 1 ? 0.862 : 1)
      return 0xffffff
    },
    material,
  )
  falls.frustumCulled = false
  falls.renderOrder = 2
  const salt = new T.BufferGeometry()
  const spraySeeds = new Float32Array(880 * 3)
  for (let i = 0; i < spraySeeds.length; i++) spraySeeds[i] = rng()
  salt.setAttribute('position', new T.BufferAttribute(spraySeeds, 3))
  const spray = new T.Points(
    salt,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float age,plunge;
      varying float blur,energy;
      void main(){
         float r=position.z;
         float f=fract(position.y+.337*age*(1.+.17*r));
         float a=position.x;
         float left=step(.42,a);
         float start=mix(.779,1.803,left);
         float across=mix(a/.42,(a-.42)/.58,left)-.5;
         vec3 p=vec3(start+across*(.89+.187*left+.72*f),1.46-f*f*7.31,-16.218+f*(.91+.931*r));
         float turn=r*147.+f*8.;
         p+=f*f*vec3(.528*cos(turn),.061*sin(turn),.327*sin(turn));
         vec4 view=modelViewMatrix*vec4(p,1.);
         gl_Position=projectionMatrix*view;
         float z=max(.081,-view.z);
         blur=smoothstep(.71,.97,r)*plunge;
         energy=(.47+.64*r)*(1.-smoothstep(.736,.991,f))*smoothstep(.08,.36,f)*smoothstep(.061,.52,z);
         gl_PointSize=clamp((2.43+4.81*pow(r,6.)+28.*blur)/z,.761,41.);
      }`,
      fragmentShader: `
      varying float blur,energy;
      void main(){
       vec2 q=gl_PointCoord-.5;
       float d=length(q*vec2(1.23,1.));
       float spark=1.-smoothstep(.039,.48,d);
       float rim=exp(-abs(d-.403)*26.);
       gl_FragColor=vec4(vec3(.735,.906,1.),energy*mix(spark,.076*spark+.114*rim,blur));
      }`,
    }),
  )
  spray.frustumCulled = false
  spray.renderOrder = 4
  mesh.add(spray)
  const pane = rill()
  function apply(pose: Pose, w: number, m: boolean, time: number) {
    const { p, t, landing, approach, dive } = flight(camera, pose, w, m)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    hedges.visible = outcrops.visible = ledges.some((ledge) => frustum.intersectsSphere(ledge))
    const age = time + approach * 2.23 + dive * 1.44
    u.age.value = age
    u.plunge.value = travel(t, 0.18, 0.367)
    // The waterfall passes behind the near sheet. Let the last crest
    // disperse before projecting the spiral through that same sheet.
    const crest = Math.round((m ? 404 : 880) * (1 - travel(t, 0.336, 0.431)))
    salt.setDrawRange(0, crest)
    spray.visible = t > 0 && crest > 0
    u.sun.value
      .set(m ? -0.146 : -0.396, 0.303 + 0.069 * Math.sin(approach * 3.14159), -1)
      .normalize()
    mill.position.set(m ? 7.34 : 11.147, m ? 2.793 : 2.113, -19.74)
    mill.scale.setScalar(m ? 0.669 : 0.822)
    rim.position.copy(mill.position)
    rim.scale.copy(mill.scale)
    vanes.scale.copy(mill.scale)
    vanes.position.copy(mill.position)
    vanes.position.y += 1.411 * mill.scale.y
    vanes.position.z += 0.397
    vanes.rotation.z = 1.553 - 0.217 * age
    const anchored = landing * (1 - travel(t, 0, 0.222))
    garden.sway(m)
    garden.group.visible = anchored > 0.001
    garden.group.position.set((m ? 3.531 : 0) - 5.56 * (1 - anchored), 0, m ? -0.468 : 0)
    garden.group.scale.set(1, 1, 1)
    pane.apply(p, t, w, m, age, camera)
  }
  return {
    ...scene,
    apply,
    pane,
    hit: pane.hit,
    interact: pane.interact,
    dispose() {
      pane.dispose()
      scene.dispose()
      stone.dispose()
      cloud.dispose()
      flora.dispose()
    },
  }
}
