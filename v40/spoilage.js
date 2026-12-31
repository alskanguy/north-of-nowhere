/* Food loss is tracked by actual location, with fractional loss carried across days. */
'use strict';
function spoilageDefaults(){return {spoilageProgress:{}}}
// Game balance curve for exposed harvests. Linear interpolation in hours
// keeps a cold snap or a thaw from resetting any accumulated loss.
const harvestCurve=[[-20,504],[0,336],[15,240],[32,168],[40,96],[50,48],[60,24],[70,12],[80,6],[90,4]];
function fieldLifeHours(temp){
 if(temp<=harvestCurve[0][0])return harvestCurve[0][1];
 for(let i=1;i<harvestCurve.length;i++){
  let [t,h]=harvestCurve[i];if(temp<=t){
   let [prev,life]=harvestCurve[i-1];return life+(h-life)*(temp-prev)/(t-prev);
  }
 }
 return 4;
}
function spoilageRate(temp,season){
 if(temp<=32)return 1/7; // fixed units per frozen day, NOT a percentage
 // In thawed conditions the rate rises smoothly with ambient temperature.
 return Math.min(.60,.035+Math.max(0,temp-32)*.0165);
}
function moveSpoilage(from,to,units,total){
 if(!units||!total||from===to)return;
 let ledger=s.spoilageProgress??=(Object.create(null)),part=(ledger[from]||0)*Math.min(1,units/total);
 ledger[from]=Math.max(0,(ledger[from]||0)-part);ledger[to]=(ledger[to]||0)+part;
}
// Sheltered shelves help during a thaw. A cellar protects stored food in
// either season. Loose game explicitly kept for the trip stays exposed.
const cellarLossFactor=.25;
function spoilStock(stock,key,modifier=1,cellar=false,packed=0){
 let ledger=s.spoilageProgress??={},qty=Math.max(0,Number(stock.fresh)||0);
 if(!qty){ledger[key]=0;return 0}
 const frozen=s.temp<=32,rate=spoilageRate(s.temp,s.season);
 const storedFactor=(frozen?1:modifier)*(cellar?cellarLossFactor:1);
 const exposed=Math.min(packed,qty);
 let loss=rate*(exposed+(qty-exposed)*storedFactor)/(frozen?qty:1);
 let debt=(Number(ledger[key])||0)+loss,n=Math.min(qty,Math.floor(debt+1e-8));
 spendStock(stock,'fresh',n,true);ledger[key]=stock.fresh>0?Math.max(0,debt-n):0;
 return n;
}
function spoilFoodDay(){
 let homeMod=s.shelfUpgrade?.8:1;
 let losses=[['',s.homeAccess?spoilStock(s,'home',homeMod,s.cellar,packedMeat('fresh')):spoilStock(s,'pack')]];
 if(!s.homeAccess)losses.push([' at the homestead',spoilStock(s.homeStock,'home',homeMod,s.cellar)]);
 for(let [id,c] of Object.entries(s.remoteCamps)){let p=remoteSites.find(p=>p.id===id);losses.push([' at '+(p?.name||'a remote camp'),spoilStock(c.stock,'camp:'+id,c.stage==='cabin'?.65:1,c.cellar)])}
 for(let [location,n] of losses)if(n)journal(n+' fresh food spoiled overnight'+location+'.');
}
