/* Interactive sawmill, useful milled lumber, and permanent homestead improvements. */
'use strict';
const improvementSpecs={
 annex:{name:'Cabin side room',cost:{boards:20,beams:5,posts:4,sup:5},hours:7,requires:'cabin',fixed:{x:-10.35,z:-6},detail:'A connected, walkable room with space for furniture.'},
 porch:{name:'Covered front porch',cost:{boards:12,beams:2,posts:4,sup:3},hours:4,requires:'cabin',fixed:{x:-5,z:-1.35},detail:'A sheltered entry with railings and steps.'},
 floor:{name:'Finished plank flooring',cost:{boards:12,sup:2},hours:3,requires:'cabin',fixed:{x:-5,z:-6},detail:'Finished cabin flooring; adds comfort when sleeping.'},
 table:{name:'Dining table and chairs',cost:{boards:6,posts:2,sup:2},hours:2,requires:'annex',fixed:{x:-10.5,z:-5.25},detail:'Sit down for a short, restorative rest.'},
 cabinet:{name:'Kitchen cabinets',cost:{boards:6,beams:1,sup:2},hours:2,requires:'annex',fixed:{x:-11.55,z:-7.5},detail:'Dedicated dry ingredient storage.'},
 shelf:{name:'Wall shelving',cost:{boards:4,posts:1,sup:1},hours:1.5,requires:'annex',fixed:{x:-9.5,z:-7.6},detail:'A separate rack for tools and small supplies.'},
 barn:{name:'Timber barn',cost:{boards:24,beams:6,posts:6,sup:6},hours:8,r:3.3,detail:'Covered storage for construction materials.'},
 shed:{name:'Lumber storage shed',cost:{boards:12,beams:2,posts:4,sup:3},hours:4,r:2,detail:'Keep an independent reserve of boards, beams and posts.'},
 shelter:{name:'Covered work area',cost:{boards:10,beams:3,posts:4,sup:3},hours:4,r:2.2,detail:'A separate covered station for hand processing and fabrication.'},
 fence:{name:'Garden fence and gate',cost:{boards:12,posts:8,sup:2},hours:3,fixed:{x:6,z:-12},detail:'A fenced garden with an operable gate on the south side.'},
 bridge:{name:'South creek footbridge',cost:{boards:12,beams:4,posts:2,sup:3},hours:4,fixed:{x:0,z:12},detail:'A dry crossing over the creek south of the homestead.',field:true},
 dock:{name:'Willow Lake dock',cost:{boards:10,beams:3,posts:4,sup:3},hours:4,fixed:{x:122,z:-50},detail:'A walkable fishing dock on the south bank.',field:true}
};
const buildingStock={barn:['logs','wood','boards','beams','posts','stone','sup'],shed:['logs','boards','beams','posts','wood','sawdust'],cabinet:['flour','spices','oil','herbs','syrup'],shelf:['sup','stick','stone','feathers','flies']};
function lumber37Defaults(){return {improvements:{},millServiceDay:null,fenceOpen:true,cabinServiceDay:null}}
function repairLumber37(state){
 if(!state.improvements||typeof state.improvements!=='object')state.improvements={};
 for(let [id,b] of Object.entries(state.improvements)){
  if(!improvementSpecs[id]||!b||!Number.isFinite(b.x)||!Number.isFinite(b.z)){delete state.improvements[id];continue}
  b.serviced=Number.isFinite(b.serviced)?Math.min(state.day,b.serviced):state.day;
  b.stock=Object.fromEntries((buildingStock[id]||[]).map(k=>[k,stockCount(b.stock?.[k])]));
 }
 for(let k of ['millServiceDay','cabinServiceDay'])if(!Number.isFinite(state[k]))state[k]=state.day;
 state.fenceOpen=state.fenceOpen!==false;
}
function built37(id,state=s){return state.improvements?.[id]||null}
function millPoint(){return {...(layoutPoint38('sawmill')||{x:world.camp.x+5,z:world.camp.z+5}),id:'sawmill',type:'sawmill',name:'Sawmill'}}
function millNear(){return s.sawmill&&s.homeAccess&&dist(cam,millPoint())<=4.5}
function structureCondition(id,state=s){
 let day=id==='sawmill'?state.millServiceDay:id==='cabin'?state.cabinServiceDay:built37(id,state)?.serviced;
 return Math.max(25,100-Math.max(0,state.day-(day??state.day))*.65);
}
function repairAction37(id,near=()=>s.homeAccess){
 let name=id==='sawmill'?'sawmill':id==='cabin'?'cabin':improvementSpecs[id].name.toLowerCase();
 let ready=()=>near()&&structureCondition(id)<99&&s.boards>=2&&s.sup>=1;
 return action('Repair '+name,'Condition: '+Math.round(structureCondition(id))+'%. Restore weathered timber and fittings.','2 boards · 1 supply · 1 h',ready,()=>{if(!ready())return 'Repair unavailable.';s.boards-=2;s.sup--;advance(1);if(id==='sawmill')s.millServiceDay=s.day;else if(id==='cabin')s.cabinServiceDay=s.day;else built37(id).serviced=s.day;return 'Repaired '+name+' to full condition.'},'🛠️');
}
function lumberProcessingActions(mill=false){
 const local=()=>mill?millNear():s.homeAccess||!!currentCamp();
 const rate=()=>mill?1/(1+2*structureCondition('sawmill')/100):1;
 const recipes=[['Saw boards','boards',4,2,1.5],['Hew a beam','beams',1,3,1.25],['Cut posts','posts',2,2,1]];
 return recipes.flatMap(([name,k,n,extra,h])=>(mill?[1,3]:[1]).map(batch=>{
  let ready=()=>local()&&s.logs>=batch&&s.stamina>10+(batch-1)*4;
  let a=action(name+(batch===3?' (3 logs)':''),mill?'Feed timber through the mill. Offcuts and sawdust are recovered.':'Process by hand at the workbench.',batch+' log'+(batch>1?'s':'')+' → '+n*batch+' '+LABEL[k]+' · '+(Math.round(h*rate()*batch*60))+' min',ready,()=>{
   if(!ready())return 'Need logs, stamina, and the correct work station.';
   s.logs-=batch;s[k]+=n*batch;s.wood+=extra*batch;s.sawdust+=batch;advance(h*rate()*batch,1.35);xp('Woodcraft',18*batch);
   return 'Produced '+n*batch+' '+LABEL[k].toLowerCase()+', '+extra*batch+' firewood and '+batch+' sawdust.';
  },'🪚');a.milling=true;return a;
 }));
}
function sawmillActions(){return [...lumberProcessingActions(true),repairAction37('sawmill',millNear),...timberRecipes().filter(a=>a.name==='Use sawdust for kindling')]}
function improvePoint(id,state=s){
 let d=improvementSpecs[id],b=built37(id,state);if(b)return {...b,...(id==='fence'?{x:b.x,z:b.z+2.8}:{}),id:'improvement-'+id,type:'improvement',improvement:id,name:d.name};
 if(d.fixed){let p={...(id==='fence'&&layoutPoint38('garden',state)||d.fixed)};if(id==='bridge')p.x=streamX(p.z);return {...p,id:'improvement-'+id,type:'improvement',improvement:id,name:d.name+' site'}}
 return null;
}
function chooseLumberSite(id){
 let d=improvementSpecs[id],fixed=improvePoint(id),lot=layoutPoint38(id==='fence'?'garden':id);if(lot)return {...lot};
 if(fixed)return {x:fixed.x,z:fixed.z};
 // Search distinct clear sites in the existing homestead; never relocate trees, camp or projects.
 let occupied=[{...world.camp,r:3},{...world.build,r:4.3},{...world.fire,r:2},{...world.garden,r:4.1},{...world.smoke,r:3},{...world.cellar,r:2.5},{...millPoint(),r:2.4},...Object.values(projects).flatMap(p=>p.sites.map(x=>({...x,r:3}))),...Object.entries(s.improvements||{}).map(([id,b])=>({...b,r:improvementSpecs[id]?.r||3}))];
 for(let radius of [14,18,22,26,30])for(let j=0;j<32;j++){
  let a=j*TAU/32+id.length*.13,p={x:Math.round(world.camp.x+radius*Math.cos(a)),z:Math.round(world.camp.z+radius*Math.sin(a))};
  if(Math.abs(p.x-streamX(p.z))<d.r+5||lakeDistance(p.x,p.z)<1.2||occupied.some(q=>dist(p,q)<d.r+q.r+1.1)||world.colliders.some(q=>!s.felled[q.id]&&dist(p,q)<d.r+q.r+.4))continue;
  return p;
 }return null;
}
function improvementBuildAction(id){
 let d=improvementSpecs[id],prereq=()=>!d.requires||(d.requires==='cabin'?s.cabin:!!built37(d.requires));
 let ready=()=>!built37(id)&&prereq()&&(d.field?dist(cam,improvePoint(id))<=5.3:s.homeAccess)&&Object.entries(d.cost).every(([k,n])=>s[k]>=n)&&s.stamina>14;
 let cost=Object.entries(d.cost).map(([k,n])=>n+' '+LABEL[k].toLowerCase()).join(' · ');
 return action('Build '+d.name.toLowerCase(),d.detail+(d.requires&&!prereq()?' Requires '+(d.requires==='cabin'?'a cabin':'the side room')+'.':''),cost+' · '+d.hours+' h',ready,()=>{
  if(!ready())return 'Construction requirements not met.';
  let p=chooseLumberSite(id);if(!p)return 'No clear building site. Clear timber nearby first.';
  for(let [k,n] of Object.entries(d.cost))s[k]-=n;
  s.improvements[id]={...p,serviced:s.day,stock:Object.fromEntries((buildingStock[id]||[]).map(k=>[k,0]))};
  if(id==='fence')s.fenceOpen=true;if(layoutActive38())applyLayout38();advance(d.hours,1.25);xp('Woodcraft',45);recoverStuckPosition();
  return 'Built '+d.name.toLowerCase()+' at the '+(d.field?'marked site':'homestead')+'.';
 },'🏗️');
}
function lumberBuildActions(){
 return [...Object.keys(improvementSpecs).filter(id=>!improvementSpecs[id].field&&!built37(id)).map(improvementBuildAction),
 action('Improve the bed with milled lumber','Upgrade the existing bed using planks and posts.','4 boards · 2 posts · 2 hides · 2 supplies · 2 h',()=>s.homeAccess&&s.cabin&&!s.bedUpgrade&&s.boards>=4&&s.posts>=2&&s.hide>=2&&s.sup>=2,()=>{if(!s.homeAccess||!s.cabin||s.bedUpgrade||s.boards<4||s.posts<2||s.hide<2||s.sup<2)return 'Need materials.';s.boards-=4;s.posts-=2;s.hide-=2;s.sup-=2;s.bedUpgrade=true;advance(2);return 'Improved the bed with milled lumber.'},'🛏️'),
 ...(s.cabin?[repairAction37('cabin')]:[]),...(built37('floor')?[repairAction37('floor')]:[])];
}
function transferBuilding(id,k,direction){
 let b=built37(id);if(!b||!buildingStock[id]?.includes(k)||dist(cam,b)>5.3)return false;
 let n=direction==='store'?Math.min(5,stockCount(s[k])):direction==='take'?Math.min(5,stockCount(b.stock[k]),s.homeAccess?Infinity:spaceFor(k)):0;if(n<=0)return false;
 if(direction==='store'){s[k]-=n;b.stock[k]=stockCount(b.stock[k])+n}else{b.stock[k]-=n;s[k]+=n}return true;
}
function improvementActions(id){
 let b=built37(id),d=improvementSpecs[id];if(!d)return [];
 if(!b)return [improvementBuildAction(id)];
 let near=()=>dist(cam,b)<=5.3,actions=[repairAction37(id,near)];
 if(id==='fence')actions.unshift(action(s.fenceOpen?'Close garden gate':'Open garden gate','Control access to the fenced garden.','No time',near,()=>{if(!near())return 'Move closer.';s.fenceOpen=!s.fenceOpen;if(!s.fenceOpen)recoverStuckPosition();return s.fenceOpen?'Garden gate opened.':'Garden gate closed.'},'🚪'));
 if(id==='table'||id==='porch')actions.unshift(action('Sit and rest','Recover a little stamina and warmth.','30 min',()=>near()&&s.stamina<99,()=>{if(!near())return 'Move closer.';advance(.5,.55);s.stamina=clamp(s.stamina+25,0,100);if(id==='table')s.warm=clamp(s.warm+10,0,100);return 'Rested comfortably.'},'🪑'));
 if(id==='shelter')actions.unshift(...lumberProcessingActions(false));
 if(id==='dock')actions.unshift(action('Equip fishing rod','Cast from the dock into Willow Lake.','No time',near,()=>{if(!near())return 'Move closer.';chooseWeapon('rod',true);resume();return 'Rod raised.'},'🎣'));
 if(layoutActive38()){actions.push(...sharedStorageActions38(id));if(['barn','shed','shelter','porch','annex'].includes(id))actions.push(lightAction38(id==='annex'?'cabin':id));return actions}
 for(let k of buildingStock[id]||[]){
  actions.push(action('Store '+LABEL[k].toLowerCase(),'Up to five units · '+stockCount(b.stock[k])+' stored','Available '+s[k],()=>near()&&s[k]>0,()=>transferBuilding(id,k,'store')?'Stored materials.':'Nothing to store.',ICON[k]));
  actions.push(action('Retrieve '+LABEL[k].toLowerCase(),'Up to five units · '+stockCount(b.stock[k])+' stored','Pack '+s[k],()=>near()&&stockCount(b.stock[k])>0&&(s.homeAccess||spaceFor(k)>0),()=>transferBuilding(id,k,'take')?'Retrieved materials.':'No space or stock.',ICON[k]));
 }
 return actions;
}
function lumberTargets(state=s){
 let a=state.sawmill?[millPoint()]:[];
 for(let id of Object.keys(improvementSpecs))if(id!=='floor'&&(built37(id,state)||improvementSpecs[id].field)){let p=improvePoint(id,state);if(p)a.push(p)}
 return a;
}
function lumberSales(){
 return [['boards',4,7],['beams',1,5],['posts',2,5],['syrup',1,4]].map(([k,n,price])=>{
  let ready=()=>s.met&&tradeAvailable()&&eliQty40(k)>=n;
  return action('Sell '+LABEL[k].toLowerCase(),'Value-added goods for Eli. · '+eliQty40(k)+' available',''+n+' → $'+price,ready,()=>{if(!ready()||!eliSpend40(k,n))return 'Trade unavailable.';s.coin+=price;useTrade();return 'Sold '+n+' '+LABEL[k].toLowerCase()+' for $'+price+'.'},ICON[k]);
 });
}
function annexInterior(x,z,state=s){return !!built37('annex',state)&&x>-12.6&&x<-8.03&&Math.abs(z+6)<2.25}
function porchFloor(x,z,state=s){return !!built37('porch',state)&&Math.abs(x+5)<2.75&&z>-2.78&&z<.15}
function lumberCrossing(x,z,state=s){
 let b=built37('bridge',state),d=built37('dock',state);
 return !!(b&&Math.abs(z-b.z)<.85&&Math.abs(x-b.x)<4.6||d&&Math.abs(x-d.x)<.83&&z>-55.4&&z<-49.35);
}
function lumberBlocked(x,z,state=s){
 let mill=localBuilding38(millPoint(),x,z);if(state.sawmill&&Math.abs(mill.x)<.98&&Math.abs(mill.z)<1.35)return true;
 if(built37('annex',state)){
  if(Math.abs(x+12.65)<.24&&Math.abs(z+6)<2.55)return true;
  if(x>-12.65&&x<-8.12&&Math.abs(Math.abs(z+6)-2.32)<.22)return true;
  // Keep a clear walkway along the south wall and through the cabin opening.
  let table=built37('table',state);if(table&&Math.abs(x-table.x)<.82&&Math.abs(z-table.z)<.55)return true;
  let cabinet=built37('cabinet',state);if(cabinet&&Math.abs(x-cabinet.x)<.65&&Math.abs(z-cabinet.z)<.36)return true;
 }
 if(built37('fence',state)){let b=built37('fence',state),dx=Math.abs(x-b.x),dz=z-b.z;if(Math.abs(dx-2.8)<.20&&Math.abs(dz)<2.8)return true;if(Math.abs(dz+2.8)<.20&&dx<2.98)return true;if(Math.abs(dz-2.8)<.20&&dx<2.98&&(!state.fenceOpen||dx>.62))return true;}
 for(let id of ['barn','shed','shelter']){let b=built37(id,state);if(!b)continue;let w=id==='barn'?2.6:1.75,l=id==='barn'?2.45:1.55,local=localBuilding38(b,x,z),dx=Math.abs(local.x),dz=local.z;if(id==='shelter'){if(Math.abs(dx-w)<.23&&Math.abs(Math.abs(dz)-l)<.23)return true}else if(dx<w+.21&&Math.abs(dz)<l+.2&&(Math.abs(dx-w)<.22||Math.abs(dz+l)<.22||Math.abs(dz-l)<.2&&dx>.7))return true;}
 return false;
}
// Geometry uses the same footprints as collision; no resource IDs or world RNG changes.
function plankDeck(m,x,z,y,w,d,dir=0){
 let n=Math.ceil((dir?w:d)/.30);for(let i=0;i<n;i++){let c=tint(color('b69465'),.81+(i%5)*.055);
  if(dir)m.box(x-w/2+(i+.5)*w/n,y,z,w/n-.012,.10,d,c,7);else m.box(x,y,z-d/2+(i+.5)*d/n,w,.10,d/n-.012,c,7);
 }
}
function drawSawmill37(m,state){
 if(!state.sawmill)return;let start=m.v.length,{x,z}=millPoint(),y=height(x,z),steel=color('5a6867'),wood=color('96744d'),dark=color('5b4930');
 for(let dx of [-.82,.82])for(let dz of [-1.16,1.16]){m.box(x+dx,y,z+dz,.18,.84,.18,dark,7);m.beam([x+dx,y+.25,z+dz],[x+dx,y+.72,z-dz],.072,wood,7)}
 for(let dx of [-.65,.65])m.box(x+dx,y+.78,z,.18,.12,2.68,steel,7);
 for(let i=0;i<6;i++)m.box(x,y+.75,z-1.15+i*.46,1.78,.13,.16,wood,7);
 m.beam([x,y+1.04,z-1.16],[x,y+1.04,z+1.16],.21,color('77583a'),9,11);
 for(let side of [-1,1])m.box(x+.69*side,y+.87,z-.15,.11,1.65,.14,steel,7);
 m.box(x,y+2.42,z-.15,1.53,.17,.16,steel,7);m.box(x,y+1.05,z-.15,1.36,.06,.045,color('c3cfcc'),7);
 for(let i=0;i<6;i++)m.box(x+.99,y+.05+i*.09,z+.30,.26,.075,1.86,tint(wood,1.1+(i%3)*.08),7);
 for(let i=0;i<12;i++){let a=i*2.4,r=.25+(i%4)*.07;m.box(x-.8+Math.sin(a)*r,y+.02,z+.92+Math.cos(a)*r,.08,.03,.12,color('c9aa7c'),7)}
 rotateMesh38(m,start,millPoint());
}
function drawLumber37(m,state){
 drawSawmill37(m,state);
 let B=id=>built37(id,state),cab=world.build,yc=height(cab.x,cab.z)+.46,oak=color('aa8555'),dark=color('694f36'),metal=color('667c7a');
 if(B('floor'))plankDeck(m,cab.x,cab.z,yc-.025,5.74,6.05,1);
 if(B('annex')){
  let x=-10.35,z=-6,y=yc-.10;plankDeck(m,x,z,y,4.6,4.65,1);
  for(let i=0;i<11;i++){let yy=yc+i*.25,c=tint(oak,.88+(i%3)*.075);m.box(-12.65,yy,z,.16,.24,4.8,c,7);m.box(x,yy,z-2.32,4.56,.24,.15,c,7);if(i<4||i>7)m.box(x,yy,z+2.32,4.56,.24,.15,c,7);else for(let side of [-1,1])m.box(x+side*1.55,yy,z+2.32,1.45,.24,.15,c,7)}
  m.box(x,yc+1,z+2.32,2.0,.09,.14,dark,7);m.box(x,yc+1.95,z+2.32,2.0,.09,.14,dark,7);m.box(x,yc+1,z+2.32,.09,1.03,.14,dark,7);
  m.quad([-12.95,yc+2.65,z-2.6],[-12.95,yc+2.65,z+2.6],[-7.9,yc+3.25,z+2.6],[-7.9,yc+3.25,z-2.6],C.roof,4);
  for(let dz of [-2,2])m.box(-12.55,yc-.52,z+dz,.23,.46,.23,dark,7);
 }
 if(B('porch')){
  let x=-5,z=-1.3;plankDeck(m,x,z,yc-.10,5.6,2.85);
  for(let dx of [-2.5,2.5])for(let dz of [-1.28,1.28])m.box(x+dx,yc,z+dz,.17,2.62,.17,oak,7);
  for(let side of [-1,1]){m.box(x+side*2.45,yc+.75,z,.12,.12,2.7,dark,7);m.box(x+side*1.65,yc+.75,z+1.29,1.62,.12,.12,dark,7)}
  m.quad([x-2.9,yc+2.95,z-1.48],[x+2.9,yc+2.95,z-1.48],[x+2.9,yc+2.52,z+1.60],[x-2.9,yc+2.52,z+1.60],C.roof,4);
  m.box(x,yc-.36,z+1.67,1.65,.18,.7,dark,7);
 }
 if(B('table')){let {x,z}=B('table');for(let dx of [-.55,.55])for(let dz of [-.33,.33])m.box(x+dx,yc,z+dz,.12,.71,.12,dark,7);m.box(x,yc+.71,z,1.42,.10,.9,oak,7);for(let dx of [-1.07,1.07]){m.box(x+dx,yc+.40,z,.48,.12,.50,oak,7);m.box(x+dx,yc,z,.35,.4,.35,dark,7);m.box(x+dx+Math.sign(dx)*.20,yc+.47,z,.085,.48,.53,oak,7)}}
 if(B('cabinet')){let {x,z}=B('cabinet');m.box(x,yc,z,1.3,.91,.58,oak,7);for(let dx of [-.31,.31]){m.box(x+dx,yc+.09,z+.306,.55,.74,.035,dark,7);m.box(x+dx+.12,yc+.49,z+.35,.09,.04,.035,metal,7)}m.box(x,yc+.91,z,1.38,.09,.64,color('c8ae83'),7);}
 if(B('shelf')){let {x,z}=B('shelf');for(let i=0;i<3;i++)m.box(x,yc+.5+i*.5,z,1.15,.10,.40,oak,7);for(let side of [-1,1])m.box(x+side*.55,yc+.25,z,.10,1.6,.40,dark,7)}
 for(let id of ['barn','shed','shelter']){
  let b=B(id);if(!b)continue;let start=m.v.length,{x,z}=b,Y=height(x,z),w=id==='barn'?2.6:1.75,l=id==='barn'?2.45:1.55,h=id==='barn'?3:2.35;
  plankDeck(m,x,z,Y+.08,w*2,l*2);
  for(let dx of [-w,w])for(let dz of [-l,l])m.box(x+dx,Y,z+dz,.22,h,.22,dark,7);
  for(let side of [-1,1]){m.beam([x+side*w,Y+h,z-l],[x+side*w,Y+h,z+l],.14,oak,7);m.beam([x+side*w,Y+h-.8,z-l],[x+side*w,Y+h,z-l+.7],.08,oak,7);}
  if(id!=='shelter'){for(let i=0;i<Math.ceil(w*2/.3);i++){let xx=x-w+.15+i*.3;m.box(xx,Y,z-l,.28,h,.13,tint(oak,.87+i%4*.065),7);if(Math.abs(xx-x)>.82)m.box(xx,Y,z+l,.28,h,.13,tint(oak,.9+i%3*.065),7)}for(let side of [-1,1])for(let i=0;i<Math.ceil(l*2/.3);i++)m.box(x+side*w,Y,z-l+.15+i*.3,.13,h,.28,tint(oak,.9+i%4*.06),7)}
  for(let side of [-1,1])m.quad([x,Y+h+.82,z-l-.3],[x,Y+h+.82,z+l+.3],[x+side*(w+.32),Y+h,z+l+.3],[x+side*(w+.32),Y+h,z-l-.3],tint(C.roof,side===1?.86:1.10),4);
  for(let k=0;k<4;k++)m.box(x-w+.44,Y+.19+k*.17,z-.35,.47,.15,l*1.45,tint(oak,1.13+k*.04),7);
  rotateMesh38(m,start,b);
 }
 if(B('fence')){
  let {x,z}=B('fence'),Y=height(x,z);for(let dx of [-2.8,0,2.8])for(let dz of [-2.8,2.8])if(dx!==0||dz<0)m.box(x+dx,Y,z+dz,.15,1.28,.15,dark,7);
  for(let side of [-1,1]){for(let h of [.38,.89]){m.beam([x+side*2.8,Y+h,z-2.8],[x+side*2.8,Y+h,z+2.8],.075,oak,6);m.beam([x-2.8,Y+h,z-2.8],[x+2.8,Y+h,z-2.8],.075,oak,6);m.beam([x+side*.7,Y+h,z+2.8],[x+side*2.8,Y+h,z+2.8],.075,oak,6)}}
  for(let dx of [-.7,.7])m.box(x+dx,Y,z+2.8,.14,1.24,.14,dark,7);
  let end=state.fenceOpen?[x-.7,Y+.45,z+1.4]:[x+.7,Y+.45,z+2.8];for(let h of [.45,.93])m.beam([x-.7,Y+h,z+2.8],[end[0],Y+h,end[2]],.07,oak,7);
 }
 if(B('bridge')){let {x,z}=B('bridge');drawRiverBridge39(m,x,z)}
 if(B('dock')){let x=122,z=-52.37;plankDeck(m,x,z,.40,1.65,6.0);for(let dx of [-.68,.68])for(let dz of [-2.7,0,2.7])m.box(x+dx,-.83,z+dz,.16,1.85,.16,dark,7);m.box(x,.53,z-2.8,.8,.10,.13,oak,7)}
}
function drawSawWork(g,w,p,time,A){
 const {poly,line,oval,bench,log,grad,arm,ease}=A;bench();let feed=-65+130*ease(.12,.88,p);log(feed,-20,365,38);
 let x=45+Math.sin(time*16)*35*(p<.9?1:0),y=-118;
 poly([[x-133,y-10],[x+133,y-10],[x+133,y+9],[x-133,y+9]],grad(x,y-10,x,y+9,'#d9e1dc','#82908f','#354548'),'#223030',2);
 for(let j=0;j<22;j++){let xx=x-129+j*12;poly([[xx,y+8],[xx+6,y+21],[xx+12,y+8]],'#abb8b4','#34413e',1)}
 poly([[x-156,y-12],[x-122,y-12],[x-122,y+14],[x-156,y+14]],'#a47a49','#3f3224');poly([[x+123,y-12],[x+156,y-12],[x+156,y+14],[x+123,y+14]],'#a47a49','#3f3224');
 arm(x-149,y+7,true,.2);arm(x+149,y+7,false,-.2);
 for(let i=0;i<24;i++){let f=(time*1.4+i*.13)%1;oval(48+(i%7-3)*f*19,12+f*78,2.3,1.25,'#d7b784');}
 for(let i=0;i<Math.floor(p*5);i++)poly([[-255,65-i*10],[-111,65-i*10],[-94,80-i*10],[-238,80-i*10]],'#c29c6c','#74512f');
}
