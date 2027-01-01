/* v41 fishing: persistent net sites, optional whole-catch handling, and canoe trolling.
   All quantities are game units, not real-world fishing or preservation advice. */
'use strict';
const wholeFishKeys41=['wholeSalmon','wholeTrout'];
function fishingDefaults41(){return {netSets41:{},keepWhole41:false}}
function fishSites41(){return [{id:'fish',name:'Homestead creek',x:streamX(0)+4.9,z:0},...regionalFish,lakeFish]}
function fishSite41(id){return fishSites41().find(p=>p.id===id)}
function fishingClock41(){return s.day*24+s.hour}
function repairFishing41(state){
 state.keepWhole41=state.keepWhole41===true;
 let clean={};for(const [id,n] of Object.entries(state.netSets41||{})){
  if(fishSite41(id)&&n&&Number.isFinite(n.at)&&n.at>=0&&n.at<=state.day*24+state.hour)clean[id]={at:n.at};
 }state.netSets41=clean;
}
function fishTemp41(){return clamp(1-Math.abs((Number(s.temp)||48)-52)*.014,.55,1.12)}
function snagZone41(p=cam){return ['fish','fish-south'].some(id=>{let site=fishSite41(id);return Math.abs(p.z-site.z)<18&&Math.abs(p.x-streamX(p.z))<10})}
function catchKey41(c){return s.keepWhole41?(c.tag==='salmon'?'wholeSalmon':'wholeTrout'):'fresh'}
function catchUnit41(c){return packUnits[catchKey41(c)]}
function catchPut41(stock,c,n){
 if(!n)return;
 if(s.keepWhole41){let k=catchKey41(c);stock[k]=stockCount(stock[k])+n;}
 else addFish(stock,c.tag,n);
}
function receiveCatch41(c){
 // Store the catch in canoe cargo first. The remainder is carried/stashed
 // on shore by the existing weighted overflow system, without duplicating tags.
 let n=c.n,b=s.canoe;
 if(b?.aboard){let qty=Math.min(n,Math.floor(boatCargoRoom39(b)/catchUnit41(c)));catchPut41(b.cargo,c,qty);n-=qty;}
 catchPut41(s,c,n);
}
function catchRoom41(c){
 return s.homeAccess&&!s.canoe.aboard?Infinity:Math.floor((freeMass()+(s.canoe.aboard?boatCargoRoom39(s.canoe):0))/catchUnit41(c));
}
function wholeAction41(){
 return action(s.keepWhole41?'Dress catch as you land it':'Keep next catches whole','Dressed portions are immediately cookable. Whole fish are heavier and must be gutted and filleted.','Catch handling',()=>true,()=>{s.keepWhole41=!s.keepWhole41;return s.keepWhole41?'Future catches will be kept whole.':'Future catches are dressed at landing.'},'🐟')
}
function processFish41(station=null,atBank=false){
 const banks=()=>fishSites41().some(p=>dist(cam,p)<=5.3)||s.canoe.aboard;
 const sources=()=>atBank?[[s,s.homeAccess?'home':'pack'],...(s.canoe.aboard?[[s.canoe.cargo,'boat:'+boatId39(s.canoe)]]:[])]:kitchenStocks(station);
 const here=()=>atBank?banks():sameKitchen(station);
 const qty=k=>sources().reduce((n,[d])=>n+stockCount(d[k]),0);
 const out=[];
 for(const [k,tag] of [['wholeSalmon','salmon'],['wholeTrout','trout']]){
  const ready=()=>here()&&qty(k)>0;
  out.push(action('Gut and fillet '+tag,'Dress up to 12 whole-fish yield portions in their current store. Reduces weight and makes them ready to cook.','Up to 12 portions · 30 min',ready,()=>{
   if(!ready())return 'No whole fish available here.';
   let remain=12,n=0;for(const [stock] of sources()){let take=Math.min(remain,stockCount(stock[k]));stock[k]-=take;addFish(stock,tag,take);remain-=take;n+=take;if(!remain)break;}
   advance(.5,.7);xp('Fishing',8);return 'Gutted and filleted '+n+' '+tag+' portions.';
  },'🔪'))
 }
 if(!atBank)out.push(action('Salt fish for storage','Convert up to six dressed salmon or trout portions into preserved rations using one salt.','1 salt · up to 6 fish portions · 1 h',()=>here()&&qty('salt')>0&&(kitchenCount(station,'salmon')+kitchenCount(station,'trout'))>0,()=>{
  if(!here()||!qty('salt'))return 'Need salt and fish in local storage.';
  let n=Math.min(6,kitchenCount(station,'salmon')+kitchenCount(station,'trout'));if(!n)return 'No fish to preserve.';
  takeIngredient(station,'salt');let left=n;
  for(const [stock,key] of sources())for(const tag of ['salmon','trout']){let take=Math.min(left,fishQty(stock,tag));if(take){takeFish(stock,tag,take,key);stock.food=stockCount(stock.food)+take;left-=take;}}
  advance(1,.8);xp('Survival',18);return 'Salted '+n+' portions into preserved rations.';
 },'🧂'));
 return out;
}
function spoilWhole41(){
 const stores=[[s,s.homeAccess?'home':'pack',s.homeAccess&&s.cellar]];
 if(!s.homeAccess)stores.push([s.homeStock,'home',s.cellar]);
 for(const [id,c] of Object.entries(s.remoteCamps))stores.push([c.stock,'camp:'+id,c.cellar]);
 for(const b of boats39())stores.push([b.cargo,'boat:'+boatId39(b),false]);
 for(const [stock,loc,cellar] of stores)for(const k of wholeFishKeys41){
  let q=stockCount(stock[k]);if(!q)continue;
  const proxy={fresh:q},n=spoilStock(proxy,loc+':'+k,1,cellar);
  stock[k]-=n;if(n)journal(n+' whole-fish portions spoiled in '+loc+'.');
 }
 for(const h of fieldEntries())if(!h.species){
  for(const b of h.bags)if(wholeFishKeys41.includes(b.key)){let proxy={fresh:b.n};b.n-=spoilStock(proxy,'field:'+h.id+':'+b.key);}
  clearEmptyStash(h);
 }
}
function netReach41(site){return dist(cam,site)<=5.3}
function netSoak41(site){return Math.max(0,fishingClock41()-(s.netSets41[site.id]?.at??fishingClock41()))}
function netForecast41(site,hours){
 if(s.season===2||hours<6||hours>=30)return [];
 // Fixed outcome for each deployment, no rerolls when reopening the menu.
 const set=s.netSets41[site.id];if(!set)return [];const day=Math.floor(set.at/24),q=rng(Math.floor(set.at*60)+site.id.split('').reduce((a,c)=>a+c.charCodeAt(0)*59,0));
 const runs=runAt(site,day),density=runs.reduce((n,a)=>n+a.weight,0);
 let count=Math.min(5,Math.floor((.6+Math.min(2.7,density)*1.3)*Math.min(1.5,hours/10)*(1+Math.min(.85,(level('Fishing')-1)*.05))+q()));
 if(site.id==='lakefish')count=Math.min(3,Math.floor(hours/9+q()));
 if(hours>20)count=Math.max(0,count-1);
 return Array.from({length:count},()=>{const name=fishSpecies(site,day,q());return {name,...fishCatch(name,q())}});
}
function netActions41(site){
 if(!site||!fishSite41(site.id))return [];
 const deployed=()=>s.netSets41[site.id],reach=()=>netReach41(site),aboard=()=>s.canoe.aboard;
 const netStock=()=>s.gillNets>0?s:(aboard()&&s.canoe.cargo.gillNets>0?s.canoe.cargo:null);
 if(!deployed())return [action('Set gill net','Fictional designated net station. Return after 6–20 game hours; check before 30 hours.','1 gill net · 30 min',()=>reach()&&!deployed()&&!!netStock()&&s.season!==2&&s.stamina>8,()=>{
  if(!reach()||!netStock()||deployed()||s.season===2||s.stamina<=8)return 'Need a net and open water at this station.';
  netStock().gillNets--;advance(.5,.9);s.netSets41[site.id]={at:fishingClock41()};xp('Fishing',8);return 'Gill net deployed at '+site.name+'. Return after six hours.';
 },'🛟')];
 let age=netSoak41(site),forecast=netForecast41(site,age),nMass=forecast.reduce((n,c)=>n+c.n*catchUnit41(c),0);
 return [action('Check and reset gill net','Soaked '+age.toFixed(1)+' h. '+(age<6?'Not ready until six hours.':age>=30?'Catch has spoiled; reset or retrieve net.':'Haul the catch and reset the same net without using another.'),'30 min',()=>reach()&&!!deployed()&&netSoak41(site)>=6&&s.season!==2&&s.stamina>8&&(s.homeAccess&&!aboard()||nMass<=freeMass()+(aboard()?boatCargoRoom39(s.canoe):0)),()=>{
  if(!reach()||!deployed()||netSoak41(site)<6||s.season===2||s.stamina<=8)return 'Net not ready.';
  const caught=netForecast41(site,netSoak41(site));if(!(s.homeAccess&&!aboard())&&caught.reduce((n,c)=>n+c.n*catchUnit41(c),0)>freeMass()+(aboard()?boatCargoRoom39(s.canoe):0))return 'Make room for the catch first.';
  for(const c of caught){receiveCatch41(c);s.fishRecord[c.name]=(s.fishRecord[c.name]||0)+1}
  advance(.5,.9);s.netSets41[site.id]={at:fishingClock41()};xp('Fishing',caught.length?18:5);return caught.length?'Net landed '+caught.length+' fish ('+caught.map(c=>c.name+' '+c.weight+' lb').join(', ')+') · '+caught.reduce((n,c)=>n+c.n,0)+' portions. Net reset.':'Net empty. Reset for another soak.';
 },'🐟'),action('Retrieve gill net','Recover your net, releasing any remaining catch. Can retrieve at a frozen station.','15 min',()=>reach()&&!!deployed()&&(s.homeAccess||spaceFor('gillNets')>=1||aboard()&&boatCargoRoom39(s.canoe)>=packUnits.gillNets),()=>{
  if(!reach()||!deployed())return 'No net here.';
  if(aboard()&&boatCargoRoom39(s.canoe)>=packUnits.gillNets)s.canoe.cargo.gillNets++;else if(s.homeAccess||spaceFor('gillNets')>=1)s.gillNets++;else return 'Make room for the net.';
  delete s.netSets41[site.id];advance(.25,.8);return 'Gill net retrieved.';
 },'🛟')];
}
function netVisual41(m,state,view,t){
 for(const [id,set] of Object.entries(state.netSets41||{})){
  let p=fishSite41(id);if(!p||dist(view,p)>40||state.season===2)continue;
  let y=-.26+(state.creekRise||0),isLake=id==='lakefish',x=isLake?mix(p.x,lake.x,.24):streamX(p.z),z=isLake?mix(p.z,lake.z,.24):p.z;
  for(let i=0;i<6;i++){
   let a=x-1.15+i*.46,zz=z+.12*Math.sin(i),yy=y+.025*Math.sin(t*2+i);
   m.box(a,yy+.025,zz,.22,.12,.12,color(i%2?'eddbb2':'d88739'));
   if(i<5)m.beam([a,yy,zz],[a+.46,yy,z+.12*Math.sin(i+1)],.034,color('a69b73'),4);
   for(let j=0;j<4;j++)m.beam([a,yy-j*.10,zz],[a+.23,yy-(j+1)*.1,zz+.09],.013,color('687d72'),3);
  }
 }
}
function trollAction41(b){
 return action('Troll from canoe','Choose moving tackle (spinner or spoon). Paddle slowly with WASD, or stop to fight the fish.','First-person fishing',()=>b===s.canoe&&b.aboard&&s.season!==2&&condition('rod')>0&&(s.spinners>0||s.spoons>0),()=>{
  if(b!==s.canoe||!b.aboard||s.season===2||condition('rod')<=0||!(s.spinners||s.spoons))return 'Board the canoe with moving tackle first.';
  wear('rod',s.rod?.6:1.1);advance(.15,.7);chooseWeapon('rod',true);rodTackle=tackleOptions.findIndex(t=>t.id===(s.spinners?'spinner':'spoon'));resume();
  let x=cam.x,z=cam.z;rodSession={stage:'drift',elapsed:2,total:0,x,z,from:{x,z},to:{x,z},still:boatId39(b)==='lake',tackle:tackle(),tension:.45,progress:0,slack:0,danger:0,fish:null,day:s.day,encounters:new Map(),natural:0,presentation:1,trolling:true};
  rodMessage='Trolling · paddle slowly. Click when a fish strikes.';return 'Trolling line deployed.';
 },'🎣')
}
function canoeFishing41(b){
 if(b!==s.canoe||!b.aboard)return [];
 const site=fishSites41().find(p=>netReach41(p));
 return [action('Cast from canoe','Raise the rod and cast into open water.','First-person fishing',()=>s.season!==2,()=>{chooseWeapon('rod',true);resume();return 'Aim at open water and cast.'},'🎣'),trollAction41(b),wholeAction41(),...processFish41(null,true),...netActions41(site)]
}
function netCraft41(){
 return action('Craft gill net','A reusable net for marked fishing stations.','4 supplies · 2 branches · 2 h',()=>s.sup>=4&&s.stick>=2&&s.stamina>10,()=>{
  if(s.sup<4||s.stick<2)return 'Need net materials.';
  s.sup-=4;s.stick-=2;s.gillNets++;advance(2,1);xp('Crafting',30);return 'Made one gill net.';
 },'🛟')
}
