/* A fictional Southcentral drainage. Day zero is the June solstice;
   dates are compressed to 120 days/year. Overlapping runs use smooth curves. */
'use strict';
const salmonRuns=[
 {name:'King salmon',window:'May–July',start:105,peak:119,end:134,strength:.55,lb:[14,38],size:1.02,body:'673c39',head:'4b4938',spots:true},
 {name:'Red salmon',window:'June–August',start:113,peak:128,end:143,strength:1.1,lb:[5,10],size:.69,body:'b93c39',head:'52613a'},
 {name:'Pink salmon',window:'July–August',start:5,peak:17,end:24,strength:1.1,lb:[3,6],size:.52,body:'9c9c92',head:'727d77',spots:true,hump:true},
 {name:'Chum salmon',window:'June–September',start:117,peak:134,end:150,strength:.65,lb:[7,15],size:.78,body:'748059',head:'586b50',bars:true},
 {name:'Silver salmon',window:'July–November',start:10,peak:22,end:53,strength:1.0,lb:[7,15],size:.78,body:'843e48',head:'40564e',spots:true}
];
function salmonStrength(run,day=s.day){
 let d=((day%120)+120)%120;if(run.end>120&&d<run.start)d+=120;
 if(d<run.start||d>run.end)return 0;
 let u=d<=run.peak?(d-run.start)/(run.peak-run.start):(run.end-d)/(run.end-run.peak);
 let year=Math.floor(day/120)+1;
 return Math.sin(Math.PI/2*clamp(u,0,1))**1.3*run.strength*(run.name==='Pink salmon'&&year%2?.28:1);
}
// Runs have pulses: a good seasonal window is not a guarantee of a good day.
function runPulse(day){
 let a=rng(30877+Math.floor(day/3)*781)(),b=rng(30877+(Math.floor(day/3)+1)*781)();
 let q=mix(a,b,((day%3)+3)%3/3);
 return .42+q*1.13;
}
function dailySalmonStrength(run,day){return salmonStrength(run,day)*runPulse(day)}
// Alternating holding water and quicker riffles. Stable across visits and saves.
function holdingWater(z){return .5+.5*Math.cos(z*.112+Math.sin(z*.046)*1.8)}
function runAt(t,day=s.day){
 if(t?.id==='lakefish'||Math.floor(day/30)%4===2)return [];
 let site=t?.id==='fish-north'?.65:t?.id==='fish-south'?1.12:1;
 return salmonRuns.map(run=>({run,weight:dailySalmonStrength(run,day)*site})).filter(a=>a.weight>0);
}
function fishSpecies(t,day=s.day,q=Math.random()){
 if(Math.floor(day/30)%4===2)return 'Trout';
 let runs=runAt(t,day);let total=runs.reduce((n,a)=>n+a.weight,0),v=q*(total+.65);
 for(let a of runs){v-=a.weight;if(v<0)return a.run.name}
 return v<.26?'Dolly Varden':'Rainbow trout';
}
function fishCatch(species,roll=Math.random()){
 let run=salmonRuns.find(r=>r.name===species);
 let range=run?run.lb:[.8,5.5],u=clamp(roll,0,1),weight=Math.round((range[0]+(range[1]-range[0])*u+Math.max(0,u-.92)*range[1]*3)*10)/10;
 return {weight,n:Math.max(1,Math.round(weight*.67/2)),tag:run?'salmon':'trout'};
}
function fishingSeasonText(t){
 let active=runAt(t).map(({run,weight})=>run.name+' · '+(weight>.72?'strong':weight>.25?'moderate':'scattered'));
 return t?.id==='lakefish'?'Resident trout and Dolly Varden. No ocean salmon run.':s.season===2?'Frozen water. Occasional trout only.':active.length?'River activity: '+active.join(' · ')+'.':'No salmon run today. Resident trout and char may bite.';
}
const residentRuns=[
 {name:'Rainbow trout',size:.52,body:'829e93',head:'54695e',spots:true,lb:[2,5]},
 {name:'Dolly Varden',size:.45,body:'718a69',head:'627654',spots:true,lb:[2,5]}
];
function fishActors(state,view,t){
 if(state.season===2)return [];
 const actors=[],surface=-.26+(state.creekRise||0),z0=Math.floor(view.z/12)*12;
 const taken=state.sightCaughtDay===state.day?(state.sightCaught||[]):[];
 function add(run,id,x,z,scale,seed,phase,strength,travel,still=false){
  if(taken.includes(id)||dist({x,z},view)>38||bridgeHere(x,z))return;
  let seasonal=salmonRuns.includes(run)?salmonStrength(run,state.day)/run.strength:0;
  let actor={id,name:run.name,run,x,z,scale,seed,phase,strength,travel,still,surface,seasonal};
  if(typeof shapeFishingActor==='function'&&state===s)actor=shapeFishingActor(actor,t);
  if(actor)actors.push(actor);
 }
 if(Math.abs(view.x-streamX(view.z))<30){
  for(let section=z0-36;section<=z0+36;section+=12){
   if(section<-230||section>216)continue;
   for(let [ri,run] of [...salmonRuns,...residentRuns].entries()){
    const local=rng(91825+section*113+ri*1291),strength=ri<5?dailySalmonStrength(run,state.day):.25;
    const pool=.46+holdingWater(section+6)*.92;
    const count=ri<5?Math.min(9,Math.floor(strength*5.35*pool+local())):(local()>.45?1:0);
    for(let i=0;i<count;i++){
     let seed=local(),phase=local()*TAU,lane=(local()-.5)*3.4;
     let scale=run.size*(.84+local()*.29),travel=seed>.60?.32+.25*seed:0;
     let raw=local()*12,start=ri<5&&count>=3?mix(raw,3.5+((ri*2.7+section*.11+12)%4),.47):raw;
     let z=section+((start-t*travel+Math.sin(t*.6+phase)*.18)%12+12)%12;
     let x=streamX(z)+lane+.13*Math.sin(t*1.7+phase);
     if(waterHere(x,z))add(run,'creek:'+section+':'+ri+':'+i,x,z,scale,seed,phase,strength,travel);
    }
   }
  }
 }
 if(lakeDistance(view.x,view.z)<2.1){
  for(let i=0;i<24;i++){
   let q=rng(7337+i*101),run=residentRuns[i%2],phase=q()*TAU,seed=q(),a=i*TAU/24+t*(.027+seed*.008),rad=.48+q()*.35;
   let x=lake.x+lake.rx*rad*Math.cos(a),z=lake.z+lake.rz*rad*Math.sin(a);
   if(waterHere(x,z))add(run,'lake:'+i,x,z,run.size*(.85+q()*.3),seed,phase,.3,.3,true)
  }
 }
 return actors;
}
function salmonSpawnProgress(run,day){
 let d=((day%120)+120)%120;if(run.end>120&&d<run.start)d+=120;
 return clamp((d-run.start)/(run.end-run.start),0,1);
}
function salmonMesh(state,cam,t){
 let m=new Mesh();
 for(let fish of fishActors(state,cam,t)){
    const {run,scale,seed,phase,strength,x,z,surface,still,seasonal}=fish;
    let period=23+seed*25+(still?23:0),waterPhase=((t+phase*7)%period)/period;
    let jump=fish.hooked?Math.max(0,Math.sin(t*5+phase))*.55:waterPhase<.045&&seed>.27?Math.sin(waterPhase/.045*Math.PI)*.56:0;
    let y=surface-.065-scale*.055-(1-seed)*.10+jump,A=Math.sin(t*(fish.spooked?10:5.4)+phase),tail=A*.15*scale;
    let forward=still?[Math.cos(t*.3+phase),Math.sin(t*.3+phase)]:[streamX(z-.4)-streamX(z+.4),-.8],len=Math.hypot(...forward);
    let ux=forward[0]/len,uz=forward[1]/len;
    const point=(l,w,h)=>[x+ux*l-uz*w,y+h,z+uz*l+ux*w];
    // Early entrants retain silver sides; later fish show stronger spawning color.
    let bright=salmonRuns.includes(run)?clamp((1-seasonal)*.62+seed*.19,.08,.84):.24;
    let spawn=salmonRuns.includes(run)?salmonSpawnProgress(run,state.day):0;
    bright=clamp(bright+(1-spawn)*.18-spawn*.22,.03,.92);
    let body=shade(color(run.body),color('aab7b5'),bright),head=shade(color(run.head),color('899d99'),bright);
    const rings=[[-.48,.021,.026],[-.36,.054,.057],[-.22,.092,.108],[.02,.113,.135],[.20,.094,.11],[.34,.059,.067],[.45,.019,.025],[.49,0,.004]];
    const p=(r,k)=>point(r[0]*scale,Math.sin(k*TAU/8)*r[1]*scale,Math.cos(k*TAU/8)*r[2]*scale*(run.hump&&Math.abs(r[0])<.05?1.35:1));
    for(let j=0;j<rings.length-1;j++)for(let k=0;k<8;k++){
     let angle=(k+.5)*TAU/8,belly=clamp(-Math.cos(angle),0,1),back=clamp(Math.cos(angle),0,1);
     let col=j>=5?head:shade(tint(body,1-back*.32),color('d9ded2'),belly*.62);
     if(j>0&&j<5&&Math.abs(Math.cos(angle))<.72)col=shade(col,color('c4d9d2'),.20+.12*Math.sin(t*2+phase+j));
     if(j===4)col=shade(col,head,.22);
     if(run.bars&&j%2===1)col=shade(col,color('87444b'),.55);
     m.quad(p(rings[j],k),p(rings[j],k+1),p(rings[j+1],k+1),p(rings[j+1],k),col);
    }
    let ped=point(-.47*scale,tail*.20,0),fork=point(-.61*scale,tail,0);
    m.tri(ped,point(-.72*scale,tail,.18*scale),fork,head);
    m.tri(ped,fork,point(-.76*scale,tail,-.17*scale),tint(head,.82));
    m.tri(point(-.30*scale,0,.056*scale),point(-.38*scale,0,.122*scale),point(-.40*scale,0,.042*scale),head);
    m.tri(point(-.09*scale,0,.13*scale),point(-.23*scale,0,.23*scale),point(.12*scale,0,.12*scale),head);
    for(let side of [-1,1]){
     m.tri(point(.12*scale,side*.07*scale,-.03*scale),point(-.10*scale,side*.20*scale,-.09*scale),point(-.09*scale,side*.09*scale,.02*scale),head);
     m.box(...[point(.33*scale,side*.048*scale,.027*scale)[0],point(.33*scale,side*.048*scale,.027*scale)[1],point(.33*scale,side*.048*scale,.027*scale)[2]],.018,.018,.018,color('182b28'));
    }
    for(let side of [-1,1]){let a=point(.22*scale,side*.086*scale,.093*scale),b=point(.18*scale,side*.095*scale,-.055*scale);m.beam(a,b,.012*scale,tint(head,.65),3);}
    if(run.spots)for(let j=0;j<5;j++){
     let l=(-.27+j*.11)*scale,w=(j%2?.048:-.048)*scale;
     let a=point(l,w,.114*scale);m.box(a[0],a[1],a[2],.022,.01,.026,color('343b38'));
    }
    // Wake and expanding leap rings, just above the water surface.
    let radius=jump>0?.22:waterPhase<.10&&seed>.27?.22+waterPhase*5:.065;
    for(let k=0;k<14;k++){
     let a=k*TAU/14,b=(k+1)*TAU/14;
     const ring=(a,r)=>[x+Math.cos(a)*r,surface+.014,z+Math.sin(a)*r*(jump?1:1.4)];
     m.quad(ring(a,radius),ring(b,radius),ring(b,radius+.013),ring(a,radius+.013),color(jump?'d0e2db':'729b93'));
    }
    // A moving fish leaves a subtle V-shaped wake rather than a constant white ring.
    if(fish.travel||fish.hooked||fish.spooked){
     for(let side of [-1,1]){
      let a=point(-.36*scale,side*.09*scale,0),b=point(-.93*scale,side*.28*scale,0),c=point(-.89*scale,side*.25*scale,0);
      m.tri([a[0],surface+.018,a[2]],[b[0],surface+.018,b[2]],[c[0],surface+.018,c[2]],color('8dada6'));
     }
    }
    if(jump>.16)for(let k=0;k<6;k++){
     let a=k*TAU/6,r=.16+jump*.18,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
     m.tri([xx-.022,surface+.03,zz],[xx+.022,surface+.03,zz],[xx,surface+.08+jump*.38,zz+.025],color('e0ebe1'));
    }
 }
 netVisual41(m,state,cam,t);
 return m;
}
function salmonBuffer(renderer,state,cam,t){
 if(!renderer.salmon||t-(renderer.salmonAt??-1)>.075){
  renderer.salmonAt=t;
  if(renderer.salmon)renderer.gl.deleteBuffer(renderer.salmon.b);
  renderer.salmon=renderer.buffer(salmonMesh(state,cam,t));
 }
 return renderer.salmon;
}
