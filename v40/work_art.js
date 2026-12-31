/* Interactive task closeups. Local coordinates are in the hand's working plane. */
'use strict';
function workArt(g){
 const rim='#252820';
 function ease(a,b,p){let f=clamp((p-a)/(b-a),0,1);return f*f*(3-2*f)}
 function grad(x,y,X,Y,...colors){let m=g.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>m.addColorStop(i/(colors.length-1),c));return m}
 function poly(pts,fill,edge=null,width=2){
  g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath();
  if(fill){g.fillStyle=fill;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
 }
 function line(pts,col,width=3){g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.strokeStyle=col;g.lineWidth=width;g.stroke()}
 function oval(x,y,rx,ry,fill,edge=null,width=2){
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if(fill){g.fillStyle=fill;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
 }
 function spot(x,y,rx,ry,c='#0c1415a3'){
  g.save();g.translate(x,y);g.scale(rx,ry);
  let a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,c);a.addColorStop(1,'#121b1a00');oval(0,0,1,1,a);g.restore()
 }
 function arm(x,y,left=false,angle=0){
  let sign=left?-1:1,warm=hasGear('parka'),mitt=hasGear('mittens');
  let coat=warm?['#362c27','#967655','#6c543b','#302b26']:['#1c302c','#657c67','#3e574a','#192c29'];
  let hand=mitt?['#584033','#ac8055','#825638','#34261d']:['#874a33','#d49e70','#b4774d','#643e2b'];
  g.save();g.translate(x,y);g.scale(sign,1);
  g.save();g.rotate(-Math.atan2(275-sign*x,390-y));
  poly([[-24,10],[25,8],[40,53],[42,112],[49,130],[45,141],[57,176],[85,1250],[-84,1240],[-54,215],[-42,139],[-49,123],[-37,91],[-37,54]],grad(-46,44,51,60,...coat),rim,2.5);
  poly([[-39,68],[-16,90],[33,70],[-13,99],[-38,93]],'#17211e75');
  poly([[-42,120],[14,147],[45,133],[30,152],[-19,150]],'#141b1766');
  line([[20,51],[26,117],[29,132],[24,156],[42,355]],'#151e1d80',3);line([[18,50],[24,117],[27,132],[22,156],[40,355]],'#e2d29d50',1.5);
  poly([[-32,12],[30,13],[36,49],[12,54],[-30,48]],grad(-37,20,36,20,'#332d26','#58483a','#201f1c'),rim);
  for(let j=0;j<3;j++)line([[-29,j*6+25],[0,j*6+29],[32,j*6+26]],'#baa17570',1.5);
  oval(19,36,4,4,'#c79a58',rim,1);g.restore();
  g.rotate(sign*angle);
  poly([[-24,-8],[-15,-21],[8,-26],[23,-17],[27,-3],[24,9],[16,19],[-4,21],[-23,15]],grad(-16,-24,8,23,...hand),rim);
  for(let j=0;j<(mitt?1:4);j++){
   let yy=-24+j*9,xx=-26+Math.abs(j-1)*2,h=mitt?30:10;
   poly([[xx+4,yy],[2+j,yy-1],[9+j,yy+4],[7+j,yy+h],[-20,yy+h+1],[xx-2,yy+h-2],[xx-2,yy+4]],grad(-15,yy,-15,yy+h,...hand),rim,1.3);
   line([[xx+1,yy+3],[1,yy+2]],'#f2cb9178',1.2)
  }
  poly([[15,12],[21,2],[16,-9],[2,-13],[-13,-7],[-14,0],[-10,5],[0,3],[3,11]],grad(8,-14,8,13,...hand),rim,1.8);
  line([[-11,-5],[1,-10],[11,-8]],'#fbe0ac87',1.6);
  g.restore()
 }
 function rings(x,y,rx,ry){
  oval(x,y,rx,ry,grad(x,y-ry,x,y+ry,'#efcc91','#ad7444'),rim,2.5);
  for(let n=1;n<6;n++)oval(x-rx*.04,y+ry*.04,rx*n/6,ry*n/6,null,'#784b2b99',1.4);
  line([[x+rx*.33,y-ry*.86],[x+rx*.30,y-ry*.57],[x,y-ry*.25]],'#644023',1.8)
 }
 function log(x,y,len=210,rad=28,cut=true){
  g.save();g.translate(x,y);let a=len*.5;
  poly([[-a,-rad],[a,-rad],[a,rad],[-a,rad]],grad(0,-rad,0,rad,'#bc8b56','#865732','#543b29','#35271e'),rim);
  for(let i=0;i<12;i++){
   let yy=rad*(i/6-1),xx=-a+len*((i*.39)%1);
   line([[xx,yy],[xx+len*.14,yy+1],[Math.min(a,xx+len*.26),yy-1]],i%2?'#321c1580':'#eac89860',1.4)
  }
  if(cut)rings(a,0,rad*.39,rad);g.restore()
 }
 function bench(){
  spot(0,147,405,122);
  poly([[-341,146],[340,146],[340,175],[315,183],[-340,183]],grad(0,147,0,182,'#76482c','#513926','#35261d'),rim,3);
  for(let i=0;i<6;i++){
   let y=-64+i*35,d=236+i*17;
   poly([[-d,y],[d,y],[d+17,y+35],[-d-17,y+35]],grad(0,y,0,y+35,'#c39261','#936642','#875537'),rim,2.5);
   for(let n=0;n<8;n++){
    let x=(n*113.2+i*84.3)%(2*d-100)-d,h=y+5+((n*7.9)%27);
    line([[x,h],[x+60,h+1],[x+97,h+Math.sin(n*6.7)*2]],n%2?'#f7ce894c':'#55311c85',1.5)
   }
   for(let sign of [-1,1])oval(sign*(d-12),y+14,3,2,'#ab9e82','#422a1f',1.4)
  }
  line([[-337,148],[338,148]],'#e3b471',2);
 }
 return {poly,line,oval,arm,grad,bench,log,ease,rings,spot};
}
function drawTrailWork(g,w,p,time,A,b){
 const {poly,line,oval,arm,grad,bench,log,ease,rings,spot}=A;
 const kind=w.kind,name=w.a.name,rim='#232320',force=b.hit/b.count,lift=b.lift,ice=kind==='ice';
 const steel=grad(0,-76,22,84,'#e3ece4','#899490','#293c3d','#869092'),brick=grad(0,-12,15,84,'#a47e56','#57432e','#302c20');
 const retract=ease(.79,.945,p);
 function debris(x,y,col,amp=1){
  if(!b.hit||b.age>1||w.reduced)return;
  g.save();
  for(let i=0;i<18;i++){
   let f=b.age*(1+(i%5)*.12);if(f>=1)continue;
   let a=i*12.96+b.hit*1.7,r=amp*(62+(i*29)%124),X=x+f*Math.cos(a)*r,Y=y-r*(2.1*f*(1-f))+Math.sin(a)*20*f;
   g.save();g.translate(X,Y);g.rotate(i+f*14);g.globalAlpha*=1-f*f;
   poly([[-5,-2],[i%5+2,-3],[7,1],[-3,2]],col,i%2?'#2f2d2485':null,.75);g.restore()
  }
  g.restore()
 }
 function strike(x,y,shape='hammer'){
  let sharp=shape==='axe',long=sharp||shape==='chisel',len=long?165:120;
  let X=x+lift*(sharp?102:37)+retract*216,Y=y-(long?153:90)*lift+retract*86,theta=.63+.95*lift;
  if(shape==='chisel')theta=.38-.13*lift;
  let c=Math.cos(theta),d=Math.sin(theta);
  g.save();g.translate(X,Y);g.rotate(theta);
  let handle=grad(0,-10,0,10,'#eec47d','#a66d36','#674123');
  if(shape==='chisel'){
   poly([[-4,0],[15,-9],[103,-7],[103,8],[14,10]],steel,rim);
   line([[0,1],[16,-6],[100,-4]],'#e6eeee',2)
  }else{
   poly([[long?25:16,-11],[len+35,-9],[len+52,-13],[len+50,9],[len+34,13],[48,9],[23,13]],handle,rim);
   line([[48,-5],[len+34,-4]],'#ffdfa783',2);
   for(let i=0;i<8;i++)line([[len-41+i*4,-8],[len-43+i*4,9]],'#44291f',3)
  }
  if(sharp){
   let blade=grad(8,-52,48,35,'#354347','#788988','#4e6262','#202d30');
   poly([[7,-53],[42,-27],[72,-26],[75,21],[41,18],[6,44],[-3,22],[-5,0],[-3,-31]],blade,rim,2.5);
   poly([[7,-53],[13,-46],[6,-24],[6,19],[12,38],[6,44],[-3,22],[-5,0],[-3,-31]],grad(-6,0,13,0,'#fff8e2','#9ca6a0','#d9e1d6'));
   line([[15,-42],[42,-24],[70,-23]],'#c7dbd6ad',2);
   oval(55,-1,5,5,'#c6ccc4','#182723');
  }else if(shape==='hammer'){
   poly([[0,-18],[14,-18],[20,-11],[37,-13],[58,-9],[77,4],[51,5],[38,12],[21,11],[14,18],[0,18]],grad(0,-18,0,18,'#d0dbd7','#647675','#303b39'),rim);
   line([[1,-17],[1,16]],'#d3d4ba',3);
  }else if(shape==='chisel')log(140,0,119,11,false);
  else{
   poly([[0,-41],[16,-32],[28,-6],[44,8],[38,18],[24,9],[2,24]],steel,rim);line([[0,-40],[2,24]],'#d3d4ba',3)
  }
  g.restore();
  arm(X+c*len,Y+d*len,false,theta-.5);
  if(long)arm(X+c*81,Y+d*81,true,theta-.4)
 }
 function round(x,y,r,h){
  g.save();g.translate(x,y);
  poly([[-r,-h],[r,-h],[r+4,0],[r*.75,13],[0,20],[-r*.8,11],[-r-3,0]],grad(-r,0,r,0,'#553823','#926136','#5d3f29','#331f15'),rim);
  for(let i=1;i<18;i++){
   let xx=r*(i/9-1),yy=18*(1-Math.pow(xx/r,2));
   line([[xx,-h],[xx-3,-h*.45],[xx+2,yy-3]],i%2?'#dbab6345':'#3a2017bd',i%3+1)
  }
  rings(0,-h,r,r*.33);g.restore()
 }
 if(kind==='timber'){
  let shift=ease(.794,.936,p),y=-17;
  spot(3,135,266,56);round(0,124,95,141);
  g.save();g.translate(-87,y);g.rotate(-shift*1.39);g.translate(87,0);
  poly([[-92,6],[-66,-900],[54,-900],[88,-8],[48,-3],[15,-9],[-7,3],[-33,-2]],grad(-90,0,88,0,'#392719','#74503c','#926341','#593c29','#402815'),rim,3);
  for(let j=0;j<29;j++){
   let x=-88+j*6;
   for(let i=0;i<6;i++){
    let y0=-(i*58+(j*11)%34);
    line([[x,y0-2],[x+Math.sin(i+j)*5,y0-45],[x-.8,y0-68]],i%3?'#34231a82':'#e3b07d68',1+j%4)
   }
  }
  for(let i=0;i<4;i++)oval(-36,-194,16-i*4,24-i*5,null,i%2?'#bd9468':'#47301e',2);
  for(let i=0;i<11;i++)poly([[-72+i*13,-6],[-67+i*13,-5],[-64+i*13,5+i%4*3]],'#dbac6e');
  g.restore();
  let cut=force*117;
  if(cut>0&&!shift){
   poly([[88,y+18],[84,y-19-cut*.35],[87-cut,y-3],[68,y+23]],'#dfa966',rim);
   poly([[82,y-14-cut*.35],[88-cut,y-3],[78,y+1]],'#86502c');
   for(let i=0;i<5;i++)line([[80-cut*.83+i*3,y-4],[71+i*2,y-7-cut*.051*i]],'#5a392999',1.6)
  }
  for(let i=0;i<b.hit;i++)log(-137+i*4,131-i*21,103,12);
  let x=82-force*89;debris(x,y,'#f3c380');strike(x,y,'axe');
 }else if(kind==='split'){
  spot(0,124,285,60);round(0,119,112,77);
  let spread=ease(.802,.916,p);
  for(let sign of [-1,1]){
   g.save();g.translate(sign*spread*107,41+24*spread);g.rotate(sign*spread*.86);
   g.beginPath();g.rect(sign<0?-84:0,-182,84,222);g.clip();round(0,0,65,136);g.restore()
  }
  if(force&&!spread)line([[1,-116],[-6,-84],[5,-72],[0,-73+force*115]],'#241f1a',2+force*7);
  for(let i=0;i<4;i++)log(-190+(i%2)*18,113-i*22,119,14);
  debris(0,-89,'#ffd490');strike(0,-90,'axe')
 }else if(ice||kind==='water'){
  let base=22,open=ice?force:1,frozen=ice||s.season===2;
  spot(0,39,355,151);
  if(frozen){
   oval(0,base,244,112,grad(0,-94,0,142,'#d4eef2','#84aabb','#daeef2'),'#d8ece7',3);
   for(let i=0;i<18;i++){
    let r=109+(i*13)%99,a=i*2.38;
    line([[Math.cos(a)*r,base+Math.sin(a)*r*.42],[Math.cos(a-.08)*(r+22),base+Math.sin(a-.08)*(r+22)*.42]],'#ffffff87',2)
   }
  }
  if(open){
   g.save();g.translate(0,base);g.scale(open,open);
   let r=frozen?134:248,h=frozen?59:102;
   oval(0,0,r,h,grad(0,-h,0,h,'#0f313b','#265569','#4a8b96'),frozen?'#527d8b':'#7197a0',5);
   if(frozen)line([[-r,-5],[-113,-30],[-67,-51],[0,-58],[68,-51],[113,-30],[r,-3]],'#f6ffffd9',4);
   for(let i=0;i<11;i++){
    let y=(i-5)*h*.146,x=Math.sin(i*54+time)*r*.53;
    line([[x,y],[x+14,y+1],[x+27,y-1]],'#c8f6ff69',2)
   }
   for(let i=0;i<3;i++){let f=(time*.9+i/3)%1;oval(0,0,f*r,f*h,null,'rgba(190,227,242,'+(1-f)*.7+')',2)}
   g.restore()
  }
  if(ice){
   for(let i=0;i<3*b.hit;i++){
    let a=i*2.37,r=110+force*46;
    line([[Math.cos(a)*134*open,base+Math.sin(a)*60*open],[Math.cos(a+.05)*r,base+Math.sin(a+.05)*r*.45],[Math.cos(a-.07)*203,base+Math.sin(a-.07)*81]],'#ecffff',2.4)
   }
   debris(0,base,'#ddfbff');strike(0,base,'chisel')
  }else{
   let dip=ease(0,.4,p)-ease(.5,.89,p),level=ease(.3,.68,p),Y=-110+133*dip;
   g.save();g.translate(0,Y);
   poly([[-76,0],[76,0],[57,99],[28,110],[-22,110],[-58,99]],grad(-76,0,76,0,'#364b4d','#839990','#e5e4cf','#6b7d78','#41504d'),rim,3);
   for(let d of [9,74,82])line([[-69+d*.122,d],[0,d+21],[69-d*.122,d]],'#465755',3);
   oval(0,0,76,23,'#283632','#e7e9de',4);
   if(level)oval(0,9*(1-level),47+24*level,9+11*level,'#478592','#b2dee2',1.5);
   line([[-65,19],[-61,-42],[-39,-60],[36,-60],[61,-40],[68,18]],'#34403c',7);
   line([[-65,19],[-61,-42],[-39,-60],[36,-60],[61,-40],[68,18]],'#c8cbb9',3);
   g.restore();
   if(dip>.32)oval(0,base+44,116*dip,27*dip,'#376e83da','#95ced5',1.5);
   if(p>.55)for(let j=0;j<5;j++){let f=(time*1.6+j*.31)%1;oval(60-j*29,Y+101+f*73,2,4,'#bedfe6bb')}
   arm(-67,Y+56,true,.22);arm(21,Y-59,false,-.1)
  }
 }
 else if(/^trap/.test(kind)){
  let set=kind==='trap',pull=kind==='trapretrieve',entry=set?1-ease(.07,.36,p):pull?ease(.54,.95,p):0;
  let Y=-entry*102,lever=(set?ease(.31,.72,p):pull?1-ease(.21,.53,p):1-ease(.22,.43,p)+ease(.52,.77,p));
  spot(0,90,291,64);g.save();g.translate(0,Y);
  // Collapsible game prop with a sliding door and a folding carry loop.
  poly([[-183,35],[80,35],[169,88],[-108,88]],brick,rim,4);
  poly([[-108,88],[169,88],[169,103],[-108,103]],'#513826',rim);
  poly([[-182,-94],[78,-94],[168,-45],[-108,-45]],'#3e524ede','#2c372e',3);
  poly([[-109,-43],[167,-43],[167,85],[-109,85]],'#2935379e',rim,3);
  poly([[-183,-94],[-109,-43],[-109,85],[-183,34]],'#15262099',rim,3);
  line([[-49,-67],[-49,-88],[16,-88],[16,-67]],'#202a26',9);
  line([[-49,-67],[-49,-88],[16,-88],[16,-67]],'#c5c4aa',4);
  for(let i=0;i<=15;i++){
   let X=-108+i*18.3;
   line([[X-75,-93],[X,-44],[X,86]],i%5?'#98a69b':'#222b29',i%5?1.6:6);
   if(i%5===0)line([[X-75,-93],[X,-44],[X,86]],'#a8ab88',2)
  }
  for(let i=0;i<=7;i++){
   let y=-44+i*18.6;line([[-108,y],[167,y]],i%7?'#acb7a8':'#495942',i%7?1.7:6);
   if(i<3)line([[-127-i*18,-56-i*12],[145-i*18,-56-i*12]],'#9b9d84',1.8)
  }
  g.save();g.translate(0,-lever*62);
  poly([[-183,-93],[-109,-44],[-109,86],[-183,36]],'#70796bbc',rim,4);
  for(let i=0;i<4;i++)line([[-171+i*15,-78+i*10],[-171+i*15,37+i*10]],'#afb9a6',3);
  line([[-180,-39],[-111,7]],'#202b2a',12);line([[-180,-41],[-111,5]],'#cb9959',6);g.restore();
  for(let i=0;i<5;i++)oval(-80+i*55,95,2.5,2.5,'#a59b78');
  g.restore();
  arm(-146,-19+Y-62*lever,true,.36);let grip=ease(.4,.66,p)*(pull?1:0);
  arm(mix(137,-18,grip),Y+mix(-36+lift*8,-86,grip),false,-.08)
 }else if(kind==='fire'){
  let heat=ease(.19,.72,p),y=56;
  spot(0,y,300,104);spot(0,20,327,245,'#ef6429ad');
  for(let i=0;i<13;i++){
   let a=i*6.28/13;
   oval(163*Math.cos(a),y+45*Math.sin(a),44,20,grad(0,y+47*Math.sin(a)-17,0,y+47*Math.sin(a)+18,'#a29a85','#303938'),rim)
  }
  for(let i=0;i<4;i++){g.save();g.rotate((i-1.5)*.28);log(0,y-(i%2)*24,207,22);g.restore()}
  let f=ease(.06,.5,p);log(68*(1-f),-88+108*f,184,20);
  for(let i=0;i<16;i++){
   let x=Math.sin(i*12.2)*82,t=time*6+i*8,h=(31+heat*89+Math.sin(t)*20)*(1-Math.abs(x)/200);
   let flame=grad(x,y,x,y-h,'#ffd071','#f98231dc','#ee4a1a43');
   poly([[x-21,y],[x-14,y-h*.54],[x+20*Math.sin(t),y-h],[x+14,y-h*.32],[x+22,y]],flame);
   oval(x,y-8,13,11,'#ffe8939e');
   let u=(time*.72+i*.283)%1;oval(x+Math.sin(t)*10,y-u*218,1.4,3,'#ffc875b8')
  }
  arm(-146,85,true,.12);arm(140-68*f+148*heat,-88+108*f+120*heat,false,-.2)
 }else if(kind==='garden'){
  let harvest=/Harvest/.test(name),tend=/Water|Tend/.test(name),plant=/Plant/.test(name);
  spot(0,77,360,130);
  poly([[-215,-64],[208,-64],[278,145],[-285,145]],grad(0,-64,0,140,'#865938','#452c1b'),rim);
  for(let i=0;i<8;i++){
   let x=-180+i*50;
   line([[x,-49],[x*1.28,131]],'#342619',21);line([[x-11,-51],[x*1.28-14,132]],'#b59462',4);
   for(let j=0;j<6;j++){
    let X=x*(1+j*.05),Y=-42+31*j;
    oval(X-17,Y+9,6,3,'#261713b3');oval(X-16,Y+7,5,3,'#967451');
    if(plant&&i<=p*9)oval(X,Y,4,3,'#e7c789');
    if((harvest&&i>p*8)||tend){
     oval(X,Y,7,5,harvest?'#c3753c':'#355421');
     for(let d of [-1,1])poly([[X,Y],[X+d*17,Y-9],[X+d*22,Y-26],[X+d*5,Y-20]],d>0?'#95aa4b':'#578135','#263d19',1)
    }
   }
  }
  let X=-170+372*p;
  if(tend){
   for(let i=0;i<27;i++){let f=(time*2+i*.368)%1;oval(X+Math.sin(i)*19*f,-80+165*f*f,1.9,4,'#b4e1eb')}
   poly([[X,-77],[X-5,-97],[X+65,-118],[X+88,-178],[X+154,-139],[X+107,-63],[X+61,-94]],steel,rim);
   arm(X+126,-114,false,-.12)
  }else if(harvest||plant){
   let y=39-lift*65;if(harvest){oval(X,y+18,18,12,'#da9143',rim);line([[X,y+15],[X+9,y-20]],'#6a8a3a',5)}
   arm(X,y,false,-.24)
  }else{debris(X,20,'#b79868',.65);strike(X,20,'hoe')}
  arm(-240,103,true,.38)
 }else if(kind==='build'){
  let layers=Math.floor(2+force*7),tent=/base camp/i.test(name),sled=/sled/i.test(name),barrel=/barrel|cistern/i.test(name),x=112,y=79-layers*21;
  spot(0,96,343,72);
  if(sled){
   for(let j=0;j<2;j++){
    let y=j*61;
    line([[-227,y-69],[-213,y-23],[-177,y],[202,y]],'#432b19',19);line([[-227,y-69],[-213,y-23],[-177,y],[202,y]],'#bb8a52',12)
   }
   for(let i=0;i<layers;i++){let X=-173+i*42;poly([[X,-22],[X+30,-22],[X+48,51],[X+18,51]],'#bd8d54',rim);oval(X+32,42,4,3,'#617275',rim)}
   x=-143+(layers-1)*42;y=42
  }else if(barrel){
   round(0,88,108,175);for(let j=0;j<Math.ceil(force*3);j++)line([[-107,j*61-63],[0,j*56-42],[107,j*61-63]],'#323335',12)
   x=87;y=39
  }else if(tent){
   poly([[-194,93],[-23,-150*force],[155,79]],'#d0ae6f',rim,3);
   poly([[-84,86],[-23,-130*force],[35,85]],'#352e24',rim);
   poly([[155,79],[-23,-150*force],[46,-166*force],[220,51]],'#9a7f4f',rim);
   x=150;y=74
  }else{
   for(let i=0;i<layers;i++)log(0,94-i*22,380+(i%2)*34,14);
   if(layers>5){
    poly([[-43,104],[-43,4],[22,4],[22,104]],'#453323',rim);oval(8,58,4,4,'#d6b268');
    poly([[-142,32],[-142,-19],[-84,-19],[-84,32]],'#739193',rim,4);
    line([[-141,5],[-85,5]],rim,3);line([[-114,-18],[-114,32]],rim,3)
   }
   if(layers>=8){
    let rise=ease(.67,.88,p);
    poly([[-227,y+16],[0,y+16-128*rise],[225,y+16]],brick,rim,4);
    line([[-228,y+14],[0,y+14-128*rise],[227,y+14]],'#273330',17)
   }
  }
  arm(-159,82,true,.16);strike(x,y,'hammer');debris(x,y,'#ce9556',.6)
 }else{
  bench();
  let cloth=/parka|boots|hat|trousers|mittens/.test(name),arrow=/arrow|flies|rod/.test(name);
  let x=-85+188*p,y=24;
  if(cloth){
   poly([[-182,86],[-210,22],[-103,-75],[-51,-94],[57,-94],[121,-68],[212,22],[176,84],[109,21],[112,118],[-127,118],[-104,26]],grad(-60,-57,60,93,'#786747','#544932','#807055'),rim);
   oval(0,-85,51,22,'#3f392e','#ba9c5b',9);
   line([[-96,24],[100,24]],'#443529',7);
   for(let j=-86;j<x;j+=12)line([[j,20],[j+6,28]],'#eac187',2);
   line([[x,23],[x+15,-11-lift*52],[x+43,24-lift*64]],'#e5e6d8',2);
   arm(x+36,y-lift*61,false,-.36)
  }else if(arrow){
   for(let j=0;j<4;j++){
    let Y=-23+j*33;line([[-169,Y],[140,Y]],'#d5a35f',6);
    if(j<force*4){poly([[136,Y-8],[169,Y],[136,Y+8]],steel,rim);poly([[-124,Y],[-163,Y-10],[-171,Y],[-163,Y+11]],'#d2c5aa',rim)}
   }
   arm(147,-22+p*110,false,.1)
  }else{
   let wood=/pack frame|snowshoes|trap|bow|bucket/i.test(name);
   if(wood){
    for(let sign of [-1,1])log(0,25+sign*44,330,11);
    for(let i=0;i<2+3*force;i++){let X=-140+i*67;line([[X,-39],[X,91]],'#714d2b',14);line([[X,-39],[X,91]],'#d9b17a',8);oval(X,69,4,4,'#878680',rim)}
    x=-73+67*Math.ceil(3*force);y=69;
   }else{
    log(-41,33,287,14);poly([[72,6],[121,6],[165,-19],[194,79],[131,62],[71,65]],steel,rim,3);
    line([[165,-17],[191,77]],'#dde6db',5);x=98;y=33;
    oval(x,y,6,6,'#cad6c7',rim)
   }
   strike(x,y,'hammer');debris(x,y,wood?'#dcb27e':'#ffd789',.53)
  }
  arm(-123,31,true,.26)
 }
}
