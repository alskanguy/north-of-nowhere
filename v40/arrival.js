/* Game bags stay sealed until the player explicitly stores them or sells them.
   At home the usual combined inventory still works. homeHaul reserves only
   the portions brought in across the clearing for the return trip. */
'use strict';
let arrivalOffer=null;
function arrivalDefaults(){return {cargoVisit:null,homeHaul:{},homeStowed:{},remoteStowed:{}}}
function packedMeat(k){
 const n=meatQty(s,k);
 return s.homeAccess?Math.min(n,s.homeHaul?.[k]||0):n;
}
// A small animal harvested inside the homestead boundary is still a field
// pickup. Keep its meat in the departing pack up to the carry limit.
function takeHuntedMeat(n){
 let packed=s.homeAccess?packedMeat('fresh'):0;
 let room=s.homeAccess?spaceFor('fresh'):0;
 addMeat(s,'fresh',n);
 if(!s.homeAccess)return '';
 (s.homeHaul??={}).fresh=packed+Math.min(n,room);
 return n>room?' Pack full. '+(n-room)+' fresh portions went into home stores.':'';
}
function homeReserve(){
 return s.homeAccess?{fresh:packedMeat('fresh'),food:packedMeat('food')}:{};
}
function homeReserveWeight(){return s.homeAccess?packedMeat('fresh')*packUnits.fresh+packedMeat('food')*packUnits.food:0}
function homeHold(k){return !!s.homeStowed?.[k]&&s.meatOrder!==k}
function arrivalSite(radius=6){
 if(s.homeAccess){
  let p=s.cabin?world.build:world.camp;
  if(dist(cam,p)<=radius)return {x:p.x,z:p.z,id:'home',home:true,name:s.cabin?'Homestead cabin':'Homestead tent'};
 }else{
  let p=remoteSites.find(p=>campState(p)&&dist(cam,p)<=radius);
  if(p)return {...p,name:p.abandoned&&campState(p).stage==='cabin'?'Trapper cabin':p.name};
 }
 return null;
}
// Keep the arrival prompt near the building. Explicit unloading is also
// available at the cellar, the smokehouse and from Inventory in the clearing.
function unloadingSite(){
 const station=kitchenStation();
 if(!station)return null;
 return {id:station.id,home:!station.c,name:station.name};
}
function arrivalCargo(){return {bags:carriedGame(),fresh:packedMeat('fresh'),food:packedMeat('food')}}
function hasCargo(c){return !!(c.bags||c.fresh||c.food)}
function checkArrival(quiet,carried){
 // 2 m of slack prevents repeated questions while crossing a threshold.
 if(s.cargoVisit&&arrivalSite(8.001)?.id!==s.cargoVisit)s.cargoVisit=null;
 if(quiet||mode!=='play'||s.cargoVisit)return;
 let p=arrivalSite();if(!p)return;
 let offer=carried||arrivalCargo();
 if(!hasCargo(offer)){s.cargoVisit=p.id;return}
 openArrival(offer);
}
function openArrival(cargo=arrivalCargo()){
 let p=unloadingSite();if(!p||!hasCargo(cargo))return false;
 let h=Object.values(s.fieldLoads).filter(a=>a.loaded.length);
 arrivalOffer={id:p.id,cargo};s.cargoVisit=p.id;
 mode='arrival';weaponRaised=false;modalTarget=null;
 const row=(id,title,details,weight,checked)=>'<label class="cargo-row"><input type="checkbox" data-cargo="'+id+'" '+(checked?'checked':'')+'><span><strong>'+title+'</strong><small>'+details+'</small></span><b>'+lb(weight)+'</b></label>';
 let rows='';
 if(cargo.bags){
  let label=[...new Set(h.map(a=>a.species))].join(', '),cuts=onBoardMeat(),other=h.some(a=>a.loaded.some(b=>b.key!=='fresh'));
  let oldest=h.reduce((a,b)=>a.age>b.age?a:b);
  rows+=row('bags',label+' game bags',(cuts?cuts+' fresh portions':'')+(other?(cuts?' + hides or pelts':'Hides or pelts'):'')+' · ~'+fieldTime(oldest)+' left at '+s.temp+'°F',cargo.bags,true);
 }
 if(cargo.fresh)rows+=row('fresh','Fresh meat',cargo.fresh+' portions in your pack',cargo.fresh*packUnits.fresh,true);
 if(cargo.food)rows+=row('food','Preserved meat',cargo.food+' portions in your pack',cargo.food*packUnits.food,!cargo.bags&&!cargo.fresh);
 let store=p.home?'home stores':'local cache';
 panel('Unload your harvest?',p.name.toUpperCase(),'<p>Leave selected items in your '+store+' or keep everything for the trail. Stored meat is ready to cook or preserve here.</p><div class="cargo-list">'+rows+'</div><div class="cargo-choices"><button data-stop="keep" class="primary" id="keepCargo">Keep carrying</button><button data-stop="unload" id="storeCargo">Unload here</button></div><p class="cargo-foot">You can stop here and unload later from Inventory.'+(cargo.bags?' Game bags continue to age while you rest.':'')+'</p>');
 $('panel').classList.add('cargo-window');$('keepCargo')?.focus?.();return true;
}
function resolveArrival(choice,selected=['bags','fresh','food']){
 if(mode!=='arrival'||!arrivalOffer)return false;
 const offer=arrivalOffer,site=unloadingSite();
 if(!site||site.id!==offer.id){arrivalOffer=null;resume();return false}
 if(choice==='unload'&&!selected.length)return false;
 let message='Kept your harvest. Unload later from Inventory.';
 if(choice==='unload'){
  let parts=[],c=site.home?null:campState(site);
  const stowed=site.home?(s.homeStowed??={}):(s.remoteStowed??={});
  if(c)c.stock??=blankStock();
  for(let k of ['fresh','food']){
   if(!selected.includes(k))continue;
   let n=Math.min(offer.cargo[k],packedMeat(k));if(!n)continue;
   if(site.home){s.homeHaul[k]-=n;if(s.meatOrder===k)s.meatOrder=null}
   else{
    if(k==='fresh')moveSpoilage('pack','camp:'+site.id,n,s.fresh);
    moveMeat(s,c.stock,k,n);s[k]-=n;c.stock[k]=(c.stock[k]||0)+n;
   }
   stowed[k]=true;
   parts.push(n+(k==='fresh'?' fresh':' preserved'));
  }
  if(selected.includes('bags')&&offer.cargo.bags){
   const weight=carriedGame(),meat=onBoardMeat();
   if(unloadGame(true)){
    parts.push(lb(weight)+' in game bags'+(meat?' ('+meat+' fresh)':''));
    if(meat)stowed.fresh=true;
   }
  }
  message=parts.length?'Unloaded '+parts.join(' · ')+' at '+site.name+'.'+(stowed.fresh?' Cook & preserve from Inventory.':''):'Nothing selected to unload.';
  if(parts.length)journal(message);
 }
 arrivalOffer=null;s.cargoVisit=site.id;resume();save();toast(message);return true;
}
function arrivalButton(){
 let p=unloadingSite();if(!p||!hasCargo(arrivalCargo()))return '';
 return '<button type="button" class="cargo-open" data-stop="open">Unload harvest · '+p.name+'</button>';
}
function arrivalClick(b){
 let action=b.dataset.stop;if(!action)return false;
 if(action==='open'){openArrival();return true}
 if(action==='keep')resolveArrival('keep');
 if(action==='unload')resolveArrival('unload',Array.from(document.querySelectorAll('[data-cargo]:checked'),e=>e.dataset.cargo));
 return true;
}
