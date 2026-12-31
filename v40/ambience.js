/* Original environmental recordings, spatial mix and actual distance-based
   footsteps. Audio starts only after a user gesture; it has no gameplay cost. */
'use strict';
const soundAssets=['forest','creek','ground1','ground2','snow','gravel1','gravel2','brush'];
function wildernessMix(state,camera,indoors){
 const distance=Math.min(Math.max(0,Math.abs(camera.x-streamX(camera.z))-3.0),Math.max(0,(lakeDistance(camera.x,camera.z)-1)*15));
 const water=state.season===2||state.snowpack>14?0:Math.max(0,1-distance/27);
 const wind=windAt(state);
 let streamSide=streamX(camera.z)-camera.x;
 if(lakeDistance(camera.x,camera.z)<2.6&&Math.abs(streamSide)>30)streamSide=lake.x-camera.x;
 const pan=clamp(Math.sign(streamSide)*Math.cos(camera.yaw||0)*.58,-1,1);
 return {forest:(.34+wind.speed*.25)*(indoors?.13:1),
  creek:water*water*.74*(indoors?.10:1),pan};
}
const gameAudio=(()=>{
 let enabled=true;
 try{enabled=localStorage.getItem('north-nowhere-sound')!=='off'}catch{}
 let ctx=null,master=null,pan=null,gains={},buffers={},loops={},loading=false,ready=false,last=null,pace=0,stepNo=0,nextBrush=0,owner=null;
 function refresh(){let b=document.getElementById('soundToggle');if(b){b.textContent=enabled?'Sound: on':'Sound: off';b.setAttribute('aria-pressed',String(enabled))}}
 async function unlock(){
  if(!enabled||typeof window==='undefined')return;
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  try{
   ctx=new Audio();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   for(let key of ['forest','creek']){
    gains[key]=ctx.createGain();gains[key].gain.value=0;
    if(key==='creek'&&ctx.createStereoPanner){pan=ctx.createStereoPanner();gains[key].connect(pan);pan.connect(master)}else gains[key].connect(master);
   }
   ctx.resume().catch(()=>{});
   if(!loading){
    loading=true;
    await Promise.all(soundAssets.map(async key=>{try{
     let response=await fetch('v40/audio/'+key+'.mp3');if(!response.ok)return;
     buffers[key]=await ctx.decodeAudioData(await response.arrayBuffer());
    }catch{}}));
    for(let key of ['forest','creek'])if(buffers[key]){
     const src=ctx.createBufferSource();src.buffer=buffers[key];src.loop=true;src.connect(gains[key]);src.start(0);loops[key]=src;
    }
    ready=true;
   }
  }catch{ready=false}
 }
 function change(){enabled=!enabled;try{localStorage.setItem('north-nowhere-sound',enabled?'on':'off')}catch{}refresh();if(enabled)unlock();else silence()}
 function fade(node,value,seconds=.22){
  if(node&&ctx&&(node.lastTarget===undefined||Math.abs(node.lastTarget-value)>.008)){node.lastTarget=value;node.gain.cancelScheduledValues(ctx.currentTime);node.gain.setTargetAtTime(value,ctx.currentTime,seconds);}
 }
 function silence(){
  if(master)fade(master,0,.06);last=null;pace=0;
 }
 function play(key,volume,stereo=0){
  if(!ctx||!ready||!buffers[key]||!enabled)return;
  const src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=buffers[key];g.gain.value=volume;src.playbackRate.value=.95+(stepNo%4)*.035;
  src.connect(g);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(stereo,-1,1);g.connect(p);p.connect(master)}else g.connect(master);
  src.start();
 }
 function tick(state,camera,t,playing){
  if(!playing||!enabled||typeof document==='undefined'||document.hidden){silence();return}
  if(!ctx||!ready)return;
  if(owner!==state){owner=state;nextBrush=t+4;last=null;pace=0}
  const indoors=!!interiorLighting(camera.x,camera.z,state);
  let m=wildernessMix(state,camera,indoors);fade(master,.74);fade(gains.forest,m.forest);fade(gains.creek,m.creek);
  if(pan&&(pan.lastTarget===undefined||Math.abs(pan.lastTarget-m.pan)>.02)){pan.lastTarget=m.pan;pan.pan.cancelScheduledValues(ctx.currentTime);pan.pan.setTargetAtTime(m.pan,ctx.currentTime,.25);}
  if(last){
   let delta=dist(last,camera);if(delta<2.5)pace+=delta;else pace=0;
   const stride=state.snowshoesEquipped?.88:.73;
   if(pace>=stride&&(camera.jump||0)<.10){
    pace%=stride;stepNo++;
    let key=state.season===2||state.snowpack>1?'snow':Math.abs(camera.x-streamX(camera.z))<6.2?'gravel'+(stepNo%2+1):'ground'+(stepNo%2+1);
    play(key,indoors?.22:.48,stepNo%2?.11:-.11);
   }
  }
  last={x:camera.x,z:camera.z};
  // Distant brush sounds come only from actual moving large wildlife.
  if(!indoors&&t>=nextBrush){
   nextBrush=t+5+(Math.sin(t*.47)+1)*3;
   const a=world.wildlife.filter(a=>a.moving&&animalInfo(a).size[2]>1.2&&wildlifePresent(a,state)&&dist(camera,a)>4&&dist(camera,a)<26).sort((a,b)=>dist(camera,a)-dist(camera,b))[0];
   if(a){let dx=a.x-camera.x,dz=a.z-camera.z,d=Math.hypot(dx,dz),p=(dx*Math.cos(camera.yaw)+dz*Math.sin(camera.yaw))/d;play('brush',.36*(1-d/29),p*.88)}
  }
 }
 return {unlock,change,refresh,tick,silence,get enabled(){return enabled}};
})();
