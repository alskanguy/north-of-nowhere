/* Original lightweight WebGL wilderness engine. */
'use strict';
const PI=Math.PI,TAU=PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const random=rng(57899),range=(a,b)=>a+(b-a)*random();
function streamX(z){return -24+6*Math.sin(z*.075)+2*Math.cos(z*.16)}
function pathX(z){return 2+Math.max(0,-z-8)*.65}
// Adjacent ground tiles, footprints and the regional map share sampled vertices.
const terrainHeights=new Map();
function height(x,z){
 if(!Number.isInteger(x)||!Number.isInteger(z)||Math.abs(x)>240||Math.abs(z)>240)return groundSample(x,z);
 let key=(x+240)*481+z+240,h=terrainHeights.get(key);
 if(h===undefined){h=groundSample(x,z);terrainHeights.set(key,h)}
 return h;
}
function groundSample(x,z){let ld=lakeDistance(x,z);if(ld<1.08)return mix(-.85,.45,clamp((ld-.82)/.26,0,1));let d=Math.abs(x-streamX(z));let y=.54+.38*Math.sin(x*.068+z*.045)+.3*Math.cos(z*.095)+.18*Math.sin(x*.19-z*.14);return mix(-.63,y+regionalElevation(x,z),clamp((d-2.35)/2.9,0,1))}
function color(h){return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255]}
const C={grass:color('536944'),moss:color('69754a'),earth:color('706553'),path:color('8a795a'),dark:color('253e31'),bark:color('564333'),needles:color('2c5140'),lightNeedles:color('40634b'),wood:color('9c7348'),woodDark:color('725034'),roof:color('4a5653'),snow:color('dce8e7'),stone:color('87908c'),water:color('467c87'),white:color('eee2c8'),canvas:color('b9ac79')};
const tint=(c,a)=>c.map(v=>clamp(v*a,0,1));const shade=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
class Mesh{
 constructor(){this.v=[]}
 tri(a,b,c,col,kind=0){let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;n=n.map(x=>x/len);let l=kind===2?1:clamp(.68+.32*Math.abs(n[1])+.22*(n[0]*-.6+n[2]*.6),.48,1.15);for(let p of [a,b,c])this.v.push(...p,...tint(col,l),kind)}
 quad(a,b,c,d,col,kind=0){this.tri(a,b,c,col,kind);this.tri(a,c,d,col,kind)}
 box(x,y,z,w,h,d,col,kind=0){let X=x+w/2,L=x-w/2,Y=y+h,Z=z+d/2,F=z-d/2,a=[L,y,F],b=[X,y,F],c=[X,y,Z],q=[L,y,Z],A=[L,Y,F],B=[X,Y,F],D=[X,Y,Z],Q=[L,Y,Z];this.quad(a,b,B,A,col,kind);this.quad(b,c,D,B,col,kind);this.quad(c,q,Q,D,col,kind);this.quad(q,a,A,Q,col,kind);this.quad(A,B,D,Q,col,kind)}
 cone(x,y,z,r0,r1,h,col,n=9,kind=0,angle=0){for(let i=0;i<n;i++){let a=angle+TAU*i/n,b=angle+TAU*(i+1)/n;let p=[x+Math.cos(a)*r0,y,z+Math.sin(a)*r0],q=[x+Math.cos(b)*r0,y,z+Math.sin(b)*r0],r=[x+Math.cos(b)*r1,y+h,z+Math.sin(b)*r1],s=[x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1];this.quad(p,q,r,s,tint(col,.96+(i%3)*.055),kind);if(r1>0)this.tri([x,y+h,z],s,r,col,kind)}}
 ellipsoid(x,y,z,rx,ry,rz,col,n=10,rings=6,kind=13){let pt=(i,j)=>{let a=i*TAU/n,b=-PI/2+PI*j/rings;return [x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.sin(b),z+rz*Math.cos(b)*Math.sin(a)]};for(let j=0;j<rings;j++)for(let i=0;i<n;i++){let c=tint(col,.91+.12*(j/rings));if(j===0)this.tri(pt(i,j),pt(i+1,j+1),pt(i,j+1),c,kind);else if(j===rings-1)this.tri(pt(i,j),pt(i+1,j),pt(i,j+1),c,kind);else this.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),c,kind)}}
 rock(x,y,z,r,c=C.stone){this.cone(x,y-r*.12,z,r,r*.59,r*.68,c,6,10,.3);this.cone(x,y+r*.56,z,r*.59,r*.13,r*.27,tint(c,1.13),6,10,.3)}
 beam(a,b,r,col,n=7,kind=0){let d=b.map((x,i)=>x-a[i]),len=Math.hypot(...d);if(len<.001)return;let t=d.map(x=>x/len),ref=Math.abs(t[1])>.8?[1,0,0]:[0,1,0],u=[t[1]*ref[2]-t[2]*ref[1],t[2]*ref[0]-t[0]*ref[2],t[0]*ref[1]-t[1]*ref[0]],ul=Math.hypot(...u);u=u.map(x=>x/ul);let v=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];let p=(base,i)=>base.map((x,j)=>x+r*(u[j]*Math.cos(TAU*i/n)+v[j]*Math.sin(TAU*i/n)));for(let i=0;i<n;i++){this.quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),col,kind);this.tri(a,p(a,i+1),p(a,i),tint(col,1.2),kind);this.tri(b,p(b,i),p(b,i+1),tint(col,1.2),kind)}}
}
// Preserve the ten world draws per spruce so old saves keep their tree IDs.
// A private stream shapes each tree without perturbing other resources.
function spruce(m,x,z,h){
 const y=height(x,z),q=rng(random()*4294967296);
 for(let i=1;i<10;i++)random();
 const radius=h*(.151+q()*.047),bare=.175+q()*.119,turn=q()*TAU;
 const green=shade(C.needles,C.lightNeedles,q()*.55),top=1.04+q()*.085;
 const radial=(a,r,t)=>[x+Math.cos(a)*r,y+t*h,z+Math.sin(a)*r];
 // Slender tapered trunk and three flared roots.
 for(let i=0;i<6;i++){
  const a=turn+i*TAU/6,b=a+TAU/6;
  const foot=t=>radial(t,h*.033,-.017),neck=t=>radial(t,h*.008,.92);
  m.quad(foot(a),foot(b),neck(b),neck(a),tint(C.bark,.86+.08*(i%4)),11);
  if(i%2===0){
   const toe=radial((a+b)/2,h*(.066+q()*.024),-.014),joint=radial((a+b)/2,h*.029,.066);
   m.tri(foot(a),toe,joint,C.bark,11);m.tri(foot(b),joint,toe,C.bark,11);
  }
 }
 // Stagger the boughs in a spiral. Each folds across its ridge and
 // carries one or two hanging lateral sprays with a darker underside.
 for(let i=0;i<36;i++){
  const f=(i+q()*.82)/36,a=turn+i*2.4+(q()-.5)*.46;
  const u=Math.cos(a),v=Math.sin(a);
  const span=radius*(.81+.28*q())*(1-.86*Math.pow(f,1.42));
  const base=bare+(top-bare-.093)*f,rise=.204-.104*f;
  const leaf=(r,side,t)=>[x+span*(u*r-v*side),y+h*(base+rise*t),z+span*(v*r+u*side)];
  const stem=leaf(0,0,1),point=leaf(1,(q()-.5)*.17,-.115+.18*q());
  const light=shade(green,C.lightNeedles,.17+f*.7),t=1.01+q()*.38;
  for(let sign of [-1,1]){
   const end=leaf(.39+.16*q(),sign*(.29+.17*q()),q()*.23+.09);
   m.tri(stem,point,end,tint(light,sign===1?t:t*.77),3);
   if((i+1)%5===0||(i%2===0)===(sign===1)){
    const fork=leaf(.65+q()*.17,sign*.301,-.22*q()-.08);
    m.tri(leaf(.38,.08*sign,.67),end,fork,tint(light,t*1.07),3);
   }
  }
 }
 // A narrow, asymmetric leader.
 const tip=radial(turn,h*.011,top+.034);
 const base=j=>radial(turn+j*TAU/7,radius*(j%2?.18:.115),top-(j%2?.15:.11));
 for(let i=0;i<7;i++){
  m.tri(tip,base(i),base((i+1)%7),tint(C.lightNeedles,.94+.11*(i%3)),3);
 }
 // A tuft of woodland grass at the roots takes the terrain snow cover.
 for(let i=0;i<5;i++){
  const a=turn+q()*.62,r=h*(.05+q()*.025),b=a+q()-.5;
  m.tri(radial(a-.085,r,-.007),radial(a+.085,r,-.007),radial(b,r+.07+q()*.17,.017+q()*.028),tint(C.moss,.87+q()*.54),1);
 }
}

function tent(m,x,z){let y=height(x,z),w=2.8,d=3.5,h=2;let a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],q=[x-w/2,y,z+d/2],e=[x,y+h,z-d/2],f=[x,y+h,z+d/2];m.quad(a,q,f,e,C.canvas);m.quad(b,c,f,e,tint(C.canvas,.85));m.tri(a,b,e,tint(C.canvas,.8));m.tri(q,c,f,C.canvas);m.tri([x-.6,y+.04,z+d/2+.012],[x+.6,y+.04,z+d/2+.012],[x,y+1.58,z+d/2+.012],color('302e28'));m.beam([x,y,z+d/2+.15],[x,y+h+.07,z+d/2+.15],.045,C.wood);for(let dx of [-1,1]){m.beam([x+dx*w/2,y+.1,z+d/2],[x+dx*w*.78,y,z+d/2+.5],.012,C.white)}}
function cabin(m,x,z,small=false){let y=height(x,z),w=small?4:6,d=small?4.5:6.5,h=small?2.45:3.05;let pil=.24;for(let xx of [-1,1])for(let zz of [-1,1])m.box(x+xx*(w/2-.32),y-.16,z+zz*(d/2-.32),.38,.55,.38,C.woodDark);m.box(x,y+pil,z,w,.22,d,C.woodDark);for(let i=0;i<Math.round(h/.27);i++){let yy=y+.37+i*.27;let c=tint(C.wood,.80+(i%4)*.07);m.beam([x-w/2-.12,yy,z-d/2],[x+w/2+.12,yy,z-d/2],.15,c,7,7);m.beam([x-w/2-.12,yy,z+d/2],[x+w/2+.12,yy,z+d/2],.15,c,7,7);m.beam([x-w/2,yy,z-d/2-.12],[x-w/2,yy,z+d/2+.12],.15,c,7,7);m.beam([x+w/2,yy,z-d/2-.12],[x+w/2,yy,z+d/2+.12],.15,c,7,7)}let base=y+h+.33,peak=base+1.5,front=z+d/2+.34,back=z-d/2-.34,L=x-w/2-.4,R=x+w/2+.4;m.quad([L,base,back],[L,base,front],[x,peak,front],[x,peak,back],C.roof,4);m.quad([R,base,back],[R,base,front],[x,peak,front],[x,peak,back],tint(C.roof,.89),4);m.tri([x-w/2,base,z+d/2],[x+w/2,base,z+d/2],[x,peak,z+d/2],C.wood);m.tri([x-w/2,base,z-d/2],[x+w/2,base,z-d/2],[x,peak,z-d/2],C.wood);m.box(x,y+.36,z+d/2+.13,1.15,2.15,.13,C.woodDark);m.box(x+.42,y+1.39,z+d/2+.23,.09,.09,.07,C.stone);for(let dx of [-w*.3,w*.3]){m.box(x+dx,y+1.4,z+d/2+.16,.95,.85,.12,C.woodDark);m.box(x+dx,y+1.5,z+d/2+.234,.73,.65,.04,color('5f8a8f'));m.box(x+dx,y+1.5,z+d/2+.26,.065,.65,.04,C.woodDark);m.box(x+dx,y+1.81,z+d/2+.26,.73,.065,.04,C.woodDark)}m.box(x+.95,y+1,z-1,.41,h+1.43,.42,C.stone);m.box(x,y+.06,z+d/2+.4,1.6,.3,.8,C.woodDark)}
function campfire(m,x,z){let y=height(x,z);for(let j=0;j<12;j++)m.rock(x+Math.cos(TAU*j/12)*.73,y,z+Math.sin(TAU*j/12)*.73,.19);for(let j=0;j<5;j++){let a=j*1.28;m.beam([x+Math.cos(a)*.56,y+.1,z+Math.sin(a)*.56],[x-Math.cos(a)*.56,y+.23,z-Math.sin(a)*.56],.12,C.woodDark)}}
function flames(m,x,z){let y=height(x,z);m.cone(x,y+.18,z,.43,0,1.05,color('e79a3d'),7,5);m.cone(x-.12,y+.15,z,.26,0,.76,color('ffdf74'),7,5);m.cone(x+.2,y+.17,z,.20,0,.8,color('e56c2b'),6,5)}
function garden(m,x,z,grown){let y=height(x,z);m.box(x,y+.015,z,4.3,.12,4.1,C.earth);for(let row=0;row<4;row++){let xx=x-1.5+row;for(let i=0;i<6;i++){let zz=z-1.5+i*.6;let hh=grown?.44:.14;m.cone(xx,y+.12,zz,.19,.02,hh,color('64813c'),5);if(grown){m.cone(xx+.12,y+.12,zz,.15,.03,hh*.8,color('899949'),5);m.cone(xx-.15,y+.12,zz,.14,.02,hh*.7,C.lightNeedles,5)}}}}
function animal(m,x,z,h=1.25){let y=height(x,z);m.box(x,y+.55,z,0.72,.61,1.5,color('927652'));m.box(x,y+1.02,z+.72,.35,.56,.37,C.woodDark);m.box(x,y+1.35,z+1.04,.37,.32,.58,color('aa8962'));for(let dx of [-.25,.25])for(let dz of [-.52,.52])m.box(x+dx,y,z+dz,.13,.64,.15,C.woodDark);for(let dx of [-.21,.21]){m.cone(x+dx,y+1.58,z+.86,.12,.025,.28,C.woodDark,4)}}
function downedGame(m,x,z){let y=height(x,z);m.box(x,y+.08,z,1.25,.44,.72,color('927652'));m.box(x+.63,y+.12,z+.12,.48,.33,.35,C.woodDark);m.box(x+.95,y+.13,z+.12,.37,.29,.38,color('aa8962'));for(let dx of [-.43,.37])m.beam([x+dx,y+.18,z-.24],[x+dx+.1,y+.10,z-.70],.08,C.woodDark,5)}
function person(m,x,z){let y=height(x,z);m.box(x,y+.55,z,.58,.83,.35,color('64744b'));for(let dx of [-.15,.15])m.box(x+dx,y,z,.21,.57,.23,color('494a41'));m.cone(x,y+1.36,z,.22,.17,.35,color('b99b7b'),8);m.cone(x,y+1.66,z,.27,.18,.17,color('60513c'),8);for(let dx of [-.38,.38])m.box(x+dx,y+.65,z,.19,.68,.22,color('64744b'))}
const world={trees:[],berries:[],wildlife:[],rocks:[],branches:[],colliders:[],targets:[],spawn:{x:0,z:2},camp:{x:0,z:-6},fire:{x:4,z:-4},build:{x:-5,z:-6},garden:{x:6,z:-12},smoke:{x:-8,z:-12},cellar:{x:0,z:-14},neighbor:{x:30,z:-38},trapSites:[{x:-19,z:12,name:'South woods'},{x:16,z:15,name:'Birch clearing'},{x:-26,z:-29,name:'West ridge'},{x:27,z:-20,name:'North trail'}]};
function cabinInterior(x,z){return Math.abs(x-world.build.x)<2.79&&Math.abs(z-world.build.z)<3.03}
// A room light illuminates only the room the player occupies, not the whole map.
function interiorLighting(x,z,state){
 let p=world.build;
 if(layoutActive38(state)&&state.cabin&&(annexInterior(x,z,state)||cabinInterior(x,z)||porchFloor(x,z,state)||!!built37('annex',state)&&Math.abs(x+8)<.35&&Math.abs(z+6)<.65)){let annex=!!built37('annex',state),porch=!!built37('porch',state),isPorch=porchFloor(x,z,state)&&!cabinInterior(x,z);if(!lightOn38(isPorch?'porch':'cabin',state))return null;return isPorch?{x:-5,z:-1.3,hx:3,hz:1.7,y:height(p.x,p.z),fire:false}:{x:annex?-7.7:p.x,z:p.z,hx:annex?5.55:3.45,hz:3.7,y:height(p.x,p.z),fire:state.fire>0}}
 if(annexInterior(x,z,state))return {x:-10.35,z:-6,hx:2.5,hz:2.5,y:height(p.x,p.z),fire:state.fire>0};
 if(state.cabin&&cabinInterior(x,z))return {x:p.x,z:p.z,hx:3.45,hz:3.7,y:height(p.x,p.z),fire:state.fire>0};
 if(layoutActive38(state))for(let id of ['barn','shed','shelter']){let b=built37(id,state);if(!b||!lightOn38(id,state))continue;let q=localBuilding38(b,x,z),w=id==='barn'?2.6:1.75,d=id==='barn'?2.45:1.55;if(Math.abs(q.x)<w&&Math.abs(q.z)<d)return {x:b.x,z:b.z,hx:b.rot?d:w,hz:b.rot?w:d,y:height(b.x,b.z),fire:false}}
 if(workshopInterior(x,z,state)&&lightOn38('workshop',state)){p=projectPosition('workshop',state);return {x:p.x,z:p.z,hx:2.45,hz:2.65,y:height(p.x,p.z),fire:false}}
 for(let p of remoteSites){let c=state.remoteCamps[p.id];if(c?.stage==='cabin'&&Math.abs(x-p.x)<1.7&&Math.abs(z-p.z)<2.05)return {x:p.x,z:p.z,hx:2.45,hz:2.65,y:height(p.x,p.z),fire:c.fire>0}}
 return null;
}
function bridgeHere(x,z){return (typeof s!=='undefined'&&(lumberCrossing(x,z,s)||riverDockUnder39(x,z,s)))|| (typeof s!=='undefined'&&!!riverBridgeAt39(x,z,s))|| Math.abs(z+22)<1.05&&Math.abs(x-streamX(-22))<4.4}
function wildlifeAvailable(a,s){return wildlifePresent(a,s)}
function waterHere(x,z){return (Math.abs(x-streamX(z))<3.0||lakeDistance(x,z)<1)&&height(x,z)<-.27+(typeof s!=='undefined'&&s.season!==2?s.creekRise||0:0)&&!bridgeHere(x,z)}
function eyeGround(x,z,s){if(s.canoe?.aboard)return -.58+(s.creekRise||0);let dock=riverDockUnder39(x,z,s);if(dock)return dock.y;let bridge=riverBridgeAt39(x,z,s);if(bridge)return riverBridgeY39(x,z,bridge);if(annexInterior(x,z,s)||porchFloor(x,z,s))return height(world.build.x,world.build.z)+.46;if(s.cabin&&cabinInterior(x,z))return height(world.build.x,world.build.z)+.46;if(workshopInterior(x,z,s)){let p=projectPosition('workshop',s);return height(p.x,p.z)+.46}for(let p of remoteSites){if(s.remoteCamps[p.id]?.stage==='cabin'&&campInterior(p,x,z))return height(p.x,p.z)+.46}if(bridgeHere(x,z))return .50;if(s.season===2&&waterHere(x,z))return -.27;return height(x,z)}
function cabinPoints(){let b=world.build;return {door:{x:b.x,z:b.z+3.65},stove:{x:b.x-1.8,z:b.z-1.65},bed:{x:b.x+1.65,z:b.z-1.65},bench:{x:b.x+1.85,z:b.z+1.5},pantry:{x:b.x-1.9,z:b.z+1.62},barrel:{x:b.x-2.18,z:b.z-.04}}}
function waterBarrel(m,p,y){let {x,z}=p,oak=color('a67a4b'),iron=color('3e4746');m.cone(x,y,z,.39,.48,.20,oak,16,7);m.cone(x,y+.20,z,.48,.48,.62,oak,16,7);m.cone(x,y+.82,z,.48,.39,.20,oak,16,7);for(let a=0;a<16;a++){let t=a*TAU/16;m.beam([x+.392*Math.cos(t),y+.055,z+.392*Math.sin(t)],[x+.484*Math.cos(t),y+.21,z+.484*Math.sin(t)],.012,C.woodDark,4);m.beam([x+.484*Math.cos(t),y+.21,z+.484*Math.sin(t)],[x+.484*Math.cos(t),y+.81,z+.484*Math.sin(t)],.012,C.woodDark,4)}for(let yy of [.19,.76])m.cone(x,y+yy,z,.49,.49,.09,iron,16,7);m.cone(x,y+1.02,z,.41,.41,.045,C.woodDark,16,7);m.box(x,y+1.07,z,.25,.065,.09,oak,7);m.beam([x+.44,y+.34,z],[x+.63,y+.34,z],.042,iron);m.beam([x+.63,y+.34,z],[x+.63,y+.25,z],.035,iron);m.box(x+.56,y+.4,z,.08,.055,.12,C.stone,7)}
function woodPile(m,x,z,amount){let y=height(x,z),rows=Math.min(4,Math.max(1,Math.ceil(amount/6)));for(let side of [-1,1])m.box(x+side*.77,y,z,.13,rows*.25+.25,1.1,C.woodDark);for(let r=0;r<rows;r++)for(let c=0;c<5;c++){let xx=x-.57+c*.28+(r%2)*.05,yy=y+.15+r*.23;m.beam([xx,yy,z-.52],[xx,yy,z+.52],.135,tint(C.wood,.87+(c%3)*.09),7)}}
function homeCabin(m,s){
 let x=world.build.x,z=world.build.z,y=height(x,z),w=6,d=6.5,h=3.05,floor=y+.46,front=z+d/2,back=z-d/2;
 for(let xx of [-1,1])for(let zz of [-1,1])m.box(x+xx*2.7,y-.16,z+zz*2.95,.38,.55,.38,C.woodDark);
 // Independent wall segments create a genuinely open doorway and window openings.
 for(let i=0;i<11;i++){let yy=y+.37+i*.27,c=tint(C.wood,.84+(i%4)*.055);
 m.beam([x-3.12,yy,back],[x+3.12,yy,back],.153,c,8,7);
 if(built37('annex',s)&&i<8){m.beam([x-3,yy,back-.12],[x-3,yy,z-.78],.153,c,8,7);m.beam([x-3,yy,z+.78],[x-3,yy,front+.12],.153,c,8,7)}else m.beam([x-3,yy,back-.12],[x-3,yy,front+.12],.153,c,8,7);
 m.beam([x+3,yy,back-.12],[x+3,yy,front+.12],.153,c,8,7);
 let cuts=i<8?[[-3.12,-.8],[.8,3.12]]:[[-3.12,3.12]];
 if(i>=4&&i<=6)cuts=[[-3.12,-2.35],[-1.35,-.8],[.8,1.35],[2.35,3.12]];
 for(let a of cuts)m.beam([x+a[0],yy,front],[x+a[1],yy,front],.153,c,8,7);
 }
 m.box(x,y+.20,z,5.98,.20,6.40,C.woodDark,7);for(let i=0;i<12;i++)m.box(x-2.75+i*.5,y+.24,z,.501,.22,6.35,tint(C.wood,.77+(i%3)*.07),7);
 let base=y+h+.33,peak=base+1.5,L=x-3.4,R=x+3.4,F=front+.34,B=back-.34;for(let zz of [front,back])m.box(x,y+3.13,zz,6.25,.26,.28,C.wood,7);for(let xx of [x-3,x+3])m.box(xx,y+3.13,z,.28,.26,6.5,C.wood,7);
 m.quad([L,base,B],[L,base,F],[x,peak,F],[x,peak,B],C.roof,4);m.quad([R,base,B],[R,base,F],[x,peak,F],[x,peak,B],tint(C.roof,.89),4);
 m.tri([x-3,base,front],[x+3,base,front],[x,peak,front],C.wood);m.tri([x-3,base,back],[x+3,base,back],[x,peak,back],C.wood);
 for(let zz of [z-2,z,z+2])m.beam([x-3,base-.15,zz],[x+3,base-.15,zz],.12,C.woodDark);
 // Door frame and open door, entry steps.
 m.box(x-.75,floor,front,.14,2.18,.22,C.woodDark,7);m.box(x+.75,floor,front,.14,2.18,.22,C.woodDark,7);m.box(x,floor+2.12,front,1.6,.17,.22,C.woodDark,7);
 m.box(x+.78,floor,front+.71,.12,2.08,1.4,C.woodDark,7);
 for(let i=0;i<2;i++)m.box(x,y+.05+i*.16,front+.72-i*.38,1.65,.18,.67,C.woodDark,7);
 for(let dx of [-1.86,1.86]){for(let sign of [-1,1])m.box(x+dx+sign*.5,y+1.38,front,.10,.88,.23,C.woodDark,7);m.box(x+dx,y+1.36,front,1.09,.12,.25,C.woodDark,7);m.box(x+dx,y+2.21,front,1.09,.12,.25,C.woodDark,7);m.box(x+dx,y+1.55,front,.065,.62,.12,C.woodDark,7);if(layoutActive38(s)){m.box(x+dx,y+1.50,front+.061,.83,.68,.018,lightOn38('cabin',s)?color('d9ad73'):color('5a777e'),lightOn38('cabin',s)?9:7);m.box(x+dx,y+1.81,front+.087,.83,.055,.04,C.woodDark,7)}}
 let p=cabinPoints(),a=p.stove,b=p.bed,c=p.bench,e=p.pantry;
 // Woodstove on a stone hearth, with a real interior fire opening.
 m.box(a.x,floor,a.z,1.5,.1,1.55,C.stone,7);for(let dx of [-.4,.4])for(let dz of [-.4,.4])m.box(a.x+dx,floor+.10,a.z+dz,.11,.23,.11,C.dark,7);
 let iron=color('323b3b');m.box(a.x,floor+.32,a.z-.37,1.03,.82,.15,iron,7);
 m.box(a.x-.46,floor+.32,a.z,.15,.82,.86,iron,7);m.box(a.x+.46,floor+.32,a.z,.15,.82,.86,iron,7);
 m.box(a.x,floor+.32,a.z,.95,.13,.86,iron,7);m.box(a.x,floor+1.03,a.z,1.12,.14,.95,iron,7);
 m.box(a.x,floor+.46,a.z+.45,.89,.56,.10,color('202b2c'),7);
 if(s.fire>0){m.box(a.x,floor+.53,a.z+.515,.64,.29,.03,color('ca6129'),5);m.cone(a.x-.18,floor+.53,a.z+.54,.12,0,.23,color('ffce63'),6,5);m.cone(a.x+.16,floor+.53,a.z+.54,.13,0,.24,color('fc9e42'),6,5)}
 m.box(a.x+.35,floor+.75,a.z+.57,.18,.06,.09,C.stone,7);
 m.cone(a.x,floor+1.15,a.z,.18,.18,3.9,iron,12,7);
 // Bed, mattress, blanket and pillow.
 for(let dx of [-.60,.60])for(let dz of [-.90,.90])m.box(b.x+dx,floor,b.z+dz,.16,.42,.16,C.woodDark,7);
 m.box(b.x,floor+.38,b.z,1.4,.20,2.1,C.wood,7);m.box(b.x,floor+.59,b.z,1.31,.20,1.96,color('d7cbb0'),7);m.box(b.x,floor+.78,b.z+.27,1.34,.09,1.32,color(s.bedUpgrade?'577063':'8b5946'),7);m.box(b.x,floor+.80,b.z-.71,.95,.13,.45,C.white,7);
 // Workbench and supplies, with tool props.
 for(let dx of [-.52,.52])for(let dz of [-.31,.31])m.box(c.x+dx,floor,c.z+dz,.14,.82,.14,C.woodDark,7);
 m.box(c.x,floor+.82,c.z,1.5,.12,.87,C.wood,7);m.box(c.x-.42,floor+.95,c.z,.33,.12,.10,C.stone,7);
 m.beam([c.x-.39,floor+.98,c.z+.05],[c.x+.20,floor+.98,c.z+.05],.035,C.woodDark);
 m.box(c.x+.35,floor+.95,c.z-.13,.25,.17,.29,color('767c74'),7);
 for(let i=0;i<3;i++)m.box(e.x,floor+.1+i*.55,e.z,1.55,.10,.64,C.wood,7);
 for(let dx of [-.72,.72])m.box(e.x+dx,floor,e.z,.09,1.65,.68,C.woodDark,7);
 for(let i=0;i<6;i++){let dx=-.54+(i%3)*.48,dy=Math.floor(i/3)*.55;m.cone(e.x+dx,floor+.22+dy,e.z,.14,.14,.25,color(i%2?'b79659':'9a9b80'),9,7)}
 for(let [i,has] of [s.shovel,s.hoe,s.rake].entries()){if(!has)continue;let xx=x+2.62-i*.25,zz=z+2.62,yy=floor;m.beam([xx,yy+.12,zz],[xx-.08,yy+1.5,zz-.10],.037,C.woodDark);if(i===0)m.box(xx,yy+.10,zz,.24,.31,.075,C.stone,7);else if(i===1)m.box(xx,yy+.12,zz,.31,.09,.16,C.stone,7);else{m.box(xx,yy+.19,zz,.37,.07,.09,C.stone,7);for(let j=0;j<5;j++)m.box(xx-.15+j*.075,yy+.08,zz,.026,.13,.05,C.stone,7)}}
 if(s.barrel)waterBarrel(m,p.barrel,floor);
 // A woven rug, cookware, a lantern and wall shelf make the room feel lived-in.
 m.box(x,floor+.006,z+.43,1.25,.025,2.15,color('8b5946'),7);for(let j=0;j<7;j++)m.box(x,floor+.034,z-.47+j*.3,1.15,.006,.055,color(j%2?'b6a480':'4a625b'),7);
 m.cone(a.x,floor+1.17,a.z,.20,.22,.23,color('4c5450'),10,7);m.cone(a.x,floor+1.40,a.z,.22,.22,.025,color('6f7469'),10,7);
 m.box(x-2.82,floor+1.9,z-.15,.34,.11,1.10,C.woodDark,7);m.cone(x-2.73,floor+2.02,z-.17,.11,.11,.25,lightOn38('cabin',s)?color('f9d99b'):color('575348'),8,lightOn38('cabin',s)?9:7);m.cone(x-2.73,floor+2.27,z-.17,.13,.11,.06,C.dark,8,7);
 if(s.wood>0&&!projectPosition('woodshed',s))woodPile(m,layoutActive38(s)?x+1.9:x-4.45,layoutActive38(s)?z-3.9:z-.9,s.wood);
 if(s.shelfUpgrade){m.box(e.x,floor+.12,e.z+.62,1.5,.65,.6,C.woodDark,7);m.box(e.x,floor+.77,e.z+.62,1.54,.10,.66,C.wood,7)}
}
function outdoorWorkbench(m){let x=world.camp.x+2.7,z=world.camp.z-2.1,y=height(x,z);for(let dx of [-.55,.55])for(let dz of [-.31,.31])m.box(x+dx,y,z+dz,.13,.75,.13,C.woodDark);m.box(x,y+.75,z,1.45,.13,.85,C.wood);m.box(x-.27,y+.88,z,.33,.13,.10,C.stone)}
function makeWorld(){
 worldGenerating39=true;let terrain=new Mesh(),forest=new Mesh(),decor=new Mesh(),water=new Mesh(),mountains=new Mesh();
 for(let x=-110;x<110;x+=2)for(let z=-110;z<110;z+=2){let cx=x+1,cz=z+1,d=Math.abs(cx-streamX(cz)),path=Math.abs(cx-pathX(cz))<1.65&&cz<2&&cz>-46;let col=d<4.6?shade(C.earth,C.stone,.25):shade(C.grass,C.moss,.5+.5*Math.sin(cx*.17+cz*.13));col=tint(col,range(.9,1.09));terrain.quad([x,height(x,z),z],[x+2,height(x+2,z),z],[x+2,height(x+2,z+2),z+2],[x,height(x,z+2),z+2],col,1)}
 for(let z=2;z>-46;z-=.8){let x=pathX(z),X=pathX(z-.8),w=1.05+.15*Math.sin(z*.5);let a=[x-w,height(x-w,z)+.025,z],b=[x+w,height(x+w,z)+.025,z],c=[X+w,height(X+w,z-.8)+.025,z-.8],d=[X-w,height(X-w,z-.8)+.025,z-.8];terrain.quad(a,b,c,d,tint(C.path,.97+.045*Math.sin(z*.75)),1)}
 for(let z=-110;z<110;z+=1.5){let x=streamX(z),X=streamX(z+1.5);water.quad([x-3.05,-.26,z],[x+3.05,-.26,z],[X+3.05,-.26,z+1.5],[X-3.05,-.26,z+1.5],tint(C.water,range(.88,1.12)),2)}
 for(let i=0;i<44;i++){let a=i*TAU/44,dist=range(131,206),x=Math.sin(a)*dist,z=Math.cos(a)*dist,r=range(23,47),h=range(16,49);let p=[x+range(-4,4),h,z+range(-4,4)],col=shade(color('667d82'),color('84999b'),random());for(let j=0;j<5;j++){let aa=j*TAU/5+a,bb=(j+1)*TAU/5+a,A=[x+Math.cos(aa)*r,-5,z+Math.sin(aa)*r],B=[x+Math.cos(bb)*r,-5,z+Math.sin(bb)*r],u=A.map((v,k)=>mix(v,p[k],.66)),v=B.map((v,k)=>mix(v,p[k],.66));mountains.quad(A,B,v,u,tint(col,range(.8,1.12)));mountains.tri(u,v,p,C.snow)}}
 for(let i=0;i<590;i++){let x=range(-105,105),z=range(-105,105),d=Math.abs(x-streamX(z));if(d<4.9||Math.hypot(x,z+5)<12||Math.hypot(x-30,z+38)<11||(Math.abs(x-pathX(z))<3.8&&z<3&&z>-46))continue;if(world.trees.some(t=>Math.hypot(x-t.x,z-t.z)<2.35))continue;let h=range(4.2,10.4);let t={id:'tree'+world.trees.length,type:'tree',name:'Spruce',x,z,r:.48,h};world.trees.push(t);let start=forest.v.length;spruce(forest,x,z,h);t.vertices=forest.v.slice(start);world.colliders.push(t)}
 // Hand-placed resources close to the starting clearing.
 for(let [x,z,h] of [[-10,-2,7.4],[11,-5,6.8],[-9,6,8.1],[3,11,7.2],[13,4,8.5],[-12,-14,7.5]]){let t={id:'tree'+world.trees.length,type:'tree',name:'Spruce',x,z,r:.50,h};world.trees.push(t);let start=forest.v.length;spruce(forest,x,z,h);t.vertices=forest.v.slice(start);world.colliders.push(t)}
 for(let i=0;i<1000;i++){let x=range(-100,100),z=range(-100,100);if(Math.abs(x-streamX(z))<4.6||Math.hypot(x,z+6)<5||Math.abs(x-pathX(z))<1.8&&z<2&&z>-46)continue;let y=height(x,z),h=range(.10,.35),c=tint(C.moss,range(.79,1.25));decor.tri([x-.095,y,z],[x+.075,y,z],[x+.06,y+h,z+.06],c,1);decor.tri([x,y,z-.10],[x,y,z+.1],[x-.055,y+h*.9,z+.04],c,1)}
 for(let i=0;i<100;i++){let z=range(-100,100),x=streamX(z)+(random()>.5?1:-1)*range(3.2,5.9);decor.rock(x,height(x,z),z,range(.2,.8),tint(C.stone,range(.7,1.1)))}
 for(let i=0;i<38;i++){let x=range(-93,93),z=range(-93,93);if(Math.hypot(x,z+6)<10||Math.abs(x-streamX(z))<4.4)continue;decor.rock(x,height(x,z),z,range(.32,1.25))}
 for(let i=0;i<19;i++){let x=i===0?7:range(-68,68),z=i===0?3:range(-68,68);if(Math.abs(x-streamX(z))<5||Math.hypot(x,z+6)<7)continue;let b={type:'berry',id:'berry'+i,name:'Berry patch',x,z};world.berries.push(b);for(let j=0;j<4;j++){let xx=x+range(-.6,.6),zz=z+range(-.6,.6),y=height(xx,zz);decor.cone(xx,y,zz,.48,.15,.52,color('586d46'),7,1);for(let k=0;k<5;k++)decor.cone(xx+range(-.3,.3),y+range(.3,.5),zz+range(-.3,.3),.06,.03,.07,color('665b87'),5)}}
 // Creek bridge, fishing spot, and a neighboring log house.
 let bz=-22,bx=streamX(bz);drawRiverBridge39(decor,bx,bz);
 cabin(decor,30,-41,true);person(decor,30,-35);let y=height(33,-37);decor.box(33,y,-37,1.25,.75,.9,C.woodDark);decor.box(33,y+.75,-37,1.38,.12,1.0,C.wood);
 const fish={type:'fish',name:'Creek fishing spot',id:'fish',x:streamX(0)+4.9,z:0};
 decor.box(fish.x,height(fish.x,fish.z),fish.z,.15,1.3,.15,C.woodDark);decor.box(fish.x,height(fish.x,fish.z)+1,fish.z,.8,.38,.12,C.wood);
 campfire(decor,world.fire.x,world.fire.z);
 for(let p of world.trapSites){let y=height(p.x,p.z);decor.box(p.x,y,p.z,.14,1.25,.14,C.woodDark);decor.box(p.x,y+.98,p.z,.72,.26,.13,color('b68b5a'));}
 let by=height(world.build.x,world.build.z);for(let dx of [-2.5,2.5])for(let dz of [-2.5,2.5])decor.box(world.build.x+dx,by,world.build.z+dz,.13,.5,.13,C.wood);
 for(let [x,z] of [[-38,-18],[26,21],[44,-27],[-43,40],[17,-65],[48,36]]){let a={type:'hunt',name:'Deer',id:'deer'+world.wildlife.length,x,z};world.wildlife.push(a)}
 const rsrc=rng(91235);let spots=[[-7,2],[8,1],[-12,-5],[-15,5],[10,-14],[21,-26],[-25,-12],[-39,9],[-42,-22],[36,-34],[-18,19],[8,22]];
 for(let i=0;i<45;i++){let z=-91+rsrc()*182;spots.push([streamX(z)+(rsrc()>.5?1:-1)*(4.5+rsrc()*2.8),z])}
 for(let [x,z] of spots){if(Math.abs(x-streamX(z))<3.3)continue;let t={x,z,type:'rock',id:'rock'+world.rocks.length,name:'Loose stones'};world.rocks.push(t);for(let i=0;i<5;i++){let dx=(rsrc()-.5)*1.5,dz=(rsrc()-.5)*1.3;decor.rock(x+dx,height(x+dx,z+dz),z+dz,.13+rsrc()*.30,tint(C.stone,.85+rsrc()*.25))}}
 for(let [x,z] of [[-5,6],[8,-11],[-13,-4],[15,-4],[-9,-18],[5,13],[20,10],[-33,-19]]){let t={x,z,type:'branch',id:'branch'+world.branches.length,name:'Fallen branches'};world.branches.push(t);for(let i=0;i<4;i++){let a=i*1.4+rsrc(),xx=x+Math.cos(a)*.64,zz=z+Math.sin(a)*.64;decor.beam([x,height(x,z)+.10,z],[xx,height(xx,zz)+.09,zz],.043,C.bark,5)}}
 // Denser underbrush, grass and fireweed close to the homestead.
 for(let i=0;i<1650;i++){let x=(rsrc()-.5)*96,z=(rsrc()-.5)*96;if(Math.abs(x-streamX(z))<3.8||Math.hypot(x,z+6)<8||Math.abs(x-pathX(z))<1.5&&z<2&&z>-46||Math.hypot(x-30,z+38)<6)continue;let y=height(x,z),h=.12+rsrc()*.32,a=rsrc()*TAU,c=tint(C.moss,.8+rsrc()*.55);for(let j=0;j<3;j++){let b=a+j*2.1;decor.tri([x-.06*Math.cos(b),y,z-.06*Math.sin(b)],[x+.06*Math.cos(b),y,z+.06*Math.sin(b)],[x+Math.sin(b)*h*.43,y+h,z-Math.cos(b)*h*.43],c,1)}if(i%23===0){decor.beam([x,y,z],[x,y+.57,z],.018,C.lightNeedles,4);for(let k=0;k<3;k++)decor.cone(x,y+.34+k*.075,z,.055,.018,.09,color('aa6a8f'),5,1)}}
 // Independent scenic pass: keep original tree/resource IDs and procedural placement stable for saved games.
 const scenic=rng(481926),rand=(a,b)=>a+(b-a)*scenic();
 function birch(mesh,x,z,h){let y=height(x,z),pale=color('d5d2bc'),trunk=h*.037;mesh.cone(x,y,z,trunk,trunk*.45,h*.89,pale,8,11);for(let j=0;j<9;j++){let yy=y+h*(.08+j*.09),ang=rand(0,TAU);mesh.beam([x+Math.cos(ang)*trunk*.82,yy,z+Math.sin(ang)*trunk*.82],[x+Math.cos(ang+.6)*trunk,yy+.045,z+Math.sin(ang+.6)*trunk],.028,C.dark,4)}for(let j=0;j<6;j++){let ang=j*2.39,by=y+h*(.4+j*.073),rr=h*(.20-j*.018),bx=x+Math.cos(ang)*rr,bz=z+Math.sin(ang)*rr,ey=by+h*.21;mesh.beam([x,by,z],[bx,ey,bz],trunk*.36,pale,6);let lr=h*(.20-j*.012),col=shade(color('557b42'),color('9aaf57'),scenic());birchCrown(mesh,bx,ey,bz,lr,col,ang)}}
 for(let i=0;i<60;i++){let x=rand(-72,72),z=rand(-72,72);if(Math.abs(x-streamX(z))<5.5||Math.hypot(x,z+5)<12||Math.hypot(x-30,z+38)<11||Math.abs(x-pathX(z))<4&&z<3&&z>-46||world.trees.some(t=>Math.hypot(x-t.x,z-t.z)<2.8))continue;let h=rand(4.8,7.9),t={id:'tree'+world.trees.length,type:'tree',name:'Birch',x,z,r:.35,h};let start=forest.v.length;birch(forest,x,z,h);t.vertices=forest.v.slice(start);world.trees.push(t);world.colliders.push(t)}
 // Gravel bars, scattered driftwood and willow/reed clumps distinguish the creek bank from the forest.
 for(let i=0;i<190;i++){let z=rand(-95,95),x=streamX(z)+(scenic()>.5?1:-1)*rand(3.15,5.2);if(Math.abs(z+22)<3||Math.abs(z)<3)continue;let y=height(x,z);decor.rock(x,y,z,rand(.12,.35),tint(C.stone,rand(.68,1.2)));if(i%3===0){let h=rand(.24,.62);for(let q=0;q<4;q++){let a=rand(0,TAU);decor.tri([x-.035,y,z],[x+.035,y,z],[x+Math.cos(a)*.17,y+h,z+Math.sin(a)*.17],color('8c9758'),1)}}if(i%21===0){let a=rand(0,TAU),xx=x+Math.cos(a)*1.15,zz=z+Math.sin(a)*1.15;decor.beam([x,y+.12,z],[xx,height(xx,zz)+.12,zz],.12,color('887d65'),7)}}
 // Trail stones and wayposts.
 for(let i=0;i<75;i++){let z=rand(-44,0),x=pathX(z)+(scenic()>.5?1:-1)*rand(1.3,1.7);decor.rock(x,height(x,z),z,rand(.055,.16),tint(C.stone,rand(.75,1.15)))}
 for(let z of [-15,-35]){let x=pathX(z)+1.7,y=height(x,z);decor.box(x,y,z,.15,1.45,.15,C.woodDark);decor.box(x,y+1.12,z,.78,.26,.13,C.wood)}
 addFrontierWorld(terrain,forest,decor,water);addRegionalTerrain(terrain,forest,decor,water,mountains);scenicDetail(decor,mountains);drawRiverDetails(decor);drawMeadow(decor);wildernessDetail(decor);placeForage();worldGenerating39=false;return {terrain,forest,decor,water,mountains,fish}
}
// Independent scenery pass: no changes to resource IDs, elevations or collisions.
function scenicDetail(m,mountains){
 const q=rng(820447),r=(a,b)=>mix(a,b,q());
 for(let i=0;i<1250;i++){let x=r(-87,87),z=r(-87,87),y=height(x,z);if(y<.03||waterHere(x,z)||dist({x,z},world.camp)<10||dist({x,z},world.neighbor)<9||world.trees.some(t=>dist({x,z},t)<.65)||z>-46&&z<3&&Math.abs(x-pathX(z))<2.2)continue;let h=r(.18,.58),c=shade(color('435a32'),color('879555'),q());for(let k=0;k<5;k++){let a=k*2.4+r(-.15,.15),dx=Math.cos(a),dz=Math.sin(a),b=[x,y+.02,z],tip=[x+dx*h*.66,y+h*r(.65,1.0),z+dz*h*.66],mid=[x+dx*h*.38,y+h*.66,z+dz*h*.38];m.tri(b,[mid[0]-dz*h*.14,mid[1],mid[2]+dx*h*.14],tip,c,12);m.tri(b,tip,[mid[0]+dz*h*.14,mid[1],mid[2]-dx*h*.14],tint(c,1.12),12)}}
 frontierRidges(mountains);surveyTrailMesh(m);
}
// Small gravel bars and sedge tufts are decorative, not harvest nodes or
// obstacles. A separate seed keeps resource positions and old saves stable.
function drawRiverDetails(m){
 const q=rng(782632),r=(a,b)=>mix(a,b,q());
 const palette=['6f7970','8b8978','626e6a','a49a82','827266','7a8a84'].map(color);
 function pebble(x,z,y,w,l,h,col){
  let a=q()*TAU,ca=Math.cos(a),sa=Math.sin(a);
  const p=(i,rad,d)=>{let t=i*TAU/7,u=w*Math.cos(t)*rad,v=l*Math.sin(t)*rad;return [x+u*ca-v*sa,y+d,z+u*sa+v*ca]};
  for(let k=0;k<7;k++){m.quad(p(k,1,0),p(k+1,1,0),p(k+1,.68,h*.71),p(k,.68,h*.71),tint(col,.82),10);m.tri(p(k,.68,h*.71),p(k+1,.68,h*.71),[x+.025,y+h,z],col,10)}
 }
 for(let i=0;i<135;i++){
  let z=r(-104,104),side=q()>.5?1:-1,lane=side*r(.8,2.25),x=streamX(z)+lane;
  if(Math.abs(z+22)<2.2)continue;
  for(let j=0;j<3;j++){
   let zz=z+r(-.9,.9),xx=streamX(zz)+lane+r(-.23,.23),yy=height(xx,zz);
   if(yy>-.40||Math.abs(xx-streamX(zz))>2.4)continue;
   let w=r(.08,.27);pebble(xx,zz,yy+.016,w,w*r(.65,1.48),r(.045,.15),palette[Math.floor(q()*palette.length)]);
  }
 }
 for(let i=0;i<85;i++){
  let z=r(-108,108),x=streamX(z)+(q()>.5?1:-1)*r(3.4,4.25),y=height(x,z);
  if(Math.abs(z+22)<3||Math.abs(z)<3||y<-.17)continue;
  let col=shade(color('617044'),color('9c9d65'),q());
  for(let j=0;j<6;j++){
   let angle=r(0,TAU),dx=Math.cos(angle),dz=Math.sin(angle),h=r(.25,.65),spread=r(.12,.36);
   let a=[x+dx*.035,y,z+dz*.035],b=[x+dx*spread*.5,y+h*.55,z+dz*spread*.5],c=[x+dx*spread,y+h,z+dz*spread];
   m.tri([a[0]-dz*.024,a[1],a[2]+dx*.024],[b[0]+dz*.019,b[1],b[2]-dx*.019],c,col,12);
   m.tri([a[0]+dz*.024,a[1],a[2]-dx*.024],c,[b[0]-dz*.019,b[1],b[2]+dx*.019],tint(col,.84),12);
  }
 }
}
function solarVector(hour,day){let d=solarSchedule(day),a=(hour-d.noon)*PI/12,cd=Math.cos(d.decl),sd=Math.sin(d.decl);return [-cd*Math.sin(a),Math.sin(SUN_LAT)*sd+Math.cos(SUN_LAT)*cd*Math.cos(a),-(Math.cos(SUN_LAT)*sd-Math.sin(SUN_LAT)*cd*Math.cos(a))]}
class Renderer{
 constructor(canvas){
  this.canvas=canvas;
  const compatible=typeof window!=='undefined'&&new URLSearchParams(window.location?.search||'').get('graphics')==='compat';
  const options={alpha:true,depth:true,preserveDrawingBuffer:false};
  let gl=null;
  // Try a cheaper WebGL context automatically if the normal one cannot be allocated.
  for(const antialias of (compatible?[false]:[true,false])){
   try{gl=canvas.getContext('webgl',{...options,antialias,failIfMajorPerformanceCaveat:false})||canvas.getContext('experimental-webgl',{...options,antialias,failIfMajorPerformanceCaveat:false})}catch{}
   if(gl){this.compatible=compatible||!antialias;break}
  }
  if(!gl)throw new Error('WebGL context could not be created');
  this.gl=gl;this.derivatives=!!gl.getExtension('OES_standard_derivatives');
  let vs=`attribute vec3 aPos;attribute vec3 aColor;attribute float aKind;uniform highp vec3 uEye,uForward;uniform vec3 uRight,uUp;uniform float uAspect,uWaterRise,uZoom;uniform mediump float uSnow,uDay,uTime;varying mediump vec3 vColor,vBase;varying mediump float vDepth,materialId;varying highp vec3 vPos;void main(){vec3 pos=aPos;if(aKind==2.0)pos.y+=uWaterRise;
 if(aKind==5.0){
  float flicker=sin(aPos.x*23.+aPos.z*6.7+uTime*10.);
  pos.x+=.022*flicker;pos.y+=.022*flicker+.019*cos(aPos.z*21.-uTime*8.);
 }
 if(aKind==3.0||aKind==8.0||aKind==12.0||aKind==20.0){
  float wind=sin(.7*uTime+pos.x*.49+pos.z*.28)+.33*sin(2.2*uTime-pos.x);
  pos.x+=wind*((aKind==12.0||aKind==20.0)?.018:.047);
 }vec3 d=pos-uEye;float depth=dot(d,uForward);float x=dot(d,uRight),y=dot(d,uUp);gl_Position=vec4(x*uZoom/(uAspect*0.79),y*uZoom/0.79,depth*1.00025-.200025,depth);vec3 c=aColor;if(aKind==1.0)c=mix(c,vec3(.8,.85,.86),uSnow*.91);if(aKind==3.0)c=mix(c,vec3(.68,.75,.73),uSnow*.48);if(aKind==4.0)c=mix(c,vec3(.76,.82,.83),uSnow*.94);if(aKind==2.0)c=mix(c,vec3(.59,.71,.73),uSnow*.53);vBase=c;vColor=c*mix(.22,1.,uDay);if(aKind==5.0||aKind==9.0)vColor=c;vDepth=depth;materialId=aKind;vPos=aPos;}`;
  let fs=`precision highp float;varying mediump vec3 vColor,vBase;varying mediump float vDepth,materialId;varying highp vec3 vPos;uniform vec3 uFog,uSun,uEmber;uniform sampler2D uShade;uniform float uOver,uStorm;uniform mediump float uTime,uDay,uSnow,uAutumn;uniform highp vec3 uEye,uForward;uniform highp vec4 uRoom;uniform highp float uRoomFloor;uniform float uInterior,uFire,uFlashlight;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}void main(){
 // WebGL 1 interpolates even constant per-face attributes. Round once so
 // edge pixels and smoke stay on the right shading path at every angle.
 float vKind=floor(materialId+.5);vec3 c=vColor;float waterOpacity=.68;
${woodSmokeShader}
${fieldWeatherShader}
${wildernessSurfaceShader}
if(vKind==12.0&&uSnow>.48)discard;if(vKind==12.0)c*=.78+.36*noise(vPos.xz*18.);if(vKind==13.0){float fur=noise(vec2((vPos.x+vPos.z)*24.,vPos.y*42.));c*=.76+.40*fur;}
${rockFaceShader}
if(vKind==8.0){if(uSnow>.7)discard;c=mix(c,vec3(.76,.48,.12)*max(.30,uDay),uAutumn*.82);c*=.84+.25*noise(vPos.xz*12.+vPos.y*3.);}if(vKind==1.0){float broad=noise(vPos.xz*.27);float n=noise(vPos.xz*2.4)*.6+noise(vPos.xz*11.)*.4;float grain=noise(vPos.xz*31.);float grit=smoothstep(.67,.90,grain)*(1.-uSnow*.71)*(1.-smoothstep(8.,38.,vDepth));float stone=smoothstep(14.,35.,vPos.y);vec3 earth=mix(vec3(.78,.85,.64),vec3(1.18,1.10,.85),broad);vec3 snow=mix(vec3(.78,.85,.92),vec3(1.06,1.07,1.08),broad);c*=mix(earth,snow,max(uSnow,stone*.65))*(.80+.35*mix(n,.5,smoothstep(14.,60.,vDepth)*.76)+.09*grit);c+=vec3(.025,.029,.026)*grit*max(.22,uDay);}if(vKind==3.0){float n=noise(vPos.xz*15.+vPos.y*vec2(2.,7.));c*=.72+n*.50;}if(vKind==7.0){float grain=noise(vec2((vPos.x+vPos.z)*3.,vPos.y*40.));c*=.76+.37*grain;}if(vKind==10.0){float n=noise(vPos.xz*8.+vPos.y*7.);float seam=smoothstep(.76,.94,noise(vPos.xz*3.+vPos.y*19.));c*=.70+.46*n;c+=vec3(.06,.055,.04)*seam*max(.22,uDay);}if(vKind==11.0){float bark=noise(vec2((vPos.x+vPos.z)*24.,vPos.y*1.7));c*=.65+.53*bark;}if(vKind==2.0&&uSnow>.7){float frost=noise(vPos.xz*4.)*.6+noise(vPos.xz*15.)*.4;c=mix(c,vec3(.76,.83,.87)*max(.22,uDay),.52);c*=.80+.31*frost;float crack=pow(1.-abs(sin(vPos.x*2.1+sin(vPos.z*1.6)*2.0)),26.);c-=vec3(.12,.10,.07)*crack;}else if(vKind==2.0){float wave=sin(vPos.z*12.+sin(vPos.x*4.)*1.5+uTime*2.)*sin(vPos.x*15.+uTime);c+=vec3(.029,.043,.05)*wave;float ripple=pow(max(0.,sin(vPos.z*6.+vPos.x*1.2+uTime*1.6)),12.);float current=pow(max(0.,sin(vPos.z*3.5+sin(vPos.x*2.)*2.-uTime*.8)),19.);vec3 V=normalize(uEye-vPos);float fres=pow(1.-max(0.,V.y),3.);vec3 N=normalize(vec3(.12*sin(vPos.x*7.+uTime),1.,.12*cos(vPos.z*8.-uTime*1.8)));float sun=pow(max(0.,dot(reflect(-uSun,N),V)),40.)*max(0.,uSun.y)*(1.-uOver*.8);vec3 sky=mix(uFog,vec3(.163,.388,.615)*uDay,smoothstep(.02,.78,reflect(-V,N).y)*(1.-uOver));c=mix(c,sky,.14+fres*.61);c+=vec3(.06,.09,.10)*ripple+vec3(.03,.045,.06)*current+sun*vec3(.80,.63,.32);float channel=-24.+6.*sin(vPos.z*.075)+2.*cos(vPos.z*.16);float edge=smoothstep(1.9,2.9,abs(vPos.x-channel))*(1.-smoothstep(3.,4.,abs(vPos.x-channel)));float pool=.5+.5*cos(vPos.z*.112+sin(vPos.z*.046)*1.8);float inCreek=1.-smoothstep(3.1,3.3,abs(vPos.x-channel));float riffle=(1.-pool)*inCreek;
float seam=smoothstep(.68,.94,noise(vec2(vPos.x*4.,vPos.z*2.3-uTime*(.45+riffle*.65))));
float foam=smoothstep(.72,.95,noise(vec2(vPos.x*4.,vPos.z*3.-uTime*.65)));
c+=vec3(.11,.15,.14)*foam*edge+vec3(.045,.072,.067)*seam*riffle;
c=mix(c,vec3(.11,.23,.21)*max(.22,uDay),pool*inCreek*.12);
float glint=pow(max(0.,sin(vPos.x*17.+vPos.z*4.-uTime*2.8)),28.)*smoothstep(.55,.88,noise(vPos.xz*1.8));
c+=vec3(.048,.070,.065)*glint*(.35+riffle*.65);
waterOpacity=clamp(.32+fres*.29+pool*inCreek*.10+riffle*.045-edge*.13,.25,.76);}
${frontierSurfaceShader}
LIGHTING_PASS
${groundLightShader}
 float room=0.;if(uInterior>.5){vec2 edge=abs(vPos.xz-uRoom.xy);room=step(edge.x,uRoom.z)*step(edge.y,uRoom.w)*step(uRoomFloor-.12,vPos.y)*step(vPos.y,uRoomFloor+5.);if(room>.5){float d=length(vec3(vPos.xz-uRoom.xy,vPos.y-(uRoomFloor+2.5)));float warm=.78+.23*(1.-smoothstep(0.,5.2,d));vec3 lamp=vBase*vec3(1.26,1.10,.88)*warm+vec3(.035,.024,.012);if(uFire>.5)lamp+=vec3(.042,.018,.003)*(.85+.15*sin(uTime*5.));c=max(c,lamp*clamp(length(c)/max(length(vColor),.01),.66,1.16));}}
 float beam=0.;if(uFlashlight>.5){vec3 ray=vPos-uEye;float meters=length(ray);float aim=dot(ray/max(meters,.001),uForward);float spill=smoothstep(.85,.965,aim);float core=smoothstep(.935,.993,aim);beam=(.36*spill+.64*core)*(1.-smoothstep(8.,37.,meters));vec3 lit=vBase*vec3(1.22,1.24,1.16)+vec3(.025,.028,.025);c=mix(c,max(c,lit),clamp(beam*(1.05-.35*uDay),0.,1.));}
 float f=clamp((vDepth-15.)/(uOver>.5?135.:230.),0.,vKind==14.0?.555:.91);f=f*f*(3.-2.*f);if(vKind==5.0||vKind==9.0)f*=.2;f*=1.-beam*.7;f=mix(f,max(f,smoothstep(3.,40.+5.*sin(uTime*.82),vDepth)),uStorm);gl_FragColor=vec4(mix(c,uFog,f),vKind==2.0&&uSnow<.7?waterOpacity:1.);}`;
  fs=fs.replace('LIGHTING_PASS',this.derivatives?'if(vKind!=2.0&&vKind!=5.0&&vKind!=9.0&&vKind!=14.0){vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));if(dot(n,uEye-vPos)<0.)n=-n;float diffuse=max(0.,dot(n,uSun));c*=mix(1.,.80+.42*diffuse,max(0.,uSun.y)*(1.-uOver*.75)*uDay);c*=mix(vec3(1.),vec3(1.11,.99,.88),max(0.,1.-uSun.y*3.)*uDay*(1.-uOver)*.22);}':'');if(this.derivatives)fs='#extension GL_OES_standard_derivatives : enable\n'+fs;
  const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);this.p=p;this.a={};for(let name of ['aPos','aColor','aKind']){this.a[name]=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(this.a[name])}this.u={};for(let name of ['uEye','uRight','uUp','uForward','uAspect','uZoom','uSnow','uDay','uTime','uFog','uInterior','uFire','uAutumn','uWaterRise','uFlashlight','uRoom','uRoomFloor','uSun','uOver','uEmber','uShade','uStorm'])this.u[name]=gl.getUniformLocation(p,name);let skyVs='attribute vec2 pos;varying vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,1.,1.);}';
  let skyFs=valleySky;
  this.sky=gl.createProgram();gl.attachShader(this.sky,shader(gl.VERTEX_SHADER,skyVs));gl.attachShader(this.sky,shader(gl.FRAGMENT_SHADER,skyFs));gl.linkProgram(this.sky);if(!gl.getProgramParameter(this.sky,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.sky));this.skyPos=gl.getAttribLocation(this.sky,'pos');this.skyU=Object.fromEntries(['right','up','forward','sun','fog','aspect','zoom','day','over','time','storm'].map(n=>[n,gl.getUniformLocation(this.sky,n)]));this.skyBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);this.static=makeWorld();prepareSight(this.static);this.buffers=Object.fromEntries(['terrain','forest','decor','water','mountains'].map(k=>[k,(['forest','decor'].includes(k)?this.chunkBuffers(this.static[k]):this.buffer(this.static[k]))]));this.dynamic=null;this.lastKey='';this.lastForest='';
 }
 buffer(mesh){let gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),gl.STATIC_DRAW);return {b,count:mesh.v.length/7}}
 chunkBuffers(mesh){return spatialChunks(mesh).map(({v,x,y,z,r})=>({...this.buffer({v}),x,y,z,r}))}
 rebuild(s){let stage=id=>{let ago=s.day-(s.felled[id]-1);return ago>=120?2:1},cut=Object.keys(s.felled||{}).sort().map(id=>id+':'+stage(id)).join(',');if(cut!==this.lastForest){this.lastForest=cut;let f=new Mesh();for(let t of world.trees){if(s.felled?.[t.id]){f.cone(t.x,height(t.x,t.z),t.z,t.h*.039,t.h*.031,.36,C.bark,7);if(stage(t.id)===2){let xx=t.x+.30,zz=t.z+.34,y=height(xx,zz);f.cone(xx,y,zz,.07,.02,1.1,C.bark,6);for(let j=0;j<3;j++)f.cone(xx,y+.2+j*.27,zz,.38-j*.10,.01,.62,C.lightNeedles,8,3)}}else for(let i=0;i<t.vertices.length;i++)f.v.push(t.vertices[i]);}for(let b of this.buffers.forest)this.gl.deleteBuffer(b.b);this.buffers.forest=this.chunkBuffers(f);}
 let k=[JSON.stringify(s.riverDocks39),JSON.stringify(s.riverLandings39),JSON.stringify(s.layout38),JSON.stringify(s.lights38),Math.min(5,Math.ceil((s.homeAccess?s.boards:s.homeStock.boards)/10)),JSON.stringify(s.improvements),s.fenceOpen,s.sawmill,JSON.stringify(s.birchTaps),...s.trailFires.map(f=>[f.id,!!f.fire,!!f.pot].join('/')),s.packFrame,s.freightSled,s.sledHitched,...fieldEntries().map(h=>h.id+':'+bagMass(h.bags)),s.cabin,s.barrel,Math.min(4,Math.ceil(s.wood/6)),s.smoke,!!s.smoking,s.garden,s.harvest,s.cellar,s.fire>0,s.bedUpgrade,s.shelfUpgrade,s.shovel,s.hoe,s.rake,s.soilPrepared,s.iceHoleDay===s.day,s.season,s.day,JSON.stringify(s.projects),!!s.greenCrop,JSON.stringify(Object.entries(s.remoteCamps).map(([id,c])=>[id,c.stage,c.fire>0,!!c.fireRing,!!c.cellar,!!c.smoker,!!c.smoking])),JSON.stringify(s.iceHoles),...Object.keys(s.trapline||{}),...Object.keys(s.carcasses||{}).sort(),...world.wildlife.map(a=>s.used[a.id]===s.day)].join(',');if(k===this.lastKey)return;this.lastKey=k;let m=new Mesh();if(!s.cabin){tent(m,world.camp.x,world.camp.z);outdoorWorkbench(m)}else homeCabin(m,s);if(s.smoke)drawHomeSmokehouse(m,world.smoke.x,world.smoke.z,!!s.smoking);if(s.garden&&!s.harvest)garden(m,world.garden.x,world.garden.z,s.gardenDay!==null&&s.day-s.gardenDay>=6);else if(s.soilPrepared||s.harvest){let x=world.garden.x,z=world.garden.z,y=height(x,z);m.box(x,y+.015,z,4.3,.12,4.1,C.earth,1);for(let i=0;i<4;i++)m.box(x-1.5+i,y+.12,z,.58,.10,3.75,tint(C.earth,.88),1)}if(s.cellar)drawCellar(m,world.cellar.x,world.cellar.z);if(s.fire>0&&!s.cabin)flames(m,world.fire.x,world.fire.z);if(s.season===2&&s.iceHoleDay===s.day){let x=streamX(0)+1.7,z=0;m.cone(x,-.275,z,.7,.7,.035,color('253f4e'),14,0);m.cone(x,-.228,z,.49,.49,.008,color('233a46'),14,0)}for(let [i,p] of world.trapSites.entries())if(s.trapline?.['trap'+i]){let y=height(p.x,p.z);m.box(p.x+.6,y+.04,p.z,.55,.09,.44,C.stone);m.beam([p.x+.35,y+.15,p.z-.2],[p.x+.85,y+.15,p.z+.2],.045,C.woodDark)}for(let h of fieldEntries())drawFieldBags(m,h.x,h.z,bagMass(h.bags)/100);drawHaulingGear(m,s);renderFrontierProjects(m,s);remoteGeometry(m,s);
 for(let f of s.trailFires)drawTrailHearth(m,f.x,f.z,f.fire>0,!!f.pot);
 drawSpringStructures(m,s);drawLumber37(m,s);drawLayout38(m,s);drawDocks39(m,s);if(this.dynamic)this.gl.deleteBuffer(this.dynamic.b);this.sightDynamic=m.v;this.dynamic=this.buffer(m)}
 draw(cam,s,t){this.sightCamera={...cam};this.rebuild(s);if(!this.animals||t-(this.animalsAt??-1)>.11){this.animalsAt=t;let m=new Mesh();this.sightAnimals=[];this.sightVertices=m.v;for(let a of world.wildlife){let c=s.carcasses[a.id];if(dist(cam,c&&Number.isFinite(c.x)&&Number.isFinite(c.z)?c:a)>105)continue;let start=m.v.length;if(c)wildlifeGeometry(m,{...a,x:c.x??a.x,z:c.z??a.z},true,t);else if(wildlifeAvailable(a,s))wildlifeGeometry(m,a,false,t);if(start<m.v.length)this.sightAnimals.push({a,x:a.x,z:a.z,start,end:m.v.length,down:!!c});if(!c&&wildlifeAvailable(a,s))drawFamily(m,a,s,t)}for(let b of boats39(s))if(dist(cam,b)<100)drawCanoe(m,b,s,t);if(towing()&&!interiorLighting(cam.x,cam.z,s))drawTowedSled(m,s,cam,t,Math.min(180,Math.max(carriedGame(),actualMass()-4000,0)/100));if(this.animals)this.gl.deleteBuffer(this.animals.b);this.animals=this.buffer(m)}let gl=this.gl,c=this.canvas,dpr=Math.min(window.devicePixelRatio||1,this.compatible? .85:1.20),w=Math.floor(c.clientWidth*dpr),h=Math.floor(c.clientHeight*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);let yaw=cam.yaw,pitch=cam.pitch,cp=Math.cos(pitch),sp=Math.sin(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);
 let room=interiorLighting(cam.x,cam.z,s),day=seasonalDaylight(s.hour,s.day),snow=s.season===2?Math.max(.80,Math.min(1,s.snowpack/22)) :Math.min(.60,s.snowpack/25),over=s.weather.includes('Rain')||s.weather.includes('Snow')||s.weather.includes('storm');if(over)day*=.82;const storm=/storm|blizzard/i.test(s.weather)?1:s.weather==='Fog'?.76:0;
 let fog=shade([.09,.15,.19],[.64,.73,.75],day);if(over)fog=shade(fog,[.47,.53,.55],.31);
 let sun=solarVector(s.hour,s.day),right=[cy,0,sy],forward=[sy*cp,sp,-cy*cp],up=[-sy*sp,cp,cy*sp];gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.useProgram(this.sky);for(let loc of Object.values(this.a))gl.disableVertexAttribArray(loc);gl.enableVertexAttribArray(this.skyPos);gl.bindBuffer(gl.ARRAY_BUFFER,this.skyBuffer);gl.vertexAttribPointer(this.skyPos,2,gl.FLOAT,false,0,0);for(let [n,v] of Object.entries({right,up,forward,sun,fog}))gl.uniform3fv(this.skyU[n],v);for(let [n,v] of Object.entries({aspect:w/Math.max(1,h),zoom:surveyZoom(),day,over:over?1:0,time:t,storm}))gl.uniform1f(this.skyU[n],v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(this.skyPos);for(let loc of Object.values(this.a))gl.enableVertexAttribArray(loc);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 gl.useProgram(this.p);
 bindForestShadows(this,s,sun);
 const stacks=chimneyPoints(s,cam);
 gl.uniform4fv(this.u.uRoom,room?[room.x,room.z,room.hx,room.hz]:[0,0,0,0]);for(let [n,v] of Object.entries({uEye:[cam.x,eyeGround(cam.x,cam.z,s)+1.7+cam.bob+(cam.jump||0),cam.z],uRight:[cy,0,sy],uForward:[sy*cp,sp,-cy*cp],uUp:[-sy*sp,cp,cy*sp],uFog:fog,uSun:sun,uEmber:stacks[0]?.light||[0,-999,0]}))gl.uniform3fv(this.u[n],v);for(let [n,v] of Object.entries({uAspect:w/Math.max(1,h),uZoom:surveyZoom(),uWaterRise:s.season===2?0:s.creekRise||0,uSnow:snow,uDay:day,uTime:t,uInterior:room?1:0,uFire:room?.fire?1:0,uRoomFloor:room?.y??0,uFlashlight:s.flashlight?1:0,uAutumn:s.season===1?1:0,uStorm:storm,uOver:over?1:0}))gl.uniform1f(this.u[n],v);
 const viewCam={...cam,eyeY:eyeGround(cam.x,cam.z,s)+1.7+cam.bob+(cam.jump||0)};
 for(let obj of [this.buffers.mountains,this.buffers.terrain,...this.buffers.forest.filter(o=>chunkVisible(o,viewCam,w/Math.max(1,h))),...this.buffers.decor.filter(o=>chunkVisible(o,viewCam,w/Math.max(1,h))),this.dynamic,forageBuffer(this,s),trailBuffer(this,s,cam),softTracks.buffer(this,s,cam),this.animals,salmonBuffer(this,s,cam,t),this.buffers.water]){if(!obj)continue;let water=obj===this.buffers.water&&s.season!==2;if(water){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}gl.bindBuffer(gl.ARRAY_BUFFER,obj.b);gl.vertexAttribPointer(this.a.aPos,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(this.a.aColor,3,gl.FLOAT,false,28,12);gl.vertexAttribPointer(this.a.aKind,1,gl.FLOAT,false,28,24);gl.drawArrays(gl.TRIANGLES,0,obj.count);if(water)gl.disable(gl.BLEND)}
 drawWoodSmoke(this,stacks,t,right,up,over);
 fieldWeatherBatch(this,s,cam,t,right,up,forward,room,stacks);
 }
}
// Earth-banked hatch. The sod and vent cap pick up the seasonal snow shader.
function drawCellar(m,x,z,compact=false){
 const y=height(x,z),k=compact?.62:1;
 const pt=(dx,h,dz)=>[x+dx*k,y+h*k,z+dz*k];
 const box=(dx,h,dz,w,r,d,c,kind=7)=>m.box(...pt(dx,h,dz),w*k,r*k,d*k,c,kind);
 const pipe=(dx,h,dz,r,R,t,c,kind=0)=>m.cone(...pt(dx,h,dz),r*k,R*k,t*k,c,8,kind);
 const rim=(a,b,h,t)=>[[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]].map(([u,v])=>pt(u,h,v));
 const foot=rim(1.39,1.33,-.25,.34),bank=rim(1.19,1.13,.37,.29),sod=rim(.99,.96,.57,.17);
 const roof=pt(0,.57,0),grass=shade(C.moss,C.grass,.44);
 for(let i=0;i<8;i++){
  let j=(i+1)%8;
  m.quad(foot[i],bank[i],bank[j],foot[j],tint(C.earth,.84+.06*(i%3)),1);
  m.quad(bank[i],sod[i],sod[j],bank[j],tint(grass,.95+.06*(i%3)),1);
  m.tri(sod[i],roof,sod[j],grass,1);
 }
 const iron=color('38403d'),hardware=color('a6a595'),cx=-.11;
 box(cx,.46,0,1.56,.215,1.7,C.woodDark);
 box(cx,.67,0,1.37,.018,1.53,color('342b23'));
 for(let i=0;i<7;i++)box(cx+(i-3)*.19,.685,0,.179,.062,1.49,tint(C.wood,[.94,1.13,.97,.87,1.03,.92,1.09][i]));
 // Strap hinges with peened heads and a raised forged pull.
 for(let side of [-1,1]){
  let u=cx+side*.38;
  box(u,.746,-.486,.09,.024,.52,iron,0);
  m.beam(pt(u-.10,.759,-.734),pt(u+.10,.759,-.734),.036*k,C.roof,6);
  for(let dz of [-.615,-.31])pipe(u,.768,dz,.021,.015,.012,hardware);
  box(cx+side*.154,.746,.515,.095,.022,.134,iron,0);
  box(cx+side*.154,.764,.515,.036,.091,.04,C.roof,0);
 }
 box(cx,.85,.515,.35,.036,.044,hardware,0);
 pipe(.8,.55,-.6,.145,.104,.085,iron);
 pipe(.8,.63,-.6,.087,.087,.485,C.roof);
 pipe(.8,1.109,-.6,.099,.099,.098,color('222928'));
 pipe(.8,1.204,-.6,.176,.042,.081,C.roof,4);
}
// Cedar smoking cabinet on a fieldstone firebox, facing +z.
function drawRemoteSmoker(m,x,z,active=false){
 const y=height(x,z),pt=(u,v,w)=>[x+u-.095,y+v,z+w];
 const block=(u,v,w,a,b,d,c,kind=7)=>m.box(...pt(u,v,w),a,b,d,c,kind);
 const coal=color('292620'),iron=color('414542'),split=color('d8a76c');
 const pole=(a,b,r,c)=>m.beam(pt(...a),pt(...b),r,c,6,7);
 // Dark recessed throat with staggered masonry and a lintel.
 block(0,-.20,-.11,1.26,.81,.91,tint(C.stone,.62),10);
 block(0,.09,.35,.68,.43,.06,coal,10);
 if(active){
  block(0,.13,.415,.56,.081,.07,color('e4571e'),5);
  for(let i=-2;i<=2;i++){
   let a=i*.104;
   m.tri(pt(a-.081,.19,.45),pt(a+.08,.19,.45),pt(a+.03,.431-.061*Math.abs(i),.40),color('fb7124'),5);
   m.tri(pt(a-.042,.18,.46),pt(a+.06,.18,.46),pt(a-.016,.34-.04*Math.abs(i),.44),color('ffda73'),5);
  }
 }
 for(let side of [-1,1]){
  for(let j=0;j<3;j++)block(.486*side,j?j*.18:-.18,.429,.31+(j%2)*.06,j?.176:.356,.255+.019*j,tint(C.stone,.76+.12*((j+side+1)%3)),10);
  pole([.20*side,.19,.39],[.16*side,.17,.64],.068,C.bark);
 }
 block(0,.515,.448,1.32,.114,.3,tint(C.stone,1.08),10);
 block(0,.604,0,1.37,.079,1.16,C.woodDark);
 // Charred inner boards and four peeled-log uprights.
 block(0,.68,-.493,1.1,1.17,.09,coal);
 for(let side of [-1,1]){
  for(let j=0;j<6;j++)block(.559*side,.68+.195*j,0,.107,.19,.99,tint(C.wood,.79+.09*(j%3)));
  for(let dz of [-.495,.495])pole([.565*side,.62,dz],[.565*side,1.956+.23*dz,dz],.078,C.woodDark);
  m.quad(pt(side*.60,1.84,-.52),pt(side*.60,1.84,.52),pt(side*.60,2.07,.52),pt(side*.60,1.845,-.52),C.woodDark,7);
 }
 block(0,1.823,.51,1.28,.216,.13,C.wood);
 block(0,.666,.505,1.23,.145,.123,tint(C.wood,.88));
 pole([-.59,1.68,.315],[.59,1.68,.315],.034,split);
 // Strips fold over the crossbar and taper to uneven, curled ends.
 if(active)for(let i=0;i<5;i++){
  let u=(i-2)*.185,h=[1.04,.93,1.085,.958,1.015][i],w=.065+.007*(i%2),lean=(i%3-1)*.022;
  let c=color(['b45332','dd8052','a4472a','c55f37','db7a4a'][i]);
  const row=(dx,v,d,r)=>[pt(u+dx-r,v,d),pt(u+dx+r,v+.012,d)];
  let a=row(0,1.56,.26,w),b=row(0,1.72,.313,w),d=row(0,1.63,.357,w),e=row(lean,1.27,.34,w*.91),f=row(-lean,h,.36+i*.009,w*.63);
  for(let [l,r] of [[a,b],[b,d],[d,e],[e,f]])m.quad(l[0],r[0],r[1],l[1],c);
  m.quad(d[0],e[0],pt(u+lean-w*.72,1.284,.35),pt(u-w*.79,1.633,.365),tint(split,.93));
 }
 // Lapped cedar shakes take the same snow cover as cabin roofs.
 const roof=(u,d,h=0)=>pt(u,1.96+d*.23+h,d);
 for(let side of [-1,1])pole([.708*side,1.79,-.704],[.708*side,2.113,.704],.049,C.woodDark);
 for(let i=0;i<5;i++){
  let a=-.73+i*.29,b=a+.30;
  for(let j=0;j<6;j++){
   let l=-.78+j*.275,r=l+.274;
   m.quad(roof(l,a,.044),roof(r,a,.044),roof(r,b),roof(l,b),tint(C.roof,.90+.058*((j+2*i)%4)),4);
  }
  m.quad(roof(-.78,a),roof(.869,a),roof(.869,a,.044),roof(-.78,a,.044),C.woodDark,7);
 }
 m.cone(...pt(-.30,1.735,-.25),.115,.092,.59,iron,8);
 m.cone(...pt(-.30,2.319,-.25),.095,.095,.10,coal,8);
 m.cone(...pt(-.30,2.415,-.25),.175,.046,.085,C.roof,8,4);
 // Split wood under the long eave.
 block(.799,-.16,.02,.29,.29,.85,C.bark);
 for(let i=0;i<5;i++){
  let u=.788+(i%2?.064:-.014),v=.197+i*.115;
  pole([u,v,-.352],[u,v,.40+.022*(i%3)],.073,tint(C.wood,.75+.09*(i%3)));
 }
}

// Homestead smokehouse. Hand-split shakes and salmon carving over a masonry hearth.
function drawHomeSmokehouse(m,x,z,active){
 const y=height(x,z);
 const pt=(u,v,w)=>[x+u,y+v,z+w];
 const box=(u,v,w,a,h,d,c,k=7)=>m.box(...pt(u,v,w),a,h,d,c,k);
 const beam=(a,b,r,c,n=5,k=7)=>m.beam(pt(...a),pt(...b),r,c,n,k);
 const cedar=color('b07749'),trim=color('63422c'),soot=color('251f1b'),iron=color('3b4143'),cut=color('d5a569');
 const stone=(i)=>tint(C.stone,.75+.067*(i%5));
 // Mortared fieldstone plinth with a recessed central firebox.
 box(0,-.19,-.048,2.23,.92,1.70,color('554e45'),10);
 box(0,.06,.84,.92,.56,.116,active?color('9c3213'):soot,active?5:0);
 for(let i=0;i<3;i++){
  const h=i?.2:.38,v=i?i*.2:-.18;
  for(let d of [-1,1]){
   const joint=.70+.09*(i%2);
   for(let [j,l,r] of [[0,.425,joint],[1,joint,1.16]]){
    box(d*(l+r)*.5,v,.925,r-l-.008,h-.008,.26+.017*((j+i)%2),stone(i*2+j+(d+1)),10);
   }
   box(d*1.119,v,-.027,.12,h-.011,1.75,stone(i+2+d),10);
  }
  box(0,v,-.891,2.33,h-.012,.12,stone(i+1),10);
 }
 box(0,.589,.927,2.36,.147,.314,tint(C.stone,.98),10);
 box(0,.051,.946,.86,.099,.323,stone(4),10);
 box(0,.153,.982,.84,.056,.13,iron,0);
 if(active){
  for(let j=0;j<9;j++){
   let u=(j-4)*.086;
   box(u,.205,.986,.083,.047+.017*(j%3),.062,color(j%2?'fc7226':'feac43'),5);
   m.tri(pt(u-.056,.224,1.015),pt(u+.052,.224,1.015),pt(u+.039*Math.sin(j*3),.34+.078*(j%4),.99),color(j%2?'ffbc4d':'fa581a'),5);
  }
 }else for(let u of [-.265,-.095,.095,.265])beam([u,.22,.92],[u+.04,.238,1.05],.071,C.bark);
 for(let j=-3;j<=3;j++)box(j*.112,.18,1.04,.022,.16,.026,iron,0);
 // Lapped cedar siding. A deep recess at the front holds the hanging rack.
 box(0,.738,0,2.4,.137,1.96,trim);
 box(0,.875,-.135,2.12,1.39,1.32,soot);
 for(let d of [-1,1]){
  for(let f of [-1,1])box(1.08*d,.759,.849*f,.16,1.51,.174,trim);
  box(.714*d,.867,.862,.117,1.26,.182,cedar);
  box(.888*d,.86,.711,.46,1.34,.282,trim);
 }
 for(let j=0;j<9;j++){
  let v=.873+.145*j,c=tint(cedar,.79+.05*((j*3)%5));
  for(let d of [-1,1]){
   let X=d*1.142,U=d*1.097;
   m.quad(pt(X,v,-.81),pt(X,v,.81),pt(U,v+.148,.81),pt(U,v+.148,-.81),c,7);
   let l=d*.751,r=d*1.012;
   m.quad(pt(l,v,.92),pt(r,v,.92),pt(r,v+.15,.856),pt(l,v+.15,.856),tint(c,.96),7);
  }
  m.quad(pt(-1.05,v,-.92),pt(1.05,v,-.92),pt(1.05,v+.15,-.845),pt(-1.05,v+.15,-.845),c,7);
 }
 box(0,2.108,0,2.37,.15,1.95,trim);
 box(0,.869,.85,1.51,.085,.31,cedar);
 for(let u of [-.91,.91])for(let v of [1.17,1.93])box(u,v,.946,.326,.049,.064,iron,0);
 // Carved pegs support the crossbar. Empty racks indicate a free smoker.
 beam([-.737,1.951,.788],[.737,1.951,.788],.034,cut,6);
 if(active)for(let i=0;i<8;i++){
  let u=(i-3.5)*.157,h=1.019+(i*7%5)*.044,k=.06*Math.sin(i*2),t=tint(color(i%2?'dc7340':'b8502c'),.9+.062*(i%3));
  let section=(du,v,w,r)=>[pt(u+du-r,v,w),pt(u+du+r,v+.009,w)];
  let a=section(0,1.8,.735,.05),b=section(0,1.998,.791,.057),c=section(0,1.913,.837,.061);
  let d=section(.008,1.495,.856,.062),e=section(k*.34,h+.04,.841,.049);
  for(let [l,r] of [[a,b],[b,c],[c,d],[d,e]])m.quad(l[0],r[0],r[1],l[1],t);
  m.tri(e[0],pt(u+k*.3,h-.023,.86),e[1],t);
  m.quad(c[0],d[0],pt(u-.04,1.502,.864),pt(u-.044,1.92,.842),cut);
 }
 // Timber gable and a weathered, fish-shaped plaque over the opening.
 for(let side of [-1,1]){
  const f=side*.922;
  m.tri(pt(-1.22,2.248,f),pt(1.22,2.248,f),pt(0,3.164,f),tint(cedar,.79),7);
  for(let j=0;j<3;j++)box(0,2.561+j*.112,.977*side,.42-.068*j,.065,.128,soot,7);
  for(let d of [-1,1])beam([d*1.157,2.205,side*.958],[0,3.148,side*.958],.072,C.woodDark,5);
 }
 box(0,2.201,.97,1.575,.272,.124,color('503323'));
 const fish=[[.53,.015],[.331,.084],[-.04,.064],[-.30,.006],[-.048,-.065],[.312,-.069]];
 const plaque=([u,v])=>pt(u,2.338+v,1.036);
 for(let i=1;i<fish.length-1;i++)m.tri(plaque(fish[0]),plaque(fish[i]),plaque(fish[i+1]),cut);
 for(let d of [-1,1])m.tri(plaque([-.244,0]),plaque([-.477,d*.10]),plaque([-.416,0]),cut);
 box(.383,2.352,1.04,.028,.026,.01,soot,0);
 // Stepped courses of shakes. Roof faces and chimney cap take winter snow.
 const roof=(d,u,w,lift=0)=>pt(d*u,3.165-.754*u+lift,w);
 for(let d of [-1,1]){
  m.quad(roof(d,0,-1.18),roof(d,1.42,-1.18),roof(d,1.42,1.18),roof(d,0,1.18),soot,7);
  for(let j=0;j<6;j++){
   let a=j*.235,b=a+.24;
   for(let i=0;i<8;i++){
    let w=-1.18+i*.295,f=w+.294,shade=.86+((i*7+j*3)%5)*.052;
    m.quad(roof(d,a,w,.038),roof(d,b,w,.071),roof(d,b,f,.071),roof(d,a,f,.038),tint(C.roof,shade),4);
   }
   m.quad(roof(d,b,-1.18,.071),roof(d,b,1.18,.071),roof(d,b,1.18,.002),roof(d,b,-1.18,.002),trim,7);
  }
  box(d*1.392,2.021,0,.095,.111,2.37,trim);
  for(let w of [-1.176,1.176])beam([0,3.167,w],[d*1.413,2.106,w],.066,cedar,5);
 }
 box(0,3.14,0,.137,.115,2.39,C.roof,4);
 const flue=(h,r,R,t,c,k=0)=>m.cone(...pt(.64,h,-.32),r,R,t,c,9,k);
 flue(2.551,.21,.14,.329,iron);
 flue(2.86,.127,.123,.564,C.roof);
 flue(3.344,.143,.144,.074,iron);
 flue(3.416,.11,.107,.132,soot);
 flue(3.539,.227,.038,.141,iron,4);
 // Split wood tucked under the east eave.
 for(let i=0;i<7;i++){
  let u=1.268+(i%2)*.166,v=.073+Math.floor(i/2)*.171;
  beam([u,v,-.551],[u,v,.286+.026*(i%3)],.097,tint(C.bark,.86+.09*(i%3)),5);
  const w=.288+.026*(i%3);
  for(let j=0;j<5;j++){
   let knot=angle=>pt(u+.081*Math.cos(angle),v+.081*Math.sin(angle),w);
   m.tri(pt(u,v,w),knot(TAU*j/5),knot(TAU*(j+1)/5),cut,7);
  }
 }
}
