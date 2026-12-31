/* Wind-driven particles in world space. The depth test lets trees, buildings
   and ridgelines obscure snow, rain and sparks. No collision or sight meshes. */
'use strict';
const fieldWeatherShader=`
 if(vKind==17.||vKind==18.||vKind==19.){
  float r=dot(vBase.xy,vBase.xy);
  float a=(1.-smoothstep(.08,1.,r))*vBase.z;
  float glow=max(0.,1.-distance(uEmber,vPos)*.40);
  vec3 light=mix(vec3(.51,.63,.79),vec3(.99,.995,1.),uDay);
  light+=vec3(.55,.16,-.055)*glow;
  if(vKind==18.)light=mix(vec3(1.,.42,.06),vec3(1.,.89,.38),1.-r*.85);
  if(vKind==19.)light=mix(uFog,light,.55);
  gl_FragColor=vec4(light,a);return;
 }
`;
function fieldWeatherBatch(renderer,state,cam,t,right,up,forward,room,lights){
 const rain=state.weather==='Rain',storm=/storm|blizzard/i.test(state.weather);
 const snow=storm||/snow/i.test(state.weather);
 const near=lights.filter(p=>p.embers&&p.d<30);
 if((room||!snow&&!rain)&&!near.length)return;
 const gl=renderer.gl;
 const base=eyeGround(cam.x,cam.z,state)+1.7+(cam.bob||0)+(cam.jump||0);
 const gust=.74+.18*Math.sin(t*.91)+.08*Math.sin(t*2.22);
 const wind=storm?5.7:rain?1.9:.72,windDir=windAt(state);
 const data=renderer.weatherVerts??=new Float32Array(42*2000);
 let i=0;
 function sprite(x,y,z,w,h,lean,alpha,kind){
  if(i+42>data.length||alpha<.007)return;
  let a=1/Math.sqrt(1+lean*lean);
  const X=(right[0]+lean*up[0])*w*a,Y=lean*up[1]*w*a,Z=(right[2]+lean*up[2])*w*a;
  const A=(up[0]-lean*right[0])*h*a,B=up[1]*h*a,C0=(up[2]-lean*right[2])*h*a;
  function vertex(u,v){
   data[i++]=x+X*u+A*v;data[i++]=y+Y*u+B*v;data[i++]=z+Z*u+C0*v;
   data[i++]=u;data[i++]=v;data[i++]=alpha;data[i++]=kind;
  }
  vertex(-1,-1);vertex(1,-1);vertex(1,1);vertex(-1,-1);vertex(1,1);vertex(-1,1);
 }
 if(!room&&(rain||snow)){
  // Keep flakes fixed in the landscape while turning or walking. Each wraps
  // independently at the boundary of a volume around the eye.
  let q=rng(4782825);
  const wrap=(a,n)=>a-Math.floor(a/n+.5)*n;
  const sweep=wind*(.74*t-.198*Math.cos(t*.91)-.036*Math.cos(t*2.22));
  const count=storm?1740:rain?990:875;
  for(let j=0;j<count;j++){
   const x=q()*16,y=q()*11,z=q()*16,seed=q(),phase=q()*TAU;
   const fall=rain?10+seed*3:storm?1.24+seed*2:.57+seed*.8;
   let u=wrap(x+sweep*windDir.x*(.76+seed*.48)-cam.x,16);
   let v=wrap(y-t*fall-base,11);
   let w=wrap(z+sweep*windDir.z*(.76+seed*.48)+.22*Math.cos(t*1.5+phase)-cam.z,16);
   let depth=u*forward[0]+v*forward[1]+w*forward[2];
   if(depth<.28||depth>8)continue;
   const distance=Math.sqrt(u*u+v*v+w*w);
   const fade=clamp((8-distance)*.5,0,1)*clamp((distance-.32)*1.6,0,1);
   const lean=wind*gust*(right[0]*windDir.x+right[2]*windDir.z)/fall;
   let r=rain?.007:.009+seed*.015;
   sprite(cam.x+u,base+v,cam.z+w,r,r*(rain?14:storm?2.25:1.12),lean,fade*(rain?.36:.56+seed*.35),17);
  }
  if(storm)for(let j=0;j<43;j++){
   let x=cam.x+wrap(q()*24+sweep*windDir.x-cam.x,24),z=cam.z+wrap(q()*24+sweep*windDir.z-cam.z,24);
   let y=trailGround(x,z)+q()*.44;
   sprite(x,y,z,1.82+q()*1.2,.30+q()*.48,0,.12*gust,19);
  }
 }
 for(let {light:[x,y,z]} of near){
  for(let j=0;j<32;j++){
   let p=(j*.56873+t*(.53+(j%4)*.13))%1;
   let dx=.18*Math.sin(j*7.11+t*3*p)+wind*windDir.x*.21*p*p;
   let dz=.18*Math.cos(j*3.14+p*t*.36)+wind*windDir.z*.21*p*p;
   let width=(1-p)*.016+.003;
   sprite(x+dx,y+p*(1.05+.23*Math.cos(j)),z+dz,width,width*1.9,-.33*wind*right[0],(1-p)*.95,18);
  }
 }
 if(!i)return;
 renderer.fleckBuffer??=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,renderer.fleckBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,i),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(renderer.a.aPos,3,gl.FLOAT,false,28,0);
 gl.vertexAttribPointer(renderer.a.aColor,3,gl.FLOAT,false,28,12);
 gl.vertexAttribPointer(renderer.a.aKind,1,gl.FLOAT,false,28,24);
 gl.depthMask(false);gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.drawArrays(gl.TRIANGLES,0,i/7);gl.depthMask(true);gl.disable(gl.BLEND);
}
