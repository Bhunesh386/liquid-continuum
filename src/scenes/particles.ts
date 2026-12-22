import * as T from 'three'
import {random,ease,type Pose} from '../timeline'
export async function particles(){
 const mesh=new T.Group(),rng=random(6)
 const geo=new T.BufferGeometry()
 const pos=new T.Float32BufferAttribute(Array.from({length:5400},()=>rng()*2-1),3)
 geo.setAttribute('position',pos)
 const mat=new T.PointsMaterial({color:0xabdcff,size:.009,transparent:true})
 mesh.add(new T.Points(geo,mat))
 return {mesh,apply({s,p}:Pose,w:number,m:boolean){
 const t=s===10?1-ease(p,.66,1):s===12?ease(p,0,.5):0
 mat.opacity=t;mesh.scale.set(w*t,t,1);mesh.rotation.z=2*t
 geo.setDrawRange(0,m?980:1800)
 },dispose(){geo.dispose();mat.dispose()}}
}
