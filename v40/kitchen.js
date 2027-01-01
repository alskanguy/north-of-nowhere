/* The garden yield is divided among four crops. Each crop is its own physical
   stock item. A fillet or game cut is already counted in fresh food. */
'use strict';
const crops=['potatoes','carrots','onions','peas'];
function gardenHarvest(yieldCount){
 let amounts=crops.map((k,i)=>Math.floor((stockCount(yieldCount)+3-i)/4));
 crops.forEach((k,i)=>s[k]=stockCount(s[k])+amounts[i]);
 return 'Harvested '+amounts.map((n,i)=>n+' '+LABEL[crops[i]].toLowerCase()).join(', ')+'. Saved two seeds.';
}
function groceryActions(){
 const goods=[
  ['flour','a sack of flour',{flour:4},3,4,'Four portions for skillet bannock.'],
  ['spices','a tin of spices',{spices:6},3,3,'Season six meals for more warmth and stamina.'],
  ['oil','a small bottle of oil',{oil:8},3,3,'Eight light cooking portions.'],
  ['herbs','a pouch of dried herbs',{herbs:8},2,3,'Eight light herb portions.'],
  ['gardenBox','a vegetable box',{potatoes:2,carrots:2,onions:2,peas:2},6,2,'Two each of potatoes, carrots, onions and peas.']
 ];
 return goods.map(([id,name,items,price,max,description])=>{
  const weight=supplyMass(items),cost=Math.max(1,Math.round(price*priceFactor()));
  const left=()=>Math.max(0,max-(marketStock()[id]||0));
  const ready=()=>s.met&&tradeAvailable()&&s.coin>=cost&&left()>0&&(eliAt40()||freeMass()>=weight);
  let hint=!s.met?'Meet Eli first.':!left()?'Sold out this week.':!tradeAvailable()?'Trade again tomorrow.':s.coin<cost?'Need $'+marketDollars(cost-s.coin)+' more.':freeMass()<weight?(eliAt40()?'Excess goes to homestead storage.':'Free '+lb(weight-freeMass())+' in your pack.') :left()+' left this week.';
  let a=action('Buy '+name,description+' '+hint,'$'+cost+' · '+lb(weight),ready,()=>{
   if(!ready())return 'Purchase unavailable.';
   let stock=marketStock();s.coin-=cost;stock[id]=(stock[id]||0)+1;
   for(let [k,n] of Object.entries(items))s[k]=stockCount(s[k])+n;
   useTrade();return 'Bought '+name+' for $'+cost+'.';
  },id==='gardenBox'?'🧺':ICON[id]);
  a.grocery=true;return a;
 });
}
const recipes=[
 {id:'steak',title:'Steak & potatoes',minutes:25,uses:['game','potatoes'],benefits:[72,14,18,0]},
 {id:'salmon',title:'Salmon fillet',minutes:15,uses:['salmon'],benefits:[54,8,16,0]},
 {id:'trout',title:'Pan-fried trout',minutes:12,uses:['trout'],benefits:[48,8,11,0]},
 {id:'stew',title:'Game stew',minutes:45,uses:['stewMeat','carrots','onions','water'],benefits:[82,26,17,22]},
 {id:'soup',title:'Split pea soup',minutes:35,uses:['peas','carrots','water'],benefits:[58,22,8,24]},
 {id:'hash',title:'Potato & onion hash',minutes:18,uses:['potatoes','onions'],benefits:[56,12,12,0]},
 {id:'bannock',title:'Skillet bannock',minutes:15,uses:['flour','water'],benefits:[45,10,8,0]},
 {id:'panGame',title:'Wild onion steak',minutes:19,uses:['game','chives'],benefits:[61,15,18,0]},
 {id:'greens',title:'Fireweed skillet',minutes:10,uses:['shoots','onions'],benefits:[33,8,13,0]},
 {id:'cranRoast',title:'Game with cranberries',minutes:22,uses:['stewMeat','cranberries'],benefits:[65,18,16,0]},
 {id:'berryCake',title:'Blueberry bannock',minutes:20,uses:['flour','blueberries','water'],benefits:[58,11,19,0]},
 {id:'syrupBannock',title:'Birch syrup bannock',minutes:16,uses:['flour','water','syrup'],benefits:[61,12,21,0]},
 {id:'herbHash',title:'Herbed trail hash',minutes:18,uses:['potatoes','onions','oil','herbs'],benefits:[65,16,20,0]},
 {id:'spruceTea',title:'Spruce tip tea',minutes:8,uses:['tips','water'],benefits:[0,26,9,50],drink:true}
];
const ingredientNames={game:'Fresh game meat',stewMeat:'Preserved or fresh game',salmon:'Salmon (any species)',trout:'Trout or Dolly Varden',potatoes:'Potato',carrots:'Carrot',onions:'Onion or wild chives',chives:'Wild onions',shoots:'Fireweed shoots',tips:'Spruce tips',cranberries:'Lowbush cranberries',blueberries:'Blueberries',peas:'Peas',water:'Water',flour:'Flour',spices:'Spices',oil:'Cooking oil',herbs:'Dried herbs',syrup:'Birch syrup'};
const ingredientTips={onions:'Try the garden or gather wild onions beside water.',chives:'Look along the creek and around Willow Lake.',tips:'Clip spring growth from a live spruce.',shoots:'Pick young shoots in open ground before fireweed blooms.',blueberries:'Pick blueberries in summer along the forest edge.',cranberries:'Find red lowbush cranberries in autumn. Use Camp to mark a patch.',game:'Harvest game or unload a game bag here to get fresh meat.',stewMeat:'Use the cache first. In each supply, use preserved game before fresh meat.',salmon:'Fish the river during one of the five overlapping salmon runs.',trout:'Try Willow Lake or the creek. Dolly Varden works too.',potatoes:'Harvest the garden or buy a vegetable box from Eli.',flour:'Eli sells flour by the sack. Each sack makes four servings.'};
let cookbook=null;
// The journal is a rolling window, not a complete history. Restore only the
// documented shortfall for broken counters. Transfers between stores never
// create food. Count purchases and harvests, then subtract meals and rations.
function recoverPantry(state,damaged,stores,stashed){
 if(!Array.isArray(state.log))return;
 const balance={...pantryDefaults};
 for(let entry of state.log){
  const msg=entry?.msg;if(typeof msg!=='string')continue;
  const harvest=msg.match(/^Harvested (\d+) potatoes, (\d+) carrots, (\d+) onions, (\d+) peas\./);
  if(harvest)crops.forEach((k,i)=>balance[k]+=stockCount(harvest[i+1]));
  if(msg.startsWith('Bought a vegetable box for $'))for(let k of crops)balance[k]+=2;
  if(msg.startsWith('Bought a sack of flour for $'))balance.flour+=4;
  if(msg.startsWith('Bought a tin of spices for $'))balance.spices+=6;
  if(msg.startsWith('Bought a small bottle of oil for $'))balance.oil+=8;
  if(msg.startsWith('Bought a pouch of dried herbs for $'))balance.herbs+=8;
  if(msg.startsWith('Packed four vegetable rations into '))for(let k of crops)balance[k]--;
  if(msg.startsWith('Cooked and ate ')){
   let recipe=recipes.find(r=>msg.startsWith('Cooked and ate '+r.title.toLowerCase())||(r.id==='salmon'&&msg.startsWith('Cooked and ate silver salmon fillet')));
   if(!recipe)return;
   for(let k of recipe.uses)if(pantryKeys.includes(k))balance[k]--;
   if(msg.includes(' with spices.'))balance.spices--;
  }
 }
 const home=state.homeAccess?state:state.homeStock,restored=[];
 for(let k of damaged){
  let accounted=stores.reduce((n,stock)=>n+stock[k],stashed[k]);
  let missing=stockCount(balance[k]-accounted);
  if(!missing)continue;
  home[k]+=missing;restored.push(missing+' '+k);
 }
 if(restored.length){
  state.log.unshift({day:state.day,msg:'Recovered from your journal and returned to home stores — '+restored.join(', ')+'.'});
  state.log=state.log.slice(0,80);
 }
}
function kitchenStation(){
 // The cooking supply area is the same one used by the pack. Heat for
 // personal warmth still requires physically standing by the fire.
 if(s.homeAccess&&withinHome())return {id:'home',c:null,name:'Homestead',place:s.cabin?'Cabin stove':'Home campfire'};
 const p=currentCamp(),c=p&&campState(p);
 if(!c||s.homeAccess)return null;
 return {id:p.id,c,name:p.abandoned&&c.stage==='cabin'?'Trapper cabin':p.name,
  place:c.stage==='cabin'?'Trapper cabin':c.stage==='tent'?'Base camp':c.fireRing?'Cache fire ring':'Cache campfire'};
}
function kitchenStocks(station){
 // At an outpost take from this cache before the pack. Unopened game
 // bags are never a food source, even when brought inside to warm up.
 return [...(station?.c?[[station.c.stock,'camp:'+station.id]]:[]),...(sharedRemote38(station?.c)?[[s.homeStock,'home']]:[]),[s,s.homeAccess?'home':'pack']];
}
function ingredientCount(stock,k){
 if(!stock)return 0;
 if(k==='onions')return stockCount(stock.onions)+stockCount(stock.chives);
 if(k==='game')return meatQty(stock,'fresh');
 if(k==='stewMeat')return meatQty(stock,'food')+meatQty(stock,'fresh');
 if(k==='salmon'||k==='trout')return fishQty(stock,k);
 return stockCount(stock[k])+(k==='water'&&stock===s&&s.homeAccess&&s.barrel?s.barrelWater:0);
}
function kitchenCount(station,k){return kitchenStocks(station).reduce((n,[stock])=>n+ingredientCount(stock,k),0)+(station?.trail&&['game','stewMeat'].includes(k)?onBoardMeat():0)}
function takeIngredient(station,k){
 let stocks=kitchenStocks(station);
 for(let [stock,location] of stocks){
  if(!ingredientCount(stock,k))continue;
  if(k==='stewMeat'&&meatQty(stock,'food'))spendStock(stock,'food',1,true);
  else if(k==='game'||k==='stewMeat')takeFresh(stock,1,location,true);
  else if(k==='salmon'||k==='trout')takeFish(stock,k,1,location);
  else if(k==='onions'&&!stock.onions)stock.chives--;
  else if(k==='water'&&stock===s&&!s.water)s.barrelWater--;
  else stock[k]--;
  return;
 }
 if(station?.trail&&['game','stewMeat'].includes(k))takePackedCuts(1);
}
function mealGains(recipe,seasoned){
 let [hunger,warm,stamina,thirst]=recipe.benefits;
 return {hunger,warm:warm+(seasoned?5:0),stamina:stamina+(seasoned?5:0),thirst};
}
function enoughHeat(station,minutes){return !!station&&mealFire(station).fire+1e-8>=minutes/60}
function mealAction(recipe,seasoned,station=mealStation()){
 if(recipe.drink)seasoned=false;
 const uses=seasoned?[...recipe.uses,'spices']:recipe.uses;
 const ready=()=>{
  return sameKitchen(station)&&(recipe.drink||s.hunger<99)&&enoughHeat(station,recipe.minutes)&&uses.every(k=>kitchenCount(station,k)>0);
 };
 let a=action(recipe.title,'Cook and eat one serving.',recipe.minutes+' min',ready,()=>{
  if(!ready())return 'Check your ingredients and fire.';
  for(let k of uses)takeIngredient(station,k);
  // Apply the meal before advancing the clock so an exhausted player gets
  // the benefit before the next survival check. The fire burns as usual.
  for(let [k,n] of Object.entries(mealGains(recipe,seasoned)))s[k]=clamp(s[k]+n,0,100);
  advance(recipe.minutes/60,.7);xp('Survival',12);
  if(recipe.drink)return 'Brewed and drank a mug of spruce tip tea.';
  return 'Cooked and ate '+recipe.title.toLowerCase()+(seasoned?' with spices.':'.');
 },'🍳');
 a.recipe=recipe.id;return a;
}
function packVegetableAction(station){
 let available=()=>sameKitchen(station)&&(!station?.trail||enoughHeat(station,10))&&crops.every(k=>kitchenCount(station,k)>0);
 return action('Pack vegetable rations','Set aside one of each garden crop for the trail.','4 rations · 10 min',available,()=>{
  if(!available())return 'You need one of each vegetable.';
  for(let k of crops)takeIngredient(station,k);
  let target=station.c?station.c.stock:s;target.food=(target.food||0)+4;
  advance(10/60);return 'Packed four vegetable rations into '+(station.trail?'your pack.':station.c?'this cache.':'home stores.');
 },'🥫');
}
function catchSummary(stock,where=''){
 let salmon=fishQty(stock,'salmon'),trout=fishQty(stock,'trout');
 return salmon||trout?'<small class="fish-count">'+(where?where+' · ':'Includes ')+[salmon?salmon+' salmon':'',trout?trout+' trout / Dolly':''].filter(Boolean).join(' · ')+'</small>':'';
}
function recipeEntry(t){
 if(t&&!['home','fire','pantry','cellar','smoke'].includes(t.type)&&!(t.type==='remoteCamp'&&campState(t)))return '';
 let station=mealStation(mode==='trail'),n=recipes.filter(r=>r.uses.every(k=>kitchenCount(station,k)>0)).length;
 return '<button type="button" data-kitchen="open" class="open-recipes"><span>Camp cookbook</span><small>'+(n?'Ingredients for '+n+' of '+recipes.length:recipes.length+' recipes')+'</small></button>';
}
function openRecipes(){
 let station=mealStation(mode==='trail');
 let first=recipes.find(r=>r.uses.every(k=>kitchenCount(station,k)>0))||recipes[0];
 cookbook={origin:mode,tab:inventoryTab,target:modalTarget,selected:first.id,seasoned:false};
 renderRecipes();
}
function recipeClick(b){
 const pick=b.dataset.kitchen;if(!pick)return false;
 if(pick==='open'&&['inventory','interaction','provisions','trail'].includes(mode)){openRecipes();return true}
 if(mode!=='kitchen'||!cookbook)return true;
 if(pick==='back'){
  const back=cookbook;cookbook=null;
  if(back.origin==='trail')showTrail();else if(back.origin==='inventory')inventory(back.tab);else if(back.origin==='provisions')showProvisions();else interaction(back.target);
 }else if(pick==='season'){
  if(kitchenCount(mealStation(cookbook.origin==='trail'),'spices'))cookbook.seasoned=!cookbook.seasoned;
  renderRecipes();
 }else if(recipes.some(r=>r.id===pick)){
  cookbook.selected=pick;renderRecipes();
 }
 return true;
}
function recipePlate(id,main=false){
 let w=main?360:108;
 return '<canvas aria-hidden="true" class="dish-art" data-plate="'+id+'" width="'+w+'" height="'+Math.round(w*.85)+'"></canvas>';
}
function renderRecipes(message=''){
 const book=cookbook,station=mealStation(book.origin==='trail');
 const r=recipes.find(r=>r.id===book.selected);
 const count=k=>kitchenCount(station,k),missing=r=>r.uses.filter(k=>!count(k));
 const spice=count('spices');
 if(!spice||r.drink)book.seasoned=false;
 const menu=recipes.map(item=>{
  let short=missing(item).length;
  return '<button data-kitchen="'+item.id+'" aria-pressed="'+(item.id===r.id)+'">'+recipePlate(item.id)+'<span>'+item.title+'<small class="'+(short?'':'on-hand')+'">'+item.minutes+' min · '+(short?'Missing '+short:'On hand')+'</small></span></button>';
 }).join('');
 const gain=mealGains(r,book.seasoned);
 const benefits=Object.entries(gain).filter(([k,n])=>n>0).map(([k,n])=>'<div><b>+'+n+'</b><small>'+({hunger:'Hunger',warm:'Warmth',stamina:'Stamina',thirst:'Hydration'})[k]+'</small></div>').join('');
 const rows=r.uses.map(k=>'<li class="'+(count(k)?'':'short')+'"><span>1 × '+ingredientNames[k]+'</span><b>'+count(k)+' available</b></li>').join('');
 let place=station?station.place:'On the trail',heat=station?mealFire(station).fire:0;
 let source=station?.c?'Local cache & pack':s.homeAccess?'Homestead & pack':'Pack only';
 let minutesLeft=Math.floor(heat*60+1e-7);
 let heatText=station?(minutesLeft>0?(minutesLeft>=60?Math.floor(minutesLeft/60)+' h ':'')+minutesLeft%60+' min of heat':'Fire out'):'Find a stove or campfire';
 let meal=mealAction(r,book.seasoned,station),pack=packVegetableAction(station);
 let needsHeat=station&&!station.trail&&!enoughHeat(station,r.minutes);
 let fire=needsHeat?localFireAction(station):null,firewood=needsHeat?firePlan(station).wood:0;
 activeActions=fire?[meal,pack,fire]:[meal,pack];
 let tips=ingredientTips[missing(r)[0]]||ingredientTips[r.uses[0]]||'Grow vegetables at home or buy a vegetable box from Eli.';
 if(station?.trail&&r.uses.some(k=>['game','stewMeat'].includes(k))&&onBoardMeat())tips='Uses loose meat first, then one packed game portion if needed. Other bags remain packed.';
 if(missing(r)[0]==='water')tips='Bring water from the creek, a barrel or your local cache.';
 if(!station)tips='Start a trail fire from Camp (C) or cook at a cabin.';
 const lowTrail=station?.trail&&!enoughHeat(station,r.minutes);
 if(lowTrail)tips='Add fuel at your trail fire before cooking.';
 let cookLabel=!station?'Away from a fire':!r.drink&&s.hunger>=99?'Already full':missing(r).length?'Missing ingredients':(r.drink?'Brew & drink · ':'Cook & eat · ')+r.minutes+' min';
 let cook=fire?'<button class="primary" data-action="2" '+(fire.ok()?'':'disabled')+'>'+(fire.ok()?(heat?'Tend fire':'Light fire')+' · '+firewood+' wood':'Need '+firewood+' firewood')+'</button>':'<button class="primary" data-action="0" '+(meal.ok()?'':'disabled')+'>'+cookLabel+'</button>';
 if(lowTrail||!station) cook='<button class="primary" data-trail="fire">'+(lowTrail?'Tend trail fire':'Make a trail fire')+'</button>';
 let seasoning='<button class="add-spices" data-kitchen="season" aria-pressed="'+book.seasoned+'" '+(!spice?'disabled':'')+'><span>'+(book.seasoned?'✓ Seasoned':spice?'Add spices':'No spices')+' · '+spice+'</span><small>'+(spice?'+5 warmth & stamina':'Buy a tin from Eli')+'</small></button>';
 let content='<div class="recipe-toolbar"><button data-kitchen="back">Back to '+(book.origin==='trail'?'trail fire':book.origin==='inventory'?'inventory':book.origin==='provisions'?'provisions':book.target?.type==='pantry'?'pantry':book.target?.type==='fire'&&s.cabin?'stove':'camp')+'</button><span>'+source+'</span><b>Hunger '+Math.round(s.hunger)+'/100</b></div>'+
 (message?'<div class="meal-note" role="status">'+message+'</div>':'')+
 '<div class="recipe-book"><div class="dish-list">'+menu+'</div><div class="recipe-page">'+
 '<div class="dish-hero">'+recipePlate(r.id,true)+'<div><div class="eyebrow">ONE SERVING</div><h3>'+r.title+'</h3><small>'+r.minutes+' minutes</small></div></div>'+
 '<div class="dish-benefits">'+benefits+'</div><ul class="dish-needs">'+rows+'</ul>'+(r.drink?'':seasoning)+
 '<div class="recipe-tip">'+tips+'</div><div class="meal-controls">'+cook+'</div></div></div>'+
 ('<div class="veg-rations"><div><strong>Vegetable rations</strong><small>One of each crop makes 4 stored rations. '+crops.map(k=>LABEL[k]+' '+count(k)).join(' · ')+'.</small></div><button data-action="1" '+(pack.ok()?'':'disabled')+'>Pack 4 · 10 min</button></div>');
 mode='kitchen';panel('Camp cookbook',place.toUpperCase()+' · '+heatText,content);
 $('panel').classList.add('cookbook');
 const current=$('panel').querySelector?.('.dish-list button[aria-pressed=true]');
 if(current)current.parentNode.scrollTop=current.offsetTop-current.parentNode.offsetTop-45;
 for(let canvas of document.querySelectorAll('[data-plate]')){
  let g=canvas.getContext('2d');if(g)drawRecipeIcon(g,canvas.dataset.plate,canvas.width/2,canvas.height/2,canvas.width*.95);
 }
}
