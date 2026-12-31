/* First-person equipment and game controls. Hits use the visible pose under the sight. */
'use strict';
let heldWeapon=null,weaponRaised=false,weaponLift=0,shotAt=-Infinity,aimOffset={x:0,y:0},lastAimTarget=null;
const weaponName={bow:'Hunting bow',rifle:'Hunting rifle'};
function chooseWeapon(key,raise=false){
 if(key!==null&&binocularActive){binocularActive=false;binocularHUD()}
 if(heldWeapon==='rod'&&key!=='rod')rodCancel();
 if(key==='rod'){heldWeapon=key;weaponRaised=raise;weaponLift=0;rodMessage='';return true}
 if(key===null){heldWeapon=null;weaponRaised=false;weaponLift=0;return true}
 if(!hasGear(key)){toast('You do not own a '+key+'.');return false}
 if(heldWeapon!==key)weaponLift=0;
 heldWeapon=key;weaponRaised=raise;return true
}
function toggleWeaponAim(){
 if(mode!=='play')return;
 if(!heldWeapon){toast('Select bow (1), rifle (2) or fishing rod (4).');return}
 weaponRaised=!weaponRaised;if(heldWeapon==='rod'&&!weaponRaised)rodCancel('Line brought in.');
}
function weaponStatus(){
 if(heldWeapon==='rod')return rodReady();
 let w=weapons.find(w=>w.key===heldWeapon);
 if(!w)return 'Select a weapon';
 if(s.cabin&&cabinInterior(cam.x,cam.z))return 'Go outside to hunt.';
 return huntStatus(w)||'';
}
function activeDeer(a){return !s.carcasses[a.id]&&s.used[a.id]!==s.day&&wildlifeAvailable(a,s)}
function gameProjection(x,y,z){
 let sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),
 dx=x-cam.x,dy=y-(eyeGround(cam.x,cam.z,s)+1.7+cam.bob+(cam.jump||0)),dz=z-cam.z,
 depth=dx*sy*cp+dy*sp-dz*cy*cp;
 if(depth<=.15)return null;
 return {x:(dx*cy+dz*sy)/depth/1.58,y:-(dx*-sy*sp+dy*cp+dz*cy*sp)/depth/1.58,depth};
}
function aimTarget(offset=aimOffset){return sightTarget(offset)}
function harvestTime(t){let a=world.wildlife.find(a=>a.id===t.deerId),name=a?.name||t.name||'';return /grouse/i.test(name)?4:/hare/i.test(name)?10:105}
function harvestGame(t){
 let c=s.carcasses[t.deerId];if(!c)return 'Nothing to collect here.';
 let recovered=recoverArrow(c);delete s.carcasses[t.deerId];s.used[t.deerId]=s.day;let extra=takeHuntedMeat(c.food);s.rawHide+=c.hide??1;s.rawPelt+=c.pelt??0;let a=world.wildlife.find(a=>a.id===t.deerId),feathers=c.feathers??((a?.name==='Grouse'||/grouse/i.test(t.name||''))?R(6,9):0);s.feathers+=feathers;let minutes=harvestTime(t);advance(minutes/60,minutes<15?1:1.35);xp('Hunting',16);return 'Collected '+c.food+' fresh food'+((c.hide??1)>0?' · '+(c.hide??1)+' raw hide(s)':'')+(c.pelt?' · '+c.pelt+' raw pelt(s)':'')+(feathers?' · '+feathers+' usable feathers':'')+'.'+recovered+extra;
}
function startleWildlife(key,hit){
 // Noise carries in every direction. A bow only disturbs game the missed
 // arrow passes close to. Never mark a startled animal as harvested.
 let source=renderer?.sightCamera||cam,rifle=key==='rifle';
 let startled=rifle?world.wildlife.filter(a=>a.id!==hit?.id&&activeDeer(a)&&dist(a,source)<=45)
                    :hit?[]:sceneSight.nearMiss();
 for(let a of startled){
  let rec=s.animalState[a.id]??={};
  rec.day=s.day;rec.x=a.x;rec.z=a.z;
  rec.flight={x:source.x,z:source.z,seconds:rifle?8:5};
 }
 return startled.length?(rifle?' Nearby game bolted.':' The arrow spooked game.'):'';
}
function fireWeapon(now=performance.now()){
 if(mode!=='play'||!heldWeapon)return false;
 if(heldWeapon==='rod')return rodPress(now);
 if(!weaponRaised||weaponLift<.7){toast('Wait for the sight before firing.');return false}
 if(now-shotAt<650)return false;
 let reason=weaponStatus();if(reason){toast(reason);return false}
 let w=weapons.find(w=>w.key===heldWeapon),hit=aimTarget(),winter=s.season===2;
 let reaction=startleWildlife(w.key,hit);
 if(w.key==='rifle')s.ammo--;
 wear(w.key,5);shotAt=now;
 if(hit){
  let info=animalInfo(hit),food=Math.max(1,R(...info.meat)+(info.meat[1]>4?boost('Hunting'):0)-(winter?2:0));
  s.used[hit.id]=s.day;s.carcasses[hit.id]={day:s.day,age:0,food,hide:info.hide||0,pelt:info.pelt||0,feathers:hit.name==='Grouse'?R(6,9):0,x:hit.x,z:hit.z};s.animalState[hit.id]={...(s.animalState[hit.id]||{}),day:s.day,x:hit.x,z:hit.z,returnDay:s.day+info.respawn};
  if(w.key==='bow')shootArrow(s.carcasses[hit.id]);
  delete s.animalState[hit.id].flight;
  advance(w.key==='bow'?.8:.5,1.4);xp('Hunting',18);
  let notice=hit.name+' down · '+(hit.name==='Moose'?4*food:food)+' meat portions · ~'+haulHours(s.carcasses[hit.id])+' h at '+s.temp+'°F.'+reaction+' Left-click or press E to harvest.';journal(notice);toast(notice);
 }else{
  if(w.key==='bow')shootArrow(null);
  advance(.4,1.3);xp('Hunting',9);
  let msg=(w.key==='bow'?'Miss · arrow lost.':'Miss · one cartridge spent.')+reaction;journal(msg);toast(msg);
 }
 weaponRaised=false;save();updateHUD();return true
}
function weaponFrame(dt,t){
 let shown=mode==='play'&&!!heldWeapon;
 weaponLift=shown?mix(weaponLift,weaponRaised?1:0,Math.min(1,dt*9)):0;
 if(!shown)return null;
 if(heldWeapon==='rod')return null;
 // Visible, fictional reticle sway is part of the game difficulty.
 let smooth=clamp((100-condition(heldWeapon))/100,0,1),skill=level('Hunting'),sway=(.004+.008*smooth+Math.max(0,50-s.stamina)*.00012)/(1+skill*.075);
 aimOffset={x:Math.sin(t*.0019)*sway,y:Math.cos(t*.0023)*sway*.70};
 lastAimTarget=weaponRaised&&weaponLift>=.7?aimTarget():null;
 return lastAimTarget;
}
function weaponHUD(){
 let hud=$('weaponHud'),visible=mode==='play';
 hud.hidden=!visible;
 if(!visible)return;
 for(let k of ['bow','rifle']){let b=$('select'+k);b.disabled=!hasGear(k);b.classList.toggle('selected',heldWeapon===k);b.setAttribute('aria-pressed',heldWeapon===k?'true':'false')}
 $('selectrod').setAttribute('aria-pressed',heldWeapon==='rod'?'true':'false');$('selectrod').classList.toggle('selected',heldWeapon==='rod');
 $('weaponAim').disabled=!heldWeapon;$('weaponFire').disabled=!heldWeapon||!weaponRaised||!!weaponStatus();$('weaponAim').textContent=weaponRaised?'Lower (Q)':'Raise (Q)';
 $('weaponHolster').disabled=!heldWeapon;
 $('weaponFire').textContent=heldWeapon==='rod'?(rodSession?.stage==='fight'?'Hold to reel (F)':rodSession?.stage==='bite'?'Set hook (F)':rodSession?'Retrieve (F)':'Cast (F)'):'Fire (F)';
 updateRodHUD();if(heldWeapon==='rod')return;
 let w=weapons.find(w=>w.key===heldWeapon);
 $('weaponReadout').textContent=w?weaponName[w.key]+' · '+s[w.ammo]+' '+w.plural+(w.key==='bow'&&s.arrows?' · Next arrow '+nextArrowCondition()+'%':'')+' · '+Math.round(condition(w.key))+'% weapon · '+(weaponRaised?(weaponStatus()|| (lastAimTarget?lastAimTarget.name+' in sight':'Aim at game')):'Lowered'):'Select equipment';
 $('weaponHint').textContent=w?(weaponRaised?'Green dot within '+(heldWeapon==='bow'?18:30)+' m · Left click / F to fire':'Right click / Q to aim · Left click / E to interact'):'1 Bow · 2 Rifle · 4 Rod · 0 Holster';
}
function drawWeapon(t){
 const canvas=$('weaponView');if(!canvas)return;if(mode!=='play'||!heldWeapon){canvas.hidden=true;$('game').classList.remove('weapon-aiming');return}canvas.hidden=false;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 let g=canvas.getContext('2d');if(!g)return;g.clearRect(0,0,w,h);
 $('game').classList.toggle('weapon-aiming',weaponRaised);
 if(heldWeapon==='rod'){drawRod(g,w,h,t);return}
 const f=weaponLift,k=Math.min(w/1000,h/760),ax=w/2+aimOffset.x*h,ay=h/2+aimOffset.y*h;
 const x=mix(w*.79,ax+30*k,f),y=mix(h*.85,ay+126*k,f);
 const impulse=clamp(1-(t-shotAt)/260,0,1);
 g.save();g.translate(x,y+impulse*15*k);g.scale(k,k);
 const path=(points,fill,stroke='#1b2520',line=2)=>{g.beginPath();g.moveTo(...points[0]);for(let p of points.slice(1))g.lineTo(...p);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}};
 const wood=g.createLinearGradient(-35,-100,65,100);wood.addColorStop(0,'#9d7950');wood.addColorStop(.45,'#725035');wood.addColorStop(1,'#3a2b24');
 const steel=g.createLinearGradient(-25,0,25,0);steel.addColorStop(0,'#202a2b');steel.addColorStop(.5,'#627275');steel.addColorStop(1,'#222c2d');
 const glove=hasGear('mittens')?'#625b49':'#9b8065',coat=hasGear('parka')?'#66573e':'#384f40';
 if(heldWeapon==='bow'){
  // Curved wooden silhouette with visible grip and abstract virtual arrow.
  g.rotate((1-f)*-.28);
  g.lineCap='round';g.strokeStyle='#302a22';g.lineWidth=15;g.beginPath();g.moveTo(60,-215);g.bezierCurveTo(8,-155,-21,-48,18,0);g.bezierCurveTo(-17,59,16,155,60,216);g.stroke();
  g.strokeStyle=wood;g.lineWidth=10;g.stroke();
  g.strokeStyle='#c3b392';g.lineWidth=2;g.beginPath();g.moveTo(60,-215);g.lineTo(66+f*40,4);g.lineTo(60,216);g.stroke();
  path([[3,-18],[32,-12],[33,22],[4,26],[-2,6]],'#433d30');
  path([[17,3],[60,122],[87,196],[47,211],[-4,55]],coat);
  path([[0,-12],[24,-18],[39,6],[25,26],[6,21],[-6,7]],glove);
  if(s.arrows>0){g.strokeStyle='#d4b77b';g.lineWidth=3;g.beginPath();g.moveTo(66+f*40,4);g.lineTo(-16,-102);g.stroke();path([[-16,-111],[-11,-95],[-22,-98]],'#aeb5b0',null)}
 }else{
  // Stylized first-person rifle: foreshortened dark metal and wooden stock.
  g.rotate((1-f)*-.48);
  path([[-32,105],[-66,244],[44,245],[56,108],[26,30],[-22,26]],coat);
  path([[-31,55],[-23,-24],[-13,-104],[6,-108],[21,-24],[35,48],[29,119],[-18,118]],wood);
  path([[-14,-108],[-12,-146],[0,-151],[8,-146],[10,-108],[16,5],[-17,5]],steel);
  path([[-20,-13],[-20,18],[20,18],[19,-13]],'#293536');
  path([[-10,-151],[-10,-160],[8,-160],[8,-151]],'#3b4747');
  path([[-22,29],[-41,47],[-31,75],[-10,81],[12,54],[3,31]],glove);
  path([[24,67],[43,80],[35,111],[10,121],[-1,95]],glove);
 }
 g.restore();
 if(weaponRaised&&f>=.7){
  let color=lastAimTarget?'#7affac':'#fcf3d5';
  g.strokeStyle='#17211b';g.lineWidth=3;g.beginPath();g.arc(ax,ay,7,0,Math.PI*2);g.stroke();
  g.strokeStyle=color;g.lineWidth=1.5;g.beginPath();g.arc(ax,ay,7,0,Math.PI*2);g.stroke();g.fillStyle='#101e16';g.fillRect(ax-2.5,ay-2.5,5,5);g.fillStyle=color;g.fillRect(ax-1.5,ay-1.5,3,3);
 }
 if(impulse>.5&&heldWeapon==='rifle'){g.fillStyle='rgba(255,223,153,'+((impulse-.5)*.3)+')';g.beginPath();g.arc(ax,ay,14*impulse,0,Math.PI*2);g.fill()}
}
