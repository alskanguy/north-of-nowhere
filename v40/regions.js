/* Regional expedition terrain, persistent camp stores, loadouts and navigation. */
'use strict';
const REGION_LIMIT=224, HOME_RADIUS=37;
const remoteSites=[
 {id:'north',name:'High Valley',x:-7,z:-181,detail:'Mountain valley · moose, grouse, trapping and creek fishing',fish:true},
 {id:'east',name:'Willow Lake Outpost',x:178,z:-58,detail:'Lakeside timber, hares and access to Willow Lake'},
 {id:'west',name:'West Ridge Trapline',x:-177,z:-67,detail:'Spruce forest · furs, timber and hunting'},
 {id:'south',name:'South River Camp',x:-7,z:189,detail:'River flats · summer salmon and water',fish:true},
 {id:'oldCabin',name:'Abandoned Trapper Cabin',x:-77,z:-70,detail:'An old trapper’s shelter · restore it as a remote cabin with its own cache',abandoned:true}
];
const regionalRoutes=[
 [{x:1,z:-25},{x:0,z:-100},{x:-7,z:-181}],
 [{x:106,z:-49},{x:145,z:-45},{x:178,z:-58}],
 [{x:-35,z:-22},{x:-95,z:-50},{x:-177,z:-67}],
 [{x:0,z:15},{x:-4,z:100},{x:-7,z:189}]
];
const regionalFish=remoteSites.filter(p=>p.fish).map(p=>({id:'fish-'+p.id,type:'fish',name:p.id==='north'?'High Valley creek':'South River fishing bank',x:streamX(p.z)+4.8,z:p.z}));
// Each storable item has one weight, in hundredths of a pound. A new pantry
// item automatically gets a weight, a pack slot and a zero starting count.
const pantryWeights=Object.freeze({potatoes:18,carrots:10,onions:9,peas:8,flour:8,spices:1,oil:3,herbs:1,syrup:8});
const pantryKeys=Object.keys(pantryWeights);
const pantryDefaults=Object.fromEntries(pantryKeys.map(k=>[k,0]));
const wildWeights=Object.freeze({chives:8,shoots:15,tips:3,blueberries:20,cranberries:16});
const wildKeys=Object.keys(wildWeights);
const wildDefaults=Object.fromEntries(wildKeys.map(k=>[k,0]));
const stockWeights={food:50,fresh:200,wood:150,logs:1500,sup:50,seeds:10,hide:200,stone:125,stick:50,rawHide:400,rawPelt:125,pelt:75,traps:150,feathers:1,flies:1,...extraStockWeights,...pantryWeights,...wildWeights};
const stockKeys=Object.keys(stockWeights);
const packUnits=Object.freeze({...stockWeights,water:75,ammo:4,arrows:5});
const pocketTargets={gillNets:1,salt:4,spices:8,flour:4,oil:4,herbs:4,syrup:2,potatoes:2,carrots:2,onions:2,peas:2,flies:3};
const defaultLoadout={food:18,fresh:2,wood:10,logs:0,sup:12,seeds:0,hide:2,stone:4,stick:6,rawHide:3,rawPelt:4,pelt:6,traps:4,feathers:4,flies:6,...Object.fromEntries(Object.keys(extraStockWeights).map(k=>[k,0])),...pantryDefaults,...wildDefaults,...pocketTargets,flies:6,gillNets:1,salt:4};
const blankStock=()=>Object.fromEntries(stockKeys.concat('water').map(k=>[k,0]));
function regionDefaults(){return {...pantryDefaults,...wildDefaults,homeStock:blankStock(),homeLoadout:{...defaultLoadout},homeAccess:null,pocketKitVersion:1,autoPackJobs:true,autoCampLoadout:true,remoteAccess:null,remoteCamps:{},iceHoles:{},iceFishingDays:{}}}
function stockCount(value,fallback=0){
 if(typeof value==='string'&&value.trim()!=='')value=Number(value);
 return Number.isSafeInteger(value)&&value>=0?value:fallback;
}
// NaN became null when the previous build wrote a save. Repair numbers before
// the first transfer, including caches the player hasn't visited recently.
function repairStorage(state){
 state.homeLoadout={...defaultLoadout,...state.homeLoadout};
 if(!state.pocketKitVersion){for(const [k,n] of Object.entries(pocketTargets))if(!state.homeLoadout[k])state.homeLoadout[k]=n;state.pocketKitVersion=1;}
 state.homeStock={...blankStock(),...state.homeStock};
 state.remoteCamps??={};
 const stores=[state,state.homeStock];
 for(const c of Object.values(state.remoteCamps)){
  if(!c)continue;
  c.stock={...blankStock(),...c.stock};c.fire=Math.max(0,Number(c.fire)||0);c.cellar=!!c.cellar;c.smoker=c.stage==='cabin'&&c.smoker===true;stores.push(c.stock);
 }
 const damaged=new Set();
 for(let k of stockKeys)state.homeLoadout[k]=stockCount(state.homeLoadout[k],defaultLoadout[k]);
 for(let stock of stores){
  for(let k of pantryKeys)if(stockCount(stock[k],null)===null)damaged.add(k);
  for(let k of [...stockKeys,'water','freshMeat','preservedMeat','salmon','trout'])stock[k]=stockCount(stock[k]);
 }
 for(let k of ['arrows','ammo','gardenCare','barrelWater'])state[k]=stockCount(state[k]);
 if(state.greenCrop)state.greenCrop.care=stockCount(state.greenCrop.care);
 const stashed={...pantryDefaults};
 for(let pile of Object.values(state.fieldLoads||{})){
  if(pile.species)continue;
  for(let bag of pile.bags||[]){
   if(!pantryKeys.includes(bag.key))continue;
   if(stockCount(bag.n,null)===null)damaged.add(bag.key);
   bag.n=stockCount(bag.n);bag.unit=packUnits[bag.key];stashed[bag.key]+=bag.n;
  }
 }
 if(damaged.size)recoverPantry(state,damaged,stores,stashed);
}
function withinHome(p=cam){return dist(p,world.camp)<=HOME_RADIUS}
function departureQuantity(k,needs=deliveryRequirements()){
 let base=s.lightPack?(pocketTargets[k]?Math.min(pocketTargets[k],stockCount(s.homeLoadout[k])):haulEssentials[k]||0):Math.max(0,Math.floor(Number(s.homeLoadout[k]??defaultLoadout[k])||0));
 return base+(s.autoPackJobs!==false?(needs[k]||0):0);
}
function syncStorage(quiet=false){
 let at=withinHome(),prev=s.homeAccess;
 if(prev===at){
  let incoming=!s.homeAccess&&!s.cargoVisit&&!s.remoteAccess&&currentCamp()?arrivalCargo():null;
  let changed=syncRemoteLoadout(quiet);
  checkArrival(quiet,incoming);return changed;
 }
 let short=false;
 s.homeStock??=blankStock();s.homeLoadout={...defaultLoadout,...s.homeLoadout};
 if(at){
  s.homeHaul=prev===false?{fresh:meatQty(s,'fresh'),food:meatQty(s,'food')}:{};
  if(prev===false)moveSpoilage('pack','home',s.fresh,s.fresh);for(let k of stockKeys){let n=stockCount(s.homeStock[k]);moveMeat(s.homeStock,s,k,n);s[k]=stockCount(s[k])+n;s.homeStock[k]=0}}
 else short=packForDeparture();
 s.homeAccess=at;
 if(!quiet&&prev!==null){toast(at?'Home supplies are available again.':short?'Pack weight limit reached. Extra supplies stayed home.':s.autoPackJobs!==false&&Object.keys(deliveryRequirements()).length?'Pack ready, including available materials for Eli. Remaining supplies are at home.':'Expedition pack ready. Remaining supplies are at home.')}
 let incoming=arrivalCargo();syncRemoteLoadout(quiet);checkArrival(quiet,incoming);return true;
}
function pointSegmentDistance(x,z,a,b){let dx=b.x-a.x,dz=b.z-a.z,u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}
const regionalPeaks=[[-142,-169,56,29],[-75,-210,48,33],[62,-170,57,30],[150,-158,45,37],[199,21,43,32],[-181,40,39,36],[-134,148,31,42],[91,184,35,32]];
function regionalElevation(x,z){
 let outer=Math.max(Math.abs(x),Math.abs(z));if(outer<108)return 0;
 let high=0;for(let [px,pz,h,w] of regionalPeaks){let dx=(x-px)/w,dz=(z-pz)/w;high+=h*Math.exp(-(dx*dx+dz*dz)*.9)}
 let blend=clamp((outer-108)/44,0,1);blend=blend*blend*(3-2*blend);
 let trail=Infinity;for(let route of regionalRoutes)for(let i=1;i<route.length;i++)trail=Math.min(trail,pointSegmentDistance(x,z,route[i-1],route[i]));
 let pass=clamp((trail-3)/17,0,1);
 let camp=1;for(let p of remoteSites)camp=Math.min(camp,clamp((Math.hypot(x-p.x,z-p.z)-7)/16,0,1));
 // Clear valley floors and pass corridors, rising to walkable hills and high ridges.
 return high*blend*mix(.20,1,pass)*camp;
}
function addRegionalTerrain(terrain,forest,decor,water,mountains){
 // Keep distant decorative peaks outside the entire playable square; nearby mountains use actual ground.
 for(let i=0;i<mountains.v.length;i+=7){mountains.v[i]*=4;mountains.v[i+2]*=4;mountains.v[i+1]*=1.9}
 let q=rng(174923),r=(a,b)=>a+(b-a)*q();
 for(let x=-232;x<232;x+=4)for(let z=-232;z<232;z+=4){
  if(x>=-148&&x<148&&z>=-148&&z<148)continue;
  // Creek is narrow, so subdivide the tiles at the channel.
  let near=Math.abs(x+2-streamX(z+2))<9,step=near?1:4;
  for(let xx=x;xx<x+4;xx+=step)for(let zz=z;zz<z+4;zz+=step){
   let h=height(xx+step/2,zz+step/2),col=h>32?shade(C.stone,C.snow,clamp((h-32)/32,0,.9)):h>15?shade(C.moss,C.stone,(h-15)/24):shade(C.grass,C.moss,.5+.5*Math.sin(xx*.14+zz*.10));
   terrain.quad([xx,height(xx,zz),zz],[xx+step,height(xx+step,zz),zz],[xx+step,height(xx+step,zz+step),zz+step],[xx,height(xx,zz+step),zz+step],tint(col,r(.92,1.07)),1);
  }
 }
 for(let z=-232;z<232;z+=1.5){if(z>=-148&&z<148)continue;water.quad([streamX(z)-3.05,-.26,z],[streamX(z)+3.05,-.26,z],[streamX(z+1.5)+3.05,-.26,z+1.5],[streamX(z+1.5)-3.05,-.26,z+1.5],C.water,2)}
 for(let route of regionalRoutes)for(let j=1;j<route.length;j++){
  let a=route[j-1],b=route[j],d=dist(a,b),n=Math.ceil(d/1.5),nx=(b.z-a.z)/d*.75,nz=-(b.x-a.x)/d*.75;
  for(let i=0;i<n;i++){let x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n),X=mix(a.x,b.x,(i+1)/n),Z=mix(a.z,b.z,(i+1)/n);if(waterHere(x,z))continue;let pts=[[x-nx,z-nz],[x+nx,z+nz],[X+nx,Z+nz],[X-nx,Z-nz]].map(([xx,zz])=>[xx,height(xx,zz)+.035,zz]);terrain.quad(...pts,C.path,1)}
 }
 for(let i=0;i<220;i++){let x=r(-222,222),z=r(-222,222),y=height(x,z);if(Math.max(Math.abs(x),Math.abs(z))<148||y>23||Math.abs(x-streamX(z))<5||remoteSites.some(p=>dist({x,z},p)<8)||regionalRoutes.some(route=>route.some((p,j)=>j&&pointSegmentDistance(x,z,route[j-1],p)<3.2))||world.trees.some(p=>dist({x,z},p)<3))continue;
  let h=r(3.5,7.8),t={id:'region-tree'+i,type:'tree',name:'Spruce',x,z,r:.48,h},m=new Mesh();spruce(m,x,z,h);t.vertices=m.v;for(let v of m.v)forest.v.push(v);world.trees.push(t);world.colliders.push(t);
 }
 for(let p of remoteSites.filter(p=>!p.abandoned)){
  trailMarker(decor,p);
  for(let i=0;i<8;i++){let ang=i*TAU/8,rad=11+i%3*4,xx=p.x+Math.cos(ang)*rad,zz=p.z+Math.sin(ang)*rad;if(waterHere(xx,zz)||world.trees.some(t=>dist(t,{x:xx,z:zz})<1.5))continue;let type=i%2?'branch':'rock',t={id:'region-'+p.id+'-'+i,type,name:type==='rock'?'Loose stones':'Fallen branches',x:xx,z:zz};if(type==='rock'){world.rocks.push(t);decor.rock(xx,height(xx,zz),zz,.45)}else{world.branches.push(t);decor.beam([xx-.45,height(xx,zz)+.12,zz],[xx+.60,height(xx,zz)+.12,zz+.25],.073,C.woodDark)}}
  for(let i=0;i<5;i++){let ang=i*TAU/5+.35,x=p.x+Math.cos(ang)*22,z=p.z+Math.sin(ang)*22;if(waterHere(x,z)||world.trees.some(t=>dist(t,{x,z})<2.2))continue;let h=5+i%3,t={id:'camp-tree-'+p.id+i,type:'tree',name:'Spruce',x,z,r:.48,h},m=new Mesh();spruce(m,x,z,h);t.vertices=m.v;for(let v of m.v)forest.v.push(v);world.trees.push(t);world.colliders.push(t)}
 }
 // The old trapper's clearing has no regional resource ring. Add two
 // stone piles away from the door without shifting existing resource IDs.
 const ruin=remoteSites.find(p=>p.abandoned);
 for(const [idx,dx] of [-7,7].entries()){
  let x=ruin.x+dx,z=ruin.z+5;
  while(world.trees.some(t=>dist(t,{x,z})<1.8)&&z<ruin.z+10)z+=1;
  world.rocks.push({id:'ruin-stones-'+idx,type:'rock',name:'Loose stones',x,z});
  for(const [u,v,r] of [[0,0,.48],[-.49,.18,.32],[.47,.25,.25],[.31,-.35,.29]])decor.rock(x+u,height(x+u,z+v),z+v,r);
 }
 for(let f of regionalFish){let y=height(f.x,f.z);decor.box(f.x,y,f.z,.14,1.4,.14,C.woodDark);decor.box(f.x,y+1.15,f.z,.85,.3,.13,C.wood)}
 for(let [i,p] of remoteSites.filter(p=>!p.abandoned).entries()){
  let speciesList=i===0?['Moose','Grouse']:i===1?['Hare','Black bear']:i===2?['Wolf','Hare']:['Deer','Moose'];
  for(let [j,name] of speciesList.entries()){let x=p.x+(j?18:-18),z=p.z+(j?11:-12);world.wildlife.push({id:'region-wild'+i+'-'+j,type:'hunt',name,x,z,homeX:x,homeZ:z,heading:0})}
  let tp={x:p.x+10,z:p.z+10,name:p.name};world.trapSites.push(tp);let y=height(tp.x,tp.z);decor.box(tp.x,y,tp.z,.14,1.25,.14,C.woodDark);decor.box(tp.x,y+.98,tp.z,.72,.26,.13,C.wood)
 }
}
function campState(p){return s.remoteCamps[p.id]}
// Camp balances only move actual inventory, not hypothetical quantities.
function balanceCampPack(p,deposit=true){return campLoadout(p,deposit)}
function balanceMessage(p,r){return p.name+': '+(r.stored?r.stored+' supplies stored':'no surplus')+' · '+(r.taken?r.taken+' supplies taken':'no refill')+'.'}
function syncRemoteLoadout(quiet=false){
 let old=remoteSites.find(p=>p.id===s.remoteAccess),now=!s.homeAccess?(old&&campState(old)&&dist(cam,old)<=8?old:currentCamp()):null;
 if(old?.id===now?.id)return false;
 s.remoteAccess=now?.id||null;
 if(s.autoCampLoadout===false){s.remoteStowed={};return false}
 // Preserve deliberate manual withdrawals when departing. Only top up nearby.
 if(old&&campState(old)&&!s.homeAccess&&dist(cam,old)<=10){let r=campLoadout(old,false,true);if(r.taken&&!quiet)toast(old.name+': pack topped up from camp stores.')}
 s.remoteStowed={};
 if(now){let r=campLoadout(now,true,true);r.taken+=refillShared38(now);if(!quiet)toast(balanceMessage(now,r))}
 return !!(old||now);
}
function campQty(c,k){return (Number(s[k])||0)+(Number(c?.stock?.[k])||0)+sharedQty38(c,k)}
function campSpend(c,k,n){let local=Math.min(n,Number(c?.stock?.[k])||0);if(local)c.stock[k]-=local;n-=local;let shared=Math.min(n,sharedQty38(c,k));if(shared)s.homeStock[k]-=shared;s[k]-=n-shared}
function campHasFire(c){return !!c&&(c.stage==='cabin'||c.stage==='tent'||c.fireRing)}
function campStatus(p,c){
 if(!c)return 'Establish a cache, base camp or trapper cabin.';
 return 'Cook and preserve directly from this cache and your pack. '+sharedNote38()+' Finished rations stay here.';
}
function campFirePoint(p){return {x:p.x+3.7,z:p.z+2}}
function campInterior(p,x,z){let c=campState(p);return !!c&&(c.stage==='cabin'?Math.abs(x-p.x)<1.7&&Math.abs(z-p.z)<2.05:c.stage==='tent'&&Math.hypot(x-p.x,z-p.z)<2.4)}
function currentCamp(){return remoteSites.find(p=>campState(p)&&dist(cam,p)<=6)}
function remoteShelter(){return remoteSites.some(p=>campInterior(p,cam.x,cam.z))}
function remoteHeated(){let p=currentCamp(),c=p&&campState(p);return !!c&&c.fire>0&&(campInterior(p,cam.x,cam.z)||(c.stage==='tent'||c.stage==='cache')&&dist(cam,campFirePoint(p))<3.7)}
function remoteCampBlocked(x,z){
 for(let p of remoteSites){let c=campState(p);if(p.abandoned&&(!c||c.stage!=='cabin')){if(Math.abs(x-p.x)<2.3&&Math.abs(z-p.z)<2.6)return true;continue}if(!c||c.stage!=='cabin')continue;let dx=Math.abs(x-p.x),dz=z-p.z;
  if(c.smoker&&smokerBlocks(p,x,z))return true;
  if(dx>1.68&&dx<2.34&&Math.abs(dz)<2.59||Math.abs(dz+2.25)<.34&&dx<2.34||Math.abs(dz-2.25)<.34&&dx>.55&&dx<2.34)return true;
  if(dx<1.4&&dz>-2.02&&dz< -1.1)return true;if(dx>.83&&dx<1.72&&dz>-.25&&dz<1.42)return true;
 }
 return false;
}
function remoteTargets(){return [...regionalFish,...remoteSites.map(p=>({...p,type:'remoteCamp',name:p.name+' · '+(campState(p)?.stage==='cabin'?'trapper cabin':campState(p)?.stage==='tent'?'base camp':campState(p)?'supply cache':p.abandoned?'needs restoration':'camp site')}))]}
function cellarTargets(){
 const p=currentCamp();
 if(!p||!campState(p)?.cellar)return [];
 return [{...p,x:p.x-3.6,type:'remoteCamp',name:'Root cellar · local provisions'}];
}
function smokerPoint(p){return {x:p.x+3.5,z:p.z-2.5}}
function smokerBlocks(p,x,z){
 const q=smokerPoint(p);
 return Math.abs(x-q.x)<1&&Math.abs(z-q.z)<.9;
}
function smokerTargets(){
 const p=currentCamp();
 if(!p||!campState(p)?.smoker)return [];
 return [{...smokerPoint(p),id:p.id,type:'remoteCamp',name:'Wood-fired smoker'}];
}
function remoteGeometry(m,state){
 for(let p of remoteSites){let c=state.remoteCamps[p.id],y=height(p.x,p.z),f=campFirePoint(p);if(c?.cellar)drawCellar(m,p.x-3.6,p.z,true);if(p.abandoned&&(!c||c.stage!=='cabin')){cabin(m,p.x,p.z,true);for(let i=0;i<3;i++)m.beam([p.x-1.8,y+.85+i*.46,p.z+2.42],[p.x+1.7,y+1.18+i*.46,p.z+2.42],.065,color('6c6253'),5);if(c){m.box(p.x+2.7,y,p.z-.7,.8,.65,.75,C.woodDark,7);if(c.fireRing||c.fire>0){campfire(m,f.x,f.z);if(c.fire>0)flames(m,f.x,f.z)}}continue}if(!c){for(let dx of [-.65,.65])m.box(p.x+dx,y,p.z,.13,.70,.13,C.woodDark);continue}
  if(c.stage==='cabin'){
   if(c.smoker){const q=smokerPoint(p);drawRemoteSmoker(m,q.x,q.z,!!c.smoking)}
   workshopMesh(m,p.x,p.z);let yy=y+.46;m.box(p.x-1.28,yy,p.z+.55,.64,.30,1.30,C.woodDark,7);m.box(p.x-1.28,yy+.30,p.z+.55,.65,.13,1.30,C.canvas,7);m.box(p.x+1.28,yy,p.z+.55,.64,.73,.65,C.roof,7);m.box(p.x+1.28,yy+.12,p.z+.9,.41,.28,.04,c.fire>0?color('ed9b42'):C.dark,7);m.beam([p.x+1.28,yy+.73,p.z+.55],[p.x+1.28,yy+3.40,p.z+.55],.085,C.stone,8)}
  else if(c.stage==='tent')tent(m,p.x,p.z);
  let x=p.x+2.6,z=p.z-.7;for(let i=0;i<2;i++)m.box(x+i*.5,height(x+i*.5,z),z,.44,.45,.65,C.woodDark);
  if(c.stage==='tent'||c.stage==='cache'&&(c.fireRing||c.fire>0)){campfire(m,f.x,f.z);if(c.fire>0)flames(m,f.x,f.z)}
 }
 for(let f of regionalFish)if(state.iceHoles[f.id]===state.day&&state.season===2){let x=streamX(f.z)+1.7;m.cone(x,-.243,f.z,.58,.58,.02,color('253f4e'),14)}
}
function remoteActions(t){
 let p=remoteSites.find(p=>p.id===t.id);if(!p)return [];let c=campState(p);if(c){c.stock??=blankStock();c.fire=Number(c.fire)||0}let build=(stage,name,desc,cost,h)=>action(name,desc,Object.entries(cost).map(([k,v])=>v+' '+LABEL[k]).join(' · ')+' · '+h+' h',()=>Object.entries(cost).every(([k,v])=>campQty(c,k)>=v)&&s.stamina>14,()=>{for(let [k,v] of Object.entries(cost))campSpend(c,k,v);s.remoteCamps[p.id]={...(c||{stock:blankStock(),fire:0}),stage};if(stage==='cabin'&&dist(cam,p)<2.7)relocateToGround(p.x,p.z+3.3,(x,z)=>!campInterior(p,x,z));if(p.abandoned&&stage==='cabin'){s.discoveries.oldCabin=true;journal('Restored the abandoned trapper cabin as a permanent remote shelter.')}advance(h,1.2);xp('Woodcraft',35);return p.abandoned&&stage==='cabin'?'Trapper cabin restored and claimed.':name.replace('Build','Built').replace('Establish','Established')+'.'},'🏕️');
 let restore=()=>build('cabin','Repair and claim cabin','Restore the walls, roof, stove and bunk; keep separate supplies here.',{logs:6,sup:3,stone:2},4);
 if(p.abandoned&&!c)return [restore(),build('cache','Establish supply cache','Store supplies outside the ruin before restoring it.',{logs:2,sup:1},1)];
 if(!c)return [build('cache','Build a supply cache','Keep your expedition supplies here, separate from home.',{logs:2,sup:1},1),build('tent','Establish a base camp','Tent, fire ring and separate storage.',{stick:6,sup:3,wood:3},2),build('cabin','Build a trapper cabin','A permanent shelter with bed, workbench, fire ring and storage.',{logs:12,sup:4,stone:3},6)];
 let supplies=[action('Balance pack with cache','Store surplus and refill to your expedition loadout, including water where available.','No time',()=>true,()=>{let r=balanceCampPack(p,true);r.taken+=refillShared38(p);return balanceMessage(p,r)},'🎒'),action('Access camp storage','Deposit locally or withdraw from local and linked home storage.','No time',()=>true,()=>{storagePanel(p.id);return 'Opened '+p.name+' storage.'},'📦')];
 let station=kitchenStation();
 if(station?.c!==c)return [];
 let a=[...localWork(station),...supplies];
 if(!c.cellar)a.push(cellarAction(station));
 if(c.stage==='cache'){
  if(!c.fireRing)a.push(action('Build a preservation fire ring','Get 10 hours of heat from 2 firewood instead of 4 hours from 3.','3 stones · 1 h',()=>campQty(c,'stone')>=3&&s.stamina>8,()=>{campSpend(c,'stone',3);c.fireRing=true;advance(1);xp('Woodcraft',15);return 'Built a fire ring for food preservation.'},'🔥'));

  if(p.abandoned)return [...a,restore()];
  return [...a,build('tent','Establish a base camp','Upgrade the cache to a sheltered campsite.',{stick:6,sup:3,wood:3},2),build('cabin','Build a trapper cabin','Upgrade to permanent shelter.',{logs:12,sup:4,stone:3},6)];
 }

 a.push(action('Sleep until morning','Rest in your shelter away from home.','Until 7 AM',()=>true,()=>{let h=s.hour<7?7-s.hour:31-s.hour;cam.x=p.x;cam.z=p.z;advance(h,.58);s.stamina=clamp(s.stamina+(c.stage==='cabin'?80:65),0,100);s.hp=clamp(s.hp+8,0,100);s.warm=clamp(s.warm+(c.stage==='cabin'?22:10),0,100);return 'Woke at '+p.name+'.'},'🛏️'));
 a.push(action('Take a short rest','Recover stamina at camp.','2 hours',()=>s.stamina<98,()=>{advance(2,.65);s.stamina=clamp(s.stamina+32,0,100);return 'Rested at camp.'},'🪑'));
 a.push(...basic().filter(a=>a.name!=='Cook and eat fresh food'));
 if(c.stage==='tent')a.push(build('cabin','Build a trapper cabin','Replace the tent with a permanent shelter.',{logs:12,sup:4,stone:3},6));
 else a.push(action('Step outside','Leave through the cabin doorway.','No time',()=>campInterior(p,cam.x,cam.z),()=>{relocateToGround(p.x,p.z+3.3,(x,z)=>!campInterior(p,x,z));resume();return 'Stepped outside.'},'🚪'),...crafting().filter(a=>/^(Repair|Sharpen|Craft arrows|Craft feather-fletched arrows|Tie fishing flies|Make fishing tackle|Make a small-game trap|Make a pack frame|Make snowshoes|Craft a hunting bow|Craft improved fishing rod)/.test(a.name)).map(a=>a.name==='Make a pack frame'?a:sharedMaterialAction38(a,c)));
 return a;
}
function storagePanel(id){
 let p=remoteSites.find(p=>p.id===id),c=p&&campState(p);if(!c||dist(cam,p)>6){toast('Move closer to the camp.');return}
 mode='storage';let rows=stockKeys.concat('water').map(k=>'<div class="storage-row"><div><b>'+ICON[k]+' '+LABEL[k]+'</b><small>Pack '+s[k]+' · Camp '+(c.stock[k]||0)+(sharedQty38(c,k)?' · Home '+sharedQty38(c,k):'')+(meatKey(k)?' · Meat '+meatQty(s,k)+' / '+meatQty(c.stock,k):'')+'</small>'+(k==='fresh'?catchSummary(s,'Pack')+catchSummary(c.stock,'Cache'):'')+'</div><input aria-label="Quantity '+LABEL[k]+'" type="number" id="stock-'+k+'" min="1" step="1" value="5"><button data-stock="'+id+':'+k+':deposit" '+(s[k]>0?'':'disabled')+'>Store</button><button data-stock="'+id+':'+k+':take" '+(c.stock[k]+sharedQty38(c,k)>0?'':'disabled')+'>Take</button></div>').join('');
 panel(p.name+' storage','LOCAL INVENTORY',provisionsButton()+'<p>'+lb(freeMass())+' free in pack. Automatic refills use this camp’s stores. Game meat stays in your pack until you choose to unload. Manual withdrawals above the loadout stay in your pack when leaving.</p><div class="storage-list">'+rows+'</div><button id="storageBack" data-camp="'+id+'">Back to camp &amp; food preservation</button>');
}
function transferStock(id,k,dir,n){
 let p=remoteSites.find(p=>p.id===id),c=p&&campState(p);
 if(!c||dist(cam,p)>6||!stockKeys.concat('water').includes(k)||!['deposit','take'].includes(dir))return false;
 n=Math.max(0,Math.floor(Number(n)||0));if(!n)return false;
 let max=dir==='deposit'?s[k]:(c.stock[k]||0)+sharedQty38(c,k);if(dir==='take'){max=Math.min(max,spaceFor(k));if(max<1){toast('Insufficient pack space or stock.');return false}}if(dir==='take'&&k==='water')max=Math.min(max,carryWaterCapacity()-s.water);
 n=Math.min(n,max);if(!n)return false;
 if(dir==='take'&&n>c.stock[k]){let shared=n-c.stock[k];if(k==='fresh')moveSpoilage('home','camp:'+id,shared,s.homeStock.fresh);moveMeat(s.homeStock,c.stock,k,shared);s.homeStock[k]-=shared;c.stock[k]+=shared}if(k==='fresh'){let pack=s.homeAccess?'home':'pack';if(dir==='deposit')moveSpoilage(pack,'camp:'+id,n,s.fresh);else moveSpoilage('camp:'+id,pack,n,c.stock.fresh)}if(dir==='deposit'){moveMeat(s,c.stock,k,n);(s.remoteStowed??={})[k]=true;s[k]-=n;c.stock[k]=(c.stock[k]||0)+n}else{moveMeat(c.stock,s,k,n);c.stock[k]-=n;s[k]+=n}save();return true;
}
function loadoutPanel(){
 mode='loadout';let needs=deliveryRequirements(),auto=s.autoPackJobs!==false,rows=stockKeys.map(k=>'<div class="loadout-row"><label for="load-'+k+'">'+ICON[k]+' '+LABEL[k]+' · '+lb(packUnits[k])+(needs[k]?'<small class="delivery-extra">Eli: '+needs[k]+' still needed</small>':'')+'</label><span>'+ (s.homeAccess?s[k]:(s.homeStock[k]||0))+' at home</span><input type="number" id="load-'+k+'" min="0" step="1" value="'+(s.homeLoadout[k]??defaultLoadout[k])+'" '+(s.homeAccess?'':'disabled')+'></div>').join('');
 let jobItems=Object.entries(needs).map(([k,n])=>n+' '+LABEL[k].toLowerCase()).join(' · ');
 panel('Expedition loadout','HOMESTEAD STORAGE','<div class="haul-card load-preview"><strong>'+lb(packLimit())+' capacity'+(s.lightPack?' · Hunting loadout overrides regular quantities':'')+'</strong><div id="departureWeight" aria-live="polite">'+departureEstimate()+'</div></div><p>'+(s.homeAccess?'Choose your regular departure supplies. The rest stay home.':'You are away from home. Change your next loadout when you return.')+'</p><label class="auto-delivery"><input id="packJobs" type="checkbox" '+(auto?'checked':'')+' '+(s.homeAccess?'':'disabled')+'> Automatically pack Eli’s outstanding requests, in addition to these quantities.</label><label class="auto-delivery"><input id="autoCampLoadout" type="checkbox" '+(s.autoCampLoadout!==false?'checked':'')+' '+(s.homeAccess?'':'disabled')+'> Automatically balance pack at remote camps on arrival and top up on departure.</label><p class="delivery-summary">'+(jobItems?'Outstanding deliveries: '+jobItems+'. Only supplies you actually own can be packed.':'No outstanding deliveries.')+'</p><p>Personal equipment always stays with you. Flour, spices and flies are packed from stock up to the selected targets, even in hunting mode. Set a target to zero to leave it behind.</p><div class="storage-list">'+rows+'</div><div class="buttons"><button id="saveLoadout" class="primary" '+(s.homeAccess?'':'disabled')+'>Save departure loadout</button><button id="regionMap">Regional map</button></div>');
}
function saveLoadout(){
 if(!s.homeAccess)return;s.autoPackJobs=$('packJobs').checked;s.autoCampLoadout=$('autoCampLoadout').checked;for(let k of stockKeys){let n=Number($('load-'+k).value);s.homeLoadout[k]=Number.isFinite(n)?Math.max(0,Math.floor(n)):defaultLoadout[k]}save();toast('Departure loadout saved.');resume();
}
function regionalMap(){
 mode='regionalMap';panel('Regional map','KACHEMAK BACKCOUNTRY','<div class="regional-map"><canvas id="regionalCanvas" width="600" height="600" aria-label="Regional map showing terrain, trails and remote camp sites"></canvas></div><div class="regional-legend"><span>◆ Homestead</span><span>● Camp site</span><span>■ Established camp</span><span>▲ You</span><span>◆ Discovered location</span><span>■ River docks · High Valley / South River</span></div><p>River travel connects the homestead, High Valley and South River. Willow Lake is a separate waterway.</p>'+smokeList()+fieldSummary()+'<div class="region-list">'+remoteSites.map(p=>{let d=Math.round(dist(cam,p)),c=campState(p);return '<div><strong>'+p.name+'</strong><small>'+p.detail+'</small><span>'+d+' m · '+(c?c.stage==='cabin'?(c.smoker?'Cabin · Smoker':'Cabin built'):c.stage==='tent'?'Base camp established':'Cache built':p.abandoned?'Needs restoration':'Unbuilt site')+'</span></div>'}).join('')+'</div><div class="buttons"><button id="loadoutBtn" class="primary">Expedition loadout</button><button id="resume">Return to world</button></div>');drawRegionalMap();
}
function drawRegionalMap(){
 let c=$('regionalCanvas');if(!c)return;let g=c.getContext('2d'),size=c.width,pad=16,k=(size-pad*2)/(REGION_LIMIT*2),pt=(x,z)=>[size/2+x*k,size/2+z*k];
 g.fillStyle='#253c31';g.fillRect(0,0,size,size);
 for(let x=-REGION_LIMIT;x<REGION_LIMIT;x+=4)for(let z=-REGION_LIMIT;z<REGION_LIMIT;z+=4){let h=height(x,z),v=clamp(h/55,0,1);g.fillStyle='rgb('+Math.floor(mix(37,170,v))+','+Math.floor(mix(67,176,v))+','+Math.floor(mix(52,161,v))+')';let [a,b]=pt(x,z);g.fillRect(a,b,4*k+1,4*k+1)}
 g.strokeStyle='#78a5b4';g.lineWidth=5;g.beginPath();for(let z=-REGION_LIMIT;z<=REGION_LIMIT;z+=2){let [a,b]=pt(streamX(z),z);z===-REGION_LIMIT?g.moveTo(a,b):g.lineTo(a,b)}g.stroke();
 let [lx,lz]=pt(lake.x,lake.z);g.fillStyle='#78a5b4';g.beginPath();g.ellipse(lx,lz,lake.rx*k,lake.rz*k,0,0,TAU);g.fill();
 g.strokeStyle='#d4c192';g.lineWidth=2;g.setLineDash([6,5]);for(let route of regionalRoutes){g.beginPath();route.forEach((p,i)=>{let [x,z]=pt(p.x,p.z);i?g.lineTo(x,z):g.moveTo(x,z)});g.stroke()}g.setLineDash([]);
 function pin(p,label,col,shape){let [x,z]=pt(p.x,p.z);g.fillStyle=col;g.strokeStyle='#203026';g.lineWidth=2;g.beginPath();if(shape==='diamond'){g.moveTo(x,z-8);g.lineTo(x+8,z);g.lineTo(x,z+8);g.lineTo(x-8,z);g.closePath()}else if(shape==='square')g.rect(x-6,z-6,12,12);else g.arc(x,z,6,0,TAU);g.fill();g.stroke();g.font='bold 13px system-ui';let w=g.measureText(label).width;let xx=clamp(x+9,4,size-w-8),zz=clamp(z+(label==='Willow Lake'?-25:-10),16,size-6);g.strokeStyle='#172820';g.lineWidth=4;g.strokeText(label,xx,zz);g.fillStyle='#f2ebd8';g.fillText(label,xx,zz)}
 g.strokeStyle='#e3c18599';g.setLineDash([4,4]);let [hx,hz]=pt(world.camp.x,world.camp.z);g.beginPath();g.arc(hx,hz,HOME_RADIUS*k,0,TAU);g.stroke();g.setLineDash([]);
 pin(world.camp,'Homestead','#efca85','diamond');pin(world.neighbor,'Eli','#e1ad6d');pin(lake,'Willow Lake','#9fced9');for(let p of remoteSites)pin(p,p.name,campState(p)?'#f0ca82':'#ded5b5',campState(p)?'square':'dot');
 for(let id of Object.keys(s.netSets41||{})){let p=fishSite41(id);if(p)pin(p,'Gill net','#efa95b','diamond');}
 for(let item of surveySites){let p=surveyPoint(item);if(s.discoveries?.[p.id])pin(p,p.name,'#a3d9b8','diamond')}
 let plant=wildMarker();if(plant)pin(plant,plant.name,'#dcf387','diamond');
 for(let t of lumberTargets())if(t.type==='sawmill'||t.improvement&&['barn','shed','shelter','bridge','dock'].includes(t.improvement))pin(t,t.name,'#c6b588','square');
 for(let p of riverDockTargets39())pin(p,riverDocks39[p.dockId].short+(s.riverDocks39[p.dockId]?'':' site'),'#9fced9','square');for(let b of boatTargets39())pin(b,b.boatId==='river'?'River canoe':'Lake canoe','#c3b98b','diamond');
 for(let fire of s.trailFires)if(fire.fire)pin(fire,'Trail fire','#ffb15e','diamond');
 for(let h of fieldEntries())pin(h,fieldName(h),'#ff925c','square');
 g.fillStyle='#fff';g.font='bold 14px system-ui';g.fillText('N',size/2-4,14);let [x,z]=pt(cam.x,cam.z);g.save();g.translate(x,z);g.rotate(cam.yaw);g.fillStyle='#f9f8ee';g.strokeStyle='#27342e';g.lineWidth=2;g.beginPath();g.moveTo(0,-10);g.lineTo(7,7);g.lineTo(0,3);g.lineTo(-7,7);g.closePath();g.fill();g.stroke();g.restore();
}
function localIceOpen(id){return id==='fish'?s.iceHoleDay===s.day:s.iceHoles[id]===s.day}
function setLocalIce(id){if(id==='fish')s.iceHoleDay=s.day;else s.iceHoles[id]=s.day}
function localIceFished(id){return id==='fish'?s.iceFishDay===s.day:s.iceFishingDays[id]===s.day}
function markIceFished(id){if(id==='fish')s.iceFishDay=s.day;else s.iceFishingDays[id]=s.day}
function beginJump(){
 if(s.canoe.aboard)return;
 if(!packMotion().jump){toast(towing()?'Park the sled to jump.':'Too heavy to jump.');return}
 if(mode!=='play'||(cam.jump||0)>.001||s.stamina<5||s.thirst<8||wadingAt(cam.x,cam.z)||weaponRaised)return;
 cam.jump=.015;let snow=snowTravel();cam.jumpVelocity=4.4*(1-Math.min(.28,snow.depth*.009));s.stamina=Math.max(0,s.stamina-3*snow.effort);
}
function jumpFrame(dt){
 if(mode!=='play'){cam.jump=0;cam.jumpVelocity=0;return}
 if(!cam.jump&&!cam.jumpVelocity)return;
 cam.jump=Math.max(0,(cam.jump||0)+(cam.jumpVelocity||0)*dt);cam.jumpVelocity=(cam.jumpVelocity||0)-11.8*dt;if(cam.jump<=0){cam.jump=0;cam.jumpVelocity=0}
}
