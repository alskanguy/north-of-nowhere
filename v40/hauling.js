/* Backcountry loads. Storage counts stay in game units. The carry calculation uses
   hundredths of a pound, and each tagged load retains the original harvest yield. */
'use strict';
const haulEssentials={food:4,wood:2,sup:3,flies:3};
function haulDefaults(){return {packFrame:false,freightSled:false,sledHitched:false,lightPack:false,fieldLoads:{},haulSerial:0,haulTrack:null}}
function lb(w){return (Math.round(w)/100).toLocaleString('en-US',{maximumFractionDigits:2})+' lb'}
function bagMass(bags){let w=0;for(let b of bags)w+=b.n*b.unit;return w}
function carriedGame(){let w=0;for(let h of Object.values(s.fieldLoads))w+=bagMass(h.loaded);return w}
function supplyMass(stock,keys=stockKeys){let w=0;for(let k of keys)w+=stockCount(stock[k])*packUnits[k];return w}
function permanentMass(){return 400+permanentTackleMass()+(s.gear.bow?200:0)+(s.gear.rifle?700:0)+s.ammo*packUnits.ammo+s.arrows*packUnits.arrows}
function canTow(){return s.season===2||s.snowpack>=2}
function towing(){return !!(s.freightSled&&s.sledHitched)}
function packLimit(){return (s.packFrame?12500:9000)+(towing()&&canTow()?18000:0)}
function actualMass(){return permanentMass()+s.water*packUnits.water+carriedGame()+(s.homeAccess?homeReserveWeight():supplyMass(s))}
function freeMass(){return Math.max(0,packLimit()-actualMass())}
function spaceFor(k){return Math.floor(freeMass()/packUnits[k])}
function packMotion(){
 let load=actualMass()/packLimit(),stress=clamp((load-.40)/.60,0,1),over=load>1,sled=towing();
 return {speed:(1-.24*stress)*(over?.64:1)*(sled?(canTow()?.91:.73):1),effort:1+stress*.39+(over?.36:0)+(sled?(canTow()?.12:.35):0),sprint:!sled&&load<.85,jump:!sled&&load<.93};
}
function haulRecipes(){
 let p=currentCamp(),store=p&&campState(p)?.stage==='cabin'?campState(p):null;
 return [
 action('Make a pack frame',s.packFrame?'Equipped. Your pack carries 125 lb.':'A rigid frame raises your limit from 90 to 125 lb. Worn automatically.','5 branches · 2 cured hides · 2 supplies · 2 h',()=>!s.packFrame&&campQty(store,'stick')>=5&&campQty(store,'hide')>=2&&campQty(store,'sup')>=2,()=>{campSpend(store,'stick',5);campSpend(store,'hide',2);campSpend(store,'sup',2);s.packFrame=true;advance(2);xp('Crafting',42);return 'Pack frame fitted. Carry limit: 125 lb.'},'🎒'),
 action('Build a freight sled',s.freightSled?'Hitch or park at home in Inventory.':'Haul another 180 lb in winter or on 2+ inches of snow. Hitch it at home in Inventory.','3 logs · 4 branches · 2 hides · 3 supplies · 4 h',()=>s.homeAccess&&!s.freightSled&&s.logs>=3&&s.stick>=4&&s.hide>=2&&s.sup>=3,()=>{s.logs-=3;s.stick-=4;s.hide-=2;s.sup-=3;s.freightSled=true;advance(4,1.2);xp('Woodcraft',48);return 'Freight sled built. Hitch it from Inventory at home.'},'🛷')
]}
// Take only supplies that exist. Reserve trail rations, then Eli's outstanding
// deliveries before packing the rest of the selected quantities.
function supplyPlan(available,room,goals,jobNeeds,includeWater=false,reserved={}){
 let plan={...reserved},short=false,keys=includeWater?stockKeys.concat('water'):stockKeys;
 function fill(k,n){
  if(!keys.includes(k))return;
  let have=plan[k]||0,want=Math.min(stockCount(n),stockCount(available[k]),stockCount(goals[k])),delta=Math.max(0,want-have);
  let take=Math.min(delta,Math.floor(Math.max(0,room)/packUnits[k]));
  plan[k]=have+take;room-=take*packUnits[k];if(take<delta)short=true;
 }
 fill('food',4);if(includeWater)fill('water',5);
 for(let [k,n] of Object.entries(jobNeeds))fill(k,n);
 for(let k of Object.keys(pocketTargets))fill(k,goals[k]);
 for(let k of keys)fill(k,goals[k]||0);
 return {plan,short};
}
function loadoutGoals(needs=deliveryRequirements()){
 return Object.fromEntries(stockKeys.map(k=>[k,departureQuantity(k,needs)]));
}
function homePlan(goals=loadoutGoals(),needs=s.autoPackJobs===false?{}:deliveryRequirements()){
 if(s.meatOrder){
  let k=s.meatOrder,n=meatQty(s,k);
  goals[k]=Math.max(goals[k],n);needs={...needs,[k]:Math.max(n,needs[k]||0)};
 }
 let supply=s;
 if(homeHold('fresh')||homeHold('food')){
  supply={...s};
  for(let k of ['food','fresh'])if(homeHold(k))supply[k]-=meatQty(s,k)-packedMeat(k);
 }
 return supplyPlan(supply,packLimit()-permanentMass()-s.water*packUnits.water-carriedGame()-homeReserveWeight(),goals,needs,false,homeReserve())
}
function packForDeparture(){
 let {plan,short}=homePlan();
 moveSpoilage('home','pack',plan.fresh,s.fresh);
 for(let k of stockKeys){
  let extra=stockCount(s[k])-plan[k];
  // A bag can be stowed while loose portions of the same meat travel on.
  let stowedMeat=homeHold(k)?Math.min(extra,Math.max(0,meatQty(s,k)-packedMeat(k))):null;
  moveMeat(s,s.homeStock,k,extra,false,stowedMeat);
  s[k]=plan[k];s.homeStock[k]=stockCount(s.homeStock[k])+extra;
 }
 s.meatOrder=null;s.homeHaul={};s.homeStowed={};return short;
}
function campLoadout(p,deposit,automatic=false){
 let c=campState(p);if(!c)return {stored:0,taken:0};c.stock??=blankStock();
 let needs=deliveryRequirements(),goals=loadoutGoals(needs),stored=0,taken=0;
 goals.water=s.lightPack?Math.min(6,carryWaterCapacity()):carryWaterCapacity();
 let keys=stockKeys.concat('water');
 if(deposit)for(let k of keys){
  let n=Math.max(0,s[k]-goals[k]);if(automatic)n=Math.min(n,s[k]-meatQty(s,k));if(!n)continue;
  if(k==='fresh')moveSpoilage('pack','camp:'+p.id,n,s.fresh);
  moveMeat(s,c.stock,k,n,false);s[k]-=n;c.stock[k]=(c.stock[k]||0)+n;stored+=n;
 }
 let missing={},jobNeeds={};
 for(let k of keys){missing[k]=automatic&&s.remoteStowed?.[k]?0:Math.max(0,goals[k]-s[k]);if(s.autoPackJobs!==false&&needs[k])jobNeeds[k]=Math.max(0,needs[k]-s[k])}
 let supply=c.stock;
 if(automatic&&(s.remoteStowed?.fresh||s.remoteStowed?.food)){
  supply={...supply};
  for(let k of ['fresh','food'])if(s.remoteStowed[k])supply[k]-=meatQty(c.stock,k);
 }
 let {plan,short}=supplyPlan(supply,freeMass(),missing,jobNeeds,true);
 for(let k of keys){
  let n=plan[k];if(!n)continue;
  if(k==='fresh')moveSpoilage('camp:'+p.id,'pack',n,c.stock.fresh);
  moveMeat(c.stock,s,k,n,!automatic||!s.remoteStowed?.[k]);c.stock[k]-=n;s[k]+=n;taken+=n;
 }
 return {stored,taken,short};
}
function fieldID(){return 'haul-'+(++s.haulSerial)}
function gameBag(name,key,n,pounds){return {name,key,n,unit:pounds*100}}
function cutList(t,c){
 let a=world.wildlife.find(a=>a.id===t.deerId),species=a?.name||t.name.replace(/^Downed /,'').split(' · ')[0],bags=[];
 let moose=species==='Moose',bear=/bear/i.test(species),deer=species==='Deer';
 if(!(moose||bear||deer))return null;
 let names=moose||bear?['Left hindquarter','Right hindquarter','Left forequarter','Right forequarter','Trim']:['Hindquarters','Forequarters'];
 let fractions=moose||bear?[.25,.25,.18,.18,.14]:[.55,.45],used=0;
 for(let i=0;i<names.length;i++){let n=i===names.length-1?c.food-used:Math.min(c.food-used,Math.round(c.food*fractions[i]));if(n>0)bags.push(gameBag(names[i],'fresh',moose?4*n:n,moose?3.5:bear?10:7));used+=n}
 if(c.hide)bags.push(gameBag('Hide','rawHide',c.hide,moose?9:bear?8:5));
 if(c.pelt)bags.push(gameBag('Pelt','rawPelt',c.pelt,3));
 return {species,bags,x:c.x??a?.x??t.x,z:c.z??a?.z??t.z,loaded:[],age:c.age||0}
}
function haulHours(h){return Math.max(0,Math.ceil((1-(h?.age||0))*fieldLifeHours(s.temp)-1e-8))}
function fieldTime(h){
 let hours=Math.max(0,(1-(h?.age||0))*fieldLifeHours(s.temp));
 if(hours<2)return Math.max(1,Math.floor(hours*60+1e-6))+' min';
 return Math.floor(hours+1e-8)+' h';
}
function fieldEntries(){return Object.values(s.fieldLoads).filter(h=>h.bags.length)}
function haulTotals(h){return h.bags.map(b=>b.name+' '+lb(b.n*b.unit)).join(' · ')}
function fieldName(h){return h.species?'Bagged '+h.species.toLowerCase():'Supply stash'}
function fieldTargets(){return fieldEntries().map(h=>({id:h.id,x:h.x,z:h.z,type:'fieldLoad',name:fieldName(h)+' · '+lb(bagMass(h.bags))}))}
function ageFieldLoads(hours){
 ageBoatGame39(hours);
 if(!Object.keys(s.carcasses).length&&!Object.keys(s.fieldLoads).length)return;
 let dose=hours/fieldLifeHours(s.temp);
 for(let [id,c] of Object.entries(s.carcasses)){
  c.age=(c.age||0)+dose;
  if(c.age+1e-9>=1){delete s.carcasses[id];let a=world.wildlife.find(a=>a.id===id);let msg='Uncollected '+(a?.name.toLowerCase()||'game')+' spoiled in the field.';journal(msg);toast(msg)}
 }
 for(let h of Object.values(s.fieldLoads)){
  if(!h.species)continue;
  let was=h.age;h.age+=dose;
  if(was<.80&&h.age>=.80&&h.age<1){
   let warning=h.species+' harvest at risk · about '+fieldTime(h)+' left at '+s.temp+'°F.';
   journal(warning);toast(warning);
  }
  if(h.age+1e-9>=1){let n=bagMass(h.bags)+bagMass(h.loaded);delete s.fieldLoads[h.id];if(s.haulTrack===h.id)s.haulTrack=null;journal(h.species+' harvest spoiled before delivery ('+lb(n)+').');toast('Lost the remaining '+h.species.toLowerCase()+' harvest to spoilage.')}
 }
}
function loadGameBags(h,specific=null){
 let room=freeMass(),moved=0;
 for(let b of h.bags){if(specific&&b!==specific)continue;let n=Math.min(b.n,Math.floor(room/b.unit));if(!n)continue;
  let existing=h.loaded.find(c=>c.name===b.name);if(existing)existing.n+=n;else h.loaded.push({...b,n});
  b.n-=n;moved+=b.unit*n;room-=b.unit*n;
 }
 h.bags=h.bags.filter(b=>b.n);s.haulTrack=h.id;
 return moved;
}
function haulResult(h,w){
 let left=bagMass(h.bags);return (w?'Loaded '+lb(w)+'. ':'')+(left?lb(left)+' marked on the map.':'All bags collected.')+(w?' Unload at camp or sell meat to Eli.':'')
}
function prepareBigGame(t,pack){
 let c=s.carcasses[t.deerId];if(!c)return 'Already recovered.';
 let h=cutList(t,c);h.id=fieldID();s.fieldLoads[h.id]=h;delete s.carcasses[t.deerId];s.used[t.deerId]=s.day;s.haulTrack=h.id;
 let recovered=recoverArrow(c),moved=pack?loadGameBags(h):0;let result=haulResult(h,moved);
 xp('Hunting',16);advance(harvestTime(t)/60,1.35);
 if(!s.fieldLoads[h.id])return 'The '+h.species.toLowerCase()+' spoiled during processing.'+recovered;
 if(!carriedGame()&&moved)return 'Rescued. The bags are back at the field marker.';
 return h.species+' quartered. '+result+recovered;
}
function harvestMenu(t){
 let c=s.carcasses[t.deerId];if(!c)return [];
 let h=cutList(t,c),can=()=>!!s.carcasses[t.deerId];
 if(!h)return [action('Collect '+t.name.split(' · ')[0].replace('Downed ','')+' harvest','Collect meat and any pelt or feathers.',''+harvestTime(t)+' minutes',can,()=>harvestGame(t),'🦌')];
 let first=loadEstimate(h,c.arrowCondition>0?packUnits.arrows:0),cost=harvestTime(t)+' min';
 return [action('Quarter '+h.species.toLowerCase()+' and load','Carry '+lb(first)+' now. Leave the remaining bags at this marked site. Pickup trips take 5 minutes each.',cost,()=>can()&&first>0,()=>prepareBigGame(t,true),'🎒'),
 action('Quarter and mark only','Leave all bags here for a return trip. Bring an empty pack or a freight sled.',cost,can,()=>prepareBigGame(t,false),'🚩')];
}
function loadEstimate(h,reserve=0){let room=Math.max(0,freeMass()-reserve),moved=0;for(let b of h.bags){let mass=Math.min(b.n,Math.floor(room/b.unit))*b.unit;moved+=mass;room-=mass}return moved}
function loadAtSite(h,b=null){
 let moved=loadGameBags(h,b);if(!moved)return 'No room for the remaining bags.';
 let msg=haulResult(h,moved);advance(5/60);
 if(!s.fieldLoads[h.id])return 'The remaining harvest spoiled during loading.';
 return h.loaded.length?msg:'Rescued. The bags are back at the field marker.';
}
function fieldLead(t){
 let h=t.type==='carcass'&&s.carcasses[t.deerId]?cutList(t,s.carcasses[t.deerId]):s.fieldLoads[t.id];if(!h)return 'About '+fieldTime(s.carcasses[t.deerId])+' left at '+s.temp+'°F. Collect your harvest before it spoils.';
 if(!h.species)return 'Pack space: '+lb(freeMass())+'. Take supplies from this marked stash.';
 return '<b>'+lb(bagMass(h.bags))+' at site · '+meatPortions(h.bags)+' meat portions</b> · '+lb(freeMass())+' free<br>'+haulTotals(h)+'<br><span class="harvest-expiry">About '+fieldTime(h)+' left at '+s.temp+'°F</span> · Weather changes this estimate. Deliver to a cabin or cache, or take meat straight to Eli.';
}
function fieldActions(t){
 let h=s.fieldLoads[t.id];if(!h)return [];
 if(!h.species)return stashActions(h);
 return [action('Load what fits','Take as much as your pack and sled can carry. This does not repeat field dressing.',lb(loadEstimate(h))+' · 5 min',()=>loadEstimate(h)>0,()=>loadAtSite(h),'🎒'),
 ...h.bags.map(b=>action('Take '+b.name.toLowerCase(),lb(b.n*b.unit)+' remaining. '+(freeMass()<b.unit?'Free at least '+lb(b.unit)+' for one portion.':'Leave the other bags marked here.'),lb(Math.min(b.n,Math.floor(freeMass()/b.unit))*b.unit)+' · 5 min',()=>b.n>0&&freeMass()>=b.unit,()=>loadAtSite(h,b),'🧳'))];
}
function haulDestinations(){
 return [{...(s.cabin?world.build:world.camp),home:true,name:'Homestead'},...remoteSites.filter(p=>campState(p))]
}
function unloadGame(quiet){
 if(!carriedGame())return;
 let where=unloadingSite();if(!where)return;
 let stock=where.home?s:(campState(where).stock??=blankStock()),weight=0,meat=0;
 for(let h of Object.values(s.fieldLoads)){
  if(!h.loaded.length)continue;
  for(let b of h.loaded){if(b.key==='fresh')addMeat(stock,'fresh',b.n);else stock[b.key]=(stock[b.key]||0)+b.n;weight+=b.unit*b.n;if(b.key==='fresh')meat+=b.n}
  h.loaded=[];
  if(!h.bags.length){delete s.fieldLoads[h.id];if(s.haulTrack===h.id)s.haulTrack=null}
 }
 return true;
}
function returnLostBags(){
 for(let h of Object.values(s.fieldLoads)){for(let b of h.loaded){let same=h.bags.find(q=>q.name===b.name);if(same)same.n+=b.n;else h.bags.push(b)}h.loaded=[]}
}

// Supplies above the weight limit remain recoverable near the point of pickup.
const haulSupplyKeys=stockKeys.concat('water','ammo','arrows');
function carrySnapshot(){
 return s.homeAccess?null:Object.fromEntries(haulSupplyKeys.concat('freshMeat',catchKeys).map(k=>[k,s[k]||0]));
}
// Only the new pickup belongs in overflow. A catch in a full pack must
// never displace meat, berries or a different fish that was already there.
function setAsideTags(to,k,n,old){
 if(!old||k!=='fresh')return moveMeat(s,to,k,n);
 let gain={fresh:s.fresh-old.fresh},tags=['freshMeat',...catchKeys];
 for(let key of tags)gain[key]=Math.max(0,(s[key]||0)-(old[key]||0));
 let before={...gain};
 moveMeat(gain,to,k,n);
 for(let key of tags)if(before[key]>gain[key])s[key]-=before[key]-gain[key];
}
// Field stashes use a single stack count and the legacy 'meat' field.
function stashContents(b){
 return {[b.key]:b.n,[meatKey(b.key)]:b.meat||0,salmon:b.salmon||0,trout:b.trout||0};
}
function stashTags(b,pile){
 b.meat=pile[meatKey(b.key)];
 if(b.key==='fresh'){b.salmon=pile.salmon;b.trout=pile.trout}
}
function setAside(k,n,old=null){
 if(!n||s.homeAccess||n>s[k])return '';
 if(s.canoe.aboard&&canoeCargoKeys.includes(k)&&boatCargoRoom39(s.canoe)>=n*packUnits[k]){let b=s.canoe;if(k==='fresh')moveSpoilage('pack','boat:'+boatId39(b),n,s.fresh);setAsideTags(b.cargo,k,n,old);b.cargo[k]=stockCount(b.cargo[k])+n;s[k]-=n;return 'canoe cargo';}
 if(eliAt40()&&stockKeys.includes(k)){
  if(k==='fresh')moveSpoilage('pack','home',n,s.fresh);
  setAsideTags(s.homeStock,k,n,old);s.homeStock[k]=stockCount(s.homeStock[k])+n;s[k]-=n;return 'homestead storage';
 }
 let p=currentCamp();
 if(p&&k!=='ammo'&&k!=='arrows'){
  let c=campState(p);if(k==='fresh')moveSpoilage('pack','camp:'+p.id,n,s[k]);
  setAsideTags(c.stock,k,n,old);c.stock[k]=(c.stock[k]||0)+n;s[k]-=n;return p.name;
 }
 let h=fieldEntries().find(h=>!h.species&&dist(cam,h)<3);
 if(!h){
  let id=fieldID(),x=cam.x+Math.cos(cam.yaw)*1.75,z=cam.z+Math.sin(cam.yaw)*1.75;
  if(p){x=p.x+3;z=p.z+3}
  else if(!canMove(x,z)||withinHome({x,z})){x=cam.x;z=cam.z}
  h=s.fieldLoads[id]={id,x,z,species:null,bags:[],loaded:[]};
 }
 if(k==='fresh')moveSpoilage('pack','field:'+h.id,n,s[k]);
 let b=h.bags.find(b=>b.key===k);if(!b){b={name:LABEL[k],key:k,n:0,unit:packUnits[k]};h.bags.push(b)}
 if(meatKey(k)){let pile=stashContents(b);setAsideTags(pile,k,n,old);stashTags(b,pile)}
 if(k==='arrows')stashArrows(b,n);b.n+=n;
 s[k]-=n;return 'a marked stash';
}
function storeOverflow(old){
 if(!old||s.homeAccess)return '';
 let put=0,where='';
 for(let k of haulSupplyKeys){
  let over=actualMass()-packLimit();if(over<=0)break;
  let n=Math.min(s[k]-old[k],Math.ceil(over/packUnits[k]));if(!(n>0))continue;
  where=setAside(k,n,old);put+=n*packUnits[k];
 }
 return put?' Pack full. '+lb(put)+' left in '+where+'.':'';
}
function clearEmptyStash(h){
 h.bags=h.bags.filter(b=>b.n>0);
 if(!h.bags.length){delete s.fieldLoads[h.id];delete s.spoilageProgress['field:'+h.id]}
}
function spoilStashes(){
 for(let h of fieldEntries())if(!h.species){
  let b=h.bags.find(b=>b.key==='fresh');if(!b)continue;
  let pile=stashContents(b),n=spoilStock(pile,'field:'+h.id);b.n-=n;stashTags(b,pile);clearEmptyStash(h);
  if(n)journal(n+' fresh food spoiled at a field stash.');
 }
}
function stashActions(h){
 return h.bags.map(b=>{
  let k=b.key,qty=()=>Math.min(b.n,s.homeAccess&&stockKeys.includes(k)?b.n:spaceFor(k),k==='water'?carryWaterCapacity()-s.water:b.n);
  let catchInfo=b.salmon||b.trout?' · '+(b.salmon||0)+' salmon · '+(b.trout||0)+' trout/char':'';
  return action('Take '+b.name.toLowerCase(),b.n+' here · '+lb(b.unit)+' each'+catchInfo+(k==='arrows'?' · '+quiverSummary(b):''),qty()+' fit',()=>qty()>0,()=>{
   let n=qty();if(k==='fresh')moveSpoilage('field:'+h.id,s.homeAccess?'home':'pack',n,b.n);
   if(meatKey(k)){let pile=stashContents(b);moveMeat(pile,s,k,n);stashTags(b,pile)}
   if(k==='arrows')retrieveArrows(b,n);b.n-=n;s[k]+=n;clearEmptyStash(h);return 'Recovered '+n+' '+b.name.toLowerCase()+'.';
  },ICON[k]);
 });
}
function haulBearing(p){
 let d=Math.atan2(p.x-cam.x,cam.z-p.z);
 return Math.round(dist(cam,p))+' m '+['N','NE','E','SE','S','SW','W','NW'][(Math.round(d*4/Math.PI)+8)%8];
}
function updateHaulHUD(){
 let mass=actualMass(),limit=packLimit(),ratio=mass/limit,el=$('haulStatus'),sled=towing();
 let label=mass>limit?'Overloaded':sled?(canTow()?'Pack + sled':'Thawed · towing'):ratio>=.85?'Heavy pack':'Pack';
 el.innerHTML='<span>'+label+'</span><b>'+Math.ceil(mass/100)+' / '+lb(limit)+'</b><i style="width:'+Math.min(100,ratio*100)+'%;background:'+(ratio>1?'#ec8d76':ratio>=.85?'#e1b370':'#9ab8aa')+'"></i>';
 let loaded=carriedGame(),h=s.fieldLoads[s.haulTrack];
 if(loaded){
  let p=haulDestinations().sort((a,b)=>dist(a,cam)-dist(b,cam))[0];
  let oldest=Object.values(s.fieldLoads).filter(a=>a.loaded.length).sort((a,b)=>b.age-a.age)[0];
  $('objectiveTitle').textContent='Hauling '+lb(loaded);
  $('objectiveText').textContent='Optional stop · '+p.name+'.'+(onBoardMeat()?' Eli buys meat directly.':'');
  $('objectiveProgress').textContent=haulBearing(p)+' · ~'+fieldTime(oldest)+' left';
 }else if(h?.bags.length){
  $('objectiveTitle').textContent='Recover '+h.species.toLowerCase();
  $('objectiveText').textContent=lb(bagMass(h.bags))+' still in the field. Return to the orange marker.';
  $('objectiveProgress').textContent=haulBearing(h)+' · ~'+fieldTime(h)+' left';
 }
}
function fieldSummary(){
 let sites=fieldEntries();if(!sites.length)return '';
 return '<h3>Field markers</h3>'+sites.map(h=>'<div class="haul-site"><div><strong>'+fieldName(h)+' · '+lb(bagMass(h.bags))+'</strong><small>'+haulBearing(h)+(h.species?' · ~'+fieldTime(h)+' at '+s.temp+'°F':'')+'</small></div>'+(h.species?'<button data-follow="'+h.id+'">'+(s.haulTrack===h.id?'Untrack':'Track')+'</button>':'')+'</div>').join('');
}
function departureEstimate(goals=loadoutGoals(),needs=s.autoPackJobs===false?{}:deliveryRequirements()){
 if(!s.homeAccess)return '';
 let {plan,short}=homePlan(goals,needs),total=actualMass()-homeReserveWeight()+supplyMass(plan);
 let missing=stockKeys.filter(k=>Math.min(s[k],goals[k])>plan[k]).map(k=>(Math.min(s[k],goals[k])-plan[k])+' '+LABEL[k].toLowerCase());
 return '<small>Leaving home with '+lb(total)+' · '+lb(Math.max(0,packLimit()-total))+' free.'+(short?' Weight limit leaves '+missing.join(', ')+' at home.':'')+'</small>';
}
function previewDeparture(){
 if(mode!=='loadout'||!s.homeAccess)return;
 let needs=$('packJobs').checked?deliveryRequirements():{},goals={};
 for(let k of stockKeys)goals[k]=(s.lightPack?(pocketTargets[k]?Math.min(pocketTargets[k],stockCount(Number($('load-'+k).value))):haulEssentials[k]||0):Math.max(0,Math.floor(Number($('load-'+k).value)||0)))+(needs[k]||0);
 $('departureWeight').innerHTML=departureEstimate(goals,needs);
}
function supplyLabel(k){
 if(!packUnits[k])return '';
 let stash=!s.homeAccess&&s[k]&&haulSupplyKeys.includes(k);
 return '<small>'+lb(packUnits[k]*stockCount(s[k]))+(k==='arrows'&&s.arrows?' · '+quiverSummary():'')+(s.homeAccess&&stockKeys.includes(k)?(packedMeat(k)?' in pack and stores':' in stores'):'')+'</small>'+(stash?'<button class="stash-all" data-stash="'+k+'">'+(currentCamp()&&k!=='ammo'&&k!=='arrows'?'Store':'Stash')+' all</button>':'');
}
function haulToolbar(){
 let p=currentCamp(),access=s.homeAccess||p,sled=s.freightSled,loaded=carriedGame(),ratio=actualMass()/packLimit();
 let status=ratio>1?'Overloaded. Stash supplies to shed weight.':towing()?'Walking only while hitched.':ratio>=.93?'Walking only under this load.':ratio>=.85?'Too heavy to run.':'';
 let bags=Object.values(s.fieldLoads).filter(h=>h.loaded.length).map(h=>'<small>'+h.species+' · '+lb(bagMass(h.loaded))+' on board · '+meatPortions(h.loaded)+' meat portions · ~'+fieldTime(h)+' left</small>').join('');
 return '<section class="haul-card"><div><strong>'+(s.packFrame?'Frame pack':'Pack')+(towing()?' + sled':'')+' · '+lb(actualMass())+' / '+lb(packLimit())+'</strong><b>'+lb(freeMass())+' free</b></div>'+
 '<small>Kit, weapons and ammunition '+lb(permanentMass())+' · Water '+lb(s.water*packUnits.water)+(s.homeAccess?' · Stores excluded':' · Supplies '+lb(supplyMass(s)))+'</small>'+
 departureEstimate()+bags+arrivalButton()+meatPackInfo()+(loaded?'<small>Choose whether to unload at camp or take the meat straight to Eli.</small>':'')+
 (status?'<small class="haul-warning">'+status+'</small>':'')+
 '<div class="haul-buttons"><button data-light="pack" '+(access?'':'disabled')+'>'+(s.lightPack?'Use regular loadout':'Pack light for hunting')+'</button>'+
 (sled?'<button data-sled="switch" '+(s.homeAccess&&(towing()||canTow())?'':'disabled')+'>'+(towing()?'Park sled':'Hitch sled')+'</button>':'')+'</div>'+
 '<small>'+(s.lightPack?'Hunting loadout active. ':'')+(access?'Hunting loadout takes 4 rations, 2 wood, 3 supplies, and small amounts of flour, spices and flies if owned and selected. Eli’s auto-packed requests still apply.':'Change loadout at home or an established camp. Stash excess in Supplies.')+
 (sled?' Hitch or park at home. Sled capacity requires winter or 2 in of snow.':!s.packFrame?' Craft a pack frame and sled at the workbench.':'')+'</small></section>';
}
function handleHaulButton(b){
 let p=currentCamp();
 if(b.dataset.light){if(!s.homeAccess&&!p)return true;s.lightPack=!s.lightPack;if(p)campLoadout(p,true,true)}
 else if(b.dataset.sled){if(!s.homeAccess||!s.freightSled||!towing()&&!canTow())return true;s.sledHitched=!s.sledHitched}
 else if(b.dataset.follow){let id=b.dataset.follow;if(!s.fieldLoads[id]?.species)return true;s.haulTrack=s.haulTrack===id?null:id}
 else if(b.dataset.stash){let k=b.dataset.stash;if(s.homeAccess||!haulSupplyKeys.includes(k)||!s[k])return true;let n=s[k];if(p)(s.remoteStowed??={})[k]=true;let where=setAside(k,n);toast('Left '+n+' '+LABEL[k].toLowerCase()+' in '+where+'.')}
 else return false;
 save();updateHUD();if(mode==='regionalMap')regionalMap();else inventory(inventoryTab);return true;
}
