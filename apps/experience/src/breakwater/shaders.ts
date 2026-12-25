// WebP bakes are display-referred. All the following passes output sRGB
// directly, including the analytic highlights, to avoid a second tone map.
export const common = `
uniform sampler2D atlas, skyMap, grain,second,reflected;
uniform float secondReady;
uniform vec2 hand, viewport;
uniform float time, opening, portrait;
uniform mat4 reference;
varying vec3 p;
vec2 projectBake(vec3 rest) {
  vec4 clip=reference*vec4(rest,1.);
  vec2 uv=.5+.5*clip.xy/clip.w;
  uv.x=mix((uv.x-.3)/.7,uv.x,portrait);
  return uv;
}
float lineAt(float r,float center,float size) {
  float w=max(.0002, fwidth(r));
  return 1.-smoothstep(size-w,size+w,abs(r-center));
}
`;

export const skyVertex = `
varying vec3 ray;
void main(){
  gl_Position=vec4(position.xy,1.,1.);
  ray=mat3(cameraMatrixWorldForSky)*vec3((position.xy+vec2(projectionMatrix[2]))/
           vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.);
}`;
export const skyFragment = `
varying vec3 ray;
uniform sampler2D skyMap;
uniform float opening;
uniform vec2 viewport;
void main(){
 vec3 d=normalize(ray);
 vec2 uv=vec2(.5+atan(d.x,d.y)/6.2831853,.5-asin(d.z)/3.14159265);
 vec3 c=texture2D(skyMap,uv).rgb;
 float sun=length(d-normalize(vec3(-.8792,.4738,.047)));
 c+=vec3(.114,.081,.055)*exp(-sun*50.);
 c=mix(c,vec3(1.,.993,.936),1.-smoothstep(.0076,.0092,sun));
 vec2 screen=gl_FragCoord.xy/viewport;
 vec3 studio=mix(vec3(.048,.062,.095),vec3(.263,.322,.411),exp(-4.*dot(screen-vec2(.7,.6),screen-vec2(.7,.6))));
 gl_FragColor=vec4(mix(c,studio,smoothstep(.07,.61,opening)),1.);
}`;
export const architectureVertex = `
varying vec3 p,n,tint,finish,world;
attribute vec2 sectionUV;
uniform float level;
uniform vec4 deckLift;
varying vec2 section;
#ifdef DETAIL
attribute vec3 _surface;
#endif
void main(){
 section=sectionUV;
 p=position;
 n=normalize(mat3(modelMatrix)*normal);
 #ifdef DETAIL
 tint=sqrt(max(color,vec3(0.)));
 finish=_surface;
 #else
 tint=vec3(.46,.36,.31);finish=vec3(0.,.42,.4);
 #endif
 vec4 pt=modelMatrix*vec4(position,1.);
 // Follow the original joints from studio/author/photography.py.
 // Each connector interpolates the independent travels of both mounts.
 if(level==5.){
   float z=position.z;
   if(z<0.)pt.z+=mix(deckLift.w,deckLift.x,clamp((z+4.14)/3.66,0.,1.));
   else if(z<5.)pt.z+=mix(deckLift.x,deckLift.y,clamp((z-.42)/2.128,0.,1.));
   else if(z<13.)pt.z+=mix(deckLift.y,deckLift.z,clamp((z-7.64)/2.63,0.,1.));
   else pt.z+=deckLift.z;
 }
 world=pt.xyz;
 gl_Position=projectionMatrix*viewMatrix*pt;
}`;
export const architectureFragment =
  common +
  `
varying vec3 n,tint,finish,world;
uniform float optical,accent,recession,level,ticket,changed;
vec3 inspectLayer(vec3 c,vec3 eye,vec3 normal){
  float rim=pow(clamp(1.-abs(dot(eye,normal)),0.,1.),2.);
  vec3 metal=optical>1.5?vec3(.19,.64,.74):vec3(1.,.645,.35);
  vec3 light=c*(1.+accent*.099)+metal*accent*(.034+.114*rim);
  return mix(light,vec3(.087,.11,.15)+c*.14,clamp(recession,0.,1.)*.92);
}
varying vec2 section;
void main(){
 vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
 vec3 eye=normalize(cameraPosition-world);
 vec3 key=normalize(vec3(-.56+hand.x*.45,-.42,.695+hand.y*.22));
 vec3 H=normalize(key+eye);
 float incidence=max(0.,dot(N,key));
 float grainX=texture2D(grain,vec2((p.x+p.y)*.58,p.z*.22)).r-.5;
 float polish=clamp(dot(N,H)+grainX*.052,0.,1.);
 float spec=pow(polish,mix(62.,12.,finish.y));
 vec3 lit=tint*(vec3(.39,.42,.50)+incidence*vec3(.62,.506,.399))+
        spec*vec3(1.,.823,.67)*(.16+.43*finish.z);
 lit+=tint*min(finish.x*3.85,1.15);
 float blend=smoothstep(.22,.9,opening)*secondReady;
 vec3 plate=texture2D(second,section).rgb;
 if(optical>.5){
   float phase=atan(p.y,p.x)+hand.x*.6 + time*.45;
   float edge=pow(max(0.,1.-abs(dot(eye,N))),3.);
   float beam=pow(max(0.,cos(phase*3.)),8.);
   float r=length(p.xy);
   vec3 glow=vec3(1.,.603,.267);
   float wall=step(1.5,optical)*smoothstep(3.04,3.14,r)*(1.-smoothstep(3.28,3.43,r));
   lit+=edge*vec3(.25,.255,.27)+beam*.27*glow;
   lit+=glow*(lineAt(r,6.04,.023)+lineAt(r,7.14,.014))*(.4+beam);
   lit=mix(lit,vec3(.18,.77,.92)+vec3(.14,.201,.19)*(beam+edge),wall);
   #ifndef DETAIL
   float track=abs(fract((phase-.16*r)*1.4323945)-.5);
   lit+=glow*(1.-smoothstep(.003,.018,track))*smoothstep(2.,2.4,r)*(1.-smoothstep(5.84,6.18,r));
   lit+=glow*.48*lineAt(r,2.13,.05);
   #endif
   // A part that was hidden by the shutter in the section camera
   // needs its own finish when the shutter moves up.
   vec3 rest=p*1.19+(optical>1.5?vec3(18.76,-7.99,-9.72):vec3(13.,-5.82,-4.2));
   vec3 ray=vec3(47.15,-84.9,48.84)-rest;
   float shade;
   if(optical>1.5){
     vec2 hit=rest.xy+ray.xy*((-4.86-rest.z)/ray.z);
     shade=1.-smoothstep(8.75,10.28,length(hit-vec2(13.,-5.82)));
   }else{
     vec2 hit=abs(rest.xy+ray.xy*((-.59-rest.z)/ray.z));
     shade=1.-smoothstep(-.42,1.5,max(hit.x-11.4,hit.y-7.));
   }
   float uncovered=shade*smoothstep(0.,.45,accent+recession);
   vec3 finishMetal=lit*(.48+.41*step(.01,finish.x))+.032;
   finishMetal+=wall*vec3(.04,.4,.48);
   vec3 machined=mix(mix(lit,plate,blend*.856),finishMetal,uncovered);
   machined+=glow*.108*beam*step(.1,finish.x)+wall*vec3(.04,.27,.34)*(.24+beam);
   gl_FragColor=vec4(inspectLayer(machined,eye,N),1.);
   return;
 }
 vec2 uv=projectBake(p);
 // Wider viewports see past the edge of the reference photograph.
 // The stair risers repeat along world X. Keep their height, depth and
 // strip lights registered as we continue each course beyond that edge.
 float margin=min(uv.x,1.-uv.x);
 if(p.z<-.055 && p.y<-7.02 && abs(N.x)<.1){
    vec3 tread=vec3(clamp(p.x,-5.,6.5),p.yz);
    uv=mix(projectBake(tread),uv,smoothstep(.005,.105,margin));
 }
 vec3 film=texture2D(atlas,uv).rgb;
 float inside=smoothstep(.0,.046,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 float plane=smoothstep(.16,.82,abs(N.z));
 float weight=inside*(1.-opening*mix(.29,.96,plane));
 // Newly revealed decks cannot inherit the signage of the floor above.
 float deck=plane*smoothstep(.14,.48,opening);
 weight*=1.-deck;
 lit=mix(lit,lit*vec3(.47,.52,.59)+spec*.095,deck);
 #ifdef GLAZING
 // The opaque wayfinding panel casts an occlusion in the closed-camera
 // bake. Use the glass below it when a change of angle exposes that area.
 if(p.y> -6.16 && p.x> -6.6 && p.x<.5 && p.z>3.22 && p.z<4.48){
   film=texture2D(atlas,projectBake(p-vec3(0.,0.,1.43))).rgb*.82;
 }
 #endif
 vec3 c=mix(mix(lit,film,weight),plate,blend*.97);
 // Newly exposed assembly decks use local coordinates for the radial
 // inlay, brushed joints and directional highlights.
 if(level>=0.&&level<3.&&N.z>.8&&opening>.72){
   float focus=smoothstep(0.,.5,accent+recession);
   float gauge=level<.5?p.x:p.y;
   float cut=abs(fract(gauge*(level<.5?1.017:.75))-.5);
   float gleam=exp(-.025*pow(abs(p.x+.6*p.y-5.-3.*hand.x),2.));
   vec3 finishTop=vec3(.118,.124,.146)+vec3(.184,.144,.105)*gleam+grainX*.08;
   finishTop*=.76+.24*smoothstep(.001,.019,cut);
   if(level<.5){
     float r=length(p.xy);
     float theta=atan(p.y,p.x);
     vec3 warm=vec3(1.,.668,.382);
     float ticks=step(.85,cos(theta*96.))*lineAt(r,5.58,.115);
     finishTop*=.76+.24*smoothstep(5.8,6.,r);
     finishTop+=warm*(lineAt(r,5.92,.045)+.32*lineAt(r,6.18,.022)+ticks*.34);
     finishTop+=warm*.17*exp(-5.*abs(r-5.9));
     // Four corners of the physical scan area. No matrix or token.
     vec2 bracket=abs(p.xy);
     float scan=lineAt(max(bracket.x,bracket.y),2.6,.068)*step(1.49,min(bracket.x,bracket.y));
     finishTop+=warm*scan*.88*accent;
     // Only a confirmed room transition drives this trace. Each step
     // closes a third of the circuit. The moving front then settles.
     if(ticket>0.){
       float arc=fract(.25-theta/6.2831853);
       float age=max(0., time-changed);
       float end=(ticket-1.+smoothstep(0.,.72,age))/3.;
       float path=step(arc,end);
       float radius=abs(r-5.17);
       float trail=exp(-12.*abs(arc-end))*(1.-smoothstep(.72,1.6,age));
       vec3 lamp=mix(vec3(1.,.45,.13),vec3(1.,.90,.68),.33*(ticket-1.));
       finishTop+=lamp*(path*(.92*lineAt(r,5.17,.1)+.44*exp(-3.6*radius))
         +trail*1.3*exp(-1.6*radius)+scan*.45+exp(-abs(r-7.*min(age,2.))*3.)*.8);
     }
   }
   c=mix(c,finishTop,focus);
 }
 float reflection=pow(max(0.,dot(N,normalize(vec3(hand.x*.7,-1.,hand.y*.45+.45)+eye))),14.);
 c+=vec3(.048,.038,.026)*reflection*(.45+.55*hand.x);
 c+=vec3(1.,.72,.45)*(.012+finish.z*.044)*spec;
 // Narrow cold reflection leaking through the lowest step at the boundary.
 float seam=lineAt(p.z,-1.738,.022)*step(p.y,-12.51);
 c+=vec3(.087,.77,.99)*seam*exp(-abs(p.x-8.-hand.x*3.)*.174)*(1.-opening);
 c=inspectLayer(c,eye,N);
 #ifdef GLAZING
 gl_FragColor=vec4(c, 1.-.125*sin(opening*3.14159));
 #else
 gl_FragColor=vec4(c,1.);
 #endif
}`;

export const waterVertex = `
varying vec3 p;
void main(){
  vec4 pt=modelMatrix*vec4(position,1.);
  p=pt.xyz;
  gl_Position=projectionMatrix*viewMatrix*pt;
}`;
export const waterFragment =
  common +
  `
void main(){
  vec2 screen=gl_FragCoord.xy/viewport;
  vec2 offset=screen-vec2(.5+hand.x*.5,.5+hand.y*.5);
  offset.x*=viewport.x/viewport.y;
  vec2 u=p.xy*vec2(.043,.143);
  vec2 normal=texture2D(grain,u+vec2(time*.009,time*.012)).xy+
              texture2D(grain,u*.51-vec2(time*.012,time*.009)).xy-1.;
  float disturbance=sin(68.*length(offset)-time*3.7)*exp(-length(offset)*6.);
  vec2 wav=normal*vec2(.013,.027)+vec2(0.,.0023*disturbance);
  float distanceToEye=length(cameraPosition-p);
  vec3 R=normalize(p-cameraPosition);
  vec2 skyUV=vec2(.5+atan(R.x,R.y)/6.2831853,.5+asin(R.z)/3.14159265);
  vec3 above=texture2D(skyMap,skyUV+wav*.27).rgb;
  vec3 mirror=texture2D(reflected,clamp(screen+wav*.95,.002,.998)).rgb;
  float occupied=smoothstep(.015,.19,length(mirror));
  float sunline=exp(-19.*abs(screen.x-.398+wav.x));
  vec3 sea=mix(vec3(.075,.105,.15),above*.66,.65)+sunline*vec3(.32,.16,.085);
  vec3 c=mix(sea,mirror*.84+.032,occupied*.87)+normal.x*.082;
  // Continue the sky dome at the far edge instead of drawing a hard water quad.
  vec3 haze=texture2D(skyMap,vec2(skyUV.x,1.-skyUV.y)).rgb;
  c=mix(c,haze,smoothstep(54.,155.,distanceToEye));
  vec3 studio=mix(vec3(.048,.062,.095),vec3(.263,.322,.411),exp(-4.*dot(screen-vec2(.7,.6),screen-vec2(.7,.6))));
  c=mix(c,studio,smoothstep(.07,.61,opening));
  // Light refracted from the optical race. This is a local lens response.
  vec2 centre=mix(vec2(.741,.138),vec2(.55,.142),portrait);
  centre+=hand*vec2(.009,.005);
  vec2 q=(screen-centre+wav*.17)/mix(vec2(.161,.058),vec2(.353,.046),portrait);
  float radius=length(q);
  float a=atan(q.y,q.x);
  float turn=time*.248+hand.x*.84+hand.y*.36;
  float beam=pow(.5+.5*cos(a*3.-turn*4.),7.);
  float slots=smoothstep(-.88,-.64,cos(a*12.+turn));
  float blades=smoothstep(.75,.988,cos(a*9.+radius*7.-turn*2.));
  float dial=.25*lineAt(radius,1.,.009)+slots*lineAt(radius,.935,.016)+
       .5*lineAt(radius,.865,.007)+.77*blades*smoothstep(.385,.405,radius)*(1.-smoothstep(.825,.852,radius));
  float teeth=smoothstep(.21,.55,cos(a*68.+turn*6.));
  dial+=.66*teeth*lineAt(radius,.793,.039)+.48*lineAt(radius,.66,.008);
  float bloom=exp(-10.*abs(radius-.37));
  float edge=lineAt(radius,.37,.023)+.52*lineAt(radius,.303,.009)+.4*bloom;
  float lens=1.-smoothstep(.1,1.42,length(offset)*2.);
  float energy=.82+.43*lens+disturbance*.16;
  vec3 submerged=vec3(1.,.642,.35)*dial*(.5+beam*.36)
     +vec3(.099,.865,1.)*edge*(1.1+.43*beam)+vec3(.059,.161,.184)*exp(-radius*2.);
  c*=1.-.72*exp(-radius*radius*.61);
  c+=submerged*energy*(1.-smoothstep(.02,.34,opening));
  gl_FragColor=vec4(c,1.);
}`;
