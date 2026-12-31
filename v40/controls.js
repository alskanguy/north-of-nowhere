/* Mouse button events are intentional: pointer events alone miss the second
   button while holding aim. Pointer lock is requested only from gameplay. */
'use strict';
const lookKey40='north-nowhere-mouse-settings';
let sensitivity40=100,fullscreenWanted40=false,lockPending40=false,lockOwned40=false,worldCanvas40=null;
try{const n=Number(localStorage.getItem(lookKey40));if(n>=25&&n<=250)sensitivity40=n}catch{}
function setSensitivity40(n){
 n=Number(n);if(!Number.isFinite(n))return sensitivity40;
 sensitivity40=Math.round(clamp(n,25,250));
 try{localStorage.setItem(lookKey40,String(sensitivity40))}catch{}
 return sensitivity40;
}
function fullscreen40(){return !!document.fullscreenElement}
function locked40(){return !!worldCanvas40&&document.pointerLockElement===worldCanvas40}
function look40(dx,dy,drag=false){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 let scale=sensitivity40/100,rate=weaponRaised?.0017:.0025;
 cam.yaw+=dx*scale*(drag?(weaponRaised?.0038:.006):rate);
 cam.pitch=clamp(cam.pitch-dy*scale*(drag?(weaponRaised?.0038:.005):rate),-.75,.75);
}
function updateLookUI40(){
 let b=$('fullscreenBtn'),hint=$('lockHint40'),locked=locked40(),full=fullscreen40();
 if(b){b.textContent=full?'Exit fullscreen':'Fullscreen';b.setAttribute('aria-pressed',String(full))}
 if(hint)hint.hidden=!(full&&mode==='play'&&!locked);
 $('game')?.classList.toggle('pointer-locked40',locked&&mode==='play');
}
function releaseLook40(){
 // Disarm the lock-loss pause before intentionally releasing for a menu.
 lockOwned40=false;lockPending40=false;
 if(locked40())try{document.exitPointerLock?.()}catch{}
 updateLookUI40();
}
function requestLook40(){
 if(!worldCanvas40||mode!=='play'||locked40()||lockPending40)return false;
 if(!worldCanvas40.requestPointerLock){updateLookUI40();return false}
 lockPending40=true;
 try{
  const req=worldCanvas40.requestPointerLock();
  req?.catch?.(()=>{lockPending40=false;updateLookUI40()});
  return true;
 }catch{lockPending40=false;updateLookUI40();return false}
}
function resumeLook40(){
 updateLookUI40();
 if(fullscreen40()&&mode==='play')requestLook40();
}
function toggleFullscreen40(){
 if(fullscreen40()){
  fullscreenWanted40=false;releaseLook40();try{document.exitFullscreen?.()?.catch?.(()=>{})}catch{}
  return;
 }
 const game=$('game');
 if(!game?.requestFullscreen){toast('Fullscreen is unavailable here. Try opening the game in a regular browser tab.');return}
 fullscreenWanted40=true;
 // When available, pointer lock must be requested before fullscreen consumes
 // the gesture. If the browser denies it, the center hint gives a fresh click.
 if(mode==='play')requestLook40();
 try{game.requestFullscreen()?.catch?.(()=>{fullscreenWanted40=false;toast('Fullscreen was blocked. Open the game in a regular browser tab.');updateLookUI40()})}
 catch{fullscreenWanted40=false;toast('Fullscreen was blocked.');updateLookUI40()}
}
function lookSettings40(){
 mode='lookSettings40';panel('Mouse & display','GAME SETTINGS','<p>Fullscreen gameplay uses pointer lock to keep the cursor centered on the crosshairs. Menus release it, and Resume locks it again when your browser allows it.</p><label for="sensitivity40">Mouse sensitivity: <strong id="sensitivityValue40">'+sensitivity40+'%</strong></label><input id="sensitivity40" type="range" min="25" max="250" step="5" value="'+sensitivity40+'"><div class="buttons"><button id="resetSensitivity40">Reset to 100%</button><button id="fullscreen40">Toggle fullscreen</button><button id="pause40">Back</button></div>');
}
function lookClick40(b){
 if(b.id==='lookSettings40'){lookSettings40();return true}
 if(b.id==='resetSensitivity40'){setSensitivity40(100);lookSettings40();return true}
 if(b.id==='fullscreen40'){toggleFullscreen40();return true}
 return false;
}
function bindWorldControls(canvas){
 worldCanvas40=canvas;let press=null,touch=null;
 document.addEventListener('pointerlockchange',()=>{
  const wasOwned=lockOwned40;lockPending40=false;
  if(locked40()){
   if(mode!=='play'){releaseLook40();return}
   lockOwned40=true;
  }else{lockOwned40=false;press=null;keys={};rodRelease();if(wasOwned&&mode==='play')pause()}
  updateLookUI40();
 });
 document.addEventListener('pointerlockerror',()=>{lockPending40=false;updateLookUI40()});
 document.addEventListener('fullscreenchange',()=>{
  if(fullscreen40()){fullscreenWanted40=true;resumeLook40()}
  else if(fullscreenWanted40){fullscreenWanted40=false;releaseLook40();if(mode==='play')pause()}
  updateLookUI40();
 });
 function start(e){return {x:e.clientX,y:e.clientY,id:e.pointerId,dragging:false}}
 function dragLook(e,state){
  let dx=e.clientX-state.x,dy=e.clientY-state.y;
  if(!state.dragging&&dx*dx+dy*dy<=16)return;
  state.dragging=true;state.x=e.clientX;state.y=e.clientY;look40(dx,dy,true);
 }
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('mousedown',e=>{
  if(mode!=='play'||(e.button!==0&&e.button!==2))return;
  e.preventDefault();canvas.focus();press=null;
  // A recapture click in fullscreen must never accidentally shoot or interact.
  if(fullscreen40()&&!locked40()){requestLook40();return}
  if(e.button===2){toggleWeaponAim();if(weaponRaised)requestLook40();return}
  if(weaponRaised){fireWeapon();return}
  if(locked40()){interact();return}
  press=start(e);
 });
 canvas.addEventListener('mousemove',e=>{
  if(mode!=='play')return;
  if(locked40()||weaponRaised&&!fullscreen40()){look40(e.movementX||0,e.movementY||0);return}
  if(press)dragLook(e,press);
 });
 window.addEventListener('mouseup',e=>{
  if(e.button===0&&heldWeapon==='rod')rodRelease();
  if(e.button!==0||!press)return;
  let state=press;press=null;
  if(mode!=='play'||e.target!==canvas||state.dragging||weaponRaised)return;
  if(Math.hypot(e.clientX-state.x,e.clientY-state.y)>4)return;
  if(inInteractionRange(findTarget()))interact();else if(canvas.requestPointerLock&&!locked40())requestLook40();else interact();
 });
 window.addEventListener('blur',()=>{press=null;touch=null;rodRelease()});
 canvas.addEventListener('pointerdown',e=>{
  if(mode!=='play'||e.pointerType==='mouse'||e.isPrimary===false)return;
  e.preventDefault();touch=start(e);
  try{canvas.setPointerCapture(e.pointerId)}catch{}
 });
 canvas.addEventListener('pointermove',e=>{if(mode==='play'&&touch&&touch.id===e.pointerId)dragLook(e,touch)});
 canvas.addEventListener('pointerup',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  const tap=!touch.dragging;touch=null;
  if(tap&&mode==='play'){if(weaponRaised){fireWeapon();if(heldWeapon==='rod')rodRelease()}else interact()}
 });
 canvas.addEventListener('pointercancel',()=>{touch=null;press=null});
 updateLookUI40();
}
