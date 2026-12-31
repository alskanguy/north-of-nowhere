/* Craftable river canoe, three landings, independent lake boat, tagged freight. */
'use strict';
let worldGenerating39=false;
const riverDocks39={
 home:{name:'Homestead dock',z:2,short:'Home dock'},
 north:{name:'High Valley dock',z:-181,short:'High Valley dock'},
 south:{name:'South River dock',z:189,short:'South River dock'}
};
const boatCargoCap39=b=>b?.waterway==='river'?32000:16000;
function riverDistance39(x,z){return Math.abs(x-streamX(z))}
function waterDefaults39(){return {waterVersion39:39,otherCanoe39:null,riverDocks39:{},riverLandings39:{}}}
function boatId39(b){return b?.waterway==='river'?'river':'lake'}
function boats39(state=s){return [state.canoe,state.otherCanoe39].filter(Boolean)}
function boatById39(id,state=s){return boats39(state).find(b=>boatId39(b)===id)}
function boatTarget39(b){return {...b,id:boatId39(b)==='river'?'river-canoe':'willow-canoe',boatId:boatId39(b),type:'canoe',name:b.aboard?'Canoe · paddle / cargo / land':boatId39(b)==='river'?'Homestead river canoe':'Willow Lake canoe'}}
function boatTargets39(state=s){return boats39(state).map(boatTarget39)}
function boatNear39(b,range=5.3){return !!b&&dist(cam,b)<=range}
function repairWater39(state){
 let seen=new Set();
 function clean(b,fallback=false){
  if(!b)return fallback?clean(homestead36Defaults().canoe):null;
  let id=boatId39(b);if(seen.has(id))return null;seen.add(id);
  b.waterway=id;
  if(!Number.isFinite(b.x)||!Number.isFinite(b.z)||id==='lake'&&lakeDistance(b.x,b.z)>1.6||id==='river'&&(Math.abs(b.z)>REGION_LIMIT||riverDistance39(b.x,b.z)>12)){
   let p=id==='river'?{x:streamX(2)+4.6,z:2}:homestead36Defaults().canoe;Object.assign(b,{x:p.x,z:p.z,aboard:false});
  }
  b.cargo={...Object.fromEntries(canoeCargoKeys.map(k=>[k,stockCount(b.cargo?.[k])])),...Object.fromEntries(['freshMeat','preservedMeat','salmon','trout'].map(k=>[k,stockCount(b.cargo?.[k])]))};
  b.game=Array.isArray(b.game)?b.game.filter(g=>g&&typeof g.source==='string'&&typeof g.species==='string'&&['fresh','rawHide','rawPelt'].includes(g.key)&&typeof g.name==='string'&&Number.isSafeInteger(g.n)&&g.n>0&&Number.isFinite(g.unit)&&g.unit>0&&Number.isFinite(g.age)).map(g=>({...g,age:clamp(g.age,0,1)})):[];
  b.aboard=!!b.aboard;b.paddling=false;b.heading=Number.isFinite(b.heading)?b.heading:0;b.route=id==='river'&&riverDocks39[b.route]?b.route:null;return b;
 }
 state.canoe=clean(state.canoe,true);state.otherCanoe39=clean(state.otherCanoe39);if(state.otherCanoe39)state.otherCanoe39.aboard=false;
 // Old saves always own the Willow Lake canoe. A river canoe is an additional craft.
 if(!boatById39('lake',state))state.otherCanoe39=clean(homestead36Defaults().canoe);
 state.riverDocks39=state.riverDocks39&&typeof state.riverDocks39==='object'?state.riverDocks39:{};
 state.riverLandings39=state.riverLandings39&&typeof state.riverLandings39==='object'?state.riverLandings39:{};
 for(let id of Object.keys(state.riverDocks39))if(!riverDocks39[id])delete state.riverDocks39[id];
}
function dockPoint39(id,state=s){
 let def=riverDocks39[id];if(!def)return null;let z=Number.isFinite(state.riverLandings39?.[id])?state.riverLandings39[id]:def.z,x=streamX(z)+4.7;
 return {id:'river-dock-'+id,dockId:id,type:'riverDock',name:def.name+(state.riverDocks39?.[id]?'':' site'),x,z};
}
function dockReserve39(state=s){let p=dockPoint39('home',state);return state.riverLandings39?.home!==undefined?[{x:p.x+.65,z:p.z,w:1.55,d:2.1,name:'Dock access'}]:[]}
function initWater39(state=s){
 state.riverDocks39??={};state.riverLandings39??={};
 for(let [id,d] of Object.entries(riverDocks39)){
  if(Number.isFinite(state.riverLandings39[id]))continue;
  let choices=[0,2,-2,4,-4,6,-6,8,-8,10,-10,13,-13,16,-16,20,-20,24,-24].map(dz=>d.z+dz);
  let z=choices.find(z=>{
   if(Math.abs(z+22)<3||Math.abs(z-12)<3)return false;
   let p={x:streamX(z)+4.7,z};
   if(id==='home'&&dist(p,world.camp)>HOME_RADIUS-3)return false;
   if(height(p.x,p.z)<.02||world.colliders.some(t=>dist(t,p)<t.r+1.6)||world.rocks.some(t=>dist(t,p)<.7))return false;
   if(id==='home'&&Object.entries(state.layout38||{}).some(([k,b])=>layoutSpecs38[k]&&b&&Number.isFinite(b.x)&&Number.isFinite(b.z)&&layoutOverlap38({x:p.x+.65,z:p.z,w:1.55,d:2.1},layoutExtent38(k,b),1.05)))return false;
   return true;
  });
  state.riverLandings39[id]=z??d.z;
 }
}
function riverDockTargets39(state=s){return Object.keys(riverDocks39).map(id=>dockPoint39(id,state))}
function dockDeck39(id,state=s){let p=dockPoint39(id,state),x=streamX(p.z);return {...p,left:x+1.1,right:x+5.25,y:Math.max(.30,height(p.x,p.z)+.04)}}
function riverDockUnder39(x,z,state=s){
 if(worldGenerating39)return null;
 for(let id of Object.keys(riverDocks39)){if(!state.riverDocks39?.[id])continue;let d=dockDeck39(id,state);if(Math.abs(z-d.z)<.92&&x>d.left&&x<d.right)return d}
 return null;
}
function riverNav39(x,z,state=s){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(z)>REGION_LIMIT-1)return false;
 if(riverDistance39(x,z)>2.72||height(x,z)>-.16+(state.creekRise||0))return false;
 // Center of the channel remains navigable beneath both footbridges.
 // Keep clear of the eastern landing pilings instead of hitting the deck.
 return !riverDockUnder39(x,z,state);
}
function canoeNavigable39(b,x,z,state=s){return boatId39(b)==='river'?riverNav39(x,z,state):lakeDistance(x,z)<.98&&waterHere(x,z)}
function riverShore39(b){
 let sign=b.x>=streamX(b.z)?1:-1;
 for(let dz of [0,.5,-.5,1,-1,1.5,-1.5,2.5,-2.5,4,-4,6,-6])for(let side of [sign,-sign])for(let dx of [3.8,4.4,5,5.7,6.4]){
  let z=b.z+dz,x=streamX(z)+side*dx;
  if(Math.abs(z)<REGION_LIMIT-1&&!waterHere(x,z)&&height(x,z)>-.08&&canMove(x,z)&&!world.rocks.some(t=>dist(t,{x,z})<.3))return {x,z};
 }return null;
}
function riverLaunch39(b){
 let side=b.x>=streamX(b.z)?1:-1;
 for(let dz of [0,.5,-.5,1.25,-1.25,2,-2])for(let dx of [1.7,1.2,.65,0]){
  let z=b.z+dz,x=streamX(z)+side*dx;if(riverNav39(x,z))return {x,z};
 }return null;
}
function dockBoatPosition39(id,state=s){let p=dockPoint39(id,state),z=p.z+1.7;return {x:streamX(z)+4.5,z}}
function riverMoor39(id,b=s.canoe){
 let p=dockPoint39(id);if(!p||boatId39(b)!=='river'||!b.aboard||dist(b,p)>7||!s.riverDocks39[id])return false;
 let bank=dockBoatPosition39(id);if(!canMove(bank.x,bank.z)||waterHere(bank.x,bank.z))bank=riverShore39({...b,x:p.x,z:p.z+1.7});if(!bank)return false;
 rodCancel();Object.assign(b,bank,{aboard:false,route:null,paddling:false});Object.assign(cam,bank,{bob:0,jump:0});syncStorage(true);return true;
}
function nearbyDock39(b,requireBuilt=true){
 return Object.keys(riverDocks39).find(id=>(!requireBuilt||s.riverDocks39[id])&&dist(b,dockPoint39(id))<7);
}
function dockStock39(id){
 if(id==='home')return s.homeAccess?{stock:s,key:'home'}:null;
 let c=s.remoteCamps[id];return c?{stock:c.stock,key:'camp:'+id}:null;
}
function dockSources39(id){
 let d=dockStock39(id),b=boatById39('river'),sources=[{stock:s,key:s.homeAccess?'home':'pack'}];
 if(d&&d.stock!==s)sources.unshift(d);
 if(b&&boatNear39(b)&&!b.aboard)sources.push({stock:b.cargo,key:'boat:river'});
 if(id!=='home'&&d&&s.cabin&&!s.homeAccess)sources.push({stock:s.homeStock,key:'home'});
 return sources;
}
function dockQty39(id,k){return dockSources39(id).reduce((n,d)=>n+stockCount(d.stock[k]),0)}
function dockSpend39(id,k,n){for(let {stock} of dockSources39(id)){let q=Math.min(n,stockCount(stock[k]));stock[k]-=q;n-=q;if(!n)return true}return false}
function buildDock39(id='home',atSite=false){
 const name=riverDocks39[id].name,cost={boards:10,beams:3,posts:4,sup:3};
 let ready=()=>!s.riverDocks39[id]&&!s.canoe.aboard&&(id==='home'?s.cabin&&s.homeAccess&&(!atSite||dist(cam,dockPoint39(id))<=5.3):dist(cam,dockPoint39(id))<=5.3)&&Object.entries(cost).every(([k,n])=>dockQty39(id,k)>=n)&&s.stamina>14;
 return action('Build '+name.toLowerCase(),'A timber landing with tie-up posts and cargo access. '+(id==='home'?'Requires a completed homestead cabin.':'Accessible directly from the river bank.'),'10 boards · 3 beams · 4 posts · 3 supplies · 4 h',ready,()=>{
  if(!ready())return 'Need the construction materials and the correct site.';
  for(let [k,n] of Object.entries(cost))dockSpend39(id,k,n);s.riverDocks39[id]=true;advance(4,1.25);xp('Woodcraft',45);return name+' built.';
 },'⚓');
}
function craftCanoe39(){
 const costs={boards:12,beams:2,sup:5},ready=()=>s.cabin&&s.homeAccess&&!boatById39('river')&&s.stamina>14&&Object.entries(costs).every(([k,n])=>s[k]>=n);
 return action('Build homestead canoe','Plank-built river canoe with paddle, ribs and sealed hull. Launch at the home landing. 320 lb freight capacity.','12 boards · 2 beams · 5 supplies · 5 h',ready,()=>{
  if(!ready())return 'Need a completed cabin and canoe materials.';for(let [k,n] of Object.entries(costs))s[k]-=n;
  let p=dockBoatPosition39('home');if(!canMove(p.x,p.z)||waterHere(p.x,p.z))p=riverShore39(p)||p;
  s.otherCanoe39={...p,waterway:'river',aboard:false,heading:0,cargo:Object.fromEntries(canoeCargoKeys.map(k=>[k,0])),game:[],route:null};advance(5,1.25);xp('Woodcraft',60);return 'Built the river canoe. Find it at the homestead landing on the map.';
 },'🛶');
}
function waterCraftActions39(){return [...(!boatById39('river')?[craftCanoe39()]:[]),...(!s.riverDocks39.home?[buildDock39()]:[])]}
function boatGameMass39(b){return bagMass(b.game||[])}
function boatCargoRoom39(b){return Math.max(0,boatCargoCap39(b)-canoeMass(b))}
function cargoTransfer39(b,k,direction,source=s,sourceKey=s.homeAccess?'home':'pack'){
 if(!boatNear39(b)||!canoeCargoKeys.includes(k)||!['store','take'].includes(direction))return false;
 b.cargo[k]=stockCount(b.cargo[k]);let store=direction==='store',from=store?source:b.cargo,to=store?b.cargo:source;
 let n=Math.min(5,stockCount(from[k]));
 if(store)n=Math.min(n,Math.floor(boatCargoRoom39(b)/packUnits[k]));
 else if(to===s&&!s.homeAccess)n=Math.min(n,spaceFor(k),k==='water'?carryWaterCapacity()-s.water:Infinity);
 else if(to===s&&k==='water')n=Math.min(n,carryWaterCapacity()-s.water);
 if(n<=0)return false;
 let key='boat:'+boatId39(b);
 if(k==='fresh')moveSpoilage(store?sourceKey:key,store?key:sourceKey,n,from.fresh);
 moveMeat(from,to,k,n);from[k]-=n;to[k]=stockCount(to[k])+n;return true;
}
function boatLoadBags39(b,field=false){
 if(!boatNear39(b)||b.aboard&&field)return 0;
 b.game??=[];let room=boatCargoRoom39(b),total=0;
 for(let h of Object.values(s.fieldLoads)){
  if(!h.species||field&&(!h.bags.length||dist(h,b)>5.3||dist(cam,h)>5.3))continue;
  let key=field?'bags':'loaded';
  for(let g of h[key]){
   let n=Math.min(g.n,Math.floor(room/g.unit));if(!n)continue;
   b.game.push({...g,n,source:h.id,species:h.species,age:h.age,originX:h.x,originZ:h.z});g.n-=n;room-=n*g.unit;total+=n*g.unit;
  }
  h[key]=h[key].filter(g=>g.n>0);
  if(!h.bags.length&&!h.loaded.length){delete s.fieldLoads[h.id];if(s.haulTrack===h.id)s.haulTrack=null}
 }
 return total;
}
function boatRetrieveBags39(b){
 if(!boatNear39(b))return 0;let room=freeMass(),total=0;
 for(let g of b.game||[]){
  let n=Math.min(g.n,Math.floor(room/g.unit));if(!n)continue;
  let h=s.fieldLoads[g.source]??={id:g.source,species:g.species,x:g.originX,z:g.originZ,age:g.age,bags:[],loaded:[]};h.age=Math.max(h.age,g.age);
  let d=h.loaded.find(q=>q.name===g.name&&q.key===g.key);if(d)d.n+=n;else h.loaded.push({name:g.name,key:g.key,unit:g.unit,n});g.n-=n;room-=n*g.unit;total+=n*g.unit;s.haulTrack=h.id;
 }
 b.game=(b.game||[]).filter(g=>g.n>0);return total;
}
function ageBoatGame39(hours){
 let dose=hours/fieldLifeHours(s.temp);
 for(let b of boats39()){let spoiled=0;for(let g of b.game||[]){g.age+=dose;if(g.age>=1)spoiled+=g.n*g.unit}b.game=(b.game||[]).filter(g=>g.age<1);if(spoiled)journal(lb(spoiled)+' of game spoiled in the '+boatId39(b)+' canoe.')}
}
function spoilBoatStores39(){
 for(let b of boats39()){let n=spoilStock(b.cargo,'boat:'+boatId39(b));if(n)journal(n+' fresh food spoiled in the '+boatId39(b)+' canoe.')}
}
function dockUnload39(b,id,gameOnly=false){
 let d=dockStock39(id);if(!d||!s.riverDocks39[id]||b.aboard||!boatNear39(b)||dist(b,dockPoint39(id))>7||dist(cam,dockPoint39(id))>7)return 0;
 let total=0;if(!gameOnly)for(let k of canoeCargoKeys){let n=stockCount(b.cargo[k]);if(!n)continue;
  // Water remains in the canoe unless withdrawn into a container.
  if(k==='water')continue;
  if(k==='fresh')moveSpoilage('boat:'+boatId39(b),d.key,n,b.cargo.fresh);
  moveMeat(b.cargo,d.stock,k,n);d.stock[k]=stockCount(d.stock[k])+n;b.cargo[k]=0;total+=n*packUnits[k];
 }
 for(let g of b.game||[]){if(g.key==='fresh')addMeat(d.stock,'fresh',g.n);else d.stock[g.key]=stockCount(d.stock[g.key])+g.n;total+=g.n*g.unit}
 b.game=[];return total;
}
function boatFreightActions39(b){
 let near=()=>boatNear39(b),free=()=>boatCargoRoom39(b),a=[];
 if(carriedGame())a.push(action('Stow packed game bags','Move tagged quarters, hides and pelts into the canoe without counting against pack weight. Spoilage continues.','Up to '+lb(free())+' free',()=>near()&&free()>0&&carriedGame()>0,()=>{let n=boatLoadBags39(b);return n?'Loaded '+lb(n)+' of game into canoe.':'No game fits.'},'🦌'));
 if(!b.aboard&&Object.values(s.fieldLoads).some(h=>h.species&&h.bags.length&&dist(h,b)<=5.3&&dist(cam,h)<=5.3))a.push(action('Load nearby marked harvest','Load field-dressed bags directly from the river bank.','Up to '+lb(free())+' free',()=>near()&&free()>0,()=>{let n=boatLoadBags39(b,true);return n?'Loaded '+lb(n)+' from the bank.':'No nearby game fits.'},'🧳'));
 if(boatGameMass39(b))a.push(action('Take game bags into pack','Retrieve as much tagged game as your pack can carry.','Up to '+lb(freeMass())+' free',()=>near()&&freeMass()>0,()=>{let n=boatRetrieveBags39(b);return n?'Retrieved '+lb(n)+' of game.':'No game fits.'},'🎒'));
 let id=nearbyDock39(b);if(id&&dockStock39(id)&&!b.aboard){
  a.push(action('Unload canoe freight into stores','Transfer all cargo except water, plus sealed game bags, into the linked homestead or camp store.','No time',()=>near()&&!!dockStock39(id)&&canoeMass(b)>0,()=>{let n=dockUnload39(b,id);return n?'Delivered '+lb(n)+' to '+riverDocks39[id].name+'.':'Nothing to unload.'},'📦'));
  let d=dockStock39(id);if(d.stock!==s)for(let k of canoeCargoKeys.filter(k=>d.stock[k]>0))a.push(action('Load stored '+LABEL[k].toLowerCase(),'Directly from the linked camp store, up to five units.','Stored '+d.stock[k]+' · free '+lb(free()),()=>near()&&dist(cam,dockPoint39(id))<7&&free()>=packUnits[k],()=>cargoTransfer39(b,k,'store',d.stock,d.key)?'Loaded from camp stores.':'No stock or room.','📦'));
 }
 return a;
}
function riverRouteActions39(b){
 if(boatId39(b)!=='river'||!b.aboard)return [];
 let a=[];
 for(let [id,d] of Object.entries(riverDocks39)){
  let p=dockPoint39(id);if(Math.abs(b.z-p.z)>3.5)a.push(action('Follow river to '+d.short,'Paddle along the channel in real time. Press a movement key to take over.','~'+Math.round(Math.abs(b.z-p.z))+' m by river',()=>b===s.canoe&&b.aboard&&s.season!==2,()=>{b.route=id;resume();return 'Following river toward '+d.short+'.'},'🧭'));
  if(s.riverDocks39[id]&&dist(b,p)<=7)a.push(action('Moor at '+d.short,'Tie up beside the dock, ready to unload freight.','No time',()=>b===s.canoe&&b.aboard&&dist(b,p)<=7,()=>riverMoor39(id,b)?(resume(),'Moored at '+d.short+'.'):'No safe landing.', '⚓'));
 }
 if(b.route)a.unshift(action('Cancel river route','Resume manual paddling.','No time',()=>b.aboard,()=>{b.route=null;resume();return 'Manual paddling.'},'🧭'));
 return a;
}
function dockActions39(id){
 let p=dockPoint39(id),near=()=>dist(cam,p)<=5.3;
 if(!s.riverDocks39[id])return [buildDock39(id,true),...(id==='home'&&!boatById39('river')?[craftCanoe39()]:[])];
 let b=boatById39('river'),a=[];
 if(id==='home'&&!b)a.push(craftCanoe39());
 if(b&&boatNear39(b))a.push(...canoeActions(boatTarget39(b)));
 if(!a.length)a.push(action('Inspect landing','A safe spot to board or unload your canoe. Bring the river canoe here.', 'No time',near,()=> 'The landing is ready. See the regional map for your canoe.','⚓'));
 return a;
}
function riverAutoStep39(b,dt,speed){
 let p=dockPoint39(b.route);if(!p)return false;
 let dz=p.z-b.z;if(Math.abs(dz)<.8&&Math.abs(b.x-streamX(b.z)-.35)<.25){b.route=null;toast('Arrived at '+riverDocks39[p.dockId].short+'. Press E to land or moor.');return false}
 let z=b.z+clamp(dz,-speed*dt,speed*dt),center=streamX(z)+(Math.abs(dz)<2?.35:0),x=b.x+clamp(center-b.x,-speed*dt,speed*dt);
 // Stay in the channel even on a bend. Move laterally first if necessary.
 if(!riverNav39(x,z)){x=b.x+clamp(streamX(b.z)-b.x,-speed*dt,speed*dt);z=b.z}
 if(riverNav39(x,z)){cam.yaw=Math.atan2(x-b.x,b.z-z);cam.x=x;cam.z=z;return true}b.route=null;return false;
}
function drawDocks39(m,state){
 for(let id of Object.keys(riverDocks39)){
  let p=dockPoint39(id,state),d=dockDeck39(id,state),wood=color('a58b63'),dark=color('645039'),y=height(p.x,p.z);
  if(!state.riverDocks39?.[id]){
   m.box(p.x,y,p.z,.13,1.35,.13,dark,7);m.box(p.x,y+1.06,p.z,.92,.34,.12,color('cfb387'),7);
   continue;
  }
  let w=d.right-d.left,mid=(d.left+d.right)/2;
  plankDeck(m,mid,p.z,d.y-.10,w,1.82,1);
  for(let x of [d.left+.2,mid,d.right-.18])for(let dz of [-.75,.75]){m.box(x,-.85,p.z+dz,.17,d.y+1.15,.17,dark,7);m.box(x,d.y+.28,p.z+dz,.22,.09,.22,wood,7)}
  for(let dz of [-.72,.72]){m.beam([d.left+.12,d.y-.21,p.z+dz],[d.right,d.y-.21,p.z+dz],.095,dark,7);m.beam([d.right-.3,d.y+.52,p.z+dz],[mid,d.y+.52,p.z+dz],.055,wood,7)}
  m.box(d.right+.18,d.y-.17,p.z,.65,.23,1.63,wood,7);
  for(let dz of [-.66,.66]){m.box(d.left+.15,d.y,p.z+dz,.30,.10,.13,color('596461'),7);m.beam([d.left+.03,d.y+.1,p.z+dz],[d.left+.28,d.y+.1,p.z+dz],.035,color('83918e'),6,7)}
  lantern38(m,d.right-.3,d.y+.36,p.z-.76,true);
  // Approach path on dry earth to the nearest linked camp.
  let end=id==='home'?world.camp:remoteSites.find(q=>q.id===id),a={x:d.right+.8,z:p.z},len=dist(a,end),n=Math.ceil(len/1.1);
  for(let i=0;i<Math.min(n,36);i++){let u=i/n,v=(i+1)/n,x=mix(a.x,end.x,u),z=mix(a.z,end.z,u),X=mix(a.x,end.x,v),Z=mix(a.z,end.z,v);if(waterHere(x,z)||riverDistance39(x,z)<4||id==='home'&&Object.entries(state.layout38||{}).some(([k,q])=>{let b=layoutExtent38(k,q);return Math.abs(x-b.x)<b.w+.4&&Math.abs(z-b.z)<b.d+.4}))continue;let dx=(end.z-a.z)/len*.45,dz=-(end.x-a.x)/len*.45;m.quad(...[[x-dx,z-dz],[x+dx,z+dz],[X+dx,Z+dz],[X-dx,Z-dz]].map(([xx,zz])=>[xx,height(xx,zz)+.035,zz]),C.path,1)}
 }
}
/* Raised footbridges preserve crossing positions and give the canoe clearance. */
function riverBridgeAt39(x,z,state=s){
 let spans=[{x:streamX(-22),z:-22},...(!worldGenerating39&&state.improvements?.bridge?[state.improvements.bridge]:[])];
 return spans.find(p=>Math.abs(z-p.z)<.9&&Math.abs(x-p.x)<5.5)||null;
}
function riverBridgeY39(x,z,b){
 let d=x-b.x,bank=b.x+Math.sign(d)*5.5;
 return mix(1.40,height(bank,b.z)+.08,clamp((Math.abs(d)-3.35)/2.15,0,1));
}
function drawRiverBridge39(m,x,z){
 let oak=color('ae9168'),dark=color('6b5038'),b={x,z};
 for(let dx=-5.5;dx<5.49;dx+=.27){let X=Math.min(5.5,dx+.259),a=x+dx,e=x+X,y=riverBridgeY39(a,z,b),Y=riverBridgeY39(e,z,b);
  m.quad([a,y,z-.89],[e,Y,z-.89],[e,Y,z+.89],[a,y,z+.89],tint(oak,.86+Math.round((dx+5.5)/.27)%5*.055),7);
  m.quad([a,y-.11,z-.89],[e,Y-.11,z-.89],[e,Y,z-.89],[a,y,z-.89],dark,7);
  m.quad([a,y-.11,z+.89],[e,Y-.11,z+.89],[e,Y,z+.89],[a,y,z+.89],dark,7);
 }
 for(let side of [-1,1]){
  let zz=z+side*.76;
  for(let dx of [-4.9,-3.4,3.4,4.9]){let y=riverBridgeY39(x+dx,z,b),base=Math.min(height(x+dx,z),y-.17);m.box(x+dx,base,zz,.18,y-base+.78,.18,dark,7)}
  for(let [a,e] of [[-5.2,-3.35],[-3.35,3.35],[3.35,5.2]]){
   let y=riverBridgeY39(x+a,z,b),Y=riverBridgeY39(x+e,z,b);
   m.beam([x+a,y-.17,zz],[x+e,Y-.17,zz],.12,dark,7);
   m.beam([x+a,y+.74,zz],[x+e,Y+.74,zz],.075,oak,7);
  }
 }
}
