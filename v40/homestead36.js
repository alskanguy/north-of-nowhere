/* Spring harvests, lumber, and an independent lake canoe. */
'use strict';
const extraStockWeights={boards:220,beams:650,posts:350,sawdust:15,sap:105,syrup:8,oil:3,herbs:1,gillNets:500,salt:12,wholeSalmon:300,wholeTrout:300};
const extraLabels={boards:'Boards',beams:'Beams',posts:'Posts',sawdust:'Sawdust',sap:'Birch sap (pints)',syrup:'Birch syrup (servings)',oil:'Cooking oil',herbs:'Dried herbs',gillNets:'Gill nets',salt:'Salt (portions)',wholeSalmon:'Whole salmon (yield portions)',wholeTrout:'Whole trout (yield portions)'};
const extraIcons={boards:'🪵',beams:'🪵',posts:'🪵',sawdust:'🪵',sap:'🪣',syrup:'🍯',oil:'🫗',herbs:'🌿',gillNets:'🛟',salt:'🧂',wholeSalmon:'🐟',wholeTrout:'🐟'};
function homestead36Defaults(){return {birchTaps:{},tapKits:0,sawmill:false,canoe:{x:110,z:-55,aboard:false,cargo:{},heading:0}}}
function repairHomestead36(state){
 state.birchTaps=state.birchTaps&&typeof state.birchTaps==='object'?state.birchTaps:{};
 state.tapKits=stockCount(state.tapKits);state.sawmill=!!state.sawmill;
 repairWater39(state);
}
function birchSeason(state=s){return state.season===3&&state.day%30>=3&&state.day%30<19}
function birchYield(t,state=s){let tap=state.birchTaps[t.id];return tap&&birchSeason(state)&&!state.felled[t.id]&&tap.year===Math.floor(state.day/120)?Math.min(8,Math.max(0,Math.floor((state.day*24+state.hour-tap.at)/3))):0}
function treeSpringActions(t){
 let a=[],standing=()=>!s.felled[t.id]&&dist(t,cam)<=5.3;
 if(t.name==='Spruce'&&wildSeason('tips')){let p=forageBeds.find(p=>p.kind==='tips'&&p.tree?.id===t.id);if(p)a.push(harvestWild(p))}
 if(t.name==='Birch'){
  let tap=()=>s.birchTaps[t.id],ready=()=>standing()&&birchSeason();
  if(birchSeason()||tap()){
   a.push(action('Tap birch','Install a reusable spile and covered bucket; sap accumulates during the spring run.','1 tap kit · 15 min',()=>ready()&&!tap()&&s.tapKits>0,()=>{if(!ready()||tap()||!s.tapKits)return 'Tap unavailable.';s.tapKits--;s.birchTaps[t.id]={year:Math.floor(s.day/120),at:s.day*24+s.hour};advance(.25);return 'Installed a birch tap. Return after 3 hours.'},'🪣'));
   a.push(action('Collect birch sap',birchYield(t)+' pints ready · maximum 8 per bucket.','5 min',()=>ready()&&birchYield(t)>0,()=>{let n=birchYield(t);if(!ready()||!n)return 'No sap ready.';s.sap+=n;tap().at=s.day*24+s.hour;advance(5/60);return 'Collected '+n+' pints of birch sap.'},'🪣'));
   a.push(action('Recover birch tap','Remove the bucket and spile for another season.','5 min',()=>standing()&&!!tap(),()=>{if(!standing()||!tap())return 'No tap.';delete s.birchTaps[t.id];s.tapKits++;advance(5/60);return 'Recovered the reusable tap kit.'},'🪣'));
  }
 }
 return a;
}
function timberRecipes(){
 return [
 action('Make birch tapping kit','A reusable spile and covered collection bucket.','2 supplies · 1 branch · 30 min',()=>s.sup>=2&&s.stick>=1,()=>{if(s.sup<2||s.stick<1)return 'Need materials.';s.sup-=2;s.stick--;s.tapKits++;advance(.5);return 'Made a reusable birch tap kit.'},'🪣'),
 ...lumberProcessingActions(false),
 action('Build a small sawmill',s.sawmill?'Sawmill ready. Walk to it and press E for faster milling.':'Assemble a hand-powered milling station at the homestead.','8 boards · 2 beams · 4 posts · 6 supplies · 5 h',()=>s.homeAccess&&!s.sawmill&&s.boards>=8&&s.beams>=2&&s.posts>=4&&s.sup>=6,()=>{if(!s.homeAccess||s.sawmill||s.boards<8||s.beams<2||s.posts<4||s.sup<6)return 'Need materials.';s.boards-=8;s.beams-=2;s.posts-=4;s.sup-=6;s.sawmill=true;s.millServiceDay=s.day;advance(5,1.2);return 'Built the homestead sawmill.'},'🪚'),
 action('Build storage chest from boards','Use milled lumber instead of whole logs.','6 boards · 4 stones · 2 supplies',()=>s.cabin&&s.homeAccess&&!s.shelfUpgrade&&s.boards>=6&&s.stone>=4&&s.sup>=2,()=>{if(!s.cabin||!s.homeAccess||s.shelfUpgrade||s.boards<6||s.stone<4||s.sup<2)return 'Need materials.';s.boards-=6;s.stone-=4;s.sup-=2;s.shelfUpgrade=true;advance(2);return 'Built a storage chest from boards.'},'📦'),
 action('Use sawdust for kindling','Compress dry sawdust into a small firewood portion.','6 sawdust → 1 firewood · 10 min',()=>s.sawdust>=6,()=>{if(s.sawdust<6)return 'Need sawdust.';s.sawdust-=6;s.wood++;advance(1/6);return 'Made kindling.'},'🪵')
 ];
}
function syrupAction(){
 const station=mealStation(),ready=()=>sameKitchen(station)&&nearFire()&&kitchenCount(station,'sap')>=12&&enoughHeat(station,120);
 return action('Reduce birch sap to syrup','Slowly evaporate sap at a lit hearth. Compressed game recipe; 12 pints yields a small serving.','12 sap · 2 hours of fire',ready,()=>{if(!ready())return 'Need sap and a hot hearth.';for(let i=0;i<12;i++)takeIngredient(station,'sap');s.syrup++;advance(2,.9);xp('Survival',15);return 'Reduced birch sap into a serving of syrup.'},'🍯');
}
function drawSpringStructures(m,state){
 for(let t of world.trees){if(!state.birchTaps[t.id]||state.felled[t.id])continue;let y=height(t.x,t.z);m.beam([t.x,y+1.05,t.z],[t.x+.32,y+.93,t.z],.035,color('a6a9a1'),6);m.cone(t.x+.36,y+.49,t.z,.18,.23,.35,color('87918d'),10,7);m.cone(t.x+.36,y+.84,t.z,.24,.24,.04,color('394846'),10,7)}

}
const canoeCargoKeys=['food','fresh','wood','logs','sup','stone','stick','boards','beams','posts','sawdust','sap','flour','spices','oil','herbs','syrup','water','hide','rawHide','rawPelt','pelt','seeds','potatoes','carrots','onions','peas','chives','shoots','tips','blueberries','cranberries','traps','feathers','flies','gillNets','salt','wholeSalmon','wholeTrout'];
function canoeMass(b=s.canoe){return canoeCargoKeys.reduce((n,k)=>n+stockCount(b.cargo?.[k])*packUnits[k],0)+boatGameMass39(b)}
function canoeTarget(){return boatTarget39(s.canoe)}
function canoeShore(b=s.canoe){
 if(boatId39(b)==='river')return riverShore39(b);
 let a=Math.atan2((b.z-lake.z)/lake.rz,(b.x-lake.x)/lake.rx);
 for(let i=0;i<25;i++){let ang=a+(i===0?0:(i%2?1:-1)*Math.ceil(i/2)*.065);
  for(let f of [1.03,1.08,1.13,1.19,1.25]){let x=lake.x+Math.cos(ang)*lake.rx*f,z=lake.z+Math.sin(ang)*lake.rz*f;if(!waterHere(x,z)&&canMove(x,z)&&height(x,z)>-.24)return {x,z};}
 }return null;
}
function canoeLaunch(b=s.canoe){
 if(boatId39(b)==='river')return riverLaunch39(b);
 let a=Math.atan2((b.z-lake.z)/lake.rz,(b.x-lake.x)/lake.rx);
 for(let f of [.94,.9,.85,.8]){let p={x:lake.x+Math.cos(a)*lake.rx*f,z:lake.z+Math.sin(a)*lake.rz*f};if(waterHere(p.x,p.z))return p}return null;
}
function canoeBoard(b=s.canoe){
 if(!b||s.canoe.aboard||b.aboard||s.season===2||dist(cam,b)>5.3||towing())return false;
 let p=canoeLaunch(b);if(!p)return false;if(b!==s.canoe){s.otherCanoe39=s.canoe;s.canoe=b}rodCancel();chooseWeapon(null);Object.assign(b,p,{aboard:true,heading:cam.yaw,route:null});Object.assign(cam,p,{bob:0,jump:0});syncStorage(true);return true;
}
function canoeLand(force=false){
 let b=s.canoe;if(!b.aboard||!force&&boatId39(b)==='lake'&&lakeDistance(b.x,b.z)<.80)return false;
 let p=canoeShore(b);if(!p)return false;rodCancel();Object.assign(b,p,{aboard:false,route:null,paddling:false});Object.assign(cam,p,{bob:0,jump:0});syncStorage(true);return true;
}
function canoeTransfer(k,dir,b=s.canoe){return cargoTransfer39(b,k,dir)}
function canoeActions(t){
 let b=t?.boatId?boatById39(t.boatId):s.canoe;if(!b)return [];
 let near=()=>boatNear39(b),capacity=boatCargoCap39(b),cap=lb(capacity),isRiver=boatId39(b)==='river',actions=[
 action('Board canoe',isRiver?'Paddle the creek with WASD. Press E to land, manage freight or follow the river to a camp.':'Paddle Willow Lake with WASD. Press E for cargo or to land; fish using your rod.','Open-water season',()=>near()&&!s.canoe.aboard&&!b.aboard&&s.season!==2&&!towing(),()=>{if(!canoeBoard(b))return 'Cannot launch here.';resume();return 'Aboard the canoe.'},'🛶'),
 action('Land on nearby shore','Pull the canoe ashore on a safe bank.','No time',()=>b===s.canoe&&b.aboard&&(isRiver||lakeDistance(b.x,b.z)>=.80),()=>{if(b!==s.canoe||!canoeLand())return 'Move closer to a safe bank.';resume();return 'Canoe pulled ashore.'},'🛶'),
 ...canoeFishing41(b),...riverRouteActions39(b),...boatFreightActions39(b)];
 for(let k of canoeCargoKeys){
  if(s[k]>0)actions.push(action('Stow '+LABEL[k].toLowerCase(),'Up to five units · cargo '+lb(canoeMass(b))+' / '+cap+'.','Available '+s[k]+' · canoe '+stockCount(b.cargo[k]),()=>near()&&s[k]>0&&boatCargoRoom39(b)>=packUnits[k],()=>canoeTransfer(k,'store',b)?'Stowed cargo.':'No cargo space or stock.',ICON[k]));
  if(b.cargo[k]>0)actions.push(action('Retrieve '+LABEL[k].toLowerCase(),'Take up to five units.','Canoe '+b.cargo[k],()=>near()&&(s.homeAccess||spaceFor(k)>0),()=>canoeTransfer(k,'take',b)?'Retrieved cargo.':'Pack full.',ICON[k]));
 }
 return actions;
}
function canoeMoving(dt){
 let b=s.canoe,river=boatId39(b)==='river';cam.yaw+=((keys.arrowright?1:0)-(keys.arrowleft?1:0))*dt*1.7;
 let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),r=(keys.d?1:0)-(keys.a?1:0);
 if(f||r||keys.arrowleft||keys.arrowright)b.route=null;
 let speed=(rodSession?.trolling?1.8:river?4.9:3.5)*(1-.35*clamp(canoeMass(b)/boatCargoCap39(b),0,1)),moved=false;
 if(river&&b.route){moved=riverAutoStep39(b,dt,speed);if(!moved){cam.bob=0;b.paddling=false;return false}}
 else{
  if(!f&&!r){cam.bob=0;b.paddling=false;return false}
  let d=Math.hypot(f,r),dx=(Math.sin(cam.yaw)*f+Math.cos(cam.yaw)*r)/d*dt*speed,dz=(-Math.cos(cam.yaw)*f+Math.sin(cam.yaw)*r)/d*dt*speed+(river?.28*dt:0);
  let oldX=cam.x,oldZ=cam.z,allowed=(x,z)=>canoeNavigable39(b,x,z);
  if(allowed(cam.x+dx,cam.z))cam.x+=dx;if(allowed(cam.x,cam.z+dz))cam.z+=dz;
  moved=Math.hypot(cam.x-oldX,cam.z-oldZ)>.001;
 }
 Object.assign(b,{x:cam.x,z:cam.z,heading:cam.yaw,paddling:moved});cam.bob=Math.sin(performance.now()/550)*.027;syncStorage(true);if(moved)advance(dt*.011,1.1,{travel:true,heat:.4});return moved;
}
function drawCanoe(m,b,state,t=0){
 let y=b.aboard?-.26+(state.creekRise||0):height(b.x,b.z)+.06,heading=b.heading||0,cs=Math.cos(heading),sn=Math.sin(heading);
 let v=(x,h,z)=>[b.x+x*cs+z*sn,y+h,b.z-x*sn+z*cs];
 let river=boatId39(b)==='river',hull=color(river?'98643c':'536e55'),rim=color(river?'dfbd84':'b39768'),inside=color('8a7658');
 for(let i=0;i<12;i++){let z=-2.1+i*.35,zz=z+.35,w=.56*Math.sin(Math.PI*i/12),ww=.56*Math.sin(Math.PI*(i+1)/12);
  for(let side of [-1,1]){m.quad(v(side*w*.62,.04,z),v(side*ww*.62,.04,zz),v(side*ww,.42,zz),v(side*w,.42,z),hull,7);m.quad(v(side*w*.62,.04,z),v(side*w,.42,z),v(side*ww,.42,zz),v(side*ww*.62,.04,zz),inside,7);m.beam(v(side*w,.43,z),v(side*ww,.43,zz),.045,rim,5);}
  m.quad(v(-w*.62,.05,z),v(w*.62,.05,z),v(ww*.62,.05,zz),v(-ww*.62,.05,zz),inside,7)
 }
 for(let z of [-.75,.78])m.beam(v(-.49,.33,z),v(.49,.33,z),.12,rim,4);
 if(river){for(let z=-1.4;z<=1.4;z+=.35){let w=.50*Math.cos(z*PI/4.1);m.beam(v(-w,.13,z),v(w,.13,z),.026,color('d1ab77'),6,7)}}
 if(canoeMass(b)>0){let n=Math.min(5,Math.max(1,Math.ceil(canoeMass(b)/6500)));for(let i=0;i<n;i++){let z=-1.1+i*.49;m.beam(v(-.15,.22,z),v(.15,.22,z),.17,color(i%2?'a78b5d':'967f56'),7,7);m.beam(v(-.13,.34,z),v(-.13,.09,z),.02,C.woodDark,6,7);}}
 if(b.aboard&&b.paddling){
  // A narrow V wake and alternating paddle stroke on the existing water plane.
  let side=Math.sin(t*2.8)>0?1:-1,stroke=Math.sin(t*5.6),tipZ=.30+stroke*.78;
  m.beam(v(side*.25,.78,.1),v(side*.96,.04,tipZ),.035,color('c8a06a'),6,7);m.beam(v(side*.96,.04,tipZ),v(side*1.12,-.02,tipZ+.23),.10,color('ae854f'),6,7);
  for(let d of [-1,1])for(let i=0;i<5;i++){let z=2.0+i*.39,w=.3+i*.13;m.quad(v(d*w,.014,z),v(d*(w+.05),.014,z),v(d*(w+.20),.014,z+.30),v(d*(w+.14),.014,z+.30),color('91b7b7'),7)}
 }else{m.beam(v(-.42,.47,-1.25),v(-.42,.47,1.05),.031,color('d0a56e'),6,7);m.beam(v(-.42,.47,1.02),v(-.42,.47,1.45),.095,color('a97d48'),7,7);}
}
function familyCount(a,state){return (state.season===3&&state.day%30>=16||state.season===0)&&['Moose','Deer','Black bear','Brown bear'].includes(a.name)&&Math.abs(Math.round(a.homeX*19+a.homeZ*11))%3===0?(a.name.includes('bear')?2:1):0}
function drawFamily(m,a,state,t){
 let n=familyCount(a,state);for(let i=0;i<n;i++){let side=i? -1:1,h=a.heading||0,x=a.x-Math.sin(h)*1.7+Math.cos(h)*side*.95,z=a.z-Math.cos(h)*1.7-Math.sin(h)*side*.95;if(waterHere(x,z))continue;wildlifeGeometry(m,{...a,x,z,juvenile:true},false,t)}
}
