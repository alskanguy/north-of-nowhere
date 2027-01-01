/* Living wilderness: seasonal simulation, interactive fishing, homestead projects. */
'use strict';
const species={
 Deer:{size:[.9,1.8,2],meat:[5,9],hide:1,respawn:3,alert:5,speed:2.8,col:'96764e'},
 Moose:{size:[1.45,2.75,3.1],meat:[18,27],hide:3,respawn:7,alert:5,speed:2.1,col:'524235'},
 'Black bear':{size:[1.25,1.45,2.0],meat:[10,16],hide:2,respawn:6,alert:5,speed:2.1,col:'292b29'},
 'Brown bear':{size:[1.65,1.9,2.55],meat:[14,21],hide:3,respawn:8,alert:7,speed:2.3,col:'68513a'},
 Wolf:{size:[.68,1.02,1.75],meat:[3,5],pelt:2,respawn:5,alert:8,speed:3.3,col:'777b75'},
 Hare:{size:[.38,.55,.64],meat:[1,2],pelt:1,respawn:2,alert:5,speed:2.8,col:'94917d'},
 Grouse:{size:[.43,.48,.65],meat:[1,2],respawn:2,alert:4,speed:2.4,col:'8a795d'}
};
const projects={
 woodshed:{name:'Woodshed',sites:[{x:7.5,z:-5},{x:3,z:4}],cost:{logs:12,sup:3},hours:5},
 workshop:{name:'Workshop',sites:[{x:1,z:-19},{x:11,z:-9}],cost:{logs:20,stone:8,sup:6},hours:8},
 greenhouse:{name:'Greenhouse',sites:[{x:9,z:-18},{x:8,z:-24}],cost:{logs:14,sup:7},hours:6},
 cistern:{name:'Rainwater cistern',sites:[{x:-11,z:0},{x:1,z:-12}],cost:{logs:8,stone:5,sup:4},hours:4}
};
const lake={x:122,z:-70,rx:15,rz:20},lakeFish={x:110,z:-55,type:'fish',id:'lakefish',name:'Willow Lake fishing shore'};
const discoveries=[{x:118,z:-43,id:'lookout',name:'Willow Lake overlook',type:'explore'},{x:-77,z:-67,id:'oldCabin',name:'Abandoned trapper cabin',type:'explore'},{x:86,z:73,id:'ridge',name:'South ridge lookout',type:'explore'},{x:44,z:-48,id:'tradepost',name:'Seasonal trading cache',type:'tradingpost'}];
function frontierDefaults(){return {projects:{},cisternWater:0,greenCrop:null,foodDrying:[],orders:[],discoveries:{},animalState:{},fishPressure:{},fishRecord:{},snowpack:0,weatherStreak:0,creekRise:0}}
function lakeDistance(x,z){return Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)}
function animalInfo(a){return species[a.name]||species.Deer}
function addFrontierWorld(terrain,forest,decor,water){
 const q=rng(197605),r=(a,b)=>a+q()*(b-a);
 for(let x=-148;x<148;x+=2)for(let z=-148;z<148;z+=2){if(x>=-110&&x<110&&z>=-110&&z<110)continue;let col=shade(C.grass,C.moss,.5+.5*Math.sin(x*.16+z*.12));if(lakeDistance(x+1,z+1)<1.25)col=shade(C.earth,C.stone,.4);terrain.quad([x,height(x,z),z],[x+2,height(x+2,z),z],[x+2,height(x+2,z+2),z+2],[x,height(x,z+2),z+2],tint(col,r(.87,1.13)),1)}
 for(let z=-148;z<148;z+=2){if(z>=-110&&z<110)continue;water.quad([streamX(z)-3.05,-.26,z],[streamX(z)+3.05,-.26,z],[streamX(z+2)+3.05,-.26,z+2],[streamX(z+2)-3.05,-.26,z+2],C.water,2)}
 for(let i=0;i<64;i++){let a=i*TAU/64,b=(i+1)*TAU/64;water.tri([lake.x,-.26,lake.z],[lake.x+Math.cos(a)*lake.rx,-.26,lake.z+Math.sin(a)*lake.rz],[lake.x+Math.cos(b)*lake.rx,-.26,lake.z+Math.sin(b)*lake.rz],C.water,2)}
 for(let i=0;i<260;i++){let x=r(-140,140),z=r(-140,140);if(Math.abs(x)<110&&Math.abs(z)<110||lakeDistance(x,z)<1.16||Math.abs(x-streamX(z))<5||dist({x,z},lakeFish)<5||discoveries.some(p=>dist({x,z},p)<5)||world.trees.some(p=>dist({x,z},p)<2.8))continue;let h=r(4,9),t={id:'frontiertree'+i,type:'tree',name:'Spruce',x,z,r:.48,h},m=new Mesh();spruce(m,x,z,h);t.vertices=m.v;for(let v of m.v)forest.v.push(v);world.trees.push(t);world.colliders.push(t)}
 for(let p of [lakeFish,...discoveries]){let y=height(p.x,p.z);decor.box(p.x,y,p.z,.13,1.5,.13,C.woodDark);decor.box(p.x,y+1.17,p.z,.83,.27,.14,C.wood)}
 cabin(decor,44,-51,true);
 // A trail from Eli's property to the trading cache and onward toward the lake.
 for(let i=0;i<100;i++){let a=i/100,b=(i+1)/100,x=mix(33,107,a),z=mix(-40,-50,a)+Math.sin(a*PI*2)*3,X=mix(33,107,b),Z=mix(-40,-50,b)+Math.sin(b*PI*2)*3;terrain.quad([x,height(x,z-.7)+.03,z-.7],[X,height(X,Z-.7)+.03,Z-.7],[X,height(X,Z+.7)+.03,Z+.7],[x,height(x,z+.7)+.03,z+.7],C.path,1)}
 const wildlife=[['Moose',-48,-43],['Moose',100,-63],['Black bear',38,-70],['Black bear',-58,44],['Brown bear',126,-87],['Wolf',-103,55],['Wolf',93,91],['Hare',16,8],['Hare',-14,28],['Hare',65,9],['Grouse',8,-29],['Grouse',-46,-7],['Grouse',73,-44]];
 for(let [i,[name,x,z]] of wildlife.entries())world.wildlife.push({id:'wild'+i,type:'hunt',name,x,z});
 for(let a of world.wildlife){a.homeX=a.x;a.homeZ=a.z;a.heading=0}
}
function wildlifePresent(a,state){let info=animalInfo(a),rec=state.animalState?.[a.id];if(state.carcasses[a.id]||state.used[a.id]===state.day||rec?.returnDay>state.day)return false;if(state.season===2&&a.name.includes('bear'))return false;if(state.season===2&&a.name==='Deer'&&((a.id.startsWith('deer')&&Number.isFinite(Number(a.id.slice(4)))?Number(a.id.slice(4)):a.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0))+state.day)%2!==0)return false;return true}
function wildlifeBarriers(){
 let sites=[{...world.camp,r:7},{x:30,z:-41,r:3.1},{x:44,z:-51,r:3.1}];
 if(s.cabin)sites.push({...world.build,r:4.5});
 if(s.smoke)sites.push({...world.smoke,r:2.3});
 for(let p of projectSolids(s))sites.push({...p,r:p.r+1});
 for(let p of remoteSites){
  let stage=s.remoteCamps[p.id]?.stage;
  if(p.abandoned||stage==='cabin'||stage==='tent')sites.push({...p,r:3.3});
  if(s.remoteCamps[p.id]?.smoker)sites.push({...smokerPoint(p),r:1.4});
 }
 return sites;
}
function wildlifeStep(a,heading,step,barriers){
 let x=a.x+Math.sin(heading)*step,z=a.z+Math.cos(heading)*step;
 if(Math.abs(x)>=REGION_LIMIT||Math.abs(z)>=REGION_LIMIT)return false;
 if(waterHere(x,z)){
  // Some old saves and rising creeks put an animal in shallow water.
  // Allow movement toward the nearest bank without letting it cross.
  if(!waterHere(a.x,a.z))return false;
  if(lakeDistance(a.x,a.z)<1?lakeDistance(x,z)<=lakeDistance(a.x,a.z):
     Math.abs(x-streamX(z))<=Math.abs(a.x-streamX(a.z)))return false;
 }
 // Animals initially placed inside an obstacle's buffer must be able to leave.
 for(let p of barriers){
  let d2=(p.x-x)**2+(p.z-z)**2;
  if(d2<p.r*p.r&&d2<=(p.x-a.x)**2+(p.z-a.z)**2)return false;
 }
 for(let p of world.colliders){
  let r=p.r+.42,dx=p.x-x;if(dx>r||dx< -r)continue;
  let dz=p.z-z;if(dz>r||dz< -r||s.felled[p.id])continue;
  let d2=dx*dx+dz*dz;
  if(d2<r*r&&d2<=(p.x-a.x)**2+(p.z-a.z)**2)return false;
 }
 a.x=x;a.z=z;a.heading=heading;return true;
}
const escapeAngles=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6];
function runFromShot(a,flight,dt,speed,barriers){
 // Follow the shoreline or skirt trees instead of running into them.
 // Short substeps also keep slower frame rates from skipping collisions.
 let length=speed*2.1*Math.min(dt,flight.seconds)*Math.min(1,.4+flight.seconds*.5);
 for(;length>0;length-=.4){
  let heading=Math.atan2(a.x-flight.x,a.z-flight.z),step=Math.min(.4,length),side=flight.side||1;
  for(let turn of escapeAngles){
   if(wildlifeStep(a,heading+turn*side*PI/6,step,barriers)){
    if(turn)flight.side=Math.sign(turn)*side;
    break;
   }
  }
 }
 flight.seconds-=dt;
}
function moveWildlife(dt,t){
 if(mode!=='play')return;
 let barriers=wildlifeBarriers();
 for(let [i,a] of world.wildlife.entries()){
  let rec=s.animalState[a.id];if(s.carcasses[a.id]){let c=s.carcasses[a.id];a.x=c.x??a.x;a.z=c.z??a.z;continue}
  if(!wildlifePresent(a,s))continue;
  if(rec?.flight&&rec.day===s.day-1&&s.hour<1.25)rec.day=s.day;
  if(!rec||rec.day!==s.day){
   let phase=i*2.399+s.day*.77;
   // Overnight animals keep their previous position. Respawned game
   // returns to its original territory rather than the harvested carcass.
   let keep=rec&&Number.isFinite(rec.x)&&Number.isFinite(rec.z)&&(!rec.returnDay||rec.returnDay<s.day);
   a.x=keep?rec.x:a.homeX+Math.cos(phase)*2;a.z=keep?rec.z:a.homeZ+Math.sin(phase)*2;
   if(waterHere(a.x,a.z)){
    let center=lakeDistance(a.x,a.z)<1?lake.x:streamX(a.z),bank=a.x>=center?.5:-.5;
    for(let j=0;j<34&&waterHere(a.x,a.z);j++)a.x+=bank;
   }
   rec=s.animalState[a.id]={day:s.day,x:a.x,z:a.z,heading:phase,returnDay:rec?.returnDay??0};
  }
  else{a.x=rec.x;a.z=rec.z}
  let info=animalInfo(a),d=dist(cam,a),pred=isPredator(a),ox=a.x,oz=a.z;
  let intent=wildlifeIntent(a,s,cam,keys,world.wildlife);
  if(pred&&d<3&&(!rec.warnAt||t-rec.warnAt>12)){rec.warnAt=t;s.hp=Math.max(1,s.hp-8);s.stamina=Math.max(0,s.stamina-12);toast(a.name+' startled you! Back away and give wildlife space.');}
  a.running=!!rec.flight||intent.activity==='flee';
  a.activity=rec.flight?'flee':intent.activity;
  if(rec.flight){
   runFromShot(a,rec.flight,dt,info.speed,barriers);
   if(rec.flight.seconds<=0)delete rec.flight;
  }else{
   let heading=a.running?intent.heading:turnAnimal(a.heading??rec.heading??intent.heading,intent.heading,dt);
   a.heading=heading;seekAnimalStep(a,heading,intent.speed,dt,barriers);
  }
  let delta=Math.hypot(a.x-ox,a.z-oz);
  a.moving=delta>.0003;a.gait=((a.gait||0)+delta*TAU/Math.max(.18,info.size[2]*.52))%TAU;
  rec.x=a.x;rec.z=a.z;rec.heading=a.heading;
 }
}
function wildlifeGeometry(m,a,down=false,t=0){
 let f=animalInfo(a),[w,h,l]=a.juvenile?f.size.map(v=>v*.56):f.size,y=height(a.x,a.z),col=color(f.col),heading=a.heading||0;
 if(down){m.ellipsoid(a.x,y+h*.18,a.z,l*.40,h*.17,w*.44,col,10,5);m.ellipsoid(a.x+l*.42,y+h*.13,a.z+.1,w*.25,h*.12,w*.27,tint(col,.8),8,4);return}
 let tmp=new Mesh(),x=0,z=0,bird=a.name==='Grouse',hare=a.name==='Hare',bear=a.name.includes('bear'),moose=a.name==='Moose',wolf=a.name==='Wolf',legs=bird?2:4,bodyY=h*(bear?.28:hare||bird?.23:.40);
 let pose=animalPose(a,t);bodyY=Math.max(h*.12,bodyY-h*pose.lower);
 // Species silhouettes: a tall moose shoulder, rounded bear hump, and wolf chest.
 tmp.ellipsoid(x,bodyY+h*.18,z,w*.48,h*.24,l*.40,col,12,6);
 if(moose){tmp.ellipsoid(0,bodyY+h*.28,l*.15,w*.40,h*.28,l*.22,tint(col,.91),12,6);}
 if(bear){tmp.ellipsoid(0,bodyY+h*.32,l*.15,w*.43,h*.18,l*.22,tint(col,.92),12,6);}
 if(wolf){tmp.ellipsoid(0,bodyY+h*.16,l*.24,w*.38,h*.24,l*.18,tint(col,.86),10,5);}
 if(hare){tmp.ellipsoid(0,bodyY+h*.10,-l*.19,w*.45,h*.19,l*.24,tint(col,.94),10,5);tmp.ellipsoid(0,bodyY+h*.14,-l*.43,w*.17,h*.10,l*.10,tint(col,1.25),8,4);}tmp.ellipsoid(x,bodyY+h*.22,z-l*.16,w*.43,h*.23,l*.23,tint(col,1.07),10,5);
 let neck=(bird||hare?h*.43:bear?h*.60:moose?h*.78:h*.66)-h*pose.lower;
 let headStart=tmp.v.length;
 tmp.ellipsoid(x,(bodyY+h*.14+neck)/2,l*.31,w*.31,Math.max(h*.13,(neck-bodyY+h*.06)/2),l*.18,tint(col,.87),10,5);
 tmp.ellipsoid(x,neck+h*.10,l*.43,w*.30,h*.13,l*.19,tint(col,1.12),10,5);tmp.ellipsoid(x,neck+h*.025,l*.59,w*(moose?.26:.20),h*(moose?.102:.073),l*(moose?.15:.11),tint(col,.69),10,5);
 if(!bird){tmp.ellipsoid(0,neck+h*.035,l*(moose?.71:.675),w*.135,h*.035,l*.035,color('272820'),8,4);}
 if(moose){tmp.ellipsoid(0,neck-h*.19,l*.36,w*.11,h*.15,l*.08,tint(col,.78),8,5);}
 if(bear){tmp.ellipsoid(0,neck+h*.003,l*.57,w*.23,h*.088,l*.14,tint(col,1.13),10,5);}if(bird)tmp.cone(0,neck+h*.045,l*.58,w*.09,.008,h*.05,color('a88751'),5);
 pitchHead(tmp.v,headStart,tmp.v.length,pose.pitch,h,l,bodyY);
 let stride=pose.stride;
 for(let side of [-1,1]){
  let headSide=tmp.v.length;
  tmp.ellipsoid(side*w*.23,neck+h*.14,l*.50,w*.046,h*.023,w*.05,color('171b18'),6,4);if(!bird){
   let ears=hare?h*.34:moose?h*.12:bear?h*.066:h*.105;
   if(bear||moose||hare){
    tmp.ellipsoid(side*w*(moose?.34:.26),neck+h*.19+ears*.45,l*.38,w*(moose?.16:.12),ears,w*.065,tint(col,.88),8,5);
    tmp.ellipsoid(side*w*(moose?.34:.26),neck+h*.19+ears*.43,l*.42,w*.075,ears*.65,w*.024,tint(col,.61),6,4);
   }else tmp.cone(side*w*.25,neck+h*.18,l*.40,w*.14,w*.024,ears,tint(col,.8),6);
  }
  if(moose&&!a.juvenile&&!familyCount(a,s)){tmp.beam([side*w*.20,neck+h*.20,l*.39],[side*w*.65,h*(1.05-pose.lower),l*.31],w*.075,tint(col,1.55));tmp.ellipsoid(side*w*.64,h*(.97-pose.lower),l*.32,w*.24,h*.035,l*.16,tint(col,1.55),8,4);for(let k=0;k<3;k++)tmp.beam([side*w*(.56+k*.095),h*(.97-pose.lower),l*.32],[side*w*(.64+k*.10),h*(1.07+.02*(k%2)-pose.lower),l*(.28+k*.09)],w*.035,tint(col,1.45),5)}
  pitchHead(tmp.v,headSide,tmp.v.length,pose.pitch,h,l,bodyY);
  for(let j=0;j<(legs===2?1:2);j++){
   let zz=(legs===2?0:j?-.22:.24)*l,phase=stride+j*PI+side;
   let step=Math.sin(phase)*l*(a.running?.20:.12)*pose.motion,lift=Math.max(0,Math.cos(phase))*h*(a.running?.15:.065)*pose.motion;
   let px=side*w*.30,wide=w*(bear?.15:moose?.10:.09),knee=[px,bodyY*.49+lift*.45,zz+step*.25+(j===1?-l*.025:l*.04)];
   tmp.beam([px,bodyY+h*.08,zz],knee,wide,tint(col,.83),6);
   tmp.beam(knee,[px,lift+h*.04,zz+step],wide*.66,tint(col,.69),5);
   tmp.ellipsoid(px,lift+h*.036,zz+step+l*.035,wide*(bear?1.10:.91),h*.036,wide*1.42,tint(col,.59),6,3);
  }
  if(bird){tmp.ellipsoid(side*w*.34,bodyY+h*.15,-l*.04,w*.16,h*.13,l*.31,tint(col,.75),8,5);for(let k=0;k<4;k++)tmp.beam([side*w*.40,bodyY+h*.20,l*(.07-k*.08)],[side*w*.34,bodyY+h*.11,l*(-.24-k*.028)],w*.025,tint(col,.65+.08*k),4)}
 }
 if(wolf)tmp.beam([0,bodyY+h*.12,-l*.3],[0,bodyY-h*.08,-l*.70],w*.15,col,6);
 if(bird)tmp.cone(0,bodyY+h*.35,-l*.34,w*.36,w*.07,h*.30,tint(col,.8),7);
 let cs=Math.cos(heading),sn=Math.sin(heading);for(let i=0;i<tmp.v.length;i+=7){let xx=tmp.v[i],zz=tmp.v[i+2];m.v.push(a.x+xx*cs+zz*sn,y+tmp.v[i+1],a.z-xx*sn+zz*cs,...tmp.v.slice(i+3,i+7))}
}
function projectPosition(k,state=s){let id=state.projects[k];return Number.isInteger(id)?layoutPoint38(k,state)||projects[k].sites[id]:null}
function projectSolids(state){return Object.keys(projects).map(k=>{let p=projectPosition(k,state);return p?{...p,kind:k,r:k==='workshop'?2.25:k==='greenhouse'?2.2:1.3}:null}).filter(Boolean)}
// Workshop geometry and player collision share the same floor plan.
function workshopInterior(x,z,state=s){let p=projectPosition('workshop',state);return !!p&&Math.abs(x-p.x)<1.7&&Math.abs(z-p.z)<2.05}
function workshopBlocked(x,z,state=s){
 let p=projectPosition('workshop',state);if(!p)return false;
 let dx=Math.abs(x-p.x),dz=z-p.z;
 if(dx>1.68&&dx<2.34&&Math.abs(dz)<2.59)return true;
 if(Math.abs(dz+2.25)<.34&&dx<2.34)return true;
 if(Math.abs(dz-2.25)<.34&&dx>.55&&dx<2.34)return true;
 // Workbench at the back of the room.
 return dx<1.40&&dz> -2.02&&dz< -1.10;
}
function workshopMesh(m,x,z){
 let y=height(x,z),floor=y+.46,front=z+2.25,back=z-2.25,top=y+2.82;
 for(let dx of [-1.68,1.68])for(let dz of [-1.95,1.95])m.box(x+dx,y-.16,z+dz,.38,.55,.38,C.woodDark);
 m.box(x,y+.24,z,4,.22,4.5,C.woodDark,7);
 for(let i=0;i<9;i++){let yy=y+.37+i*.27,c=tint(C.wood,.84+(i%4)*.055);
 m.beam([x-2.12,yy,back],[x+2.12,yy,back],.15,c,8,7);
 m.beam([x-2,yy,back-.12],[x-2,yy,front+.12],.15,c,8,7);
 m.beam([x+2,yy,back-.12],[x+2,yy,front+.12],.15,c,8,7);
 if(i<8){m.beam([x-2.12,yy,front],[x-.83,yy,front],.15,c,8,7);m.beam([x+.83,yy,front],[x+2.12,yy,front],.15,c,8,7)}
 else m.beam([x-2.12,yy,front],[x+2.12,yy,front],.15,c,8,7);
 }
 for(let dx of [-.79,.79])m.box(x+dx,floor,front,.12,2.10,.20,C.woodDark,7);
 m.box(x,floor+2.07,front,1.7,.14,.20,C.woodDark,7);
 let peak=top+1.25,f=front+.35,b=back-.35;
 m.quad([x-2.35,top,b],[x-2.35,top,f],[x,peak,f],[x,peak,b],C.roof,4);
 m.quad([x+2.35,top,b],[x+2.35,top,f],[x,peak,f],[x,peak,b],tint(C.roof,.9),4);
 m.tri([x-2,top,front],[x+2,top,front],[x,peak,front],C.wood);m.tri([x-2,top,back],[x+2,top,back],[x,peak,back],C.wood);
 m.box(x,y+.06,front+.35,1.65,.26,.7,C.woodDark,7);
 m.box(x,y+.18,front+.12,1.65,.24,.4,C.wood,7);
 // Interior workbench, tools and shelves, with a clear route through the doorway.
 for(let dx of [-1.05,1.05])for(let dz of [-1.82,-1.30])m.box(x+dx,floor,z+dz,.13,.78,.13,C.woodDark,7);
 m.box(x,floor+.78,z-1.55,2.5,.13,.74,C.wood,7);
 m.box(x-.67,floor+.91,z-1.55,.40,.12,.22,C.stone,7);
 m.beam([x+.48,floor+.96,z-1.73],[x+.97,floor+.96,z-1.36],.037,C.woodDark);
 m.box(x+.36,floor+.92,z-1.76,.24,.10,.20,C.stone,7);
 m.box(x,floor+1.48,z-2.04,2.4,.10,.35,C.woodDark,7);m.cone(x+1.02,floor+1.59,z-2.04,.10,.10,.24,color('f7d6a0'),8,9);m.cone(x+1.02,floor+1.83,z-2.04,.12,.08,.06,C.dark,8,7);
 for(let dx of [-.8,-.3,.35,.85])m.box(x+dx,floor+1.58,z-2.04,.24,.23,.24,tint(C.wood,1.15),7);
}
function frontierTargets(){let a=[lakeFish,...discoveries.filter(p=>p.id!=='oldCabin')];for(let [k,p] of Object.entries(projects)){if(!s.cabin)continue;let built=projectPosition(k);if(built)a.push(point(built,k,p.name,k));else for(let [i,site] of (layoutPoint38(k)?[layoutPoint38(k)]:p.sites).entries())a.push({...point(site,k,p.name+' site '+(i+1),k+'site'+i),site:i})}return a}
function renderFrontierProjects(m,state){for(let [k,p] of Object.entries(projects)){let b=projectPosition(k,state);if(!b){if(!state.cabin)continue;for(let site of (layoutPoint38(k,state)?[layoutPoint38(k,state)]:p.sites)){let y=height(site.x,site.z);for(let dx of [-.45,.45])m.box(site.x+dx,y,site.z,.10,.58,.1,C.woodDark)}continue}let {x,z}=b,y=height(x,z);
 if(k==='workshop')workshopMesh(m,x,z);
 if(k==='woodshed'){for(let dx of [-1.4,1.4])for(let dz of [-1,1])m.box(x+dx,y,z+dz,.16,2,.16,C.woodDark);m.box(x,y+2,z,3.1,.15,2.3,C.roof,4);m.box(x,y,z-1,3,.15,.17,C.woodDark);woodPile(m,x,z,Math.min(state.wood,24))}
 if(k==='cistern'){for(let dx of [-.65,.65])for(let dz of [-.65,.65])m.box(x+dx,y,z+dz,.18,.45,.18,C.woodDark);m.cone(x,y+.44,z,.82,.87,1.28,color('667c78'),14,7);m.cone(x,y+1.7,z,.87,.38,.26,C.roof,14,7);m.box(x+.72,y+.65,z,.35,.12,.12,C.stone)}
 if(k==='greenhouse'){m.box(x,y,z,4,.12,4,C.earth);for(let dx of [-1.9,1.9]){m.box(x+dx,y+.10,z,.085,.75,3.75,color('729a95'));m.box(x+dx,y+1.84,z,.12,.10,3.9,C.wood)}for(let dx of [-1.9,1.9])for(let dz of [-1.9,0,1.9])m.box(x+dx,y,z+dz,.12,2.05,.12,C.woodDark);for(let dz of [-1.9,0,1.9]){m.beam([x-1.9,y+2,z+dz],[x,y+3,z+dz],.065,C.wood);m.beam([x,y+3,z+dz],[x+1.9,y+2,z+dz],.065,C.wood)}for(let dx of [-1.9,0,1.9])m.beam([x+dx,y+(dx===0?3:2),z-1.9],[x+dx,y+(dx===0?3:2),z+1.9],.065,C.wood);for(let dx of [-1,1]){m.box(x+dx,y+.13,z,.72,.27,3.2,C.earth);if(state.greenCrop)for(let i=0;i<6;i++)m.cone(x+dx,y+.4,z-1.3+i*.52,.19,.02,state.day-state.greenCrop.day>=5?.55:.22,C.lightNeedles,6)}}
 }}
function projectActions(t){
 let k=t.type,p=projects[k],built=projectPosition(k);if(!built){let cost=Object.entries(p.cost).map(([a,b])=>b+' '+LABEL[a]).join(' · ');return [action('Build '+p.name.toLowerCase()+' here','Choose this site or inspect the alternate site before building.',cost+' · '+p.hours+' h',()=>s.cabin&&Object.entries(p.cost).every(([a,b])=>s[a]>=b)&&s.stamina>15,()=>{for(let [a,b] of Object.entries(p.cost))s[a]-=b;s.projects[k]=t.site;recoverBuildPosition(k);advance(p.hours,1.25);xp('Woodcraft',65);return p.name+' completed at site '+(t.site+1)+'.'},'🏗️')]}
 if(k==='woodshed')return [action('Split a cord of firewood','Use the covered splitting area to process timber in batches.','8 logs · 2 h',()=>s.logs>=8&&s.stamina>12,()=>{s.logs-=8;let n=32+boost('Woodcraft')*2;s.wood+=n;advance(2,1.3);xp('Woodcraft',32);return 'Stacked '+n+' firewood under cover.'},'🪵')];
 if(k==='workshop')return [...(layoutActive38()?[lightAction38('workshop')]:[]),action('Step outside','Leave the workshop through its front doorway.','No time',()=>workshopInterior(cam.x,cam.z)||workshopBlocked(cam.x,cam.z),()=>{moveOutsideWorkshop();resume();return 'Stepped outside the workshop.'},'🚪'),action('Service all owned tools','Restore worn equipment in one session.','3 supplies · 2 h',()=>s.sup>=3&&(s.axe&&s.axeCondition<100||Object.values(s.wear).some(n=>n<100)),()=>{s.sup-=3;if(s.axe)s.axeCondition=100;for(let k in s.wear)s.wear[k]=100;advance(2);xp('Crafting',45);return 'Tools and equipment serviced.'},'🛠️'),...crafting()];
 if(k==='cistern')return [action('Fill carried containers','Draw collected rainwater into your carried supply.','10 min · '+s.cisternWater+'/200 stored',()=>s.cisternWater>0&&s.water<carryWaterCapacity()&&s.season!==2,()=>{let q=Math.min(s.cisternWater,carryWaterCapacity()-s.water);s.cisternWater-=q;s.water+=q;advance(10/60);return 'Drew '+q+' water.'},'💧'),action('Pour into cistern','Store extra carried water; cistern is unavailable when frozen.','15 min',()=>s.water>0&&s.cisternWater<200&&s.season!==2,()=>{let q=Math.min(s.water,200-s.cisternWater);s.water-=q;s.cisternWater+=q;advance(.25);return 'Stored '+q+' water.'},'🛢️')];
 let c=s.greenCrop;return !c?[action('Plant protected vegetables','Grow potatoes, carrots, onions and peas into autumn. Crops freeze in winter.','2 seeds · 1 supply · 1.5 h',()=>s.season!==2&&s.seeds>=2&&s.sup>=1,()=>{s.seeds-=2;s.sup--;s.greenCrop={day:s.day,care:0,last:-1};advance(1.5);xp('Gardening',25);return 'Planted protected vegetables.'},'🌱')]:[action('Water and tend','Improve the greenhouse harvest.','1 water · 30 min · once daily',()=>s.season!==2&&s.water>0&&c.last!==s.day,()=>{s.water--;c.last=s.day;c.care=Math.min(5,c.care+1);advance(.5);xp('Gardening',12);return 'Tended greenhouse crop.'},'💧'),action('Harvest protected crop','Ready after five days.','1 h',()=>s.season!==2&&s.day-c.day>=5,()=>{let n=8+c.care*2+boost('Gardening');let result=gardenHarvest(n);s.seeds+=2;s.greenCrop=null;advance(1);xp('Gardening',35);return result},'🥬')];
}
function discoveryActions(t){return [action(s.discoveries[t.id]?'Inspect landmark':'Explore '+t.name.toLowerCase(),s.discoveries[t.id]?'Already recorded in your field journal.':'Discover a location and record it in your journal.','30 minutes',()=>!s.discoveries[t.id],()=>{s.discoveries[t.id]=true;advance(.5);xp('Survival',28);if(t.id==='oldCabin'){s.sup+=5;s.stone+=3;return 'Found a weathered trapper cabin and recovered 5 supplies and 3 stones.'}return 'Discovered '+t.name+'.'},'🧭')]}
function dryingActions(){return [action('Start drying a batch','Air-dry fresh food on the smokehouse rack. Collect after two days.','Up to 12 fresh · 1 firewood · 1 h',()=>s.smoke&&s.fresh>0&&s.foodDrying.length<3&&s.wood>0,()=>{let n=Math.min(s.fresh,12);let meat=takeFresh(s,n),out=Math.max(1,Math.floor(n*.85));s.wood--;s.foodDrying.push({day:s.day+2,n:out,meat:Math.min(meat,out)});advance(1);xp('Survival',14);return 'Started a drying batch. Come back in two days.'},'🪢'),action('Collect dried food','Transfer completed batches to long-lasting stores.','15 minutes',()=>s.foodDrying.some(b=>b.day<=s.day),()=>{let n=s.foodDrying.filter(b=>b.day<=s.day).reduce((a,b)=>a+b.n,0);let meat=s.foodDrying.filter(b=>b.day<=s.day).reduce((a,b)=>a+(b.meat||0),0);s.foodDrying=s.foodDrying.filter(b=>b.day>s.day);storeBatch(s,n,meat);advance(.25);return 'Collected '+n+' dried rations.'},'🥫')]}
function priceFactor(){return [1,1.15,1.4,.95][s.season]*(1-.025*Math.min(4,Math.floor(s.reputation/3)))}
function orderActions(){let fee=Math.round(16*priceFactor()),days=s.season===2?7:3;return [action('Order a hardware crate','Order 12 supplies from the next freight delivery.',' $'+fee+' · '+days+' days',()=>s.met&&s.coin>=fee&&s.orders.length<3,()=>{s.coin-=fee;s.orders.push({day:s.day+days,item:'sup',n:12});return 'Order placed. Collect at the trading cache once it arrives.'},'📦'),action('Order garden supplies','Order 8 seeds and 4 supplies for the next planting.','$'+Math.round(14*priceFactor())+' · '+days+' days',()=>s.met&&s.coin>=Math.round(14*priceFactor())&&s.orders.length<3,()=>{s.coin-=Math.round(14*priceFactor());s.orders.push({day:s.day+days,item:'seeds',n:8,extra:4});return 'Garden order placed.'},'🌱'),action('Collect delivered orders','Ready orders: '+s.orders.filter(o=>o.day<=s.day).length+' / '+s.orders.length,'15 min',()=>s.orders.some(o=>o.day<=s.day),()=>{for(let o of s.orders.filter(o=>o.day<=s.day)){s[o.item]+=o.n;if(o.extra)s.sup+=o.extra}s.orders=s.orders.filter(o=>o.day>s.day);advance(.25);xp('Trading',15);return 'Collected delivered supplies.'},'📦')]}
function frontierDay(){s.creekRise=s.season===2?0:clamp((s.creekRise||0)+(s.weather==='Rain'?.045:s.season===3&&s.snowpack>0?.025:-.035),0,.16);
 if(s.season===2){s.snowpack=clamp(s.snowpack+(s.weather==='Winter storm'?5:s.weather.includes('Snow')?2:0),0,30);if(s.greenCrop){s.greenCrop=null;journal('The unheated greenhouse crop froze.');}}
 else if(s.season===3)s.snowpack=Math.max(0,s.snowpack-(s.temp>=40?5:2));else s.snowpack=0;
 if(projectPosition('cistern')&&s.season!==2&&s.weather==='Rain')s.cisternWater=Math.min(200,s.cisternWater+24);
 if(s.orders.some(o=>o.day===s.day))journal('A freight order has arrived at the trading cache east of Eli.');
 trailDay(s);
}
// 120-day game year anchored at the June solstice. Kachemak/Homer latitude.
const SUN_LAT=59.6*PI/180;
let solarCache=null;
function solarSchedule(day){
 let d=((Math.floor(day)%120)+120)%120;if(solarCache?.d===d)return solarCache;
 let decl=23.44*PI/180*Math.cos(TAU*d/120);
 // Approximate local solar noon, with summer daylight-saving offset.
 let noon=13.08+clamp((decl*180/PI+10)/10,0,1);
 function hourAngle(alt){return Math.acos(clamp((Math.sin(alt*PI/180)-Math.sin(SUN_LAT)*Math.sin(decl))/(Math.cos(SUN_LAT)*Math.cos(decl)),-1,1))*12/PI}
 let h=hourAngle(-.833);
 return solarCache={d,decl,noon,rise:noon-h,set:noon+h,hours:2*h};
}
function sunClock(hour){
 let minutes=((Math.round(hour*60)%1440)+1440)%1440,h=Math.floor(minutes/60);
 return (h%12||12)+':'+String(minutes%60).padStart(2,'0')+(h<12?' AM':' PM');
}
function solarAltitude(hour,day){
 let a=solarSchedule(day),angle=(hour-a.noon)*PI/12;
 return Math.asin(clamp(Math.sin(SUN_LAT)*Math.sin(a.decl)+Math.cos(SUN_LAT)*Math.cos(a.decl)*Math.cos(angle),-1,1))*180/PI;
}
function seasonalDaylight(hour,day){
 let alt=solarAltitude(hour,day),smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
 // Civil and nautical twilight persist rather than abruptly switching to night.
 if(alt<-12)return mix(.045,.14,smooth(-18,-12,alt));
 if(alt<-6)return mix(.14,.38,smooth(-12,-6,alt));
 if(alt<0)return mix(.38,.69,smooth(-6,0,alt));
 return mix(.69,1,smooth(0,28,alt));
}
let fishing=null;
function openFishing(t){
 weaponRaised=false;mode='fishing';fishing={t,stage:'ready',message:'Cast your line and watch the float.',species:null,useFly:false};renderFishing();
}
function renderFishing(){
 let f=fishing;if(!f)return;panel(f.t.id==='lakefish'?'Willow Lake fishing':'Creek fishing',s.season===2?'ICE FISHING':'FISHING', (s.season===2?'':'<p><button id="fishFly" '+(!['ready','result'].includes(f.stage)||s.flies<=0?'disabled':'')+'>'+(f.useFly&&s.flies>0?'Tied fly selected':'Standard tackle')+' · '+s.flies+' flies in pack</button></p>')+'<div class="fish-scene '+(s.season===2?'frozen':'')+' '+f.stage+'"><div class="fish-shore"></div><div class="fish-float"></div><div class="fish-ripples"></div><div class="fish-line"></div></div><p id="fishStatus" aria-live="polite">'+f.message+'</p><p class="fish-run">'+fishingSeasonText(f.t)+'</p><div class="buttons"><button id="fishCast" class="primary" '+(!['ready','result'].includes(f.stage)?'disabled':'')+'>'+(f.stage==='result'?'Cast again':'Cast line')+'</button><button id="fishReel" '+(f.stage!=='bite'?'disabled':'')+'>Reel in</button><button id="fishExit">Leave</button></div><p class="version">Watch for a bite, then reel before the fish gets away. '+(s.season===2?'Winter fishing is rare and limited to one attempt daily.':'Repeated casting reduces catches until tomorrow.')+'</p>');
}
function castFishing(now=performance.now()){
 let f=fishing;if(mode!=='fishing'||!f||!['ready','result'].includes(f.stage))return;
 let winter=s.season===2;if(s.stamina<9||s.weather==='Winter storm'||winter&&(!localIceOpen(f.t.id)||localIceFished(f.t.id))){f.message='Conditions prevent another cast. Rest or return tomorrow.';renderFishing();return}
 let key=f.t.id+'-'+s.day,pressure=s.fishPressure[key]||0,rod=s.rod&&condition('rod')>0,fly=!winter&&f.useFly&&s.flies>0,chance=winter?Math.min(.38,.18+.012*level('Fishing')+(rod?.06:0)):clamp(.83+(rod?.09:0)+(fly?.09:0)+boost('Fishing')*.025+(runAt(f.t).length?.08:0)-pressure*.11,.20,.96);
 s.fishPressure={[key]:pressure+1,...Object.fromEntries(Object.entries(s.fishPressure).filter(([k])=>k.endsWith('-'+s.day)&&k!==key))};if(winter)markIceFished(f.t.id);wearTool('rod',2);advance(winter?4:.65,1.12);
 f.fly=fly;f.stage='waiting';f.bites=Math.random()<chance;f.until=now+R(1900,3900);f.species=fishSpecies(f.t);f.message='Waiting for a bite…';renderFishing();save();
}
function fishingFrame(now){
 let f=fishing;if(mode!=='fishing'||!f)return;if(f.stage==='waiting'&&now>=f.until){if(f.bites){f.stage='bite';f.until=now+Math.min(5000,2800+level('Fishing')*120+(s.rod?500:0)+(f.fly?500:0));f.message='FISH ON! Reel now!';}else{f.stage='result';f.message='No bite this time.';xp('Fishing',5);save()}renderFishing()}else if(f.stage==='bite'&&now>=f.until){f.stage='result';f.message='The fish got away.';if(f.fly&&s.flies>0&&Math.random()<.35){s.flies--;f.message+=' Lost a fly.'}xp('Fishing',7);save();renderFishing()}
}
function reelFishing(now=performance.now()){
 let f=fishing;if(mode!=='fishing'||!f||f.stage!=='bite'||now>f.until)return;
 let old=carrySnapshot(),caught=fishCatch(f.species),n=s.season===2?1:caught.n;receiveCatch41({...caught,n});s.fishRecord[f.species]=(s.fishRecord[f.species]||0)+1;xp('Fishing',23);f.stage='result';f.message='Landed a '+f.species+' · '+caught.weight+' lb · '+n+' portions for the skillet.';if(f.fly&&s.flies>0&&Math.random()<.08){s.flies--;f.message+=' Fly damaged.'}f.message+=storeOverflow(old);journal(f.message);save();renderFishing();
}
