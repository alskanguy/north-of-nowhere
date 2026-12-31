/* The ordinary stack count remains authoritative. Only the counts of worn
   arrows need saving, so purchases, crafting and older saves start at 100%. */
'use strict';
const arrowGrades=[25,50,75,100];
function arrowCounts(stock=s){
 let left=stock===s?s.arrows:stock.n;
 return arrowGrades.map(grade=>{
  let qty=grade===100?left:Math.min(left,Math.max(0,Math.floor(stock.arrowWear?.[grade])||0));
  left-=qty;return qty;
 });
}
function nextArrowCondition(){
 let index=arrowCounts().findIndex(n=>n>0);
 return arrowGrades[index]||0;
}
function quiverSummary(stock=s){
 return arrowCounts(stock).map((n,i)=>n?n+' at '+arrowGrades[i]+'%':'').filter(Boolean).join(' · ')||'Empty quiver';
}
function setArrowWear(stock,counts){
 let worn={};
 for(let i=0;i<3;i++)if(counts[i])worn[arrowGrades[i]]=counts[i];
 if(Object.keys(worn).length)stock.arrowWear=worn;
 else delete stock.arrowWear;
}
// Move the most worn arrows first. Storage and trade already change the totals,
// so call these helpers before adjusting either stack's quantity.
function moveArrowWear(from,to,n){
 let source=arrowCounts(from),dest=to&&arrowCounts(to);
 for(let i=0;i<3&&n>0;i++){
  let take=Math.min(n,source[i]);source[i]-=take;
  if(dest)dest[i]+=take;
  n-=take;
 }
 setArrowWear(from,source);
 if(to)setArrowWear(to,dest);
}
function stashArrows(bag,n){moveArrowWear(s,bag,n)}
function retrieveArrows(bag,n){moveArrowWear(bag,s,n)}
function giveArrows(n){moveArrowWear(s,null,n)}
function shootArrow(carcass){
 let grade=nextArrowCondition();
 if(!grade)return false;
 giveArrows(1);s.arrows--;
 if(carcass)carcass.arrowCondition=grade-25;
 return true;
}
function arrowSalvage(carcass){
 let grade=carcass?.arrowCondition;
 if(grade===0)return 'The arrow broke on impact.';
 return arrowGrades.includes(grade)?'Recover one arrow at '+grade+'% when you process the animal.':'';
}
function recoverArrow(carcass){
 let grade=carcass?.arrowCondition;
 if(grade==null)return '';
 delete carcass.arrowCondition;
 if(grade===0)return ' The arrow broke on impact.';
 let i=arrowGrades.indexOf(grade);
 if(i<0)return '';
 let counts=arrowCounts();counts[i]++;setArrowWear(s,counts);
 s.arrows++;
 return ' Recovered one arrow at '+grade+'%.';
}
