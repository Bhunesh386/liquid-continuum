import * as T from 'three'
import {sculpture} from './optics'
import type {Pose} from '../timeline'
import type {Input} from './input'
export interface Pack{
 apply(pose:Pose,aspect:number,mobile:boolean,time:number,level:number):void
 dispose():void
 mesh:T.Object3D
 camera?:T.Camera
}
const factories:Record<string,(signal:AbortSignal)=>Promise<Pack>>={
 signature:()=>import('../scenes/signature').then(m=>m.signature()),
 canyon:signal=>import('../scenes/canyon').then(m=>m.canyon(signal)),
 neural:()=>import('../scenes/neural').then(m=>m.neural()),
 islands:signal=>import('../scenes/islands').then(m=>m.islands(signal)),
 particles:()=>import('../scenes/particles').then(m=>m.particles()),
 orbit:signal=>import('../scenes/orbit').then(m=>m.orbit(signal))
}
function requested({s,p}:Pose){
 if(s===1||s===2||s===3&&p<.56)return 'orbit'
 if(s===3||s===4||s===5||s===6&&p<.48)return 'canyon'
 if(s===6||s===7||s===8&&p<.55)return 'neural'
 if(s===8||s===9||s===10&&p<.66)return 'islands'
 if(s===10||s===12&&p<.48)return 'particles'
 if(s>=12&&s<16||s===16&&p<.51)return 'signature'
 return ''
}
export function stage(canvas:HTMLCanvasElement,fail:()=>void){
 const mask=document.createElement('div');mask.id='mask';canvas.before(mask)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'})
 renderer.autoClear=false
 renderer.info.autoReset=false
 renderer.debug.onShaderError=(gl,prog,vs,fs)=>{console.error(gl.getProgramInfoLog(prog),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs));fail()}
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,10);camera.position.z=4
 const glass=sculpture()
 const packs=new Map<string,Pack>()
 const pending=new Map<string,AbortController>()
 let size=''
 function load(id:string){
 if(!id||packs.has(id)||pending.has(id))return
 const controller=new AbortController()
 pending.set(id,controller)
 factories[id](controller.signal).then(pack=>{
 if(controller.signal.aborted)pack.dispose()
 else packs.set(id,pack)
 }).catch(e=>{if(!controller.signal.aborted){console.error(e);fail()}}).finally(()=>{if(pending.get(id)===controller)pending.delete(id)})
 }
 function release(id:string){
 pending.get(id)?.abort();pending.delete(id)
 packs.get(id)?.dispose();packs.delete(id)
 }
 function frame(pose:Pose,intro:number,time:number,input:Input,level:number){
 const {s,p}=pose,w=innerWidth/innerHeight,m=w<.95
 const dpr=Math.min(devicePixelRatio,[1,1.5,1.85][level])
 const next=[innerWidth,innerHeight,dpr].join()
 if(size!==next){
 size=next;renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false)
 camera.left=-w;camera.right=w;camera.updateProjectionMatrix();glass.sync()
 }
 const id=requested(pose),pre=requested({...pose,s:s+1,p:.5}) || (s===0&&p>.25?'orbit':'')
 for(const n of new Set([...pending.keys(),...packs.keys()]))if(n!==id&&n!==pre)release(n)
 load(id);if(s>0||p>.25)load(pre)
 const pack=packs.get(id)
 if(id&&!pack)return false
 renderer.info.reset();renderer.clear()
 const seam=({3:.56,6:.48,8:.55,10:.66,12:.48,16:.51} as Record<number,number>)[s]
 const veil=seam?1-Math.min(1,Math.max(0,(Math.abs(p-seam)-.025)*5)):0
 canvas.style.opacity=String(1-veil)
 mask.dataset.seam=String(s);mask.style.opacity=String(veil)
 mask.style.transform='scale('+(1+veil*.3)+')'
 document.documentElement.style.setProperty('--sky',s===3?'#d9eff7':s===6?'#86dfff':s===8?'#c8efff':s===10?'#132b3b':s===12?'#9cafb8':s===16?'#455766':'')
 
 if(pack){
 pack.apply(pose,w,m,time,level)
 renderer.render(pack.mesh,pack.camera??camera)
 }
 if(s<=2||s===3&&p<.53||s>=16){
 glass.apply(pose,w,m,intro,time,input,level)
 renderer.clearDepth();renderer.render(glass.group,camera)
 }
 canvas.dataset.pack=id||'studio'
 return true
 }
 return {frame,sync:glass.sync,renderer,reset(){for(const id of [...pending.keys(),...packs.keys()])release(id);size=''}}
}
