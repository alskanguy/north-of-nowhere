/* All food actions use the same local inventory. A home save already has the
   home stores merged into s. Remote caches remain separate even during a visit. */
'use strict';
function sameKitchen(station){
 if(station?.trail)return nearbyHearth(true)===station.trail&&(kitchenStation()?.c||null)===station.c;
 const here=kitchenStation();
 return !!here&&here.id===station?.id&&here.c===station.c;
}
function kitchenTakeFresh(station,n){
 if(!sameKitchen(station)||n<1||kitchenCount(station,'fresh')<n)return 0;
 let meat=0;
 for(const [stock,key] of kitchenStocks(station)){
  let take=Math.min(n,stock.fresh);
  if(take)meat+=takeFresh(stock,take,key);
  n-=take;if(!n)break;
 }
 return meat;
}
function localRation(station){
 for(const [stock] of kitchenStocks(station)){
  if(stock.food){spendStock(stock,'food',1);return}
 }
}
function plainMeal(station){
 const enough=()=>sameKitchen(station)&&kitchenCount(station,'fresh')>0&&enoughHeat(station,18)&&s.hunger<99;
 const description=!station?'Light a trail fire with C or return to camp.':!kitchenCount(station,'fresh')?'No fresh food here. Unload any game bags first.':
  s.hunger>=99?'Already full.':!enoughHeat(station,18)?'Light or tend the fire to cook a serving.':'Use one fresh portion here. No other ingredients needed.';
 return action('Cook and eat fresh food',description,'1 fresh · 18 min',enough,()=>{
  if(!enough())return 'Check your local food and fire.';
  kitchenTakeFresh(station,1);s.hunger=clamp(s.hunger+40,0,100);advance(.3);
  return 'Cooked a hearty meal.';
 },'🍳');
}
// The temporary fire makes a bare cache useful before a permanent ring is built.
function firePlan(station){
 let temporary=station.c&&!campHasFire(station.c);
 return temporary?{wood:3,hours:4}:{wood:2,hours:10};
}
function localFireAction(station){
 const c=station.c,hearth=c||s,{wood,hours}=firePlan(station);
 let name=c?(c.stage==='cabin'?'Stoke the cabin stove':'Tend the campfire'):(s.cabin?'Stoke the woodstove':'Light or tend fire');
 const ready=()=>sameKitchen(station)&&campQty(c,'wood')>=wood&&hearth.fire<12;
 const desc=hearth.fire>=12?'The fire is already well stocked.':campQty(c,'wood')<wood?'Need '+(wood-campQty(c,'wood'))+' more firewood.':
  hours===4?'Make a temporary fire. A stone ring burns longer on less wood.':'Use stored firewood first, then the pack.';
 return action(name,desc,wood+' firewood · '+hours+' h heat',ready,()=>{
  if(!ready())return 'Check the fire and wood supply.';
  campSpend(c,'wood',wood);hearth.fire=Math.min(20,hearth.fire+hours);
  s.warm=clamp(s.warm+(c?28:33),0,100);advance(.25);if(!c)xp('Survival',12);
  return 'The fire is burning.';
 },'🔥');
}
function localPreservation(station){
 const c=station.c,hearth=c||s,smoker=!c&&s.smoke;
 const types=[{name:'Preserve fresh food',cap:smoker?10:5,wood:1,sup:0,h:2,yield:smoker?.9:.65}];
 if(c?c.stage==='cabin':s.cabin)types.push({name:'Can a batch',cap:20,wood:2,sup:1,h:3,yield:1});
 return types.map(type=>{
  const plan=()=>{
   const n=Math.min(type.cap,kitchenCount(station,'fresh'));
   const light=!enoughHeat(station,type.h*60),wood=type.wood+(light?firePlan(station).wood:0);
   return {n,out:n?Math.max(1,Math.floor(n*type.yield)):0,light,wood};
  };
  const ready=()=>{
   if(!sameKitchen(station))return false;
   const {n,wood}=plan();return n>0&&campQty(c,'wood')>=wood&&campQty(c,'sup')>=type.sup;
  };
  const {n,out,wood,light}=plan(),missing=[];
  if(!n)missing.push('No fresh food here. Unload any game bags first.');
  if(campQty(c,'wood')<wood)missing.push('Need '+(wood-campQty(c,'wood'))+' more firewood.');
  if(campQty(c,'sup')<type.sup)missing.push('Need one supply.');
  let desc=missing.length?missing.join(' '):'Use '+n+' fresh for '+out+' stored '+(out===1?'ration':'rations')+'.'+(light?' Includes lighting the fire.':'');
  let cost=wood+' wood'+(type.sup?' · 1 supply':'')+' · '+type.h+' h';
  return action(type.name,desc,cost,ready,()=>{
   if(!ready())return 'Check the local food and fuel supply.';
   const batch=plan();
   let meat=kitchenTakeFresh(station,batch.n);
   campSpend(c,'wood',batch.wood);if(type.sup)campSpend(c,'sup',type.sup);
   if(batch.light)hearth.fire+=firePlan(station).hours;
   storeBatch(c?c.stock:s,batch.out,meat);
   advance(type.h);xp('Survival',type.sup?32:20);
   return 'Stored '+batch.out+' preserved rations '+(c?'at '+station.name:'at home')+' ('+batch.n+' fresh processed).';
  },'🥫');
 });
}
function cellarAction(station){
 const c=station.c,site=c||s;
 const costs=c?{logs:4,stone:2,sup:2}:{logs:7,sup:2};
 const canBuild=()=>sameKitchen(station)&&!site.cellar&&(c||s.cabin)&&Object.entries(costs).every(([k,n])=>campQty(c,k)>=n);
 const desc=!c&&!s.cabin?'Build your cabin first.':'Reduce spoilage of stored game, fish and other fresh food by 75% year-round.';
 return action('Build a root cellar',desc,(c?'4 logs · 2 stones':'7 logs')+' · 2 supplies · 4 h',canBuild,()=>{
  if(!canBuild())return 'Check the construction materials at this site.';
  for(const [k,n] of Object.entries(costs))campSpend(c,k,n);
  site.cellar=true;advance(4,1.3);xp('Woodcraft',40);
  return 'Root cellar complete at '+station.name+'. Stored fresh food is protected automatically.';
 },'🛖');
}
function buildSmokerAction(station){
 const c=station.c;
 const ready=()=>sameKitchen(station)&&c.stage==='cabin'&&!c.smoker&&campQty(c,'logs')>=4&&campQty(c,'stone')>=3;
 const short=[];
 for(let [k,need,label] of [['logs',4,'logs'],['stone',3,'stones']]){
  let missing=need-campQty(c,k);
  if(missing>0)short.push(missing+' '+(missing===1?label.slice(0,-1):label));
 }
 const desc='Smoke up to 16 fresh portions with 2 firewood. No supplies needed.'+(short.length?' Still need '+short.join(' and ')+'.':'');
 return action('Build a wood-fired smoker',desc,'4 logs · 3 stones · 3 h',ready,()=>{
  if(!ready())return 'Check your logs and stones at this cabin.';
  campSpend(c,'logs',4);campSpend(c,'stone',3);c.smoker=true;
  const p=currentCamp(),rack=smokerPoint(p);
  // The player may have opened Inventory on the building spot.
  if(smokerBlocks(p,cam.x,cam.z))relocateToGround(rack.x,rack.z+1.35,(x,z)=>dist(p,{x,z})<=6);
  advance(3,1.3);xp('Woodcraft',35);
  return 'Built a smoker at '+station.name+'. Smoke fresh food here with firewood alone.';
 },'🪵');
}
function splitFirewoodAction(station){
 const c=station?.c;
 const ready=()=>campQty(c,'logs')>=2&&(!c||sameKitchen(station));
 return action('Split firewood',c?'Use cached or carried logs. Stack the fuel in this cache.':'Turn spare logs into useful fuel.','2 logs · 1 h',ready,()=>{
  if(!ready())return 'Check the logs here.';
  let n=7+boost('Woodcraft')+(s.axe&&s.axeCondition>0?(s.steelAxe?4:2):0);
  campSpend(c,'logs',2);let store=c?c.stock:s;store.wood+=n;
  if(s.axe)s.axeCondition=Math.max(0,s.axeCondition-(s.steelAxe?1:3));
  advance(1,1.2);xp('Woodcraft',15);
  return 'Split and stacked '+n+' firewood'+(c?' in this cache':'')+'.';
 },'🪵');
}
function localWork(station){
 if(!station)return [];
 let actions=[...processFish41(station),localFireAction(station),...localPreservation(station),plainMeal(station),syrupAction()];
 if(station.c?.stage==='cabin'){
  actions.unshift(station.c.smoker?smokerControl(station):buildSmokerAction(station));
  actions.push(splitFirewoodAction(station));
 }
 return actions;
}
function provisionsButton(){
 let station=mealStation();if(!station)return '';if(station.trail)return '<button class="local-provisions" data-provisions="open"><strong>Cook &amp; preserve</strong><span>Trail fire · '+fireTime(station.trail.fire)+' left</span></button>';
 let fresh=kitchenCount(station,'fresh'),raw=kitchenCount(station,'game'),c=station.c;
 let stored=c?meatQty(c.stock,'fresh')+(sharedRemote38(c)?meatQty(s.homeStock,'fresh'):0):raw-packedMeat('fresh');
 return '<button type="button" class="local-provisions" data-provisions="open"><span><strong>Cook &amp; preserve</strong><small>'+
 (c?'Cache &amp; pack':'Home &amp; pack')+' · '+fresh+' fresh total</small></span><span><strong>'+raw+' raw game</strong><small>'+stored+' stored · '+(raw-stored)+' packed</small></span></button>';
}
function provisionsSummary(station){
 if(!station)return '';
 let c=station.c,site=c||s;
 function row(label,stock){
  let meat=meatQty(stock,'fresh'),fish=fishQty(stock,'salmon')+fishQty(stock,'trout');
  return '<tr><th scope="row">'+label+'</th><td>'+meat+'</td><td>'+fish+'</td><td>'+Math.max(0,stock.fresh-meat-fish)+'</td><td>'+stock.food+'</td></tr>';
 }
 let rows=c?row('Cache',c.stock)+(sharedRemote38(c)?row('Linked home stores',s.homeStock):'')+row('Pack',s):row('Home &amp; pack',s);
 let heat=Math.floor(site.fire*60+.00001);
 let status=site.cellar?'Root cellar · 75% less spoilage'+(s.temp<=32?' · 1 loss per 28 frozen days':''):'No root cellar';
 return '<section class="provisions-summary"><div><strong>'+kitchenCount(station,'fresh')+' fresh available</strong><span>'+
 (c?.smoker?'Smoker built · ':'')+(heat?Math.floor(heat/60)+' h '+heat%60+' min of heat':c?.smoker?'Stove out':'Fire out')+'</span></div>'+
 '<table aria-label="Local provisions"><thead><tr><th scope="col">Source</th><th scope="col">Raw game</th><th scope="col">Fish</th><th scope="col">Other fresh</th><th scope="col">Rations</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<div><span class="'+(site.cellar?'protected':'')+'">'+status+'</span><span>'+campQty(c,'wood')+' wood · '+campQty(c,'sup')+' supplies</span></div></section>'+(site.smoking?smokeCard(station.id,site.smoking):'');
}
function showProvisions(){
 let station=mealStation();if(!station){resume();return}if(station.trail){showTrail();return}
 const c=station.c;
 mode='provisions';activeActions=localWork(station);
 if(!c&&s.smoke)activeActions.push(...smokeActions());
 if(!(c||s).cellar)activeActions.push(cellarAction(station));
 let source=c?(sharedRemote38(c)?'Use this cache first, then linked home stores, then your pack. Preserved food stays here.':'Use this cache first, then your pack. Preserved food stays here.'):'Your pantry, cellar and pack share the same food supply while you’re home.';
 panel('Cook & preserve',station.name.toUpperCase(),provisionsSummary(station)+
 '<p class="food-note">'+source+(onBoardMeat()?' Sealed game bags must be unloaded first.':'')+'</p>'+
 arrivalButton()+recipeEntry()+listActions(activeActions,'provisions')+
 '<div class="buttons food-back"><button data-provisions="back">Back to '+(provisionsOrigin==='storage'?'storage':'inventory')+'</button></div>');
}
let provisionsOrigin='inventory';
function provisionsClick(b){
 if(!b.dataset.provisions)return false;
 if(b.dataset.provisions==='open'&&['inventory','storage'].includes(mode)){
  provisionsOrigin=mode;showProvisions();
 }else if(b.dataset.provisions==='back'&&mode==='provisions'){
  if(provisionsOrigin==='storage'&&currentCamp())storagePanel(currentCamp().id);else inventory(inventoryTab);
 }
 return true;
}
