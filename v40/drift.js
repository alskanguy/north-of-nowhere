/* Open-water fishing. The same fish actors are rendered, approached and hooked.
   Realtime fight state is temporary; catches, tackle and condition are saved. */
'use strict';
const tackleOptions=[
 {id:'drift',name:'Drift rig',key:'driftRigs',radius:1.1,guide:'Best for kings and reds. Let it drift naturally.',appeal:{'King salmon':1.3,'Red salmon':1.4,'Chum salmon':1.0,'Pink salmon':.85,'Silver salmon':.85}},
 {id:'spinner',name:'Spinner',key:'spinners',radius:1.45,guide:'Good for silvers, pinks and chum. Hold to retrieve slowly.',appeal:{'King salmon':.9,'Red salmon':.35,'Chum salmon':1.15,'Pink salmon':1.3,'Silver salmon':1.65}},
 {id:'fly',name:'Tied fly',key:'flies',radius:.95,guide:'Great for trout and Dolly Varden. Drift past holding fish.',appeal:{'King salmon':.48,'Red salmon':.9,'Chum salmon':.9,'Pink salmon':1.2,'Silver salmon':1.25,'Rainbow trout':1.8,'Dolly Varden':1.65}},
 {id:'spoon',name:'Casting spoon',key:'spoons',radius:1.35,guide:'Slow retrieve for kings and silvers; also good in lakes.',appeal:{'King salmon':1.28,'Red salmon':.32,'Chum salmon':.86,'Pink salmon':1.05,'Silver salmon':1.55,'Rainbow trout':1.3,'Dolly Varden':1.08}},
 {id:'jig',name:'Marabou jig',key:'jigs',radius:1.1,guide:'Short pulls, then pauses. Chum, silvers and Dolly Varden.',appeal:{'King salmon':.65,'Red salmon':.48,'Chum salmon':1.65,'Pink salmon':1.15,'Silver salmon':1.52,'Rainbow trout':1.05,'Dolly Varden':1.42}},
 {id:'snag',name:'Weighted snagging hook',key:'snagHooks',radius:1.7,guide:'Fictional designated salmon stations only (homestead or South River). Retrieve when a school passes.',appeal:{}}
];
let rodSession=null,rodRetrieve=false,rodTackle=0,rodTipAt=0,rodMessage='',rodSpooked=new Map(),rodTime=0;
const personalTackleMass={driftRigs:2,spinners:4,spoons:5,jigs:3,snagHooks:9};
function rodDefaults(){return {driftRigs:5,spinners:3,spoons:0,jigs:0,snagHooks:0,sightCaughtDay:-1,sightCaught:[]}}
function tackleUnitMass(k){return personalTackleMass[k]??packUnits[k]??0}
function tackleMass(items){return Object.entries(items).reduce((w,[k,n])=>w+tackleUnitMass(k)*stockCount(n),0)}
function permanentTackleMass(){return tackleMass(Object.fromEntries(Object.keys(personalTackleMass).map(k=>[k,s[k]])))}
function tackleCounts(){return {driftRigs:s.driftRigs,spinners:s.spinners,flies:s.flies,spoons:s.spoons,jigs:s.jigs,snagHooks:s.snagHooks}}
function movingLure(t){return t.id==='spinner'||t.id==='spoon'}
function repairRodStock(state){
 for(let k of Object.keys(personalTackleMass))state[k]=stockCount(state[k],rodDefaults()[k]);
 if(!Array.isArray(state.sightCaught))state.sightCaught=[];
 if(state.sightCaughtDay!==state.day)state.sightCaught=[];
}
function tackle(){return tackleOptions[rodTackle]}
function rodReady(){
 if(s.season===2)return 'Water frozen · use an ice-fishing hole.';
 if(interiorLighting(cam.x,cam.z,s))return 'Step outside to fish.';
 if(s.weather==='Winter storm')return 'Too stormy to fish.';
 if(condition('rod')<=0)return 'Rod damaged · repair at a workbench.';
 if(!s[tackle().key])return 'No '+tackle().name.toLowerCase()+' left · T to change tackle.';
 if(tackle().id==='snag'&&!snagZone41())return 'Snag hook: designated homestead or South River salmon station only.';
 if(s.stamina<5)return 'Rest before fishing.';
 return '';
}
function cycleTackle(){
 if(rodSession)return;
 for(let n=1;n<=tackleOptions.length;n++){let i=(rodTackle+n)%tackleOptions.length;if(s[tackleOptions[i].key]>0){rodTackle=i;break}}
 rodMessage=tackle().guide;updateRodHUD();
}
function rodCraftAction(){
 return action('Make fishing tackle','Replace lost hooks, leaders and spinners. Personal tackle stays in your pack.','1 supply · 20 min',()=>s.sup>=1,()=>{
  s.sup--;s.driftRigs+=4;s.spinners+=2;advance(1/3,.7);return 'Made four drift rigs and two spinners.';
 },'🎣');
}
function rodSurface(){return -.26+(s.creekRise||0)}
function castAim(view=cam,state=s){
 const y=eyeGround(view.x,view.z,state)+1.7+(view.bob||0)+(view.jump||0),sy=Math.sin(view.yaw),cy=Math.cos(view.yaw),p=view.pitch;
 if(p>=-.055)return null;
 let d=(y-(-.26+(state.creekRise||0)))/-Math.tan(p),max=state.rod?28:21;
 if(d<1.0||d>max)return null;
 let x=view.x+d*sy,z=view.z-d*cy;
 if(!waterHere(x,z)||bridgeHere(x,z))return null;
 for(let n=1;n<12;n++){
  let u=n/12,xx=mix(view.x,x,u),zz=mix(view.z,z,u),yy=mix(y,rodSurface(),u)+Math.sin(Math.PI*u)*.65;
  if(height(xx,zz)>yy+.04||bridgeHere(xx,zz)&&yy<.45)return null;
 }
 return {x,z,still:lakeDistance(x,z)<1,d};
}
function shapeFishingActor(actor,t){
 let f=rodSession;
 if(f?.fish?.id===actor.id&&['bite','fight'].includes(f.stage)){
  return {...actor,x:f.x,z:f.z,hooked:f.stage==='fight'};
 }
 // The fish itself moves away if the player wades into its holding water.
 let old=rodSpooked.get(actor.id);
 if(waterHere(cam.x,cam.z)&&(!s.canoe.aboard||s.canoe.paddling)&&dist(cam,actor)<(s.canoe.aboard?1.4:3.0)&&(!old||old.until<t)){
  old={at:t,until:t+11,direction:cam.x>actor.x?-1:1};rodSpooked.set(actor.id,old)
 }
 if(old&&old.until>t){
  let d=Math.min(4.5,(t-old.at)*1.8);
  let x=actor.x+old.direction*d*.35,z=actor.z+d;
  if(!actor.still)x=streamX(z)+clamp(x-streamX(actor.z),-1.85,1.85);
  if(waterHere(x,z))return {...actor,x,z,spooked:true};
  return {...actor,spooked:true};
 }
 return actor;
}
function rodCancel(note='',lost=false){
 const f=rodSession;rodSession=null;rodRetrieve=false;
 if(f&&lost){s[f.tackle.key]=Math.max(0,s[f.tackle.key]-1);wear('rod',s.rod?2:4)}
 if(note){rodMessage=note+(lost?' · tackle lost.':'');toast(rodMessage)}
 if(f)save();
}
function startRodCast(now=performance.now()){
 if(mode!=='play'||heldWeapon!=='rod'||!weaponRaised||rodSession)return false;
 let problem=rodReady(),aim=castAim();
 if(problem||!aim){rodMessage=problem||'Aim down at open water within casting range.';toast(rodMessage);return false}
 let origin={x:cam.x,z:cam.z},day=s.day;
 wear('rod',s.rod?.6:1.1);advance(.15,.7);
 if(dist(cam,origin)>2||s.day!==day&&s.season===2)return false;
 rodSession={stage:'cast',elapsed:0,total:0,x:origin.x,z:origin.z,from:origin,to:aim,still:aim.still,tackle:tackle(),tension:.45,progress:0,slack:0,danger:0,fish:null,day:s.day,encounters:new Map(),natural:0,presentation:1,jigSwitches:0,lastRetrieve:false};
 rodMessage='Casting…';rodTipAt=now;rodRetrieve=false;save();return true;
}
function rodPress(now=performance.now()){
 if(mode!=='play'||heldWeapon!=='rod'||!weaponRaised)return false;
 if(!rodSession)return startRodCast(now);
 if(rodSession.stage==='bite'){
  rodSession.stage='fight';rodSession.elapsed=0;rodSession.progress=0;rodSession.tension=.49;rodSession.danger=rodSession.slack=0;
  rodMessage='Fish on! Reel when tension is low. Release when it climbs.';
 }
 rodRetrieve=true;return true;
}
function rodRelease(){rodRetrieve=false}
function fishAppeal(t,fish){return t.appeal[fish.name]??(t.id==='fly'?1.25:t.id==='spinner'?1.0:.94)}
function driftVelocity(x,z,still){
 // The river courses south. Lakes have light wind drift only.
 if(still)return {x:.04,z:.035};
 let v=.38+(1-holdingWater(z))*.35+clamp(s.creekRise||0,0,.27)*1.5;
 return {z:v,x:(streamX(z+.2)-streamX(z-.2))/.4*v};
}
// A presentation is judged once per fish per pass, not once per frame.
 // Drift rigs and flies need a settled, drag-free presentation; a spinner
 // needs movement. Fish have stable individual willingness, plus daily activity.
function presentationQuality(f,a, retrieving=rodRetrieve){
 let natural=clamp(f.natural/Math.max(.01,f.elapsed),0,1);
 let lead=f.still?1:clamp((a.z-f.to.z+.35)/2.1,0,1);
 let settled=clamp((f.elapsed-1.1)/2.0,0,1);
 let action=movingLure(f.tackle)?(retrieving?1:.27):f.tackle.id==='jig'?
  (.26+.74*clamp((f.jigSwitches||0)/3,0,1))*(.35+.65*(1-Math.abs(natural-.57)/.57)):
  f.still?(retrieving?.95:.60):((retrieving?.27:1)*(.35+.65*natural));
 return clamp((.21+.79*settled)*(.38+.62*lead)*action,0,1);
}
function strikeProbability(f,a,retrieving=rodRetrieve){
 // Most migrating salmon aren't actively feeding. Aggressive silvers/pinks
 // respond more often than reds, even when a large school is visible.
 if(f.tackle.id==='snag')return !a.still&&a.name.includes('salmon')&&snagZone41(a)&&retrieving?clamp(.38+.018*level('Fishing'),0,.72):0;
 let base={'King salmon':.36,'Red salmon':.225,'Pink salmon':.43,'Chum salmon':.42,'Silver salmon':.49,'Rainbow trout':.48,'Dolly Varden':.47}[a.name]??.35;
 let individual=.23+.77*a.seed;
 let hour=s.hour,light=(hour>=5&&hour<=10||hour>=17&&hour<=22)?1.12:.91;
 let current=clamp(1-Math.max(0,(s.creekRise||0)-.05)*1.4,.65,1);
 let day=clamp(runPulse(s.day),.55,1.35);
 let skill=1+Math.min(1.05,(level('Fishing')-1)*.075)+(s.rod?.18:0);
 return clamp(base*fishAppeal(f.tackle,a)*individual*light*current*day*skill*fishTemp41()*presentationQuality(f,a,retrieving),0,.88);
}
function rodLand(f){
 let before=carrySnapshot(),c=f.catch;
 if(s.canoe.aboard&&!s.homeAccess&&catchRoom41(c)<c.n){rodCancel('Canoe and pack are full; released the fish.');return;}
 if(s.sightCaughtDay!==s.day){s.sightCaughtDay=s.day;s.sightCaught=[]}
 if(!s.sightCaught.includes(f.fish.id))s.sightCaught.push(f.fish.id);
 receiveCatch41(c);s.fishRecord[f.fish.name]=(s.fishRecord[f.fish.name]||0)+1;
 wear('rod',s.rod?1:2);rodSession=null;rodRetrieve=false;xp('Fishing',22);
 advance(.22+.008*c.weight,.75);
 let message='Landed '+f.fish.name+' · '+c.weight+' lb · '+c.n+(s.keepWhole41?' whole-fish yield portions.':' dressed portions.')+storeOverflow(before);
 rodMessage=message;journal(message);toast(message);save();
}
function rodStep(dt,t){
 rodTime=t;if(rodSpooked.size>240)for(let [id,a] of rodSpooked)if(a.until<t)rodSpooked.delete(id);
 if(mode!=='play'||heldWeapon!=='rod'||!weaponRaised){if(rodSession)rodCancel();return}
 // Avoid advancing a paused fight if animation frames were throttled.
 if(!rodSession)return;
 let f=rodSession;dt=clamp(dt,0,.18);
 if(s.day!==f.day||s.season===2||!f.trolling&&dist(cam,f.from)>13){rodCancel('Line brought in.');return}
 f.elapsed+=dt;f.total+=dt;
 if(f.stage==='cast'){
  let u=clamp(f.elapsed/.65,0,1);f.x=mix(f.from.x,f.to.x,u);f.z=mix(f.from.z,f.to.z,u);
  if(u>=1){f.stage='drift';f.elapsed=0;rodMessage=f.still?'A slow retrieve works well in the lake.':'Cast ahead of fish and let the rig settle.'}
  return
 }
 if(f.stage==='drift'){
  let vel=driftVelocity(f.x,f.z,f.still),dx=cam.x-f.x,dz=cam.z-f.z,d=Math.hypot(dx,dz)||.01;
  let trolling=f.trolling&&s.canoe.aboard,working=trolling&&s.canoe.paddling;
  if(trolling){f.from={x:cam.x,z:cam.z};f.to={x:cam.x,z:cam.z-2};}
  let pull=rodRetrieve?.95:working?.8:0;
  let x=f.x+(vel.x+dx/d*pull)*dt,z=f.z+(vel.z+dz/d*pull)*dt;
  if(!trolling&&d<1.7&&rodRetrieve){rodCancel('Retrieved line. Cast again.');return}
  if(d>35||f.elapsed>(trolling?90:44)){rodCancel('End of drift. Cast again.');return}
  if(trolling&&working){let a={x:cam.x-Math.sin(cam.yaw)*2.4,z:cam.z+Math.cos(cam.yaw)*2.4};if(waterHere(a.x,a.z)&&!bridgeHere(a.x,a.z)){x=a.x;z=a.z;}}
  if(trolling&&(!waterHere(x,z)||bridgeHere(x,z))){x=cam.x;z=cam.z;}
  if(!waterHere(x,z)||bridgeHere(x,z)){if(rodRetrieve&&d<6&&!bridgeHere(x,z))rodCancel('Retrieved line. Cast again.');else rodCancel('Tackle snagged on the bank.',Math.random()<.58);return}

  f.x=x;f.z=z;
  f.natural=(f.natural||0)+(rodRetrieve?0:dt);
  if(f.lastRetrieve!==rodRetrieve){
   // Alternate short pulls and pauses to work a jig, rather than holding it taut.
   if(f.elapsed-(f.lastJigSwitch||0)>.35){f.jigSwitches=(f.jigSwitches||0)+1;f.lastJigSwitch=f.elapsed;}
   f.lastRetrieve=rodRetrieve;
  }
  f.encounters??=new Map();
  if(f.elapsed<1.5)return;
  // Do not repeatedly roll on every animation frame as the same fish passes.
  // Give a fish one opportunity per cast after it has seen the presentation.
  const nearby=fishActors(s,cam,t).filter(a=>!a.spooked&&a.still===f.still&&dist(f,a)<f.tackle.radius*(1+Math.min(.26,(level('Fishing')-1)*.018))).sort((a,b)=>dist(f,a)-dist(f,b));
  for(let a of nearby){
   let e=f.encounters.get(a.id)||{time:0,done:false};
   if(e.done)continue;
   e.time+=dt;f.encounters.set(a.id,e);
   if(e.time<.45)continue;
   e.done=true;
   if(Math.random()<strikeProbability(f,a,rodRetrieve||working)){
    f.fish=a;f.catch=fishCatch(a.name,clamp(a.seed*.7+Math.random()*.3,0,1));f.stage='bite';f.elapsed=0;
    f.x=a.x;f.z=a.z;rodMessage='FISH ON · click / F now to set the hook!';rodRetrieve=false;break;
   }
   if(f.elapsed>3&&dist(cam,a)<15)rodMessage='Fish passed the tackle. Keep drifting or try a different presentation.';
  }
 }else if(f.stage==='bite'){
  if(f.elapsed>5.6+Math.min(3,(level('Fishing')-1)*.22)+(s.rod?.6:0)){xp('Fishing',3);rodCancel('Missed the bite.');return}
 }else if(f.stage==='fight'){
  let size=f.catch.weight,skill=level('Fishing'),surge=.5+.5*Math.sin(f.elapsed*(size>15?2.4:3.8)+f.fish.phase),resistance=(.75+Math.min(1.55,size/19))/(1+Math.min(.35,(skill-1)*.025));
  // Release line during surges. Reeling near the middle of the meter gains ground.
  let delta=(rodRetrieve?(.31+.22*surge)*resistance:-(.28+.06*(s.rod?1:0))+.17*surge*resistance);
  f.tension=clamp(f.tension+delta*dt,0,1.18);
  if(f.tension>.9)f.danger+=dt;else f.danger=Math.max(0,f.danger-dt*1.7);
  if(f.tension<.075)f.slack+=dt;else f.slack=Math.max(0,f.slack-dt*1.4);
  if(f.danger>1.1+Math.min(.7,(skill-1)*.06)){rodCancel('Line broke under tension.',true);return}
  if(f.slack>2.7+Math.min(1.1,(skill-1)*.09)){rodCancel('Fish shook the hook on slack line.');return}
  if(f.elapsed>105){rodCancel('The fish escaped after a long fight.');return}
  let speed=rodRetrieve&&f.tension>.12&&f.tension<.88?(.24+Math.min(.19,skill*.015)+(s.rod?.055:0))/resistance:-.018*surge;
  f.progress=clamp(f.progress+speed*dt,0,1);
  let dx=cam.x-f.x,dz=cam.z-f.z,d=Math.hypot(dx,dz)||1,step=rodRetrieve&&f.tension<.9?.5:-.18*surge;
  let x=f.x+(dx/d*step+.13*Math.sin(t*3))*dt,z=f.z+(dz/d*step+.24*Math.cos(t*2))*dt;
  if(waterHere(x,z)){f.x=x;f.z=z}
  if(f.progress>=1){rodLand(f);return}
 }
}
function rodStatus(){
 let f=rodSession;
 if(f?.stage==='fight')return f.fish.name+' · '+f.catch.weight+' lb · '+Math.round(f.progress*100)+'% landed';
 if(f?.stage==='bite')return 'FISH ON! Set the hook.';
 if(f?.stage==='drift'){
  if(f.trolling)return 'Trolling · paddle slowly or stop to fight';
  if(f.elapsed<1.5)return 'Rig settling…';
  if(movingLure(f.tackle))return rodRetrieve?f.tackle.name+' working · slow retrieve':f.tackle.name+' paused · hold to retrieve';
  if(f.tackle.id==='snag')return rodRetrieve?'Working snagging hook · salmon only':'Snagging hook paused · retrieve';
  if(f.tackle.id==='jig')return rodRetrieve?'Jig rising · release to pause':'Jig sinking · short pull to lift';
  if(f.still)return 'Lake presentation · slow retrieve';
  return rodRetrieve?'Retrieving · rig dragging':'Natural downstream drift';
 }
 if(f?.stage==='cast')return 'Casting…';
 return rodReady()|| (weaponRaised?(castAim()?'Water in range':'Aim at open water'):'Right-click / Q to raise rod');
}
function updateRodHUD(){
 let f=rodSession,h=$('rodStatus');if(!h)return;
 let on=mode==='play'&&heldWeapon==='rod';h.hidden=!on;
 if(!on)return;
 $('rodTackle').textContent=tackle().name+' · '+s[tackle().key]+' · T';
 $('weaponReadout').textContent=(s.rod?'Improved fishing rod':'Starter fishing rod')+' · '+Math.round(condition('rod'))+'% · '+rodStatus();
 $('weaponHint').textContent=f?.stage==='fight'?'Hold LMB / F to reel · release before red tension':f?.stage==='bite'?'Click or press F now':f?(f.tackle.id==='jig'?'Short holds of LMB / F · release between pulls':'Hold LMB / F to retrieve · Q to bring line in'):'Aim at creek or lake · LMB / F cast · T tackle';
 $('rodNote').textContent=rodMessage||tackle().guide;
 let meters=$('rodMeters');meters.hidden=f?.stage!=='fight';
 if(f?.stage==='fight'){
  $('lineTension').style.width=Math.min(100,f.tension*100)+'%';
  $('lineTension').className=f.tension>.85?'danger':f.tension<.12?'slack':'safe';
  $('landProgress').style.width=f.progress*100+'%';
  $('tensionLabel').textContent=f.tension>.85?'High tension · release':f.tension<.12?'Slack · reel':'Line tension';
 }
}
function drawRod(g,w,h,t){
 t/=1000; // animation clock is passed in milliseconds
 let f=rodSession,k=Math.min(w/1000,h/740),lift=weaponLift;
 let bx=mix(w*.84,w*.69,lift),by=h*.99,tipX=mix(w*.93,w*.54,lift),tipY=mix(h*.37,h*.15,lift);
 let force=f?.stage==='fight'?f.tension:0,arc=force*145*k;
 if(f?.stage==='cast'){let swing=Math.sin(Math.PI*clamp(f.elapsed/.65,0,1));tipX+=swing*115*k;tipY+=swing*40*k;}
 tipX-=arc*.39;tipY+=arc;
 // Shaded tapered rod blank, grip, reel, guides and curved fishing line.
 let midX=mix(bx,tipX,.55)+arc*.22,midY=mix(by,tipY,.55)-arc*.30;
 function curve(stroke,width){g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(midX,midY,tipX,tipY);g.strokeStyle=stroke;g.lineWidth=width;g.lineCap='round';g.stroke()}
 curve('#10201e',7*k);curve(s.rod?'#789e96':'#637c6a',3.3*k);
 curve('rgba(184,211,198,.46)',.85*k);
 let gripX=mix(bx,midX,.29),gripY=mix(by,midY,.29);
 let cork=g.createLinearGradient(bx-9*k,by,bx+8*k,by);cork.addColorStop(0,'#5c5039');cork.addColorStop(.40,'#b7a17c');cork.addColorStop(.75,'#d0b88a');cork.addColorStop(1,'#7c694b');
 g.strokeStyle=cork;g.lineWidth=19*k;g.beginPath();g.moveTo(bx,by);g.lineTo(gripX,gripY);g.stroke();
 let ux=(gripX-bx),uy=(gripY-by),len=Math.hypot(ux,uy)||1;
 for(let i=1;i<12;i++){let u=i/12,x=mix(bx,gripX,u),y=mix(by,gripY,u);g.strokeStyle='rgba(69,52,32,.26)';g.lineWidth=.8*k;g.beginPath();g.moveTo(x-uy/len*8*k,y+ux/len*8*k);g.lineTo(x+uy/len*8*k,y-ux/len*8*k);g.stroke();}
 for(let i=1;i<7;i++){let u=i/7,x=(1-u)**2*bx+2*(1-u)*u*midX+u*u*tipX,y=(1-u)**2*by+2*(1-u)*u*midY+u*u*tipY;g.beginPath();g.ellipse(x+4*k,y,5*k,2.4*k,-.55,0,TAU);g.strokeStyle='#b5c6bc';g.lineWidth=1.4*k;g.stroke()}
 let rx=mix(bx,midX,.25)+23*k,ry=mix(by,midY,.25);
 let metal=g.createRadialGradient(rx-7*k,ry-9*k,1,rx,ry,28*k);metal.addColorStop(0,'#d1d5c6');metal.addColorStop(.42,'#8b9e99');metal.addColorStop(1,'#263a38');g.fillStyle=metal;g.beginPath();g.ellipse(rx,ry,23*k,25*k,-.45,0,TAU);g.fill();
 g.strokeStyle='#283b38';g.lineWidth=3.5*k;g.beginPath();g.ellipse(rx,ry,20*k,22*k,-.45,0,TAU);g.stroke();
 g.strokeStyle='#c3d0c1';g.lineWidth=1.1*k;g.beginPath();g.ellipse(rx,ry,17.5*k,19*k,-.45,0,TAU);g.stroke();
 const crank=rodRetrieve?t*7:1.1;
 for(let i=0;i<6;i++){let a=i*TAU/6+crank;g.beginPath();g.ellipse(rx+Math.cos(a)*12*k,ry+Math.sin(a)*13*k,3.1*k,4.2*k,a,0,TAU);g.fillStyle='#344642';g.fill();}
 g.beginPath();g.ellipse(rx,ry,8*k,8.5*k,-.45,0,TAU);g.fillStyle='#b0bcae';g.fill();
 g.strokeStyle='#adbbb3';g.lineWidth=3.5*k;g.beginPath();g.ellipse(rx+3*k,ry-6*k,25*k,32*k,-.45,3.7,6.35);g.stroke();
 let hx=rx+Math.cos(crank)*31*k,hy=ry+Math.sin(crank)*29*k;
 g.beginPath();g.moveTo(rx,ry);g.lineTo(hx,hy);g.lineWidth=4*k;g.stroke();g.beginPath();g.ellipse(hx,hy,7*k,4.5*k,crank,0,TAU);g.fillStyle='#1e302d';g.fill();
 let hand=g.createLinearGradient(bx-23*k,by-70*k,bx+22*k,by-38*k);hand.addColorStop(0,hasGear('mittens')?'#3f3b31':'#76533d');hand.addColorStop(.6,hasGear('mittens')?'#8a7963':'#c4a083');hand.addColorStop(1,hasGear('mittens')?'#4d473c':'#98725a');g.fillStyle=hand;g.beginPath();g.ellipse(bx-2*k,by-56*k,20*k,33*k,-.4,0,TAU);g.fill();
 if(!hasGear('mittens'))for(let n=0;n<3;n++){g.beginPath();g.ellipse(bx-8*k+n*6*k,by-73*k+n*5*k,6*k,14*k,-.67,0,TAU);g.fill();}
 let sleeve=g.createLinearGradient(bx-22*k,by,bx+22*k,by);sleeve.addColorStop(0,'#24372f');sleeve.addColorStop(.5,hasGear('parka')?'#897752':'#4a6757');sleeve.addColorStop(1,'#293f35');g.fillStyle=sleeve;g.beginPath();g.moveTo(bx-23*k,by-30*k);g.lineTo(bx+18*k,by-41*k);g.lineTo(bx+30*k,by+15*k);g.lineTo(bx-26*k,by+15*k);g.closePath();g.fill();
 if(f){
  let y=rodSurface()+.045+(f.stage==='bite'?.02*Math.sin(t*22):0)+(f.stage==='cast'?Math.sin(Math.PI*clamp(f.elapsed/.65,0,1))*1.9:0);
  let p=gameProjection(f.x,y,f.z);
  if(p){let x=w/2+p.x*h,py=h/2+p.y*h;g.strokeStyle='rgba(220,235,221,.87)';g.lineWidth=1.25;g.beginPath();g.moveTo(tipX,tipY);g.quadraticCurveTo((tipX+x)/2,(tipY+py)/2+(1-force)*27*k,x,py);g.stroke();
   if(f.stage==='bite'||f.stage==='fight'||f.stage==='drift'){
    let r=clamp(10/p.depth,2,6);
    for(let j=0;j<2;j++){let u=(t*.8+j*.5)%1,rad=r*(1.15+u*1.7);g.beginPath();g.ellipse(x,py,rad,rad*.32,0,0,TAU);g.strokeStyle='rgba(196,220,212,'+((1-u)*.58)+')';g.stroke();}
    drawLure(g,x,py,r,f,t);
   }
  }
 }else if(weaponRaised){
  const aim=castAim();g.strokeStyle=aim?'#c2e6a4':'#eadac3';g.lineWidth=1.2;g.beginPath();g.arc(w/2,h/2,6,0,TAU);g.stroke();g.beginPath();g.moveTo(w/2-9,h/2);g.lineTo(w/2-3,h/2);g.moveTo(w/2+3,h/2);g.lineTo(w/2+9,h/2);g.stroke();
 }
}
// Each rig has its own little animated indicator in the first-person view.
function drawLure(g,x,y,r,f,t){
 g.save();g.translate(x,y);let flash=.5+.5*Math.sin(t*16),kind=f.tackle.id;
 if(f.stage==='bite'){g.strokeStyle='#f9e48f';g.lineWidth=1.4;g.beginPath();g.arc(0,0,r*1.65,0,TAU);g.stroke()}
 if(kind==='drift'){
  let shine=g.createLinearGradient(-r,0,r,0);shine.addColorStop(0,'#b7522a');shine.addColorStop(.47,'#f7ad65');shine.addColorStop(1,'#bd5934');
  g.fillStyle=shine;g.beginPath();g.ellipse(0,0,r*.57,r,0,0,TAU);g.fill();g.fillStyle='#f3e4c8';g.beginPath();g.ellipse(0,-r*.45,r*.43,r*.35,0,0,TAU);g.fill();
 }else if(kind==='snag'){
  g.strokeStyle='#c8d0c9';g.lineWidth=1.8;for(let j=-1;j<=1;j++){g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(j*r*1.6,r*1.9,j*r*.9,r*.35);g.stroke();}g.fillStyle='#acb4b2';g.beginPath();g.ellipse(0,-r*.4,r*.45,r*.75,0,0,TAU);g.fill();
 }else if(kind==='spinner'||kind==='spoon'){
  g.rotate(kind==='spinner'?t*8:.45*Math.sin(t*9));let a=kind==='spinner'?.45+.25*flash:.63;
  let m=g.createLinearGradient(-r,0,r,0);m.addColorStop(0,'#6d8490');m.addColorStop(.35,'#f1ecc7');m.addColorStop(.63,kind==='spoon'?'#e6a45d':'#f7faf1');m.addColorStop(1,'#8c7753');
  g.fillStyle=m;g.beginPath();g.ellipse(0,0,Math.max(1,r*a),r*1.1,0,0,TAU);g.fill();g.strokeStyle='#d7dfd7';g.beginPath();g.moveTo(0,r);g.lineTo(r*.35,r*1.42);g.stroke();
 }else{
  g.fillStyle=kind==='jig'?'#e68098':'#b6894b';g.beginPath();g.arc(0,-r*.25,r*.43,0,TAU);g.fill();
  g.strokeStyle=kind==='jig'?'#f4a1a2':'#cbb48b';g.lineWidth=1.5;for(let n=-2;n<=2;n++){g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(n*r*.22,r*.7,n*r*.36+Math.sin(t*7+n)*r*.1,r*1.3);g.stroke();}
 }
 g.restore();
}
// Weekly stock is tracked per product just like ammunition. Recheck at
// purchase time so a stale shop menu can neither overspend nor exceed capacity.
const tackleGoods=[
 {id:'rodKit',name:'mixed tackle kit',items:{driftRigs:6,spinners:2},price:3,max:3,desc:'Six drift rigs and two spinners.'},
 {id:'rodRigs',name:'six drift rigs',items:{driftRigs:6},price:3,max:5,desc:'Hooks, leaders and weights for kings and reds.'},
 {id:'rodSpinners',name:'four spinners',items:{spinners:4},price:4,max:5,desc:'Reusable in-line blades for silvers, pinks and chum.'},
 {id:'rodFlies',name:'six tied flies',items:{flies:6},price:3,max:4,desc:'For trout, Dolly Varden and salmon. Flies follow your pack loadout.'},
 {id:'rodSpoons',name:'three casting spoons',items:{spoons:3},price:5,max:4,desc:'Metal wobbling lures for kings, silvers and lake residents.'},
 {id:'rodJigs',name:'four marabou jigs',items:{jigs:4},price:4,max:4,desc:'Work in short pulls and pauses for chum and silvers.'},
 {id:'snagHooks',name:'three weighted snagging hooks',items:{snagHooks:3},price:5,max:3,desc:'Specialized fictional salmon-station tackle.'},
 {id:'gillNet',name:'gill net',items:{gillNets:1},price:18,max:2,desc:'Reusable net for marked fishing stations.'},
 {id:'fishSalt',name:'salt (six portions)',items:{salt:6},price:4,max:4,desc:'For preserving dressed fish.'},
 {id:'rodUpgrade',name:'improved fishing rod',items:{},price:22,max:1,desc:'Longer casts and better durability. Replaces your starter rod.',upgrade:true}
];
function tackleShopAction(g){
 const weight=tackleMass(g.items),cost=Math.max(1,Math.round(g.price*priceFactor()));
 const left=()=>Math.max(0,g.max-(marketStock()[g.id]||0));
 const reason=()=>!s.met?'Meet Eli first.':g.upgrade&&s.rod?'Already owned.':!left()?'Sold out until next week.':!tradeAvailable()?'Trade again tomorrow.':s.coin<cost?'Need $'+marketDollars(cost-s.coin)+' more.':freeMass()<weight?'Free '+lb(weight-freeMass())+' in your pack.':'';
 const ready=()=>!reason();
 let count=Object.keys(g.items).map(k=>s[k]+' '+({driftRigs:'rigs',spinners:'spinners',flies:'flies',spoons:'spoons',jigs:'jigs',snagHooks:'snag hooks',gillNets:'nets',salt:'salt portions'}[k])).join(', ');
 let a=action('Buy '+g.name,g.desc+' '+left()+(g.upgrade?' in stock.':' packs in stock.')+(count?' Carrying '+count+'.':'')+(reason()?' '+reason():''),'$'+cost+(weight?' · '+lb(weight):'')+' · 30 min',ready,()=>{
  if(!ready())return 'Purchase unavailable: '+reason();
  let stock=marketStock();stock[g.id]=(stock[g.id]||0)+1;s.coin-=cost;
  for(let [k,n] of Object.entries(g.items))s[k]=stockCount(s[k])+n;
  if(g.upgrade){s.rod=true;s.wear.rod=100}
  useTrade();return 'Bought '+g.name+' for $'+cost+'.';
 },'🎣');
 a.fishingGear=true;return a;
}
function buyRodTackle(){return tackleShopAction(tackleGoods[0])}
function tackleMarketActions(){return tackleGoods.map(tackleShopAction)}
function tackleInventory(){
 let cards=tackleOptions.map(t=>'<div class="tackle-card"><span class="tackle-swatch '+t.id+'" aria-hidden="true"><i></i></span><div><strong>'+t.name+' · '+s[t.key]+'</strong><small>'+t.guide+'</small></div><span class="tackle-weight">'+lb(tackleUnitMass(t.key)*s[t.key])+'</span></div>').join('');
 return '<div class="gear-summary"><strong>Tackle carried: '+lb(tackleMass(tackleCounts()))+'</strong><button data-equip="rod">Equip rod (4)</button></div><div class="tackle-list">'+cards+'</div><p class="gear-note">Press T while holding your rod to cycle available tackle. Buy replacements from Eli, make basic tackle or tie flies at the workbench. Flies follow your pack loadout; the other tackle stays with your personal kit.</p>';
}
