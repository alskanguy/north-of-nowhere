/* Eli's trading ledger. Physical storage is not moved into the pack. */
'use strict';
function eliAt40(){return !s.homeAccess&&dist(cam,world.neighbor)<=5.3}
function eliSources40(){
 const sources=[{stock:s,key:s.homeAccess?'home':'pack'}];
 if(!eliAt40())return sources;
 if(s.homeStock)sources.push({stock:s.homeStock,key:'home'});
 for(const [id,c] of Object.entries(s.remoteCamps||{}))if(c?.stock)sources.push({stock:c.stock,key:'camp:'+id});
 for(const b of boats39())if(b.cargo)sources.push({stock:b.cargo,key:'boat:'+boatId39(b)});
 return sources;
}
function eliSourceQty40(stock,k,kind='all'){
 const total=stockCount(stock[k]),meat=meatQty(stock,k);
 return kind==='meat'?meat:kind==='mixed'?total-meat:total;
}
function eliQty40(k,kind='all'){return eliSources40().reduce((n,d)=>n+eliSourceQty40(d.stock,k,kind),0)}
function eliSpend40(k,n,kind='all'){
 if(!Number.isSafeInteger(n)||n<1||eliQty40(k,kind)<n)return false;
 for(const {stock,key} of eliSources40()){
  const take=Math.min(n,eliSourceQty40(stock,k,kind));
  if(take){if(k==='fresh')takeFresh(stock,take,key,kind!=='mixed');else spendStock(stock,k,take,kind==='meat');n-=take}
  if(!n)return true;
 }
 return false;
}
function eliBoatMeat40(){return eliAt40()?boats39().reduce((n,b)=>n+meatPortions(b.game||[]),0):0}
function eliSpendBoatMeat40(n){
 if(!eliAt40())return n;
 for(const b of boats39()){
  for(const g of [...(b.game||[])].sort((a,z)=>z.age-a.age)){
   if(g.key!=='fresh')continue;let take=Math.min(n,g.n);g.n-=take;n-=take;if(!n)break;
  }
  b.game=(b.game||[]).filter(g=>g.n>0);if(!n)break;
 }
 return n;
}
function eliLedger40(){
 if(!eliAt40())return '';
 const camps=Object.values(s.remoteCamps||{}).filter(c=>c?.stock).length;
 return '<p><strong>Shared trading inventory</strong> · Pack, homestead, '+camps+' remote '+(camps===1?'cache':'caches')+' and canoe cargo. Sell, barter or fulfill requests directly from storage. Purchased supplies that exceed pack capacity go to the homestead.</p>';
}
