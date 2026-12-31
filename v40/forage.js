/* Game seasons have 30 days each. The harvest windows, food values and
   regrowth times here are gameplay choices for that compressed calendar. */
'use strict';
const wildPlants={
 chives:{name:'Wild onions',look:'Pink flower heads in grass beside the creek and Willow Lake.',season:'Late spring to early autumn',use:'Wild chives work in any onion recipe.',interval:7,icon:'🧅',
  available:(season,d)=>season===0||season===3&&d>=15||season===1&&d<8},
 shoots:{name:'Fireweed shoots',look:'Red-tipped shoots in open clearings before the tall pink flowers appear.',season:'Spring to early summer',use:'Sauté with onions for a light meal.',interval:12,icon:'🌱',
  available:(season,d)=>season===3&&d>=8||season===0&&d<9},
 tips:{name:'Spruce tips',look:'Bright new growth on standing spruce. Look for pale green branch tips.',season:'Spring',use:'Steep in water for a warming drink.',interval:32,icon:'🌲',
  available:(season,d)=>season===3},
 blueberries:{name:'Blueberries',look:'Dusky blue clusters along the timberline and sunny trail edges.',season:'Midsummer to early autumn',use:'Eat at the patch or make berry bannock.',interval:9,icon:'🫐',
  available:(season,d)=>season===0&&d>=11||season===1&&d<9},
 cranberries:{name:'Lowbush cranberries',look:'Dark red berries on low mats in mossy openings.',season:'Mid to late autumn',use:'Pair with game for a hot skillet supper.',interval:24,icon:'🍒',
  available:(season,d)=>season===1&&d>=11}
};
const forageBeds=[];
function placeForage(){
 forageBeds.length=0;
 const q=rng(560814);
 const avoid=[...world.berries,...world.branches,...world.rocks,...world.trapSites,
  ...Object.values(projects).flatMap(p=>p.sites),world.smoke,world.cellar,world.garden];
 function bed(kind,x,z){
  let p={x,z};
  if(Math.max(Math.abs(x),Math.abs(z))>220||Math.abs(x-streamX(z))<4.9||lakeDistance(x,z)<1.12||
    height(x,z)>14||dist(p,world.camp)<11||dist(p,world.neighbor)<9||remoteSites.some(b=>dist(p,b)<8)||
    world.trees.some(t=>dist(p,t)<1.76)||avoid.some(t=>dist(p,t)<2.45)||forageBeds.some(t=>dist(p,t)<3.6))return false;
  forageBeds.push({x,z,type:'forage',kind,id:'wild-'+kind+'-'+forageBeds.length,name:wildPlants[kind].name});
  return true;
 }
 // Both sides of the creek, with accessible patches near the ford and bridge.
 for(const z of [1,-6,-17,-27,15,28,-43,46,-62,-84,-112,-131,-153,-179,-194,78,110,140,168,189,211]){
  for(let side of [1,-1]){
   for(let i=0;i<7;i++){
    let zz=z+(i?q()*6-3:0);
    if(bed('chives',streamX(zz)+side*(5.5+q()*2.7),zz))break;
   }
  }
 }
 for(let j=0;j<10;j++){
  let a=j*TAU/10;bed('chives',lake.x+Math.cos(a)*(lake.rx+4),lake.z+Math.sin(a)*(lake.rz+4));
 }
 for(let [i,kind] of ['shoots','blueberries','cranberries'].entries()){
  for(let center of [world.camp,...remoteSites]){
   let quota=center===world.camp?13:4;
   for(let j=0;j<95&&quota;j++){
    let a=j*2.4+i*1.76+.18,r=12+q()*(center===world.camp?33:20);
    if(bed(kind,center.x+Math.sin(a)*r,center.z-Math.cos(a)*r))quota--;
   }
  }
  for(let route of regionalRoutes)for(let j=1;j<route.length;j++){
   let a=route[j-1],b=route[j],n=Math.ceil(dist(a,b)/40);
   for(let k=0;k<n;k++){
    let u=(k+.2+.24*i)/n;
    bed(kind,mix(a.x,b.x,u)+(q()-.5)*15,mix(a.z,b.z,u)+(q()-.5)*15);
   }
  }
 }
 // Select a subset of standing trees without drawing an extra trunk.
 let n=0;
 for(let t of world.trees)if(t.name==='Spruce')
  forageBeds.push({type:'forage',kind:'tips',name:'Spruce tips',x:t.x,z:t.z,id:'wild-'+t.id,tree:t});
}
function wildSeason(kind,state=s){return wildPlants[kind].available(state.season,state.day%30)}
function canForage(p,state=s){
 return wildSeason(p.kind,state)&&(!p.tree||!state.felled[p.tree.id])&&
  state.day-(state.trailHarvest[p.id]??-100)>=wildPlants[p.kind].interval;
}
function nearestPlant(kind){
 let best=null,range=Infinity;
 for(let p of forageBeds)if(p.kind===kind&&canForage(p)){
  let d=dist(p,cam);if(d<range){best=p;range=d}
 }
 return best;
}
function harvestWild(p,snack=false){
 const k=p.kind,plant=wildPlants[k],servings=k==='tips'||k==='cranberries'?1:2;
 const ready=()=>dist(cam,p)<=5.3&&canForage(p)&&(!snack||s.hunger<99);
 return action(snack?'Eat blueberries here':'Gather '+plant.name.toLowerCase(),
  snack?'A quick bite, even with a full pack. +15 hunger.':servings+' '+(servings===1?'portion':'portions')+' · '+lb(packUnits[k]*servings)+'. '+plant.use,
  snack?'2 min':'5 min',ready,()=>{
   if(!ready())return 'This patch is out of reach or already picked.';
   s.trailHarvest[p.id]=s.day;s.forageRevision=(s.forageRevision||0)+1;
   if(s.wildPin===p.id)s.wildPin=null;
   if(snack)s.hunger=clamp(s.hunger+15,0,100);else s[k]+=servings;
   advance((snack?2:5)/60,.7);xp('Foraging',9);
   return snack?'Ate a handful of blueberries.':'Gathered '+servings+(servings===1?' portion of ':' portions of ')+plant.name.toLowerCase()+'.';
  },plant.icon);
}
function forageOptions(p){return [harvestWild(p),...(p.kind==='blueberries'?[harvestWild(p,true)]:[])]}
function drawSpruceTips(m,p){
 const y=height(p.x,p.z),r=p.tree.h*.136;
 for(let i=0;i<7;i++){
  let a=i*2.4,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,h=y+p.tree.h*(.27+i*.033);
  m.beam([p.x,h+.16,p.z],[x,h,z],.043,C.needles,4,3);
  for(let j of [-1,0,1]){
   let u=a+j*.58,tip=[x+.23*Math.cos(u),h+.20,z+.23*Math.sin(u)];
   let b=[x-.07*Math.sin(u),h-.02,z+.07*Math.cos(u)],c=[x+.07*Math.sin(u),h-.02,z-.07*Math.cos(u)];
   m.tri(b,c,tip,color('b6d668'));m.tri(b,tip,[x,h+.13,z],color('91bc46'));
  }
 }
}
function forageBuffer(r,state){
 const cx=Math.floor(cam.x/24)*24,cz=Math.floor(cam.z/24)*24;
 const key=[state.day,state.season,cx,cz,r.lastForest,Object.keys(state.trailHarvest).length,state.forageRevision||0].join('/');
 if(r.forageKey!==key){
  if(r.plants)r.gl.deleteBuffer(r.plants.b);
  const m=new Mesh();
  for(let p of forageBeds)if(wildSeason(p.kind,state)){
   if(p.tree){if(Math.abs(p.x-cx)<65&&Math.abs(p.z-cz)<65&&canForage(p,state))drawSpruceTips(m,p)}
   else drawWildPatch(m,p,canForage(p,state));
  }
  r.plants=m.v.length?r.buffer(m):null;r.forageKey=key;
 }
 return r.plants;
}
function wildBearing(p){
 const degrees=(Math.atan2(p.x-cam.x,cam.z-p.z)*180/PI+360)%360;
 return Math.round(dist(p,cam))+' m '+['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8]+' · '+Math.round(degrees)+'°';
}
function wildMarker(){return s.wildPin&&forageBeds.find(p=>p.id===s.wildPin&&canForage(p))}
function showForage(){
 mode='forage';activeActions=[];
 let rows=Object.entries(wildPlants).map(([k,p])=>{
  const near=nearestPlant(k),pinned=near&&s.wildPin===near.id;
  const live=near&&dist(cam,near)<=5.3;
  let buttons='';
  if(live){
   for(let action of forageOptions(near)){
    let index=activeActions.push(action)-1;
    buttons+='<button data-action="'+index+'" '+(!action.ok()?'disabled':'')+'>'+action.name+'</button>';
   }
  }else if(near)buttons='<button data-mark="'+near.id+'">'+(pinned?'Clear marker':'Mark nearest')+'</button>';
  return {priority:live?0:near?1:2,html:'<section class="plant-row"><div><strong>'+p.icon+' '+p.name+'</strong><span>'+s[k]+' on hand</span></div>'+
   '<b class="'+(near?'ripe':'')+'">'+(near?wildBearing(near):wildSeason(k)?'Picked over':'Out of season')+'</b> · '+p.season+
   '<p>'+p.look+' '+p.use+'</p>'+buttons+'</section>'};
 }).sort((a,b)=>a.priority-b.priority);
 panel('Wild foods','FIELD GUIDE · '+S[s.season].toUpperCase(),trailTabs('forage')+
  '<p>Mark a patch on your compass and local map. Use E or left click to gather within 5 m. These stylized plants are for the game only.</p>'+
  '<div class="plant-grid">'+rows.map(x=>x.html).join('')+'</div>');
}
// All coordinates are local to each root. Nothing here changes the seeded
// locations of the trees, wildlife, or other gatherable objects.
function drawWildPatch(m,p,ripe){
 const {x,z,kind}=p;
 const q=rng((x*81763|0)^(z*153749|0)^441073);
 const turn=q()*TAU;
 // Point at a given bearing, with an optional perpendicular offset.
 const at=(o,a,r,h,w=0)=>[o[0]+Math.cos(a)*r-Math.sin(a)*w,o[1]+h,o[2]+Math.sin(a)*r+Math.cos(a)*w];
 const root=i=>{
  const a=turn+i*2.4,r=i?.31+.045*i:0;
  const xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
  return [xx,height(xx,zz),zz];
 };
 function stalk(o,tip,w,c){
  for(const a of [turn,turn+PI/2])
   m.quad(at(o,a,-w,-.09),at(o,a,w,-.09),at(tip,a,w*.65,0),at(tip,a,-w*.65,0),c);
 }
 if(kind==='chives'){
  const leaf=color('73b33e'),lime=color('bcd560'),stem=color('95c64a');
  const pink=color('ff8dd0'),light=color('ffd2ee'),purple=color('bf55a2');
  for(let i=0;i<5;i++){
   let o=root(i),a=turn+i*2.4,h=.55+.23*q();
   for(let j=0;j<(ripe?7:4);j++){
    let b=a+j*2.4,r=.13+.17*q(),t=h*(.52+.43*q())*(ripe?1:.29);
    let l=at(o,b,r*.31,t*.59,-.029),u=at(o,b,r*.31,t*.59,.029);
    m.quad(at(o,b,.015,-.075,-.021),at(o,b,.015,-.075,.021),u,l,leaf);
    m.tri(l,u,at(o,b,r,t),j%2?lime:leaf);
   }
   if(!ripe)continue;
   for(let j=0;j<(i===0?2:1);j++){
    let b=a+PI*j,center=at(o,b,.115,h-j*.125),r=.104+q()*.034;
    stalk(o,center,.017,stem);
    let top=at(center,b,0,r),low=at(center,b,0,-r*.83);
    const edge=k=>at(center,b+k*TAU/6,r,k%2?r*.19:-r*.09);
    // Faceted umbel, with three small outward-pointing sprays.
    for(let k=0;k<6;k++){
     let l=edge(k),u=edge(k+1);
     m.tri(l,top,u,k%2?light:pink);m.tri(l,u,low,k%2?pink:purple);
     if(k%2)m.tri(l,u,at(center,b+(k+.5)*TAU/6,r*1.17,r*.68),light);
    }
   }
  }
 }else if(kind==='shoots'){
  const red=color('cc4556'),tip=color('f77982'),leaf=color('8ec74a'),bright=color('d0e46b');
  for(let i=0;i<7;i++){
   const o=root(i),a=turn+i*2.4,h=(.42+.22*q())*(ripe?1:.3);
   const top=at(o,a,h*.12,h);
   stalk(o,top,.035,red);
   for(let j=0;j<(ripe?6:2);j++){
    const t=.16+j*.121,b=a+j*2.4,len=h*(.55-j*.06);
    const base=at(o,a,h*.12*t,h*t),fold=at(base,b,len*.78,h*.135),end=at(base,b,len*.93,h*(.19+j*.032));
    // The raised central rib turns back inward on the newest leaves.
    for(const side of [-1,1]){
     const edge=at(base,b,len*.62,h*.195,side*h*.11);
     m.tri(base,fold,edge,side===1?leaf:bright);
     m.tri(edge,fold,end,j>3?tip:leaf);
    }
   }
   if(ripe)for(let j=0;j<4;j++){
    const b=a+j*PI/2;
    m.tri(at(top,b,.068,-.105),at(top,b+PI/2,.068,-.105),at(top,a,.014,.09),j%2?red:tip);
   }
  }
 }else if(kind==='cranberries'||kind==='blueberries'){
  const blue=kind==='blueberries',twig=color('855738');
  const leaf=color(blue?'629435':'3d8050'),bright=color(blue?'abce4c':'8fb147');
  const skin=color(blue?'445fe1':'fc2428'),glint=color(blue?'99beff':'ff7151'),scar=color(blue?'24234d':'782024');
  for(let i=0;i<5;i++){
   const a=turn+i*2.4,o=root(i),h=(blue?.55:.335)+q()*.19;
   const top=at(o,a,.127,h*(ripe?1:.56));
   stalk(o,top,.023,twig);
   for(let j=0;j<(ripe?7:4);j++){
    const t=.25+j*.104,b=a+j*2.4,l=(.233+q()*.09)*(ripe?1:.63);
    const base=at(o,a,.127*t,(top[1]-o[1])*t),tip=at(base,b,l,l*(.24+q()*.44));
    // Overlapping keeled leaves create the low bush silhouette.
    for(const s of [-1,1])m.tri(base,at(base,b,l*.64,l*.46,s*l*.38),tip,s===1?bright:leaf);
   }
   if(ripe)for(let j=0;j<3;j++){
    const b=a+j*TAU/3,r=.08+q()*.021,c=at(top,b,.082,.059+(j===2?.089:0));
    const cap=at(c,b,0,r),base=at(c,b,0,-r);
    for(let k=0;k<4;k++){
     const l=at(c,b+k*PI/2,r,0),u=at(c,b+(k+1)*PI/2,r,0);
     m.tri(l,cap,u,k===0?glint:skin);m.tri(l,u,base,skin);
    }
    const mark=k=>at(c,b+k*TAU/3,.027,r+.001);
    m.tri(mark(0),mark(1),mark(2),scar);
   }
  }
 }
}
