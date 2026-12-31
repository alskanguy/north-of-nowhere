/* v33: ground-level Alaska habitat. All detail uses its own seed;
   no resource, collision, world RNG or save identifiers are changed. */
'use strict';
function wildernessDetail(m){
 const q=rng(18473129),r=(a,b)=>mix(a,b,q());
 const protectedSites=[world.camp,world.build,world.garden,world.cellar,world.smoke,world.neighbor,
  ...remoteSites,...discoveries,...regionalFish,lakeFish,...Object.values(projects).flatMap(p=>p.sites)];
 const resources=[...world.rocks,...world.branches,...world.berries,...world.trapSites];
 const bins=new Map(),cell=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);
 for(let a of world.trees){let k=cell(a.x,a.z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(a)}
 function nearTree(x,z,d){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(bins.get(cell(x+i*4,z+j*4))?.some(a=>Math.hypot(x-a.x,z-a.z)<d))return true;return false}
 function clear(x,z,margin=1){
  const p={x,z},y=trailGround(x,z);
  if(y<-.16||y>15||Math.abs(x-streamX(z))<3.65+margin*.4||lakeDistance(x,z)<1.08)return false;
  if(protectedSites.some(a=>a&&dist(p,a)<5+margin)||resources.some(a=>dist(p,a)<1.15+margin))return false;
  if(nearTree(x,z,.58+margin*.35))return false;
  if(z>-49&&z<5&&Math.abs(x-pathX(z))<2.1+margin)return false;
  const u=(x-33)/74;
  if(u>0&&u<1&&Math.abs(z+40+10*u-Math.sin(u*TAU)*3)<2.2+margin)return false;
  return !regionalRoutes.some(route=>route.some((a,i)=>i&&pointSegmentDistance(x,z,route[i-1],a)<2+margin));
 }
 const point=(x,z,h=0)=>[x,trailGround(x,z)+h,z];
 function leaf(base,tip,width,angle,col,kind=20){
  let dx=Math.cos(angle)*width,dz=Math.sin(angle)*width;
  let mid=base.map((v,i)=>mix(v,tip[i],.53));mid[1]+=.025;
  m.tri(base,[mid[0]+dx,mid[1]-.015,mid[2]+dz],tip,col,kind);
  m.tri(base,tip,[mid[0]-dx,mid[1]-.015,mid[2]-dz],tint(col,.77),kind);
 }
 function fern(x,z,h){
  let y=trailGround(x,z),green=shade(color('34573b'),color('92a85c'),q()),rot=r(0,TAU);
  for(let j=0;j<4;j++){
   let a=rot+j*TAU/4+r(-.22,.22),dx=Math.cos(a),dz=Math.sin(a),len=h*r(.7,1.1);
   const at=f=>[x+dx*len*f,y+h*(.03+.58*Math.sin(f*1.83)),z+dz*len*f];
   for(let k=1;k<=5;k++){
    let f=k/6,b=at(f-.105),c=at(f+.02),width=h*.235*(1-f*.82);
    for(let side of [-1,1]){
     let tip=[c[0]-dz*width*side+dx*width*.34,c[1]-.065*h,c[2]+dx*width*side+dz*width*.34];
     leaf(b,tip,width*.31,a,tint(green,.83+f*.40));
    }
    m.tri(b,[c[0]-dz*.012,c[1],c[2]+dx*.012],[c[0]+dz*.012,c[1],c[2]-dx*.012],green,20);
   }
  }
 }
 function shrub(x,z,h,willow){
  const root=point(x,z),bark=color(willow?'786e4c':'66503c');
  for(let i=0;i<4;i++){
   let a=r(0,TAU),d=r(.22,.55)*h,top=[x+Math.cos(a)*d,root[1]+h*r(.65,1.12),z+Math.sin(a)*d];
   m.beam(root,top,.013,bark,4,21);
   for(let k=0;k<4;k++){
    let f=.37+k*.16,base=root.map((v,j)=>mix(v,top[j],f)),b=a+k*2.4;
    let len=h*r(.15,.26),tip=[base[0]+Math.cos(b)*len,base[1]+len*.42,base[2]+Math.sin(b)*len];
    leaf(base,tip,len*(willow?.20:.37),b+PI/2,shade(color(willow?'637a48':'456341'),color('a5ad67'),q()));
   }
  }
 }
 function mossMat(x,z,rad){
  let center=point(x,z,.025),col=shade(color('536337'),color('79934c'),q());
  for(let k=0;k<9;k++){
   let a=k*TAU/9,b=(k+1)*TAU/9,rr=rad*r(.65,1.2),ss=rad*r(.65,1.2);
   m.tri(center,point(x+Math.cos(a)*rr,z+Math.sin(a)*rr,.018),point(x+Math.cos(b)*ss,z+Math.sin(b)*ss,.018),tint(col,r(.83,1.15)),22);
  }
 }
 function windfall(x,z,a,len){
  const dx=Math.cos(a),dz=Math.sin(a),rad=r(.10,.19);
  const at=(f,y=0)=>point(x+dx*f*len,z+dz*f*len,rad*.74+y);
  m.beam(at(0),at(1),rad,color('655145'),8,21);
  m.beam(at(.986),at(1.004),rad*.75,color('b7946a'),8,21);
  for(let k=0;k<4;k++){
   let f=r(.13,.90),p=at(f),side=k%2?1:-1,ext=r(.22,.48);
   let b=point(p[0]+dx*.14-dz*ext*side,p[2]+dz*.14+dx*ext*side,rad*.6);
   m.beam(p,b,rad*.24,color('725747'),5,21);
  }
  for(let k=0;k<4;k++){
   let f=r(.1,.9),p=at(f,rad*.72);
   m.ellipsoid(p[0],p[1],p[2],rad*.85,rad*.13,rad*.82,color('71824b'),6,3,20);
  }
 }
 // Clustered ground cover instead of a uniform scatter; a larger regional
 // pass makes travel beyond the homestead feel just as inhabited.
 let centers=[[-12,5],[13,4],[-14,-17],[16,-18],[-35,7],[17,26]];
 for(let i=0;i<150;i++){
  let z=r(-211,211),x=i%3===0?streamX(z)+(q()>.5?1:-1)*r(5.1,11):r(-205,205);
  centers.push([x,z]);
 }
 let patches=0;
 for(let [x,z] of centers){
  if(!clear(x,z))continue;
  let willow=Math.abs(x-streamX(z))<14||lakeDistance(x,z)<1.6;
  for(let k=0;k<5;k++){
   let a=r(0,TAU),d=r(.2,2.2),xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;
   if(!clear(xx,zz,.4))continue;
   if(k===0||willow&&k===2)shrub(xx,zz,r(.37,.78),willow);
   else if(k%2)fern(xx,zz,r(.26,.52));
   else mossMat(xx,zz,r(.25,.62));
  }
  if(patches++%4===0){
   let a=r(0,TAU),len=r(1.4,3.1);
   if(clear(x,z,1.5)&&clear(x+Math.cos(a)*len*.5,z+Math.sin(a)*len*.5,1.5)&&clear(x+Math.cos(a)*len,z+Math.sin(a)*len,1.5))windfall(x,z,a,len);
  }
 }
 return patches;
}
const wildernessSurfaceShader=`
 if(vKind==20.0){
  if(uSnow>.57)discard;
  float vein=noise(vPos.xz*34.+vPos.y*18.);
  c*=.78+.40*vein;
  c=mix(c,c*vec3(1.26,.77,.42),uAutumn*.63);
 }
 if(vKind==21.0){
  float bark=noise(vec2((vPos.x+vPos.z)*25.,vPos.y*4.));
  c*=.74+.43*bark;
  c=mix(c,vec3(.66,.73,.77)*max(.22,uDay),uSnow*.43*smoothstep(.39,.78,bark));
 }
 if(vKind==22.0){
  if(uSnow>.32)discard;
  c*=.72+.48*noise(vPos.xz*34.);
  c=mix(c,c*vec3(1.15,.76,.49),uAutumn*.60);
 }
`;

// Recent muddy wildlife prints follow actual animal motion, never reveal
// distant animals or invent a trail across a relocation. Snow keeps its
// existing persistent, packed-trail system.
const softTracks=(()=>{
 let owner=null,day=-1,actors=new Map(),marks=[],revision=0,last=-1;
 const stride={Moose:.92,Deer:.69,Wolf:.59,'Black bear':.73,'Brown bear':.84};
 function clear(state){owner=state;day=state.day;actors.clear();marks=[];revision++;last=-1}
 function wet(state,x,z){
  return state.season!==2&&state.snowpack<=0&&
   (state.weather==='Rain'||Math.abs(x-streamX(z))<6.4||lakeDistance(x,z)<1.21)&&
   !waterHere(x,z)&&!bridgeHere(x,z)&&!(state.cabin&&cabinInterior(x,z))&&
   !workshopInterior(x,z,state)&&!remoteSites.some(p=>dist({x,z},p)<4)&&dist({x,z},world.camp)>6;
 }
 function step(state,cam,t){
  if(owner!==state||day!==state.day||t<last)clear(state);
  if(state.season===2||state.snowpack>0){if(marks.length||actors.size)clear(state);return}
  if(t-last<.20)return;last=t;
  for(let a of world.wildlife){
   const len=stride[a.name];
   if(!len||dist(cam,a)>48||!wildlifeAvailable(a,state)){actors.delete(a.id);continue}
   let prev=actors.get(a.id);
   if(!prev){actors.set(a.id,{x:a.x,z:a.z,side:1});continue}
   let dx=a.x-prev.x,dz=a.z-prev.z,d=Math.hypot(dx,dz);
   if(d>3.5){prev.x=a.x;prev.z=a.z;continue}
   if(d<len)continue;
   dx/=d;dz/=d;
   while(d>=len){
    prev.x+=dx*len;prev.z+=dz*len;prev.side*=-1;d-=len;
    if(!wet(state,prev.x,prev.z))continue;
    marks.push({x:prev.x+dz*prev.side*.11,z:prev.z-dx*prev.side*.11,dx,dz,name:a.name,t});
    if(marks.length>320)marks.shift();revision++;
   }
  }
  while(marks.length&&t-marks[0].t>240){marks.shift();revision++}
 }
 function meshFor(cam){
  const m=new Mesh(),dark=color('4c4135'),rim=color('766149');
  for(let p of marks){
   if(dist(p,cam)>25)continue;
   const hoof=p.name==='Moose'||p.name==='Deer',size=p.name==='Moose'?.115:p.name==='Deer'?.073:p.name==='Wolf'?.076:.128;
   function pad(u,v,w,l){
    let center=point(u,v,.022);
    function point(a,b,h){let x=p.x+p.dz*a+p.dx*b,z=p.z-p.dx*a+p.dz*b;return [x,trailGround(x,z)+h,z]}
    const ring=[];
    for(let i=0;i<7;i++){let a=i*TAU/7;ring.push(point(u+Math.cos(a)*w,v+Math.sin(a)*l,.019))}
    for(let i=0;i<7;i++)m.tri(center,ring[i],ring[(i+1)%7],i===1||i===2?rim:dark,23);
   }
   if(hoof){for(let side of [-1,1])pad(side*size*.47,0,size*.40,size);}
   else{pad(0,-size*.22,size*.69,size*.60);for(let j=-1.5;j<=1.5;j++)pad(j*size*.48,size*.77-Math.abs(j)*size*.12,size*.20,size*.26)}
  }
  return m;
 }
 function buffer(renderer,state,cam){
  let c=renderer.softTrailCache??={version:-1};
  if(c.version===revision&&dist(c,cam)<3)return c.mesh;
  if(c.mesh)renderer.gl.deleteBuffer(c.mesh.b);
  c.version=revision;c.x=cam.x;c.z=cam.z;
  let m=meshFor(cam);c.mesh=m.v.length?renderer.buffer(m):null;return c.mesh;
 }
 return {step,buffer,meshFor};
})();
