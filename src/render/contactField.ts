import * as T from 'three'
import type { Input } from './input'

// Apply the same local impulse after perspective projection. Branches and
// their signal sprites must experience precisely the same displacement.
export const flex = `
 uniform vec4 anchor;
 uniform vec4 field;
 uniform vec3 source;
 float excite(vec4 clip){
   vec2 q=(clip.xy/clip.w*.5+.5-source.xy)*vec2(field.w,1.);
   return exp(-318.*pow(abs(length(q)-source.z*.43),2.))*(1.-smoothstep(.084,.62,source.z));
 }
 vec4 deflect(vec4 clip){
   vec2 xy=clip.xy/clip.w*.5+.5;
   vec2 ratio=vec2(field.w,1.);
   float nearTouch=length((anchor.xy-xy)*ratio);
   vec2 delta=(field.xy-xy)*field.z*(1.-smoothstep(0.,.167,length((field.xy-xy)*ratio)));
   vec2 motion=delta*.352+anchor.zw*exp(-nearTouch*nearTouch*69.)*1.47;
   motion+=.013*excite(clip)*normalize((xy-source.xy)*ratio+.0001)/ratio;
   clip.xy+=motion*clip.w;
   return clip;
 }`
export function contactField() {
  const u = {
    anchor: { value: new T.Vector4() },
    field: { value: new T.Vector4() },
    source: { value: new T.Vector3(-4, -4, 1) },
  }
  function interact(input: Input) {
    u.field.value.set(input.x, input.y, input.pull, innerWidth / innerHeight)
    u.anchor.value.set(input.holdX, input.holdY, input.dragX, input.dragY)
    u.source.value.set(input.rippleX, input.rippleY, input.age)
  }
  return { u, interact }
}
