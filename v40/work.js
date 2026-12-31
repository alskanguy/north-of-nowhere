/* Skippable first-person task vignettes. No real-world time or rewards are
   applied by the visuals: the original game action is committed exactly once. */
'use strict';
let workTask=null,workAudio=null;
const workProfiles={
 timber:{ms:5000,steps:['Positioning the axe','Chopping timber','Finishing the cut'],sound:'wood'},
 split:{ms:4000,steps:['Positioning the log','Splitting firewood','Stacking the pieces'],sound:'wood'},
 ice:{ms:5000,steps:['Positioning the chisel','Breaking through ice','Clearing the opening'],sound:'ice'},
 harvest:{ms:6900,steps:['Laying out the harvest','Separating the cuts','Wrapping the harvest'],sound:'cloth'},
 loading:{ms:2650,steps:['Gathering game bags','Balancing the load','Tightening the straps'],sound:'cloth'},
 can:{ms:5100,steps:['Heating the batch','Filling the jars','Sealing the lids'],sound:'metal'},
 preserve:{ms:4700,steps:['Preparing the rack','Hanging the strips','Finishing the batch'],sound:'fire'},
 trap:{ms:4500,steps:['Preparing the station','Positioning the trap','Checking the station'],sound:'metal'},
 trapcheck:{ms:3500,steps:['Inspecting the station','Checking the trap','Resetting the station'],sound:'metal'},
 trapretrieve:{ms:2600,steps:['Checking the station','Recovering the trap','Packing the trap'],sound:'metal'},
 craft:{ms:4000,steps:['Laying out materials','Working with hand tools','Checking the finished item'],sound:'metal'},
 fur:{ms:4500,steps:['Laying out materials','Preparing the hide or pelt','Finishing the preparation'],sound:'cloth'},
 cook:{ms:4000,steps:['Preparing the food','Cooking or preserving','Finishing the batch'],sound:'fire'},
 build:{ms:8500,steps:['Preparing the site','Assembling materials','Finishing construction'],sound:'wood'},
 garden:{ms:3800,steps:['Preparing the soil','Working the garden','Finishing the row'],sound:'earth'},
 water:{ms:2600,steps:['Preparing the container','Filling with water','Packing the container'],sound:'ice'},
 fire:{ms:2500,steps:['Preparing firewood','Tending the fire','Checking the heat'],sound:'fire'}
};
function workProfile(a,t){
 if(a.milling)return {kind:'saw',ms:4200,steps:['Positioning the log','Sawing through the grain','Stacking the lumber'],sound:'wood'};
 if(a.recipe)return wildDishSteps(a.recipe)||skilletArt.profile(a.recipe);
 if(a.trailLight)return {...workProfiles.fire,kind:'fire',steps:['Clearing a fire bed','Catching a spark','Feeding the flame']};
 if(a.name==='Cook one packed cut')return {...workProfiles.cook,kind:'cook',steps:['Opening one bag','Cooking a cut over the coals','Securing the load']};
 let name=a.name,kind=null,ms;
 if(t?.type==='carcass'){kind='harvest';ms=/grouse/i.test(name)?1300:/hare/i.test(name)?2000:/moose|bear/i.test(t.name)?8500:/caribou|deer/i.test(t.name)?6600:4500}
 else if(t?.type==='fieldLoad'&&s.fieldLoads[t.id]?.species)kind='loading';
 else if(name==='Set a trap')kind='trap';
 else if(name==='Check and reset trap')kind='trapcheck';
 else if(name==='Retrieve trap')kind='trapretrieve';
 else if(name==='Fell timber')kind='timber';
 else if(/^(Split |Gather deadwood)/.test(name))kind='split';
 else if(name==='Chop a water hole')kind='ice';
 else if(/^(Build |Establish |Repair and claim cabin|Improve the bed)/.test(name)){kind='build';ms=/cabin|workshop|greenhouse/i.test(name)?8900:5600}
 else if(/^(Make |Craft |Tie fishing|Repair |Sharpen|Service all)/.test(name))kind='craft';
 else if(/^Prepare a raw (hide|pelt)/.test(name))kind='fur';
 else if(/^Can a batch/.test(name))kind='can';
 else if(/^(Smoke fresh|Start drying|Preserve fresh)/.test(name))kind='preserve';
 else if(/^Cook and eat/.test(name))kind='cook';
 else if(/^(Prepare garden beds|Plant |Tend the garden|Water the garden|Water and tend|Harvest vegetables|Harvest protected|Clear harvested)/.test(name))kind='garden';
 else if(/^(Fill water bottles|Fill carried containers)/.test(name))kind='water';
 else if(/^(Stoke |Light or tend fire|Tend the campfire)/.test(name))kind='fire';
 if(!kind)return null;
 let profile={...workProfiles[kind],kind,ms:ms||workProfiles[kind].ms};
 if(kind==='garden'){
  if(/^Harvest/.test(name))profile.steps=['Checking the rows','Lifting vegetables','Gathering the crop'];
  else if(/^Water|^Tend/.test(name))profile.steps=['Checking the soil','Watering the rows','Checking the leaves'];
  else if(/^Plant/.test(name))profile.steps=['Opening the furrows','Sowing the rows','Covering the seeds'];
 }
 if(kind==='craft'&&/parka|boots|hat|trousers|mittens/.test(name))Object.assign(profile,{steps:['Laying out the fabric','Stitching the seam','Finishing the hem'],sound:'cloth'});
 if(name==='Build a wood-fired smoker')profile.steps=['Laying the stone firebox','Fitting the timber frame','Hanging the racks'];
 if(a.startsSmoker){profile.ms=2350;profile.steps=['Banking the coals','Hanging the strips','Setting the draft']}
 if(kind==='preserve'&&/dry/i.test(name))profile.steps=['Preparing the rack','Hanging the strips','Leaving the batch to dry'];
 if(kind==='timber')profile.steps=['Lining up the cut','Cutting the notch','Felling the spruce'];
 if(kind==='split')profile.steps=['Setting the round','Splitting the grain','Stacking firewood'];
 if(kind==='build'&&/sled|barrel|storage chest/.test(name))profile.ms=5200;
 return profile;
}
function startWork(a,t,onComplete){
 let profile=workProfile(a,t);if(!profile)return false;
 if(workTask)return true;
 let reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 workTask={...profile,start:performance.now(),a,target:t,complete:onComplete,lastHit:-1,reduced,phase:-1,base:{yaw:cam.yaw,pitch:cam.pitch}};
 if(profile.kind==='meal'&&typeof kitchenStation==='function'){
  let at=mealStation(cookbook?.origin==="trail");
  workTask.stove=at?.c?at.c.stage==='cabin':at?.id==='home'&&s.cabin;
 }
 mode='work';keys={};weaponRaised=false;
 releaseLook40();
 $('overlay').classList.remove('active');
 $('game').classList.add('working');
 $('workCanvas').getContext?.('2d')?.clearRect(0,0,$('workCanvas').width,$('workCanvas').height);
 $('workStage').dataset.phase='1';if($('workStep'))$('workStep').textContent='1 / 3';$('workStage').hidden=false;
 $('workName').textContent=a.name;
 $('workCost').textContent=a.startsSmoker?'Loading · free to leave once lit':a.cost;
 $('workPhase').textContent=profile.steps[0];
 $('workProgress').value=0;
 $('workSkip').focus();
 if(!reduced){try{let AC=window.AudioContext||window.webkitAudioContext;if(AC){workAudio??=new AC();if(workAudio.state==='suspended')workAudio.resume().catch(()=>{})}}catch{}}
 return true;
}
function finishWork(){
 let task=workTask;if(!task)return false;workTask=null;
 $('workStage').hidden=true;$('game').classList.remove('working');keys={};
 task.complete();return true;
}
function workCamera(c,t){
 if(!workTask)return c;
 let w=workTask,p=clamp((t-w.start)/500,0,1),ease=p*p*(3-2*p),aim=w.target;
 let focus=['harvest','loading','trap','trapcheck','trapretrieve','ice','water','garden','split'].includes(w.kind),yaw=c.yaw;
 if(aim&&Number.isFinite(aim.x)&&Number.isFinite(aim.z)&&Math.hypot(aim.x-c.x,aim.z-c.z)>.4){
  let dest=Math.atan2(aim.x-c.x,c.z-aim.z),delta=Math.atan2(Math.sin(dest-w.base.yaw),Math.cos(dest-w.base.yaw));yaw=w.base.yaw+delta*ease;
 }
 return {...c,yaw:w.reduced?c.yaw:yaw,pitch:w.reduced?c.pitch:mix(w.base.pitch,focus?-.48:w.kind==='timber'?-.13:-.2,ease),bob:0};
}
function playWorkHit(kind,impact){
 if(!workAudio||workAudio.state!=='running')return;
 try{
  let ac=workAudio,now=ac.currentTime,sec=kind==='fire'?.12:kind==='cloth'?.09:.11;
  let b=ac.createBuffer(1,Math.floor(ac.sampleRate*sec),ac.sampleRate),samples=b.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.pow(1-i/samples.length,2);
  let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
  src.buffer=b;filter.type=kind==='wood'||kind==='earth'?'lowpass':'bandpass';filter.frequency.value=({wood:360,ice:1900,metal:1450,cloth:630,fire:1000,earth:220})[kind]||900;filter.Q.value=kind==='metal'?2.1:.65;
  gain.gain.value=kind==='cloth'||kind==='fire'?.045:.095;src.connect(filter).connect(gain).connect(ac.destination);src.start(now);
 }catch{}
}
function workFrame(t){
 let w=workTask;if(!w)return;
 let elapsed=Math.max(0,t-w.start),p=clamp(elapsed/w.ms,0,1);
 if(p>=1){finishWork();return}
 let phase=Math.min(2,Math.floor(p*3));
 if(phase!==w.phase){
  w.phase=phase;$('workPhase').textContent=w.steps[phase];$('workStage').dataset.phase=String(phase+1);
  let counter=$('workStep');if(counter)counter.textContent=(phase+1)+' / 3';
 }
 $('workProgress').value=p*100;
 let swing=workSwing(w,p);
 let cue=swing.hit;
 if(w.kind==='harvest'||w.kind==='can'||w.kind==='fur'||w.kind==='preserve'){
  let [start,end,n,peak]=w.kind==='harvest'?[.065,.69,/grouse|hare/i.test(w.a.name)?2:5,.5]:w.kind==='can'?[.03,.63,3,.5]:w.kind==='fur'?[0,.95,5,.41]:[0,.83,5,.76];
  let u=clamp((p-start)/(end-start),0,1);
  cue=Math.floor(u*u*(3-2*u)*n+1-peak)+(w.kind==='can'&&p>.83?1:0);
 }
 if(!w.reduced&&cue>0&&cue!==w.lastHit){w.lastHit=cue;playWorkHit(w.sound,cue)}
 drawWork(w,p,elapsed);
}
// One timeline controls the wind-up, contact, follow-through and sound.
// The impact is at the tip of the tool, never the origin of the hand.
function workSwing(w,p){
 let count=({split:3,timber:5,ice:5,trap:3,trapcheck:3,trapretrieve:2,garden:4})[w.kind]||clamp(Math.round(w.ms/900),2,9);
 let t=(p-.048)*count/.77+.20,step=Math.floor(t),f=clamp(t-step,0,1),hit=clamp(step,0,count);
 return {count,hit,f,age:t-hit,lift:hit===count?clamp(f*2.5,0,1):f<.65?Math.sin(f/.65*1.57):1-Math.pow((f-.65)/.35,2.5)};
}
function drawWork(w,p,elapsed){
 let c=$('workCanvas'),W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
 let dpr=Math.min(window.devicePixelRatio||1,1.6);
 if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
 let g=c.getContext?.('2d');if(!g)return;
 let time=elapsed/1000;
 if(w.reduced){p=(w.phase+.5)/3;time=p*4}
 let k=Math.min(W/800,H/680);
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 g.save();
 try{
  let A=workArt(g),inOut=w.reduced?1:A.ease(0,.072,p)*(1-A.ease(.948,1,p));
  let shade=g.createRadialGradient(.5*W,.44*H,k*108,.5*W,.44*H,Math.max(W,H)*.72);
  shade.addColorStop(0,'#16221733');shade.addColorStop(.68,'#121e20a1');shade.addColorStop(1,'#0d1617dc');
  g.fillStyle=shade;g.globalAlpha=inOut;g.fillRect(0,0,W,H);
  let swing=workSwing(w,p),jolt=!w.reduced&&['timber','split','ice','build'].includes(w.kind)&&swing.hit?Math.sin(swing.age*22)*Math.exp(-12*swing.age)*6:0;
  g.translate(W*.5,H*.438+(1-inOut)*k*45+k*jolt);g.scale(k,k);
  g.lineJoin='round';g.lineCap='round';
  if(w.kind==='saw')drawSawWork(g,w,p,time,A);
  else if(w.kind==='meal')drawRecipeWork(g,w,p,time,A);
  else if(['harvest','loading','fur','cook','can','preserve'].includes(w.kind))drawMeatWork(g,w,p,time,A);
  else drawTrailWork(g,w,p,time,A,swing);
 }finally{g.restore()}
}
