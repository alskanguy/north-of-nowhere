/* v35: deterministic landscape geometry, survey sites and spatial rendering. */
'use strict';
function frontierRidges(m){
 const q=rng(350711),N=144;
 for(let layer=0;layer<2;layer++){
  let ring=[],r=layer?385:306;
  for(let i=0;i<N;i++){
   let a=i*TAU/N,fold=.52+.26*Math.sin(a*9+layer*1.7)+.18*Math.sin(a*17-1.9)+.11*Math.cos(a*31);
   let h=24+Math.max(0,fold)* (layer?110:73)+q()*12,rr=r+(q()-.5)*22;
   let p=(rad,y,off=0)=>[Math.sin(a+off)*rad,y,Math.cos(a+off)*rad];
   ring.push([p(rr-65,-9),p(rr-37,h*.31,.008*Math.sin(i)),p(rr-13,h*.68,.01*Math.cos(i)),p(rr,h),p(rr+35,4)]);
  }
  let rock=color(layer?'627783':'536772'),snow=color('c7d7d9');
  for(let i=0;i<N;i++){
   let a=ring[i],b=ring[(i+1)%N],c=tint(rock,.82+q()*.34);
   for(let j=0;j<4;j++){
    let col=j===2?shade(c,snow,.36+q()*.36):j===3?shade(c,snow,.48):c;
    m.tri(a[j],b[j],a[j+1],col,14);m.tri(a[j+1],b[j],b[j+1],tint(col,.87+q()*.25),14);
   }
  }
 }
}
const frontierSurfaceShader=`
float nearDetail=1.-smoothstep(15.,65.,vDepth);
if(vKind==11.0){
 vec2 barkUV=vec2(vPos.x*13.+vPos.z*19.,vPos.y);
 float fissure=pow(1.-abs(sin(barkUV.x*2.4+noise(barkUV*vec2(.38,.7))*4.)),12.);
 float flake=noise(barkUV*vec2(1.6,5.));
 c*=1.+nearDetail*(.16*flake-.35*fissure);
}
if(vKind==1.0){
 float organic=noise(vPos.xz*5.1),micro=noise(vPos.xz*25.);
 float moss=smoothstep(.43,.75,organic)*nearDetail*(1.-uSnow);
 c=mix(c,c*vec3(.76,1.13,.71),moss*.53);
 c*=1.+nearDetail*(micro-.5)*.20;
}
if(vKind==7.0 && vBase.r>vBase.b*1.18){
 float rings=noise(vec2((vPos.x+vPos.z)*2.1,vPos.y*23.));
 float fibers=noise(vec2((vPos.x-vPos.z)*3.2,vPos.y*57.));
 float streak=pow(1.-abs(sin(vPos.y*43.+rings*5.)),12.);
 c*=1.+nearDetail*(.12*(fibers-.5)+.12*(rings-.5)-.13*streak);
}
if(vKind==14.0){
 float stratum=noise(vec2(vPos.x*.16+vPos.z*.13,vPos.y*.38));
 float gullies=noise(vec2(vPos.x*.28-vPos.z*.18,vPos.y*.075));
 c*=.83+.22*stratum+.17*gullies;
}
if(vKind==2.0 && uSnow<.7){
 float flow=noise(vec2(vPos.x*2.5,vPos.z*.91-uTime*.66));
 float swirls=sin(vPos.z*2.4-uTime*1.6+noise(vPos.xz*.65)*7.);
 float threads=pow(max(0.,swirls),14.)*smoothstep(.4,.78,flow);
 float reflect=pow(1.-clamp(abs(normalize(uEye-vPos).y),0.,1.),3.);
 c=mix(c,uFog,reflect*.10);
 c+=vec3(.04,.067,.063)*threads*(.3+.7*nearDetail)*uDay;
}
`;
function spatialChunks(mesh,size=32){
 const tiles=new Map();
 for(let i=0;i<mesh.v.length;i+=21){
  const v=mesh.v,x=(v[i]+v[i+7]+v[i+14])/3,z=(v[i+2]+v[i+9]+v[i+16])/3,key=Math.floor(x/size)+':'+Math.floor(z/size);
  let t=tiles.get(key);if(!t){t={v:[],minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,minY:Infinity,maxY:-Infinity};tiles.set(key,t)}
  for(let j=0;j<21;j+=7){let xx=v[i+j],zz=v[i+j+2];t.minY=Math.min(t.minY,v[i+j+1]);t.maxY=Math.max(t.maxY,v[i+j+1]);t.minX=Math.min(t.minX,xx);t.maxX=Math.max(t.maxX,xx);t.minZ=Math.min(t.minZ,zz);t.maxZ=Math.max(t.maxZ,zz)}
  for(let j=0;j<21;j++)t.v.push(v[i+j]);
 }
 return [...tiles.values()].map(t=>{let x=(t.minX+t.maxX)/2,z=(t.minZ+t.maxZ)/2;let y=(t.minY+t.maxY)/2;return {v:t.v,x,y,z,r:Math.hypot(t.maxX-x,t.maxZ-z,t.maxY-y)+1}});
}
function chunkVisible(t,cam,aspect){
 // Bounding sphere vs. camera frustum planes, including vertical pitch.
 let dx=t.x-cam.x,dy=t.y-(cam.eyeY??height(cam.x,cam.z)+1.7),dz=t.z-cam.z;
 let sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
 let f=dx*sy*cp+dy*sp-dz*cy*cp,side=Math.abs(dx*cy+dz*sy),up=Math.abs(-dx*sy*sp+dy*cp+dz*cy*sp);
 let k=.79*aspect,v=.79;
 return f+t.r>=0&&side<=f*k+t.r*Math.hypot(1,k)&&up<=f*v+t.r*Math.hypot(1,v);
}
const surveySites=[
 {id:'quietEddy',name:'Quietwater Eddy',kind:'fishing',z:-91,side:1},
 {id:'alderBend',name:'Alder Bend',kind:'fishing',z:66,side:-1},
 {id:'willowCove',name:'Willow Lake secluded cove',kind:'fishing',x:137.1,z:-70},
 {id:'ridgeGameTrail',name:'South ridge game trail',kind:'trail',x:69,z:63},
 {id:'spruceGameTrail',name:'Spruce hollow game trail',kind:'trail',x:-59,z:-83}
];
function surveyPoint(p){return {...p,x:p.x??streamX(p.z)+p.side*4.4}}
function surveyExploration(state,cam){
 if(!state.discoveries)state.discoveries={};
 for(let item of surveySites){let p=surveyPoint(item);if(state.discoveries[p.id]||dist(cam,p)>4.5)continue;
  state.discoveries[p.id]=true;journal('Discovered '+p.name+'. Marked on the regional map.');xp('Survival',12);toast('Discovered: '+p.name);save();
 }
}
function surveyTrailMesh(m){
 for(let item of surveySites.filter(p=>p.kind==='trail')){
  let p=surveyPoint(item);
  for(let i=-10;i<10;i++){let z=p.z+i*1.8,x=p.x+Math.sin(i*.43)*2.1,x2=p.x+Math.sin((i+1)*.43)*2.1,z2=z+1.8,w=.34;
   if(waterHere(x,z)||waterHere(x2,z2))continue;
   let v=(a,b)=>[a,height(a,b)+.026,b];m.quad(v(x-w,z),v(x+w,z),v(x2+w,z2),v(x2-w,z2),color('73694a'),1);
  }
 }
}
let binocularActive=false;
function surveyZoom(){return binocularActive&&mode==='play'?2.6:1}
function binocularHUD(){let b=$('binocularBtn'),shade=$('binocularShade');if(b)b.setAttribute('aria-pressed',String(binocularActive));if(shade)shade.hidden=surveyZoom()===1}
function toggleBinoculars(){
 if(mode!=='play')return;
 if(!binocularActive){chooseWeapon(null);binocularActive=true}else binocularActive=false;
 binocularHUD();
}
