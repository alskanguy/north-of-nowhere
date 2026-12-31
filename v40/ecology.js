/* A bounded, deterministic wildlife routine. Daily territory shifts and
   temporary alerts do not change species, resource IDs, or harvest rules. */
'use strict';
const isPredator=a=>a.name==='Wolf'||a.name.includes('bear');
const animalSeed=id=>Array.from(id||'animal').reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
function windAt(state){
 // The same fictional wind direction holds for a whole game day.
 const a=(state.day*.79+Math.sin(state.day*.23)*1.75+1.1)%TAU;
 const speed=/storm/i.test(state.weather)?1:/wind/i.test(state.weather)?.85:/rain|snow/i.test(state.weather)?.52:.30;
 return {x:Math.sin(a),z:Math.cos(a),speed};
}
function windLabel(state){
 const w=windAt(state),dir=['N','NE','E','SE','S','SW','W','NW'][Math.round((Math.atan2(-w.x,w.z)+TAU)/TAU*8)%8];
 return 'Wind from '+dir;
}
function animalTerritory(a,state){
 const id=animalSeed(a.id),angle=(id%628)/100+state.day*.39;
 const roam=isPredator(a)?11:a.name==='Moose'?9:6;
 const shift=state.season===2?6:state.season===1?4:2;
 return {x:clamp((a.homeX??a.x)+Math.sin(angle)*roam+Math.sin(id)*shift,-REGION_LIMIT+4,REGION_LIMIT-4),
 z:clamp((a.homeZ??a.z)+Math.cos(angle)*roam+Math.cos(id)*shift,-REGION_LIMIT+4,REGION_LIMIT-4)};
}
function wildlifeIntent(a,state,camera,keys={},others=[]){
 const info=animalInfo(a),id=animalSeed(a.id),angle=(id%628)/100,dx=a.x-camera.x,dz=a.z-camera.z,d=Math.hypot(dx,dz),wind=windAt(state);
 let scent=d>0?(dx*wind.x+dz*wind.z)/d:1;
 const quiet=keys.shift?5:0,base=info.alert+quiet;
 const smell=(a.name==='Grouse'?0:Math.max(0,scent-.35)*wind.speed*7);
 const headingTo=p=>Math.atan2(p.x-a.x,p.z-a.z);
 if(d<base+smell)return {activity:'flee',speed:info.speed,heading:Math.atan2(dx,dz)};
 if(!isPredator(a)){
  let p=others.find(p=>p!==a&&isPredator(p)&&dist(p,a)<9&&wildlifePresent(p,state));
  if(p)return {activity:'flee',speed:info.speed*.85,heading:Math.atan2(a.x-p.x,a.z-p.z)};
 }
 if(d<base+smell+2.1)return {activity:'alert',speed:0,heading:headingTo(camera)};
 // Quiet, staggered cycles: dawn and evening favor feeding; midday and
 // late night include bedding. Compressed game time advances with play.
 let phase=(state.hour+(id%100)*.035)%24,slot=Math.floor(state.hour*1.6+(id%13))%7;
 const t=animalTerritory(a,state),atHome=dist(a,t)<3.3;
 const bank=streamX(a.z),side=a.x>=bank?1:-1;
 const nearCreek=Math.abs(a.x-bank)<11&&Math.abs(a.x-bank)>3.2;
 if(!isPredator(a)&&state.season!==2&&nearCreek&&(slot===1||slot===5)){
  let p={x:bank+side*3.8,z:a.z};
  if(Math.abs(a.x-p.x)>.62)return {activity:'water',speed:.38,heading:headingTo(p)};
  return {activity:'drink',speed:0,heading:headingTo({x:bank,z:a.z})};
 }
 if(phase>10.5&&phase<15.7||phase>22.1||phase<3.5){
  if(slot!==3)return {activity:'bed',speed:0,heading:a.heading||angle};
 }
 if(slot===0||slot===2||slot===4){
  if(!isPredator(a)||slot===2)return {activity:isPredator(a)?'rest':'browse',speed:0,heading:a.heading||angle};
 }
 if(isPredator(a)){
  const prey=others.find(p=>p!==a&&!isPredator(p)&&dist(p,a)<13&&wildlifePresent(p,state));
  if(prey)return {activity:'patrol',speed:.54,heading:headingTo(prey)};
 }
 const goal=atHome?{x:t.x+Math.sin(angle+state.hour*.55)*4,z:t.z+Math.cos(angle+state.hour*.55)*4}:t;
 return {activity:'walk',speed:dist(a,goal)<.24?0:isPredator(a)?.61:.42,heading:headingTo(goal)};
}
function turnAnimal(from,to,dt){
 let delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
 return from+clamp(delta,-dt*3.1,dt*3.1);
}
function seekAnimalStep(a,heading,speed,dt,barriers){
 if(speed<=0)return false;
 for(let n of [0,1,-1,2,-2,3,-3]){
  if(wildlifeStep(a,heading+n*PI/9,speed*dt,barriers))return true;
 }
 return false;
}
function animalPose(a,t){
 const idle=a.activity==='bed'||a.activity==='rest',feed=a.activity==='browse'||a.activity==='drink';
 return {lower:idle?.24:0,pitch:a.activity==='drink'?.72:feed?.43:idle?.09:a.activity==='alert'?-.08:.025*Math.sin(t*2.5),
 stride:a.gait??(a.running?t*11:t*3+a.x*.5),motion:a.moving===false?0:a.running?1:.55};
}
function pitchHead(vertices,start,end,angle,h,l,bodyY){
 if(!angle)return;
 const py=bodyY+h*.16,pz=l*.18,cs=Math.cos(angle),sn=Math.sin(angle);
 for(let i=start;i<end;i+=7){let y=vertices[i+1]-py,z=vertices[i+2]-pz;vertices[i+1]=py+y*cs-z*sn;vertices[i+2]=pz+y*sn+z*cs}
}
