/* The game clock, including travel, rest and overnight work, is the only
   clock for smokers. Each job stays on its building, never on a pack. */
'use strict';
const smokeHours=3,smokeCapacity=16;
function gameHours(state=s){return state.day*24+state.hour}
function smokeYield(n){return Math.max(1,Math.floor(n*.9))}
function smokeLabel(id){
 if(id==='home')return 'Home smokehouse';
 const p=remoteSites.find(p=>p.id===id);
 return p?.abandoned?'Trapper cabin':p?.name||'Remote cabin';
}
function smokerUnits(state=s){
 const units=[];
 if(state.smoke&&state.smoking)units.push({id:'home',site:state,job:state.smoking});
 for(let p of remoteSites){
  let c=state.remoteCamps[p.id];
  if(c?.smoker&&c.stage==='cabin'&&c.smoking)units.push({id:p.id,site:c,job:c.smoking});
 }
 return units;
}
function restoreSmoking(state){
 for(const site of [state,...Object.values(state.remoteCamps)]){
  const job=site.smoking;
  if(!job)continue;
  if(!(site===state?state.smoke:site.stage==='cabin'&&site.smoker)||
     !Number.isFinite(job.finish)||!Number.isInteger(job.n)||job.n<1||job.n>smokeCapacity||
     !Number.isInteger(job.meat)||job.meat<0||job.meat>job.n){
   delete site.smoking;
  }
 }
}
let smokingFeedback=null;
function finishSmoking(){
 const now=gameHours(),done=[];
 for(const {id,site,job} of smokerUnits()){
  if(now+1e-5<job.finish)continue;
  // Unlink before handing out rations and XP, even if a long rest or a
  // change of day causes more than one clock check.
  delete site.smoking;
  const stock=site===s?(s.homeAccess?s:s.homeStock):site.stock;
  const n=smokeYield(job.n);
  storeBatch(stock,n,job.meat);
  const note=smokeLabel(id)+' · '+n+' smoked '+(n===1?'ration':'rations')+' stored.';
  journal(note);xp('Survival',28);done.push(note);
 }
 if(done.length){
  const message=done.length===1?done[0]:done.length+' smokers finished. Rations stored at each site.';
  if(smokingFeedback)smokingFeedback.push(message);
  else toast(message);
 }
}
function smokeMinutes(job){return Math.max(0,Math.ceil((job.finish-gameHours())*60-1e-6))}
function smokeTime(job){
 const minutes=smokeMinutes(job),hours=Math.floor(minutes/60),rem=minutes%60;
 return [hours?hours+' h':'',rem||!hours?rem+' min':''].filter(Boolean).join(' ');
}
function smokeDue(job){
 return sunClock(Math.floor(job.finish*60+1e-7)/60)+(job.finish>=24*(s.day+1)?' tomorrow':'');
}
function smokeCard(id,job){
 const n=smokeYield(job.n);
 return '<div class="smoke-progress"><div><strong>'+smokeLabel(id)+'</strong><b>'+smokeTime(job)+' left</b></div>'+
  '<progress max="180" value="'+(180-smokeMinutes(job))+'" aria-label="Smoking progress"></progress>'+
  '<div><span>'+job.n+' fresh · '+n+' '+(n===1?'ration':'rations')+'</span><span>Ready at '+smokeDue(job)+'</span></div></div>';
}
function smokeList(){
 const batches=smokerUnits().sort((a,b)=>a.job.finish-b.job.finish);
 return batches.length?'<h3>Smoking in progress</h3>'+batches.map(b=>smokeCard(b.id,b.job)).join(''):'';
}
function smokeHUD(){
 const el=$('smokerHUD'),batches=smokerUnits().sort((a,b)=>a.job.finish-b.job.finish);
 el.hidden=!batches.length;
 if(!batches.length)return;
 const first=batches[0];
 const label=batches.length>1?batches.length+' smokers · next':first.id==='home'?'Home smoker':smokeLabel(first.id);
 el.textContent=label+' · '+smokeTime(first.job)+' left';
}
function smokeBatchAction(station){
 const c=station.c,site=c||s;
 const available=()=>Math.min(smokeCapacity,kitchenCount(station,'fresh'));
 const ready=()=>sameKitchen(station)&&!site.smoking&&(c?c.stage==='cabin'&&c.smoker:s.smoke)&&available()>0&&campQty(c,'wood')>=2;
 let n=available(),short=2-campQty(c,'wood');
 let desc=!n?'No fresh food here. Unload your catch or game first.':short>0?'Need '+short+' more firewood. Gather deadwood or split logs.':
  'Smoke '+n+' fresh for '+smokeYield(n)+' stored '+(smokeYield(n)===1?'ration':'rations')+'. Leave once loaded. The batch finishes on its own.';
 const start=action('Smoke fresh food',desc,'2 firewood · 3 h',ready,()=>{
  if(!ready())return 'Check the smoker, fresh food and firewood here.';
  let count=available(),meat=kitchenTakeFresh(station,count);
  campSpend(c,'wood',2);
  site.smoking={finish:gameHours()+smokeHours,n:count,meat};
  return smokeLabel(station.id)+' loaded. Free to leave · ready at '+smokeDue(site.smoking)+'.';
 },'🔥');
 start.startsSmoker=true;
 return start;
}
function smokerControl(station){
 const site=station.c||s,job=site.smoking;
 if(!job)return smokeBatchAction(station);
 const ready=()=>sameKitchen(station)&&site.smoking===job&&job.finish>gameHours();
 return action('Wait for this batch','Optional. You can leave now. Finished rations will be stored here automatically.',smokeTime(job),ready,()=>{
  if(!ready())return 'That batch has already finished.';
  const hours=job.finish-gameHours();
  advance(hours,.65);
  return 'Waited for the smoker at '+station.name+'.';
 },'🕓');
}
