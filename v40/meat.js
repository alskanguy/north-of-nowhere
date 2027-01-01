/* Meat and catches are subsets of ordinary provisions. These counters never
   contribute extra weight or extra meals. Older mixed stores stay unclassified. */
'use strict';
function meatDefaults(){return {salmon:0,trout:0,meatOrder:null,butcher:{week:-1,fresh:0,food:0}}}
function upgradeHarvests(save){
 // Convert remaining v20 moose lots once. The unit weight identifies the old
 // format even for a mixture of field and loaded portions.
 for(let h of Object.values(save.fieldLoads||{})){
  if(h.species!=='Moose')continue;
  for(let b of [...h.bags,...h.loaded])if(b.key==='fresh'&&b.unit===1400){b.n*=4;b.unit=350}
 }
 for(let c of Object.values(save.carcasses||{}))if(c.age==null)c.age=clamp((save.day-c.day)*.5,0,.99);
 return save;
}
function meatKey(k){return k==='fresh'?'freshMeat':k==='food'?'preservedMeat':null}
function meatQty(stock,k){
 let key=meatKey(k);return key?Math.min(Math.max(0,stock?.[key]||0),stock?.[k]||0):0;
}
function addMeat(stock,k,n){
 let m=meatQty(stock,k);
 stock[k]=(stock[k]||0)+n;stock[meatKey(k)]=m+n;
}
const catchKeys=['salmon','trout'];
function fishQty(stock,k){
 if(!stock||!catchKeys.includes(k))return 0;
 let room=(stock.fresh||0)-meatQty(stock,'fresh');
 if(k==='trout')room-=stock.salmon||0;
 return Math.max(0,Math.min(room,stock[k]||0));
}
function addFish(stock,k,n){
 if(!catchKeys.includes(k)||!Number.isSafeInteger(n)||n<=0)return 0;
 stock[k]=fishQty(stock,k)+n;
 stock.fresh=(stock.fresh||0)+n;
 return n;
}
function removeFreshAge(stock,n,key){
 if(key&&n&&stock.fresh)s.spoilageProgress[key]=(s.spoilageProgress[key]||0)*Math.max(0,1-n/stock.fresh);
}
function takeFish(stock,k,n,key=stock===s?(s.homeAccess?'home':'pack'):null){
 if(!Number.isSafeInteger(n)||n<=0||n>fishQty(stock,k))return 0;
 removeFreshAge(stock,n,key);
 stock[k]-=n;stock.fresh-=n;
 return n;
}
// Moves tags only. Call before changing total food at either location.
// Direct withdrawals take named ingredients first. For generic consumption
// or storing surplus, spend unclassified food before using the fish.
function moveMeat(from,to,k,n,first=true,meatCount=null){
 let key=meatKey(k);if(!key||!n||from===to)return 0;
 let m=meatQty(from,k),take=meatCount??(first?Math.min(n,m):Math.max(0,n-((from[k]||0)-m)));
 if(k==='fresh'&&n>take){
  let salmon=fishQty(from,'salmon'),trout=fishQty(from,'trout');
  let mixed=from.fresh-m-salmon-trout,fishFirst=first&&to;
  let left=n-take-(fishFirst?0:mixed);
  for(let tag of fishFirst?catchKeys:['trout','salmon']){
   let count=Math.min(left,tag==='salmon'?salmon:trout);
   if(count<=0)continue;
   from[tag]-=count;if(to)to[tag]=(to[tag]||0)+count;
   left-=count;
  }
 }
 from[key]=m-take;if(to)to[key]=meatQty(to,k)+take;return take;
}
function spendStock(stock,k,n,meatFirst=false){
 if(stock===s&&k==='arrows')giveArrows(n);
 let meat=moveMeat(stock,null,k,n,meatFirst);stock[k]-=n;
 if(stock===s&&s.homeAccess&&meat&&s.homeHaul?.[k])s.homeHaul[k]=Math.min(s.homeHaul[k],meatQty(s,k));
 return meat;
}
function takeFresh(stock,n,key=stock===s?(s.homeAccess?'home':'pack'):null,meatFirst=true){
 removeFreshAge(stock,n,key);
 return spendStock(stock,'fresh',n,meatFirst);
}
function storeBatch(stock,output,meat){
 let marked=Math.min(output,meat);
 addMeat(stock,'food',marked);stock.food+=output-marked;
}
function processBatch(stock,n,out){
 let meat=takeFresh(stock,n);storeBatch(stock,out,meat);
}
function onBoardMeat(){
 return Object.values(s.fieldLoads).reduce((sum,h)=>sum+meatPortions(h.loaded),0);
}
function meatPortions(bags){return bags.reduce((sum,b)=>sum+(b.key==='fresh'?b.n:0),0)}
function marketDollars(n){return Number.isInteger(n)?String(n):n.toFixed(2)}
function meatQuote(k){
 let week=Math.floor(s.day/7),winter=s.season===2;
 if(s.butcher?.week!==week)s.butcher={week,fresh:0,food:0};
 let cap=k==='fresh'?240:300,price=k==='fresh'?1:(winter?2:1.5);
 let left=Math.max(0,cap-s.butcher[k]),available=(s.homeAccess?0:eliQty40(k,'meat'))+(k==='fresh'?onBoardMeat()+eliBoatMeat40():0);
 return {price,left,available,max:Math.min(left,available)};
}
function sellMeat(k,n){
 if(!['fresh','food'].includes(k)||!Number.isSafeInteger(n)||n<1||!s.met||s.homeAccess||dist(cam,world.neighbor)>5.3)return '';
 let q=meatQuote(k);if(n>q.max)return '';
 let remaining=n;
 if(k==='fresh'){
  // Oldest bagged meat goes first. The hide and the bags still at the kill
  // stay untouched. Stored canoe game and tagged provisions can also trade.
  for(let h of Object.values(s.fieldLoads).sort((a,b)=>b.age-a.age)){
   if(!remaining)break;
   for(let b of h.loaded){
    if(b.key!=='fresh')continue;
    let take=Math.min(remaining,b.n);b.n-=take;remaining-=take;
   }
   h.loaded=h.loaded.filter(b=>b.n);
   if(!h.loaded.length&&!h.bags.length){delete s.fieldLoads[h.id];if(s.haulTrack===h.id)s.haulTrack=null}
  }
  remaining=eliSpendBoatMeat40(remaining);
  if(remaining)eliSpend40('fresh',remaining,'meat');
 }else eliSpend40('food',remaining,'meat');
 let cash=n*q.price;
 s.butcher[k]+=n;s.coin+=cash;
 advance(.5);xp('Trading',Math.min(35,n));
 return 'Sold '+n+' '+(k==='fresh'?'fresh':'preserved')+' meat portions to Eli for $'+marketDollars(cash)+'.';
}
function meatRow(k){
 let q=meatQuote(k),fresh=k==='fresh',n=Math.min(q.max,10),lock=q.max?'':'disabled';
 return '<div class="meat-row"><div><strong>'+(fresh?'Fresh meat':'Preserved meat')+'</strong><small>$'+(q.price%1?q.price.toFixed(2):q.price)+' each · '+q.available+' available · '+q.left+' wanted</small></div>'+
 '<div class="meat-input"><input type="number" min="'+(n?1:0)+'" max="'+q.max+'" step="1" id="meatQty-'+k+'" data-meat-qty="'+k+'" aria-label="'+(fresh?'Fresh':'Preserved')+' portions to sell" value="'+n+'" '+lock+'>'+
 '<button data-meat-max="'+k+'" '+lock+'>Max</button><button class="primary" id="meatSell-'+k+'" data-meat-sell="'+k+'" '+lock+'>'+(n?'Sell · $'+marketDollars(n*q.price):!q.left?'Filled':'None')+'</button></div></div>';
}
function meatMarket(){
 if(!s.met)return '';
 let remaining=7-s.day%7;
 return '<section class="meat-market"><header><strong>ELI’S MEAT MARKET</strong><small>New orders in '+remaining+(remaining===1?' day':' days')+'</small></header>'+
 meatRow('fresh')+meatRow('food')+'<small>30 min per sale · Separate from daily trades. Sell directly from loaded game bags and all linked storage. Keep the hides. Older mixed food still trades as provisions.</small></section>';
}
function meatInput(k){
 let q=meatQuote(k),el=$('meatQty-'+k),n=Number(el.value),btn=$('meatSell-'+k);
 btn.disabled=!Number.isSafeInteger(n)||n<1||n>q.max;
 btn.textContent=btn.disabled?'1–'+q.max:'Sell · $'+marketDollars(n*q.price);
}
function meatPackInfo(){
 let p=currentCamp(),c=p&&campState(p),here=s.homeAccess||p;
 let local=k=>meatQty(s,k)+meatQty(c?.stock,k);
 if(!local('food')&&!local('fresh')&&!onBoardMeat()&&!s.meatOrder)return '';
 let buttons='';
 if(here)for(let k of ['fresh','food']){
  let selected=s.homeAccess&&s.meatOrder===k,n=s.homeAccess?meatQty(s,k):Math.min(meatQty(c.stock,k),spaceFor(k));
  if(n||selected)buttons+='<button data-meat-pack="'+k+'">'+(selected?'Cancel '+(k==='fresh'?'fresh':'preserved')+' load':(s.homeAccess?'Pack ':'Take '+n+' ')+(k==='fresh'?'fresh':'preserved')+' for Eli')+'</button>';
 }
 let reserved=s.homeAccess&&homeReserveWeight()?'<small>Keeping in your pack · '+packedMeat('fresh')+' fresh · '+packedMeat('food')+' preserved · '+lb(homeReserveWeight())+'</small>':'';
 let summary='';
 if(s.homeAccess&&s.meatOrder){
  let k=s.meatOrder,n=Math.min(homePlan().plan[k],meatQty(s,k));
  summary='<small class="harvest-expiry">Next trip · '+n+' '+(k==='fresh'?'fresh':'preserved')+' meat for Eli</small>';
 }else if(p&&!buttons&&(meatQty(c.stock,'food')||meatQty(c.stock,'fresh')))summary='<small class="harvest-expiry">Free pack space or switch to the hunting loadout.</small>';
 return '<div class="meat-packing"><strong>Game meat · '+local('fresh')+' fresh · '+local('food')+' preserved</strong>'+reserved+summary+
 '<small>'+(s.homeAccess?'In pack and home stores':p?'In pack and local cache':'In pack')+(onBoardMeat()?' · '+onBoardMeat()+' more in game bags':'')+'. '+(s.homeAccess?'Choose a one-trip meat load. Pack space goes to trail rations, requests and meat first.':p?'Take a load from this cache or use camp storage for smaller amounts.':'Eli accepts game bags and packed meat.')+'</small>'+
 (buttons?'<div class="haul-buttons">'+buttons+'</div>':'')+'</div>';
}
function meatClick(b){
 let d=b.dataset;
 if(d.meatPack){
  let k=d.meatPack;if(k!=='fresh'&&k!=='food')return true;
  if(s.homeAccess){s.meatOrder=s.meatOrder===k?null:k;save()}
  else{
   let p=currentCamp();if(!p)return true;
   let n=Math.min(spaceFor(k),meatQty(campState(p).stock,k));
   if(!n||!transferStock(p.id,k,'take',n))return true;
   toast('Packed '+n+' meat portions for Eli.');
  }
  inventory(inventoryTab);updateHUD();return true;
 }
 let k=d.meatMax||d.meatSell;if(!k)return false;
 if(mode!=='interaction'||modalTarget?.type!=='neighbor'||!['fresh','food'].includes(k))return true;
 if(d.meatMax){$('meatQty-'+k).value=meatQuote(k).max;meatInput(k);return true}
 let msg=sellMeat(k,Number($('meatQty-'+k).value));
 if(msg){journal(msg);save();toast(msg)}
 if(dist(cam,world.neighbor)<=5.3)interaction(modalTarget);else resume();
 return true;
}
