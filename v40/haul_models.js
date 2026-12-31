/* Hand-built freight gear. All geometry and tow history are display-only. */
'use strict';
const haulModels = (() => {
 const ash=color('bd8b50'), birch=color('edc88c'), oak=color('88512d'),
       iron=color('424e51'), leather=color('503326'), line=color('d2b684'),
       brass=color('e5b35d'), vermilion=color('f26725'), wax=color('eee0be'),
       wool=color('54695e'), felt=color('354941');
 const sleds=[], tows=new WeakMap();

 // A sewn bag with a broad soft base, gathered neck, tag and cinch cord.
 function sack(m,x,y,z,r,h,angle,cloth){
  const cs=Math.cos(angle),sn=Math.sin(angle);
  const point=(i,w,v)=>{
   const a=i*TAU/7,u=r*w*Math.cos(a),b=r*w*.76*Math.sin(a);
   return [x+u*cs+b*sn+r*.16*v,y+h*v,z+b*cs-u*sn];
  };
  const ring=(w,v)=>Array.from({length:7},(_,i)=>point(i,w*(i%2?.94:1.04),v));
  const sections=[ring(.64,0),ring(1,.25),ring(.89,.61),ring(.19,.86),ring(.36,.98)];
  for(let j=0;j<4;j++)for(let i=0;i<7;i++){
   let k=(i+1)%7,a=sections[j],b=sections[j+1];
   m.quad(a[i],a[k],b[k],b[i],tint(cloth,(.95+.055*(i%3))*(j===0?.78:1)));
   if(j===3)m.tri(b[i],b[k],[x+r*.16,y+.94*h,z],tint(cloth,.72));
  }
  m.cone(x+r*.14,y+h*.82,z,r*.27,r*.24,h*.07,leather,7);
  m.box(x+r*.14,y+h*.65,z+r*.255,.074,.13,.018,vermilion);
 }

 function pennant(m,x,y,z,angle,span){
  const cs=Math.cos(angle),sn=Math.sin(angle);
  const p=(u,v,b)=>[x+cs*u+sn*b,y+v,z+sn*u-cs*b];
  const a=p(0,0,0),b=p(0,-.30,0),c=p(span*.34,-.045,.08),d=p(span*.34,-.27,.08),
        e=p(span*.46,-.04,.065),f=p(span*.46,-.24,.065),g=p(span,-.18,-.04);
  m.quad(a,b,d,c,vermilion);m.quad(c,d,f,e,wax);m.tri(e,f,g,vermilion);
 }

 function field(m,x,z,remainingLb){
  if(!(remainingLb>0))return;
  const positions=[[0,.14],[-.44,-.15],[.41,-.23],[-.06,-.47],[.49,.22],[-.49,.31]];
  const count=Math.min(positions.length,Math.ceil(remainingLb/55));
  const fill=clamp(Math.sqrt(remainingLb/(55*count)),.52,1);
  for(let i=0;i<count;i++){
   const X=x+positions[i][0],Z=z+positions[i][1];
   sack(m,X,ground(X,Z)-.015,Z,.24*fill,(.53+.05*(i%3))*fill,i*2.27,i%2?wax:tint(wax,.87));
  }
  const px=x+.16,pz=z-.05,y=ground(px,pz);
  m.cone(px,y-.09,pz,.035,.025,2.28,ash,6,7);
  m.cone(px,y+2.16,pz,.035,.031,.06,iron,6);
  pennant(m,px,y+2.15,pz,-.28,.71);
  pennant(m,px,y+1.78,pz,1.47,.46);
 }

 function frame(m,x,y,z){
  // External spruce frame leaning beside the cabin wall.
  for(const side of [-1,1]){
   let a=side*.225;
   m.beam([x+a,y,z+.12],[x+a,y+1.04,z-.07],.027,ash,6,7);
   m.beam([x+a,y+.08,z+.12],[x+a,y+.08,z+.38],.024,oak,5,7);
   m.beam([x+a,y+.34,z+.08],[x+a,y+.08,z+.37],.014,leather,4);
  }
  for(let v of [.12,.48,.96])m.beam([x-.27,y+v,z+.12-v*.18],[x+.27,y+v,z+.12-v*.18],.024,birch,6,7);
  m.box(x,y+.077,z+.23,.49,.035,.32,ash,7);
  m.box(x,y+.37,z+.08,.37,.46,.12,wool);
  m.box(x,y+.25,z+.18,.53,.13,.10,felt);
  for(const side of [-1,1]){
   const X=x+.115*side;
   m.beam([X,y+.93,z-.02],[X,y+.71,z+.22],.041,leather,5);
   m.beam([X,y+.71,z+.22],[X+.06*side,y+.34,z+.24],.036,leather,5);
   m.box(X+.048*side,y+.41,z+.237,.079,.063,.043,brass);
  }
 }

 // Formed runners with upturned tips, metal shoe, slatted deck and tied canvas.
 // Local positive Z is the bow. Only the different load silhouettes are cached.
 function sled(cargo){
  const n=clamp(Math.ceil(cargo/45),0,4);
  if(sleds[n])return sleds[n];
  const m=new Mesh();
  for(const sign of [-1,1]){
   let x=sign*.30;
   let rail=[[-.96,.035],[.65,.035],[.81,.073],[.97,.186],[1.035,.34]];
   for(let i=1;i<rail.length;i++){
    let [a,h]=rail[i-1],[b,k]=rail[i];
    for(let side of [-1,1]){
     let X=x+side*.036;
     m.quad([X,h-.029,a],[X,h+.038,a],[X,k+.038,b],[X,k-.029,b],ash,7);
     m.quad([X,h-.032,a],[X,h-.012,a],[X,k-.012,b],[X,k-.032,b],iron);
    }
    m.quad([x-.036,h+.038,a],[x+.036,h+.038,a],[x+.036,k+.038,b],[x-.036,k+.038,b],birch,7);
   }
   for(let z of [-.78,-.12,.59]){
    m.box(x,.068,z,.061,.33,.067,oak,7);
    m.box(x,.34,z,.073,.042,.076,line);
   }
   m.box(x,.379,-.086,.068,.048,1.62,ash,7);
  }
  for(let z of [-.78,-.12,.59])m.box(0,.155,z,.71,.044,.084,oak,7);
  for(let i=-2;i<=2;i++)m.box(i*.12,.198,-.075,.108,.033,1.56,i%2?ash:birch,7);
  m.box(0,.303,1.035,.69,.073,.07,oak,7);
  m.box(0,.24,-.82,.59,.127,.046,oak,7);
  // Rolled wool cover and leather keeper loops across the bow.
  m.beam([-.28,.335,.584],[.28,.335,.584],.099,wool,8);
  for(let x of [-.196,.166])m.beam([x,.335,.584],[x+.03,.335,.584],.104,leather,8);
  for(let i=0;i<n;i++){
   let x=(i===n-1&&n%2)?0:i%2?.133:-.133,z=i<2?-.43:.13;
   sack(m,x,.232,z,.147,.46+(i%2)*.055,.43*i,wax);
  }
  for(let z of [-.43,.13]){
   let loaded=n>(z<0?0:2);
   if(!loaded)continue;
   m.box(0,.612,z,.43,.022,.05,leather);
   for(let side of [-1,1])m.beam([side*.20,.62,z],[side*.30,.412,z],.022,leather,4);
   m.box(.07,.635,z,.061,.012,.065,brass);
  }
  return sleds[n]=m.v;
 }

 function ground(x,z){
  if(bridgeHere(x,z))return .50;
  return Math.max(-.26,height(x,z));
 }
 function place(m,x,z,fx,fz,load){
  const verts=sled(load);
  // Tilt the runners to the ground without stretching the sled on a grade.
  const front=ground(x+.69*fx,z+.69*fz),rear=ground(x-.87*fx,z-.87*fz);
  const pitch=Math.atan2(front-rear,1.56),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const y=Math.max(ground(x,z),mix(rear,front,.87/1.56))+.012;
  for(let i=0;i<verts.length;i+=7){
   let u=verts[i],v=verts[i+1],w=verts[i+2],b=w*cp-v*sp;
   m.v.push(x+fz*u+fx*b,y+v*cp+w*sp,z-fx*u+fz*b,verts[i+3],verts[i+4],verts[i+5],verts[i+6]);
  }
  return [x+fx*(1.035*cp-.34*sp),y+1.035*sp+.34*cp,z+fz*(1.035*cp-.34*sp)];
 }

 function stored(m,state){
  const x=world.build.x,z=world.build.z;
  if(state.freightSled&&!state.sledHitched)place(m,x+2.09,z+4.37,1,0,0);
  if(state.packFrame)frame(m,x+2.38,ground(x+2.38,z+3.51),z+3.51);
 }

 function towed(m,state,cam,t,loadLb){
  if(!state.freightSled||!state.sledHitched){tows.delete(state);return}
  let trail=tows.get(state),span=2.72;
  if(!trail||t<trail.t||t-trail.t>3||dist(trail.last,cam)>4){
   // Seed behind the tow point once. Looking around never rotates a parked sled.
   let rear={x:cam.x-Math.sin(cam.yaw)*span,z:cam.z+Math.cos(cam.yaw)*span};
   trail={points:[rear,{x:cam.x,z:cam.z}],last:{x:cam.x,z:cam.z},x:rear.x,z:rear.z,t};
   tows.set(state,trail);
  }
  let path=trail.points,dt=clamp(t-trail.t,0,.33);
  trail.t=t;
  if(dist(path[path.length-1],cam)>.115)path.push({x:cam.x,z:cam.z});
  let target=cam,left=span;
  for(let i=path.length-1;i>=0;i--){
   let prev=path[i],d=dist(prev,target);
   if(d>=left){
    let f=left/d;
    target={x:mix(target.x,prev.x,f),z:mix(target.z,prev.z,f)};
    if(i)path.splice(0,i);
    break;
   }
   left-=d;target=prev;
  }
  // Swing around a tight turn instead of dragging the model through the player.
  // Polar interpolation keeps a minimum separation even in a complete reversal.
  let dx=cam.x-trail.x,dz=cam.z-trail.z,d=Math.hypot(dx,dz);
  let angle=Math.atan2(dx,dz),want=dist(cam,target);
  if(want>1.86){
   let delta=Math.atan2(cam.x-target.x,cam.z-target.z)-angle;
   delta=Math.atan2(Math.sin(delta),Math.cos(delta));
   angle+=clamp(delta*(1-Math.exp(-dt*15)),-dt*5,dt*5);
   d=mix(d,want,1-Math.exp(-dt*15));
  }
  let fx=Math.sin(angle),fz=Math.cos(angle);
  d=clamp(d,1.67,span+.35);
  trail.x=cam.x-d*fx;trail.z=cam.z-d*fz;
  trail.last.x=cam.x;trail.last.z=cam.z;
  let bow=place(m,trail.x,trail.z,fx,fz,Math.max(0,loadLb||0));
  const waist=[cam.x-fx*.26,ground(cam.x,cam.z)+.93,cam.z-fz*.26];
  for(let s of [-1,1]){
   let start=[bow[0]+s*.26*fz,bow[1],bow[2]-s*.26*fx];
   let mid=[mix(start[0],waist[0],.5),mix(start[1],waist[1],.5)-.072,mix(start[2],waist[2],.5)];
   m.beam(start,mid,.012,line,4);m.beam(mid,waist,.012,line,4);
  }
 }
 return {field,stored,towed};
})();
function drawFieldBags(m,x,z,remainingLb){haulModels.field(m,x,z,remainingLb)}
function drawHaulingGear(m,state){haulModels.stored(m,state)}
function drawTowedSled(m,state,cam,t,loadLb){haulModels.towed(m,state,cam,t,loadLb)}
