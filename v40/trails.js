/* Snow travel. Only the compact step records are saved. Each entry is
   [east cm, south cm, bearing in centiradians, signed print type]. */
'use strict';
const snowTracks=(()=>{
 const limit=1536, stride={Moose:1.00,Deer:.74,Wolf:.64,'Black bear':.75,'Brown bear':.89};
 const speciesPrint={Moose:3,Deer:4,Wolf:5,'Black bear':6,'Brown bear':6};
 const hasSnow=state=>state.season===2||state.snowpack>0;
 const cell=(x,z)=>(x+256)*512+z+256;
 const index=new Map(),actors=new Map(),geometry=new WeakMap();
 let owner=null,records=null,revision=0,now=0,lastWild=-1;
 function addToIndex(mark){
  let key=cell(Math.round(mark[0]/100),Math.round(mark[1]/100));
  let bin=index.get(key);
  if(!bin)index.set(key,bin=[]);
  bin.push(mark);
 }
 function useState(state){
  if(owner===state&&records===state.snowTracks)return;
  owner=state;records=state.snowTracks??={steps:[],game:{}};
  index.clear();actors.clear();lastWild=-1;revision++;
  for(let row of records.steps)addToIndex(row);
 }
 function newDay(state){
  // Reset the gait when wildlife reposition for the day, even in clear weather.
  actors.clear();lastWild=-1;
  if(!hasSnow(state)||state.weather==='Winter storm'||/snow/i.test(state.weather)){
   delete state.snowTracks;records=null;owner=null;index.clear();revision++;
  }
 }
 function factor(x,z){
  if(!hasSnow(s))return 1;
  useState(s);
  // Do not count the player's two newest footfalls. A fresh outbound trail
  // only becomes an advantage when retracing it or crossing an older trail.
  let cx=Math.round(x),cz=Math.round(z),strength=0,steps=records.steps;
  for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
   let bin=index.get(cell(i,j));if(!bin)continue;
   for(let r of bin){
    if(r===steps[steps.length-1]||r===steps[steps.length-2])continue;
    let dx=r[0]*.01-x,dz=r[1]*.01-z,d2=dx*dx+dz*dz;
    if(d2<1){strength+=(1-d2)*.115;if(strength>=.55)return .45}
   }
  }
  return 1-strength;
 }
 function uncovered(state,x,z){
  if(waterHere(x,z)||bridgeHere(x,z)||state.cabin&&cabinInterior(x,z)||workshopInterior(x,z,state))return false;
  if(!state.cabin&&Math.abs(x-world.camp.x)<1.5&&Math.abs(z-world.camp.z)<1.8)return false;
  for(let site of remoteSites){
   let stage=state.remoteCamps[site.id]?.stage;
   if((stage==='tent'||stage==='cabin')&&Math.abs(x-site.x)<2.1&&Math.abs(z-site.z)<2.4)return false;
  }
  return true;
 }
 function walk(state,id,actor,length,kind){
  let prev=actors.get(id),x=actor.x,z=actor.z;
  if(!prev||actor.jump>.01){actors.set(id,{x,z,side:1});return}
  let dx=x-prev.x,dz=z-prev.z,d=Math.hypot(dx,dz);
  if(d<length)return;
  // Never draw a path across the map after a rescue, sleep or fast relocation.
  if(d>3.5){prev.x=x;prev.z=z;return}
  dx/=d;dz/=d;
  let bearing=Math.round(Math.atan2(dx,dz)*100);
  let marks=kind<=2?records.steps:(records.game[id]??=[]);
  while(d>=length){
   prev.x+=dx*length;prev.z+=dz*length;prev.side=-prev.side;d-=length;
   if(!uncovered(state,prev.x,prev.z))continue;
   let r=[Math.round(prev.x*100),Math.round(prev.z*100),bearing,kind*prev.side];
   marks.push(r);
   if(kind<=2){
    addToIndex(r);
    if(marks.length>limit){
     let old=marks.shift(),k=cell(Math.round(old[0]/100),Math.round(old[1]/100)),bin=index.get(k);
     bin.shift();if(!bin.length)index.delete(k);
    }
   }else if(marks.length>26)marks.shift();
   revision++;
  }
 }
 function step(state,camera,seconds){
  now=seconds;
  if(!hasSnow(state))return;
  useState(state);
  let shoes=state.snowshoesEquipped&&state.gear?.snowshoes&&(state.wear?.snowshoes??100)>0;
  walk(state,'player',camera,shoes?.84:.72,shoes?2:1);
  if(now-lastWild<.20)return;
  lastWild=now;
  for(let a of world.wildlife){
   let kind=speciesPrint[a.name];
   if(!kind)continue;
   if(Math.abs(a.x-camera.x)>48||Math.abs(a.z-camera.z)>48||!wildlifeAvailable(a,state)){actors.delete(a.id);continue}
   walk(state,a.id,a,stride[a.name],kind);
  }
 }
 // Interpolate the actual two terrain triangles under each print. The local
 // height function alone diverges from the rendered mesh on the outer slopes.
 function surface(x,z){
  let spacing=2;
  if(Math.max(Math.abs(x),Math.abs(z))>=148){
   let X=Math.floor(x/4)*4+2,Z=Math.floor(z/4)*4+2;
   spacing=Math.abs(X-streamX(Z))<9?1:4;
  }
  let X=Math.floor(x/spacing)*spacing,Z=Math.floor(z/spacing)*spacing,u=(x-X)/spacing,v=(z-Z)/spacing;
  let a=height(X,Z),c=height(X+spacing,Z+spacing);
  let b=u>v?height(X+spacing,Z):height(X,Z+spacing);
  let y=a*(1-Math.max(u,v))+c*Math.min(u,v)+b*Math.abs(u-v);
  // Trails and footpaths sit slightly above the terrain.
  if((z<2&&z>-46&&Math.abs(x-pathX(z))<1.3)||
     (x>33&&x<107&&Math.abs(z+40+(x-33)*10/74-3*Math.sin((x-33)*TAU/74))<.85)||
     regionalRoutes.some(route=>route.some((p,i)=>i&&pointSegmentDistance(x,z,route[i-1],p)<.9)))
   y=Math.max(y,height(x,z)+.038);
  return y+.014;
 }
 const blue=color('7e98ab'),shadow=color('597587'),edge=color('a9bdc9');
 function imprint(row){
  if(geometry.has(row))return geometry.get(row);
  let m=new Mesh(),k=Math.abs(row[3]),side=Math.sign(row[3]),angle=row[2]/100+side*(k<=2?.08:.036);
  let sn=Math.sin(angle),cs=Math.cos(angle),off=side*[0,.105,.17,.16,.092,.055,.15][k];
  let x=row[0]/100+cs*off,z=row[1]/100-sn*off;
  let ground=surface(x,z),slopeX=(surface(x+.10,z)-ground)*10,slopeZ=(surface(x,z+.10)-ground)*10;
  function at(lateral,along){
   let dx=lateral*cs+along*sn,dz=along*cs-lateral*sn;
   return [x+dx,ground+dx*slopeX+dz*slopeZ,z+dz];
  }
  function pad(cx,cz,w,l,taper=1,col=blue){
   let a=at(cx-w*.58,cz-l),b=at(cx+w*.58,cz-l),c=at(cx+w,cz-.26*l),d=at(cx+w*taper,cz+.55*l),e=at(cx,cz+l),f=at(cx-w*taper,cz+.55*l),g=at(cx-w,cz-.26*l);
   m.quad(a,b,c,g,shadow);m.quad(g,c,d,f,col);m.tri(f,d,e,edge);
  }
  if(k===1){pad(0,.051,.064,.106);pad(0,-.103,.052,.045)}
  else if(k===2){pad(0,.035,.109,.224);m.tri(at(-.064,-.188),at(.064,-.188),at(0,-.32),blue)}
  else if(k===3||k===4){
   let w=k===3?.048:.033,l=k===3?.104:.072;
   for(let side of [-1,1])pad(side*w*1.07,0,w,l,.64,shadow);
  }else{
   let size=k===5?.064:.108;
   pad(0,-.28*size,size*.83,size*.67,.84,shadow);
   for(let j of [-1.5,-.5,.5,1.5])pad(j*.5*size,(.87-Math.abs(j)*.24)*size,size*.215,size*.26,.8,shadow);
  }
  let v=new Float32Array(m.v);geometry.set(row,v);return v;
 }
 function buffer(renderer,state,camera){
  let cache=renderer.snowTrailCache??={mesh:null,at:-1,version:-1,x:0,z:0};
  function clear(){if(cache.mesh)renderer.gl.deleteBuffer(cache.mesh.b);cache.mesh=null}
  if(!hasSnow(state)){clear();cache.version=-1;return null}
  useState(state);
  if(cache.version>=0&&now-cache.at<.24&&now>=cache.at&&cache.owner===state&&cache.record===records)return cache.mesh;
  if(cache.version===revision&&Math.hypot(camera.x-cache.x,camera.z-cache.z)<5)return cache.mesh;
  clear();cache.owner=state;cache.record=records;cache.at=now;cache.version=revision;cache.x=camera.x;cache.z=camera.z;
  let m=new Mesh();
  function draw(rows){
   let visible=0;
   for(let i=rows.length-1;i>=0&&visible<160;i--){
    let row=rows[i],dx=row[0]*.01-camera.x,dz=row[1]*.01-camera.z;
    if(dx*dx+dz*dz>26*26)continue;
    let v=imprint(row);for(let j=0;j<v.length;j++)m.v.push(v[j]);visible++;
   }
  }
  draw(records.steps);for(let rows of Object.values(records.game))draw(rows);
  if(m.v.length)cache.mesh=renderer.buffer(m);
  return cache.mesh;
 }
 return {step,newDay,factor,buffer};
})();
function trailStep(state,cam,nowSeconds){snowTracks.step(state,cam,nowSeconds)}
function trailDay(state){snowTracks.newDay(state)}
function packedTrailFactor(x,z){return snowTracks.factor(x,z)}
function trailBuffer(renderer,state,cam){return snowTracks.buffer(renderer,state,cam)}
