// Two broad windows, a black flag and a low cobalt bounce in the studio.
// Filter the angular edges in screen space to soften subpixel reflections.
export const crystal = `
float card(float x,float w,float soft){
 float aa=soft+min(.09,.6*fwidth(x));
 return 1.-smoothstep(w-aa,w+aa,abs(x));
}
vec3 room(vec3 d,vec3 p){
 float h=.88*d.y+.32*d.x-.26*d.z+.13*p.x;
 float v=.62*d.x+.76*d.z-.15*p.y;
 vec3 c=mix(vec3(.015,.082,.13),vec3(.69,.789,.84),smoothstep(-.53,.29,h));
 c=mix(c,vec3(.008,.02,.036),card(h-.17,.112,.044)*.98);
 c=mix(c,vec3(.001,.32,.75),card(h+.32,.145,.08));
 c+=vec3(.47,.93,1.12)*card(h+.39,.027,.018);
 c+=vec3(.98,1.12,1.22)*card(h+.05,.046,.021);
 c+=vec3(.61,.68,.77)*card(h-.42,.07,.06);
 c=mix(c,vec3(.01,.064,.102),card(v+.55,.117,.081)*.92);
 c+=vec3(.86)*card(v+.73,.019,.012);
 c=mix(c,vec3(.025,.096,.17),card(d.z-.38,.15,.12)*.82);
 c+=vec3(.015,.5,.94)*card(d.z-.19,.044,.032);
 return c;
}
vec3 crystal(vec3 n,vec3 incident,vec3 rearN,vec3 base,vec3 p,float night){
 float c=clamp(n.z,0.,1.);
 float back=clamp(dot(incident,rearN),0.,1.);
 float tir=1.-smoothstep(.68,.76,back);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 vec3 secondary=reflect(incident,rearN);
 vec3 window=room(r,p);
 vec3 bounce=room(secondary,p);
 float f=.045+.95*pow(1.-c,4.);
 float glancing=1.-smoothstep(.16,.93,c);
 vec3 through=base*mix(vec3(1.),vec3(.48,.87,.99),.27*glancing+.22*tir);
 float clear=smoothstep(.68,.985,c)*smoothstep(.68,.96,back);
 vec3 col=mix(through,bounce,.08+.15*glancing+.55*tir);
 col=mix(col,mix(vec3(.68,.84,.91),through,.68),.52*clear*(1.-night));
 col=mix(col,window,min(1.,f+.085+.45*glancing));
 // Light collected along the two transitions into internal reflection.
 col=mix(col,vec3(.005,.147,.302),card(back-.60,.06,.047)*.55);
 col+=vec3(.015,.51,.89)*card(back-.55,.021,.018);
 col+=max(window-.96,vec3(0.))*(.35+.2*glancing);
 col+=vec3(.01,.18,.32)*card(back-.71,.027,.023);
 col=mix(col,vec3(.02,.16,.28),card(c-.23,.062,.04)*.78);
 col+=vec3(.83,.94,1.)*card(c-.34,.026,.018);
 col=mix(col,vec3(.053,.27,.43),card(c-.51,.076,.064)*.50);
 col+=vec3(.36,.62,.74)*card(c-.62,.022,.021);
 col=mix(vec3(.08,.23,.33),col,smoothstep(.07,.24,c));
 return col*(1.-night*.13);
}`
