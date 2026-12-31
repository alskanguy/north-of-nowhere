/* Portable fires are heat sources only. They never become camps, trigger an
   arrival prompt, accept a delivery, or transfer the contents of a pack. */
'use strict';
function trailDefaults(){
 return {trailFires:[],trailSerial:0,trailHarvest:{},brushTaken:{},wildPin:null};
}
function restoreTrail(state){
 const fires=Array.isArray(state.trailFires)?state.trailFires:[];
 state.trailFires=fires.filter(f=>f&&typeof f.id==='string'&&/^hearth-\d+$/.test(f.id)&&
  Number.isFinite(f.x)&&Number.isFinite(f.z)&&Math.max(Math.abs(f.x),Math.abs(f.z))<=REGION_LIMIT&&
  Number.isFinite(f.fire)&&f.fire>=0&&f.fire<=6);
 state.trailSerial=state.trailFires.reduce((n,f)=>Math.max(n,Number(f.id.slice(7))),stockCount(state.trailSerial));
 for(let k of ['trailHarvest','brushTaken'])if(!state[k]||typeof state[k]!=='object')state[k]={};
}
function nearbyHearth(litOnly=false){
 if(!s.trailFires.length||interiorLighting(cam.x,cam.z,s))return null;
 let pick=null,range=3.7;
 for(let f of s.trailFires){
  let d=dist(cam,f);
  if(d>3.7||litOnly&&!f.fire)continue;
  if(pick&&(!!pick.fire===!!f.fire?d>range:!!pick.fire))continue;
  pick=f;range=d;
 }
 return pick;
}
function fieldStation(f){
 return f?{id:f.id,name:'Trail fire',place:'Trail fire',c:kitchenStation()?.c||null,trail:f}:null;
}
function mealStation(preferTrail=false){
 const camp=kitchenStation(),f=nearbyHearth(true);
 return f&&(preferTrail||!camp||!(camp.c||s).fire)?fieldStation(f):camp;
}
function mealFire(station){return station?.trail||station?.c||s}
function burnTrail(hours){
 for(let f of s.trailFires){
  if(!f.fire)continue;
  f.fire=Math.max(0,f.fire-hours);
  if(f.fire<1e-7){f.fire=0;f.cold=s.day}
 }
 if(s.trailFires.length)s.trailFires=s.trailFires.filter(f=>f.fire||f.cold>=s.day-1);
}
function harshWeather(){return /storm|blizzard|rain/i.test(s.weather)}
function fireTime(hours){
 const m=Math.max(0,Math.floor(hours*60+1e-6));
 return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
}
function openGround(x,z){
 return Math.max(Math.abs(x),Math.abs(z))<REGION_LIMIT&&Math.abs(x-streamX(z))>3.1&&
  lakeDistance(x,z)>1.02&&!waterHere(x,z)&&!bridgeHere(x,z)&&!interiorLighting(x,z,s);
}
function goodFireSpot(p){
 const {x,z}=p;
 if(!openGround(x,z)||!canMove(x,z)||s.trailFires.some(f=>dist(f,p)<3.8))return false;
 if((s.cabin&&Math.abs(x-world.build.x)<4.4&&Math.abs(z-world.build.z)<4.7)||
  (!s.cabin&&(dist(p,world.camp)<3.5||dist(p,world.fire)<2.4))||
  (s.smoke&&dist(p,world.smoke)<3.2)||dist(p,world.garden)<3.2||dist(p,world.cellar)<2.6||
  dist(p,{x:30,z:-41})<4.6||dist(p,{x:44,z:-51})<4.6||
  projectSolids(s).some(b=>dist(b,p)<b.r+1.65))return false;
 for(let site of remoteSites){
  let c=campState(site);
  if((c||site.abandoned)&&dist(site,p)<4.6||c?.smoker&&dist(smokerPoint(site),p)<2||
   c?.cellar&&dist(p,{x:site.x-3.6,z:site.z})<2||c&&dist(p,campFirePoint(site))<2.0)return false;
 }
 if(world.trees.some(t=>!s.felled[t.id]&&dist(p,t)<1.6)||world.berries.some(b=>dist(b,p)<1.35)||
  forageBeds.some(b=>dist(b,p)<1.48)||fieldEntries().some(b=>dist(b,p)<1.7))return false;
 const y=trailGround(x,z);
 for(let j=0;j<8;j++){
  let X=x+.85*Math.cos(j*PI/4),Z=z+.85*Math.sin(j*PI/4);
  if(!openGround(X,Z)||!canMove(X,Z)||Math.abs(y-trailGround(X,Z))>.34)return false;
 }
 return true;
}
function findFireSpot(){
 if(!openGround(cam.x,cam.z)||remoteShelter()||cam.jump>.05||!s.cabin&&dist(world.camp,cam)<1.7)return null;
 // Look ahead first, then fan out beside the player if a trunk is in the way.
 for(let d of [2.55,1.85,3.25])for(let j=0;j<16;j++){
  const a=cam.yaw+Math.ceil(j/2)*(j%2?1:-1)*PI/8;
  const p={x:cam.x+Math.sin(a)*d,z:cam.z-Math.cos(a)*d};
  if(goodFireSpot(p))return p;
 }
 return null;
}
function brushSource(){
 let best=null,range=16;
 for(let t of [...world.branches,...world.trees]){
  let d=dist(cam,t);
  if(d>range||s.felled[t.id]||s.day-(s.brushTaken[t.id]??-99)<3||
     t.type==='branch'&&s.day-(s.used[t.id]??-99)<2)continue;
  best=t;range=d;
 }
 return best;
}
function fieldFuel(f){
 const lit=!!f?.fire,rate=harshWeather()?2/3:1;
 const batch=lit?[
  {wood:1,minutes:90},{stick:3,minutes:45}
 ]:[
  {wood:1,stick:2,minutes:180},{wood:2,minutes:180},{stick:4,minutes:90}
 ];
 let plan=batch.find(b=>(b.wood||0)<=s.wood&&(b.stick||0)<=s.stick);
 if(!plan)return null;
 const label=[plan.wood?plan.wood+' firewood':'',plan.stick?plan.stick+' branches':''].filter(Boolean).join(' + ');
 return {...plan,label,hours:plan.minutes*rate/60};
}
function buildFireActions(f){
 const spot=f||findFireSpot(),lit=!!f?.fire,plan=fieldFuel(f),brush=brushSource();
 const canPlace=()=>!!spot&&(!f?(!nearbyHearth()&&openGround(cam.x,cam.z)&&dist(cam,spot)<3.7&&goodFireSpot(spot)):
  nearbyHearth()===f&&!!f.fire===lit);
 const light=(fuel,scrounge=false)=>{
  const hours=fuel?.hours||0,mins=scrounge?25:lit?0:10;
  const fits=()=>!lit||f.fire+hours<=6+1e-7;
  const ready=()=>canPlace()&&fits()&&(scrounge?brushSource()===brush&&!!brush:
   !!fuel&&s.wood>=(fuel.wood||0)&&s.stick>=(fuel.stick||0));
  let title=scrounge?'Gather deadfall and light a fire':lit?'Add fuel':f?'Relight the coals':'Light a trail fire';
  let hint=!spot?'Move outside to clear, level ground away from buildings, water and ice.':
   !fits()?'Plenty of fuel on the fire already.':
   !fuel?(lit?'Need 1 firewood or 3 branches.':'Use 1 firewood and 2 branches, 2 firewood, or 4 branches.'):
   (scrounge?'Use fallen wood from '+Math.ceil(dist(cam,brush))+' m away. No pack space needed. ':fuel.label+'. ')+
   (lit?'Adds ':'Burns for ')+fireTime(hours)+(harshWeather()?' in this weather.':'.');
  let a=action(title,hint,mins?mins+' min':'No time',ready,()=>{
   if(!ready())return 'Check your fuel and the ground nearby.';
   if(scrounge){
    s.brushTaken[brush.id]=s.day;
    if(brush.type==='branch')s.used[brush.id]=s.day;
   }else{s.wood-=fuel.wood||0;s.stick-=fuel.stick||0}
   if(mins)advance(mins/60,.7);
   if(dist(spot,cam)>3.7)return 'You had to leave the fire site.';
   const site=f||{...spot,id:'hearth-'+(++s.trailSerial),fire:0};
   if(!s.trailFires.includes(site))s.trailFires.push(site);
   site.fire=Math.min(6,site.fire+hours);delete site.cold;
   if(!lit){
    cam.yaw=Math.atan2(site.x-cam.x,cam.z-site.z);
    cam.pitch=-.28;
    xp('Survival',6);
   }
   return 'Trail fire · '+fireTime(site.fire)+' of heat. Press C to warm up, cook or rest.';
  },'🔥');
  a.trailLight=!lit;return a;
 };
 let actions=[light(plan)];
 if(!lit&&brush)actions.push(light({hours:harshWeather()?1:1.5},true));
 return actions;
}
function packedCut(){
 for(const h of Object.values(s.fieldLoads)){
  if(!h.species)continue;
  const bag=h.loaded.find(b=>b.key==='fresh'&&b.n>0);
  if(bag)return {h,bag};
 }
 return null;
}
function takePackedCuts(n){
 let count=0;while(n>0){const cut=packedCut();if(!cut)break;const {h,bag}=cut;let used=Math.min(n,bag.n);bag.n-=used;n-=used;count+=used;if(!bag.n)h.loaded.splice(h.loaded.indexOf(bag),1);if(!h.loaded.length&&!h.bags.length){delete s.fieldLoads[h.id];if(s.haulTrack===h.id)s.haulTrack=null}}return count;
}
function trailSmokeAction(f){
 const at=fieldStation(f),plan=()=>{let fresh=kitchenCount(at,'fresh'),n=Math.min(5,fresh+onBoardMeat());return {loose:Math.min(n,fresh),n,out:n?Math.max(1,Math.floor(n*.8)):0}};
 const ready=()=>nearbyHearth(true)===f&&f.fire+1e-7>=2&&campQty(at.c,'stick')>=1&&plan().n>0;
 let batch=plan();return action('Smoke fresh food on trail',batch.n?'Smoke '+batch.n+' portions into '+batch.out+' preserved rations. Loose food first; uses packed cuts only if needed. Requires 2 hours of heat and 1 branch for the rack.':'Bring fresh fish or game to the fire.','1 branch · 2 h',ready,()=>{if(!ready())return 'Need fresh food, a branch and two hours of heat.';const b=plan();let meat=b.loose?kitchenTakeFresh(at,b.loose):0;meat+=takePackedCuts(b.n-b.loose);campSpend(at.c,'stick',1);storeBatch(at.c?at.c.stock:s,b.out,meat);advance(2,.7);return 'Smoked '+b.n+' portions into '+b.out+' preserved rations.'},'🥫');
}
function firesideActions(f){
 const at=fieldStation(f),ready=mins=>nearbyHearth(true)===f&&f.fire+1e-7>=mins/60;
 const timed=(title,desc,mins,valid,perform,icon)=>action(title,ready(mins)?desc:'Add fuel first. '+desc,mins+' min',
  ()=>ready(mins)&&valid(),()=>{
   if(!ready(mins)||!valid())return 'Check your supplies and the fire.';
   const note=perform();advance(mins/60,.55);return note;
  },icon);
 const actions=[
  timed('Warm up','Hold your hands over the coals. +30 warmth.',15,()=>s.warm<99,()=>{
   s.warm=clamp(s.warm+30,0,100);return 'Warmed up at the trail fire.';
  },'🔥'),
  timed('Rest by the fire','Set your pack down for a short rest. +35 stamina and +20 warmth.',45,()=>s.stamina<99||s.warm<99,()=>{
   s.stamina=clamp(s.stamina+35,0,100);s.warm=clamp(s.warm+20,0,100);return 'Rested for 45 minutes by the fire.';
  },'🌙'),
  plainMeal(at),trailSmokeAction(f),syrupAction()
 ];
 const cut=packedCut();
 if(cut){
  const {h,bag}=cut;
  actions.push(timed('Cook one packed cut','Take one '+h.species.toLowerCase()+' portion ('+lb(bag.unit)+') from your load. The other bags stay packed.',18,
   ()=>s.hunger<99&&packedCut()?.bag===bag,()=>{
    if(!--bag.n)h.loaded.splice(h.loaded.indexOf(bag),1);
    if(!h.loaded.length&&!h.bags.length){delete s.fieldLoads[h.id];if(s.haulTrack===h.id)s.haulTrack=null}
    s.hunger=clamp(s.hunger+49,0,100);s.warm=clamp(s.warm+8,0,100);
    return 'Cooked one '+h.species.toLowerCase()+' portion from the pack.';
   },'🍳'));
 }
 if(s.snowpack>0||s.season===2)actions.push(timed('Melt snow','Melt and boil snow for one water.',20,
  ()=>s.water<carryWaterCapacity()&&(s.homeAccess||spaceFor('water')>=1),()=>{
   s.water++;return 'Melted and boiled snow for one water.';
  },'💧'));
 return [...actions,...buildFireActions(f),action('Put out the fire','Douse the embers. Remaining fuel will be lost.','5 min',
  ()=>nearbyHearth(true)===f,()=>{if(nearbyHearth(true)!==f)return 'Fire already out.';f.fire=0;f.cold=s.day;advance(5/60,.6);return 'Put out the fire.'},'🪣')];
}

function trailTabs(selected){
 const btn=(key,title)=>'<button data-trail="'+key+'" aria-pressed="'+(selected===key)+'">'+title+'</button>';
 return '<div class="trail-tabs">'+btn('fire','Trail fire')+btn('forage','Wild foods')+'</div>';
}
function trailInventory(){
 return '<div class="trail-quick"><button data-trail="fire">Trail fire <kbd>C</kbd></button><button data-trail="forage">Wild foods</button></div>';
}
function showTrail(note=''){
 const f=nearbyHearth(),lit=!!f?.fire;
 mode='trail';modalTarget=null;
 activeActions=lit?firesideActions(f):buildFireActions(f);
 let caption=lit?fireTime(f.fire)+' of heat':f?'Cold coals':'Make a fire';
 const summary='<div class="trail-info"><strong>'+caption+'</strong><span>'+s.temp+'°F · '+s.weather+'</span><div>'+
  Math.floor(s.warm)+' warmth · '+Math.floor(s.stamina)+' stamina · '+s.wood+' firewood · '+s.stick+' branches</div></div>';
 let hint=lit?'Stay within 3.7 m to warm up. The fire burns down while you travel, rest or cook.':
  'Use 1 firewood with 2 branches, 2 firewood alone, or 4 branches. You carry a fire starter. Near trees, gather deadfall directly for a short fire.';
 if(!lit&&harshWeather())hint+=' Storms and rain shorten the burn.';
 panel('Trail camp','BACKCOUNTRY · '+clock(),trailTabs('fire')+summary+
  (note?'<div class="meal-note" role="status">'+note+'</div>':'')+'<p>'+hint+'</p>'+
  (lit?recipeEntry():'')+listActions(activeActions,'trail'));
}
function toggleTrail(){
 if(mode==='play'){weaponRaised=false;showTrail()}
 else if(mode==='trail'||mode==='forage')resume();
}
function trailClick(b){
 if(b.dataset.trail==='fire'){showTrail();return true}
 if(b.dataset.trail==='forage'){showForage();return true}
 if(b.dataset.mark){
  let p=forageBeds.find(p=>p.id===b.dataset.mark);
  if(!p||!canForage(p)){showForage();return true}
  s.wildPin=s.wildPin===p.id?null:p.id;
  save();resume();toast(s.wildPin?p.name+' · '+wildBearing(p):'Cleared marker.');return true;
 }
 return false;
}
function trailHUD(){
 const h=$('fireHUD'),f=nearbyHearth(true),pin=wildMarker(),g=$('plantHUD');
 h.hidden=!f;g.hidden=!pin;
 if(f)h.textContent='Trail fire · '+fireTime(f.fire)+' left · C';
 if(pin)g.textContent=pin.name+' · '+wildBearing(pin);
}
function trailTargets(){
 const fires=s.trailFires.filter(f=>dist(cam,f)<=3.7).map(f=>({...f,type:'trailFire',name:f.fire?'Trail fire · '+fireTime(f.fire):'Cold fire pit'}));
 return fires.concat(forageBeds.filter(p=>Math.abs(p.x-cam.x)<14&&Math.abs(p.z-cam.z)<14&&canForage(p)&&!p.tree));
}
function markTrailMap(marker){
 const pin=wildMarker();if(pin)marker(pin,'#dcf387',5,'diamond',pin.name);
 for(let f of s.trailFires)if(f.fire)marker(f,'#ffaa55',4,'dot','Fire');
}
