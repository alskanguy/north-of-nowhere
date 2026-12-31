/* One persisted plan for old and new structures; shared inventory without duplicate stock. */
'use strict';
const layoutSpecs38={
 garden:{name:'Garden & fence',w:3.15,d:3.15,x:6,z:-14},
 smoke:{name:'Smokehouse',w:2.8,d:2.65,x:-8,z:-13},
 cellar:{name:'Root cellar',w:2.15,d:2.15,x:-3,z:-17},
 sawmill:{name:'Sawmill',w:1.65,d:1.85,x:5,z:3,rotate:true},
 woodshed:{name:'Woodshed',w:1.8,d:1.55,x:8,z:-5},
 workshop:{name:'Workshop',w:2.65,d:2.9,x:1,z:-22},
 greenhouse:{name:'Greenhouse',w:2.5,d:2.5,x:12,z:-18},
 cistern:{name:'Rainwater cistern',w:1.65,d:1.65,x:3,z:-19},
 barn:{name:'Timber barn',w:3.15,d:3.05,x:15,z:1,rotate:true},
 shed:{name:'Lumber shed',w:2.1,d:1.95,x:12,z:6,rotate:true},
 shelter:{name:'Covered work area',w:2.1,d:1.95,x:-9,z:5,rotate:true}
};
const fixedLayout38=[{x:-5,z:-6,w:3.5,d:3.65,name:'Cabin'},{x:-10.35,z:-6,w:2.6,d:2.75,name:'Side room'},{x:-5,z:-1.25,w:3,d:2.05,name:'Porch & entrance'},{x:0,z:-6,w:1.7,d:2.2,name:'Camp'},{x:4,z:-4,w:1.4,d:1.4,name:'Fire ring'},{x:2.7,z:-8.1,w:1.05,d:.9,name:'Outdoor bench'},{x:-3.1,z:-9.9,w:.85,d:.65,name:'Cabin woodpile'}];
function layoutActive38(state=s){return state.layoutVersion===38&&!!state.layout38}
function layoutPoint38(id,state=s){return layoutActive38(state)?state.layout38[id]||null:null}
function layoutExtent38(id,p){let d=layoutSpecs38[id];return {...p,w:p.rot?d.d:d.w,d:p.rot?d.w:d.d}}
function layoutOverlap38(a,b,gap=1.05){return Math.abs(a.x-b.x)<a.w+b.w+gap&&Math.abs(a.z-b.z)<a.d+b.d+gap}
function layoutValid38(id,p,plan=s.layout38||{},state=s){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!layoutSpecs38[id])return false;
 const a=layoutExtent38(id,p);
 if(dist(p,world.camp)>HOME_RADIUS-4.5)return false;
 if([...fixedLayout38,...dockReserve39(state),...Object.entries(plan).filter(([k])=>k!==id&&layoutSpecs38[k]).map(([k,v])=>layoutExtent38(k,v))].some(b=>layoutOverlap38(a,b)))return false;
 for(let x of [a.x-a.w-.5,a.x,a.x+a.w+.5])for(let z of [a.z-a.d-.5,a.z,a.z+a.d+.5]){
  if(Math.abs(x-streamX(z))<4.3||lakeDistance(x,z)<1.12||height(x,z)<.05||Math.abs(height(x,z)-height(p.x,p.z))>1.3)return false;
  if(z<3&&z>-46&&Math.abs(x-pathX(z))<1.7)return false;
 }
 if(world.colliders.some(t=>Math.abs(t.x-a.x)<a.w+t.r+.45&&Math.abs(t.z-a.z)<a.d+t.r+.45))return false;
 if([...world.rocks,...world.branches,...world.berries].some(t=>Math.abs(t.x-a.x)<a.w+.65&&Math.abs(t.z-a.z)<a.d+.65))return false;
 return true;
}
function layoutCandidates38(id,plan=s.layout38||{},state=s,rotation=0,limit=18){
 const d=layoutSpecs38[id],out=[],seen=new Set(),candidates=[{x:d.x,z:d.z,rot:rotation}];
 for(let z=-35;z<=23;z+=2)for(let x=-35;x<=33;x+=2)candidates.push({x,z,rot:rotation});
 candidates.sort((a,b)=>(a.x-d.x)**2+(a.z-d.z)**2-(b.x-d.x)**2-(b.z-d.z)**2);
 for(let p of candidates){let key=p.x+','+p.z;if(seen.has(key))continue;seen.add(key);if(layoutValid38(id,p,plan,state)){out.push(p);if(out.length>=limit)break}}
 return out;
}
function applyLayout38(state=s){
 if(!layoutActive38(state))return;
 for(let id of ['garden','smoke','cellar'])if(state.layout38[id])Object.assign(world[id],state.layout38[id]);
 for(let id of ['barn','shed','shelter','fence'])if(state.improvements[id]){
  let p=state.layout38[id==='fence'?'garden':id];if(p)Object.assign(state.improvements[id],p);
 }
 // Doorway and circulation stay open; align furniture to the built room.
 for(let [id,p] of Object.entries({annex:{x:-10.35,z:-6},porch:{x:-5,z:-1.35},floor:{x:-5,z:-6},table:{x:-10.35,z:-4.65},cabinet:{x:-11.65,z:-7.5},shelf:{x:-9.45,z:-7.6}}))if(state.improvements[id])Object.assign(state.improvements[id],p);
}
function homePool38(state=s){return state.homeAccess===true?state:state.homeStock}
function migrateHome38(state=s){
 if(!layoutActive38(state)){
  let plan={};
  // If a player is inside an old movable building, keep their position
  // relative to that building instead of leaving them where it used to stand.
  let oldLocation=null;
  if(state===s&&state.homeAccess&&!state.canoe.aboard&&!cabinInterior(cam.x,cam.z)&&!annexInterior(cam.x,cam.z,state)){
   const possible=Object.keys(layoutSpecs38).filter(id=>layoutBuilt38(id,state)).map(id=>{
    let p=['garden','smoke','cellar'].includes(id)?world[id]:id==='sawmill'?millPoint():projects[id]?projectPosition(id,state):built37(id,state);
    return p?{id,p,d:dist(cam,p)}:null;
   }).filter(q=>q&&q.d<Math.min(layoutSpecs38[q.id].w,layoutSpecs38[q.id].d)-.45).sort((a,b)=>a.d-b.d);
   oldLocation=possible[0]||null;
  }
  // Every lot is reserved, including structures not yet built. Do not remove resource nodes.
  for(let id of Object.keys(layoutSpecs38)){
   let p=layoutCandidates38(id,plan,state,0,1)[0];
   if(!p)throw Error('No safe homestead lot for '+id);
   plan[id]=p;
  }
  const pool=homePool38(state);
  for(let b of Object.values(state.improvements||{}))for(let [k,n] of Object.entries(b.stock||{})){pool[k]=stockCount(pool[k])+stockCount(n);b.stock[k]=0}
  state.layout38=plan;state.layoutVersion=38;state.lights38={};
  if(oldLocation){let p=plan[oldLocation.id];cam.x+=p.x-oldLocation.p.x;cam.z+=p.z-oldLocation.p.z;state.cam={...state.cam,x:cam.x,z:cam.z}}
  state.log.unshift({day:state.day,msg:'Homestead layout updated: buildings and all stored supplies retained. Clear lots reserved for future construction.'});
 }
 state.lights38??={};applyLayout38(state);
}
function layoutBuilt38(id,state=s){return id==='garden'?state.garden||state.soilPrepared||state.harvest||!!built37('fence',state):['smoke','cellar','sawmill'].includes(id)?!!state[id]:projects[id]?Number.isInteger(state.projects[id]):!!built37(id,state)}
function layoutMove38(id,p){
 if(!layoutActive38()||!s.homeAccess||!layoutValid38(id,p,s.layout38))return false;
 s.layout38[id]={x:p.x,z:p.z,rot:layoutSpecs38[id].rotate&&p.rot?1:0};applyLayout38();recoverStuckPosition();return true;
}
let layoutSelection38='garden',layoutCandidate38=null,layoutRotation38=0;
function layoutPanel38(id=layoutSelection38,reset=false){
 if(!s.homeAccess||!layoutActive38())return;
 layoutSelection38=id;let d=layoutSpecs38[id],current=s.layout38[id];if(reset||!layoutCandidate38){layoutCandidate38={...current};layoutRotation38=current.rot||0}
 let options=layoutCandidates38(id,s.layout38,s,layoutRotation38).slice(0,18),chosen=layoutCandidate38,valid=layoutValid38(id,chosen,s.layout38);
 mode='layout38';
 let items=[...fixedLayout38,...dockReserve39(s),...Object.entries(s.layout38).map(([k,p])=>({...layoutExtent38(k,p),name:layoutSpecs38[k].name,key:k,built:layoutBuilt38(k)}))];
 let rect=(a,cls,txt)=>'<div class="lot38 '+cls+'" style="left:'+((a.x-a.w+38)/76*100)+'%;top:'+((a.z-a.d+42)/76*100)+'%;width:'+(a.w*2/76*100)+'%;height:'+(a.d*2/76*100)+'%" title="'+txt+'">'+txt+'</div>';
 let map='<div class="siteplan38">'+Array.from({length:38},(_,i)=>{let z=-42+i*2,x=streamX(z);return '<i class="creek38" style="left:'+((x-3+38)/76*100)+'%;top:'+((z+42)/76*100)+'%"></i>'}).join('')+items.filter(a=>a.key!==id).map(a=>rect(a,a.key&&!a.built?'reserved38':'built38',a.name)).join('')+world.trees.filter(t=>Math.abs(t.x)<38&&t.z>-42&&t.z<34&&!s.felled[t.id]).map(t=>'<i class="tree38" style="left:'+((t.x+38)/76*100)+'%;top:'+((t.z+42)/76*100)+'%"></i>').join('')+rect(layoutExtent38(id,chosen),valid?'preview38':'invalid38',d.name)+'</div>';
 panel('Homestead layout','SITE PLANNER','<p>Choose a structure and a clear lot. The translucent footprint previews its placement. Existing buildings move without losing their contents or costing materials.</p><div class="layout-tabs38">'+Object.entries(layoutSpecs38).map(([k,v])=>'<button data-layout38-id="'+k+'" class="'+(k===id?'primary':'')+'">'+v.name+(layoutBuilt38(k)?' ✓':'')+'</button>').join('')+'</div>'+map+'<p>North is up · outlined lots reserved · solid buildings exist · green preview is clear.</p><div class="buttons">'+(d.rotate?'<button id="rotate38">Rotate 90°</button>':'')+'<button id="confirmLayout38" class="primary" '+(!valid?'disabled':'')+'>'+(layoutBuilt38(id)?'Move building':'Reserve this lot')+'</button></div><div class="layout-tabs38">'+options.map((p,i)=>'<button data-layout38-pos="'+p.x+','+p.z+'">'+(p.x===chosen.x&&p.z===chosen.z?'✓ ':'')+'Lot '+(i+1)+' · '+p.x+', '+p.z+'</button>').join('')+'</div><p>Cabin, connected rooms, porch and shore crossings stay anchored to their entrances.</p>');
}
function layoutClick38(b){
 if(b.dataset.layout38Id){layoutPanel38(b.dataset.layout38Id,true);return true}
 if(b.dataset.layout38Pos){let [x,z]=b.dataset.layout38Pos.split(',').map(Number);layoutCandidate38={x,z,rot:layoutRotation38};layoutPanel38();return true}
 if(b.id==='rotate38'){layoutRotation38=1-layoutRotation38;layoutCandidate38={...layoutCandidate38,rot:layoutRotation38};layoutPanel38();return true}
 if(b.id==='confirmLayout38'){if(layoutMove38(layoutSelection38,layoutCandidate38)){save();toast('Layout saved.');layoutPanel38(layoutSelection38,true)}return true}
 if(b.id==='layout38'){layoutPanel38(layoutSelection38,true);return true}
 return false;
}
function layoutAction38(){return action('Plan homestead layout','Select clear lots, preview buildings and relocate existing outbuildings.','No time',()=>s.homeAccess&&layoutActive38(),()=>{layoutPanel38(layoutSelection38,true);return 'Opened homestead layout.'},'📐')}
function rotateMesh38(m,start,p){if(!p?.rot)return;for(let i=start;i<m.v.length;i+=7){let x=m.v[i]-p.x,z=m.v[i+2]-p.z;m.v[i]=p.x-z;m.v[i+2]=p.z+x}}
function localBuilding38(p,x,z){if(!p?.rot)return {x:x-p.x,z:z-p.z};return {x:z-p.z,z:-(x-p.x)}}
function sharedRemote38(c){return layoutActive38()&&s.cabin&&!s.homeAccess&&!!c&&campState(currentCamp()||{})===c}
function sharedQty38(c,k){return sharedRemote38(c)?stockCount(s.homeStock[k]):0}
function homeStoreName38(k,state=s){
 let b=id=>!!state.improvements?.[id];
 if(b('cabinet')&&pantryKeys.includes(k))return 'Kitchen cabinets';
 if(b('shed')&&['logs','boards','beams','posts','wood','sawdust'].includes(k))return 'Lumber shed';
 if(b('barn')&&buildingStock.barn.includes(k))return 'Timber barn';
 if(b('shelf')&&buildingStock.shelf.includes(k))return 'Wall shelving';
 return state.cabin?'Cabin stores':'Home stores';
}
function homeAvailable38(k){return stockCount(homePool38()[k])}
function sharedStorageActions38(id){
 let keys=buildingStock[id]||[],b=built37(id);if(!b||!keys.length)return [];
 return [action('View shared stores',keys.map(k=>LABEL[k]+': '+homeAvailable38(k)).join(' · '),'Automatically stored; available at workstations',()=>dist(cam,b)<=5.3,()=>{inventory('supplies');return 'Opened shared homestead supplies.'},'📦')];
}
function sharedNote38(){return layoutActive38()&&s.cabin?'Cabin-linked storage is available at established camps. It does not count toward your traveling pack.':''}
function sharedMaterialAction38(a,c){
 // Only the old pack-only craft actions need this adapter; cooking, fuel,
 // preservation and camp construction already spend through real stores.
 const keys=['logs','wood','sup','hide','stone','stick','feathers','flies','boards','beams','posts','sawdust'];
 const run=(fn,mutate)=>{
  if(!sharedRemote38(c))return fn();
  const home=s.homeStock,cache=c.stock,original={};let settled=false;const realAdvance=advance;
  for(let k of keys){original[k]=s[k];s[k]+=stockCount(home[k])+stockCount(cache[k])}
  const settle=()=>{if(settled)return;settled=true;for(let k of keys){
   let local=stockCount(cache[k]),remote=stockCount(home[k]),delta=s[k]-original[k]-local-remote;
   s[k]=original[k];
   if(!mutate)continue;
   if(delta<0){let n=-delta,take=Math.min(n,local);cache[k]-=take;n-=take;take=Math.min(n,remote);home[k]-=take;n-=take;s[k]-=n}
   else if(delta>0)cache[k]+=delta;
  }};
  // Settle real material balances before game time advances (spoilage, rescue, saves).
  if(mutate)advance=(...args)=>{settle();return realAdvance(...args)};
  try{return fn()}finally{advance=realAdvance;settle()}
 };
 return {...a,ok:()=>campState(currentCamp()||{})===c&&run(a.ok,false),fn:()=>campState(currentCamp()||{})===c&&run(a.ok,false)?run(a.fn,true):'Return to the camp workbench.'};
}
function refillShared38(p){
 let c=campState(p);if(!sharedRemote38(c))return 0;
 const missing=Object.fromEntries(stockKeys.map(k=>[k,s.remoteStowed?.[k]?0:Math.max(0,departureQuantity(k)-s[k])]));
 let {plan}=supplyPlan(s.homeStock,freeMass(),missing,{},false),n=0;
 for(let k of stockKeys){let q=plan[k]||0;if(!q)continue;if(k==='fresh')moveSpoilage('home','pack',q,s.homeStock.fresh);moveMeat(s.homeStock,s,k,q);s.homeStock[k]-=q;s[k]+=q;n+=q}
 return n;
}
function lightOn38(id,state=s){return state.lights38?.[id]!==false}
function lightAction38(id){return action((lightOn38(id)?'Switch off':'Switch on')+' lantern','Control this building’s warm lantern light.','No time',()=>layoutActive38(),()=>{s.lights38[id]=!lightOn38(id);return 'Lantern '+(s.lights38[id]?'on.':'off.')},'🏮')}
function lantern38(m,x,y,z,on){m.box(x,y,z,.20,.05,.20,C.woodDark,7);m.box(x,y+.05,z,.15,.25,.15,on?color('ffd58b'):color('555046'),on?9:7);for(let dx of [-.09,.09])for(let dz of [-.09,.09])m.box(x+dx,y+.04,z+dz,.024,.26,.024,C.dark,7);m.cone(x,y+.30,z,.14,.06,.12,C.dark,8,7)}
function drawLayout38(m,state){
 if(!layoutActive38(state)||!state.cabin)return;
 let p=world.build,Y=height(p.x,p.z)+.46;
 if(built37('annex',state)){
  // The window panes are emissive; warm fixtures and timber trim remain visible from outside.
  m.box(-10.35,Y+1.03,-3.666,1.86,.90,.034,lightOn38('cabin',state)?color('eab777'):color('66868d'),lightOn38('cabin',state)?9:7);
  for(let x of [-11.25,-10.35,-9.45])m.box(x,Y+1.03,-3.63,.055,.94,.065,C.woodDark,7);
  lantern38(m,-10.3,Y+2.04,-8.19,lightOn38('cabin',state));
 }
 if(built37('porch',state))for(let x of [-6.45,-3.55])lantern38(m,x,Y+1.85,-2.58,lightOn38('porch',state));
 for(let id of ['barn','shed','shelter']){let b=built37(id,state);if(!b)continue;let start=m.v.length,y=height(b.x,b.z),w=id==='barn'?2.6:1.75,l=id==='barn'?2.45:1.55;
  lantern38(m,b.x+w-.45,y+1.55,b.z+l-.2,lightOn38(id,state));
  let count=Math.min(5,Math.ceil(homeAvailable38('boards')/10));for(let i=0;i<count;i++)m.box(b.x-w+.4,y+.26+i*.14,b.z-.15,.44,.12,l*1.28,color('b9986a'),7);
  rotateMesh38(m,start,b);
 }
 // Low, worn trails from the front circulation area toward each occupied lot.
 for(let id of Object.keys(layoutSpecs38)){if(!layoutBuilt38(id,state))continue;let b=state.layout38[id],a={x:1,z:0},end={x:b.x,z:b.z+(layoutSpecs38[id].d+.65)},d=dist(a,end),n=Math.ceil(d/.75);
  for(let i=0;i<n;i++){let u=i/n,v=(i+1)/n,x=mix(a.x,end.x,u),z=mix(a.z,end.z,u),X=mix(a.x,end.x,v),Z=mix(a.z,end.z,v);if(waterHere(x,z)||fixedLayout38.some(q=>Math.abs(x-q.x)<q.w&&Math.abs(z-q.z)<q.d)||Object.entries(state.layout38).some(([k,p])=>{let q=layoutExtent38(k,p);return Math.abs(x-q.x)<q.w&&Math.abs(z-q.z)<q.d}))continue;let k=.44,dx=(end.z-a.z)/d*k,dz=-(end.x-a.x)/d*k,pts=[[x-dx,z-dz],[x+dx,z+dz],[X+dx,Z+dz],[X-dx,Z-dz]].map(([xx,zz])=>[xx,height(xx,zz)+.045,zz]);m.quad(...pts,tint(C.path,.90),1)}
 }
}
