/* Tabletop and field work. Purely visual and deterministic, all motion follows
   the task clock. Inventory and time are committed by finishWork. */
'use strict';
function drawMeatWork(g,w,p,time,A){
 const {poly,line,oval,arm,bench,grad,ease}=A;
 const ink='#30271f', rope='#e6c588', shine='#ffecbc', orange='#f77f2b';
 const steel=(x,y,u,v)=>grad(x,y,u,v,'#586167','#a3b9b7','#f3f1cf','#8e9990','#4e6160');
 const lerp=(a,b,t)=>a+(b-a)*t, E=(a,b)=>ease(a,b,p), PI=Math.PI;
 if(w.reduced){p=Math.floor(p*3)/3+.18;time=0}
 const wave=(f,k=0)=>Math.sin(time*f+k);
 function local(x,y,a,k,draw){
  g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);draw();g.restore()
 }
 function path(col,width,pts){
  g.beginPath();g.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=6)g.bezierCurveTo(...pts.slice(i,i+6));
  g.strokeStyle=col;g.lineCap='round';g.lineWidth=width;g.stroke();
 }
 function box(x,y,X,Y,r,fill,border=null,width=2){
  g.beginPath();g.roundRect(x,y,X-x,Y-y,r);g.fillStyle=fill;g.fill();
  if(border){g.strokeStyle=border;g.lineWidth=width;g.stroke()}
 }
 function shade(x,y,r,h){
  local(x,y,0,1,()=>{
   g.scale(1,h/r);let v=g.createRadialGradient(0,0,0,0,0,r);
   v.addColorStop(0,'#110d0ad4');v.addColorStop(1,'#110d0a00');oval(0,0,r,r,v)
  })
 }
 function cord(pts){
  line(pts,'#573c25',6);line(pts,rope,3.8);g.setLineDash([1.2,4]);line(pts,'#8e603a',2);g.setLineDash([])
 }
 function label(x,y,angle=0){
  local(x,y,angle,1,()=>{
   poly([[-7,-5],[8,-5],[12,1],[12,32],[-12,32],[-12,2]],orange,ink,1.4);
   oval(0,1,3,3,ink,shine,1);line([[-7,19],[7,19]],'#fff3cd',4);line([[-7,25],[7,25]],ink,1.5)
  })
 }
 function packageCut(x,y,a,k,tied=1){
  local(x,y,a,k,()=>{
   shade(0,27,128,49);
   poly([[-98,-8],[-84,-31],[72,-31],[103,-9],[95,35],[79,43],[-82,43],[-99,26]],grad(0,-30,0,44,'#f6ebc9','#c4ad87','#ac916b','#806749'),ink);
   poly([[-98,-9],[-71,-42],[74,-42],[103,-9],[84,16],[-81,17]],grad(-70,-46,29,31,'#fff5d9','#dcc79c','#bca178'),ink,1.5);
   poly([[-72,-41],[-5,-9],[74,-41]],'#fff0c9','#b9a178',1.5);
   line([[-98,-9],[-62,6],[-82,33]],'#8c6b4e',1.5);line([[102,-9],[65,5],[88,32]],'#785739',1.5);
   if(tied>0){
    for(let d of [-1,1])cord([[d*38,-41],[d*40,-9],[d*43,16],[d*42,17+tied*25]]);
    cord([[-tied*97,-9],[0,-7],[tied*102,-9]]);
    if(tied>.35){label(37,-5,.27);oval(39,-8,6,4,rope,ink,1.3)}
   }
  })
 }
 function tarp(){
  shade(0,112,430,130);
  poly([[-254,-76],[-146,-85],[15,-76],[241,-83],[277,-26],[269,-7],[340,144],[218,156],[114,146],[-111,163],[-342,143],[-313,73],[-317,62]],grad(-242,-69,313,81,'#738376','#4a645a','#374b43','#596c5e'),'#263730',3);
  for(let d of [-1,1]){
   line([[d*189,-65],[d*242,-76],[d*322,136],[d*183,142]],'#b1ba90',2);
   oval(d*229,-58,7,5,'#253128','#c4a573',3);
   poly([[d*198,-58],[d*230,35],[d*218,37]],'#d9e5b620');
   poly([[d*302,110],[d*157,41],[d*269,111]],'#10150f24')
  }
 }
 function knife(x,y,angle){
  local(x,y,angle,1,()=>{
   poly([[-4,-8],[-11,-85],[-8,-139],[9,-125],[17,-100],[15,-10]],steel(-10,-100,15,-96),ink);
   line([[14,-28],[15,-101],[8,-125],[-8,-138]],'#fff7da',2);
   poly([[-10,-71],[-13,-64],[-13,-24],[-7,24],[1,35],[12,30],[9,-23],[10,-71]],grad(-9,0,13,0,'#a06a38','#58321d','#331e16'),ink);
   box(-15,-75,17,-66,3,steel(0,-75,0,-66),ink,1.5);
   for(let y of [-51,-29,23])oval(-2,y,3,3,'#d3ae67',ink,1)
  })
 }
 function fieldDress(){
  let short=/grouse|hare/i.test(w.a.name),n=short?2:5,f=n*ease(.065,.69,p),j=Math.min(n-1,Math.floor(f)),u=f-j;
  let cut=Math.sin(u*PI),done=E(.68,.86),tight=E(.86,.96),away=E(.69,.79),x=84-42*(j+(j<n-1?ease(.72,1,u):0));
  tarp();
  if(!short){packageCut(-107,-84,-.07,.74);packageCut(-88,-113,.05,.63)}
  // Twine spool and a free tail.
  path(rope,3,[184,-42,246,-8,189,20,222,67]);
  local(181,-60,.12,1,()=>{
   shade(2,22,56,13);box(-20,-20,20,24,5,'#9a7047',ink);
   for(let y=23;y>=-22;y-=4)oval(0,y,23,8,rope,'#805839',1.3);
   oval(0,-22,8,3,ink,'#bc874f',2)
  });
  // End-grain board with beveled front edge.
  shade(0,87,289,62);
  poly([[-220,86],[217,86],[210,111],[-210,111]],'#744324',ink);
  poly([[-190,-29],[184,-29],[222,88],[208,99],[-206,99],[-221,88]],grad(0,-35,0,98,'#986339','#d6a263','#ad6d39'),ink);
  for(let i=0;i<15;i++){
   let y=-25+i*8.5,h=181+i*2;
   path(i%3?'#552d183b':'#fce0a770',1.4,[-h,y,-61,y+waveStatic(i)*6,60,y-waveStatic(i)*9,h,y+1])
  }
  function waveStatic(i){return Math.sin(i*3.27)}
  oval(-185,61,15,6,'#382d21','#dab483',2);
  // Boneless cuts separate in sequence with the knife, then the paper closes.
  let shift=E(.68,.8);
  for(let i=n-1;i>=0;i--){
   let moved=ease(i+.55,i+.96,f)*(1-shift),cx=102-42*i;
   local((cx-(short?80:20))*(1-.29*shift)+moved*(31-i*5),18+6*Math.sin(i)+10*moved,-.04+.11*moved,1,()=>{
    poly([[-18,-33],[-4,-43],[15,-37],[22,8],[21,40],[-5,48],[-20,37]],grad(-7,-36,1,49,'#d49a77','#b5684c','#753d2b','#532f25'),'#42271e',1.6);
    poly([[-18,-33],[-4,-43],[15,-37],[20,12],[10,27],[-9,29],[-20,16]],grad(-20,0,19,0,'#b5674b','#97523a','#c2825f'));
    path('#efc89d',3,[-15,-30,-7,-20,-11,5,4,20]);path('#e7b38c',1.5,[-4,-31,8,-17,1,-8,10,6])
   })
  }
  let handX=lerp(x-(short?80:20)+20+18*cut,226,away),handY=lerp(74+32*cut,91,away)-73*Math.sin(PI*away);
  if(done>0){
   g.save();g.beginPath();g.rect(-171,31-100*done,342,200*done);g.clip();packageCut(16,28,0,1.43,tight);g.restore()
  }
  knife(handX,handY,lerp(-.18-.06*cut,.30,away));
  let tie=E(.79,.9);
  arm(lerp(short?-74:-138,-66-83*tight,tie),lerp(23+2*wave(3),19,tie),true,.27);
  arm(lerp(handX,67+94*tight,tie),lerp(handY,16,tie),false,-.26)
 }
 function load(){
  let lift=E(.045,.54),settle=E(.38,.56),cinch=E(.6,.87),release=E(.86,.99),pull=E(.51,.62);
  let x=lerp(-100,0,lift),y=128-141*lift-94*Math.sin(PI*lift)+8*settle;
  tarp();shade(0,67,235,96);
  for(let d of [-1,1]){
   let px=130*d;box(px-10,-143,px+10,145,6,grad(px-9,0,px+10,0,'#78502e','#e5bb7a','#6a3e22'),ink);
   for(let i=0;i<3;i++)line([[px-8,-134+i*5],[px+8,-133+i*5]],rope,3)
  }
  for(let yy of [-105,38,113]){box(-148,yy-7,148,yy+7,5,'#c89651',ink)}
  box(-116,-120,116,118,25,grad(0,-119,0,121,'#384938','#536950','#212b25'),ink,4);
  box(-114,-116,114,-72,17,'#756043',ink);line([[-89,-81],[88,-81]],'#cfae78',2);
  for(let d of [-1,1])box(84*d-22,-132,84*d+22,128,4,'#3b2d21',ink);
  // Loading the canvas sack onto its frame.
  local(x,y,-.13*(1-lift),.9+.1*lift,()=>{
   shade(0,67,185,40);poly([[-113,44],[-123,9],[-108,-48],[-68,-65],[-13,-57],[59,-64],[98,-59],[119,-27],[108,14],[121,59],[89,77],[-78,82]],grad(-84,-63,-39,90,'#faecc3','#c5b38e','#968263','#8c7555'),ink,3);
   for(let a=-92;a<=80;a+=42){
    poly([[a,-52],[a-4,10],[a+12,55],[a+6,8]],'#fff4cb44');
    line([[a-1,-51],[a-6,9],[a+7,56]],'#59482d55',2)
   }
   g.setLineDash([5,4]);line([[-94,53],[4,64],[94,55]],'#605340',2);g.setLineDash([]);
   for(let d of [-1,1]){
    let cx=72*d;
    cord([[cx,-61],[cx-4,-32],[cx+8,40],[cx+1,78]]);
   }
   label(16,-8,.22+.17*wave(5)*(1-lift))
  });
  for(let d of [-1,1]){
   let xx=d*(135-113*pull),a=xx-9,b=xx+9;
   box(Math.min(140*d,xx)-5,-24,Math.max(140*d,xx)+5,2,4,grad(0,-24,0,3,'#784929','#52351d','#32251c'),ink);
   line([[136*d,-18],[xx,-18]],'#b98552',1.5);
   box(a-9,-28,b+9,6,5,steel(a,0,b,0),ink);
   box(a,-19,b,-2,2,'#332c23');
   if(cinch>0){
    let end=xx+115*cinch*d;line([[xx,-11],[end,14*cinch-11]],'#a47644',12);
    line([[xx,-14],[end,14*cinch-14]],'#dba572',1.5)
   }
   arm(lerp(x+d*99,xx+116*cinch*d,pull)+38*d*release,lerp(y+13,5,pull)+110*release,d<0,-.21*d)
  }
  if(cinch>.8)box(-10,-28,10,6,3,'#b99050',ink)
 }
 function steam(x,y,spread,size){
  for(let i=0;i<9;i++){
   let u=(time*.5+i*.73)%1,px=x+spread*Math.sin(i*11)+u*13*wave(2,i),py=y-u*size;
   g.save();g.globalAlpha*=.48*Math.sin(u*PI);
   path('#f9ecda',2+u*6,[px,py,px-16,py-27,px+21,py-26,px+2,py-52]);g.restore()
  }
 }
 function fire(x,y,k){
  local(x,y,0,k,()=>{
   shade(0,21,179,53);
   for(let d of [-1,1])local(0,2,.13*d,1,()=>{
    box(-115,-11,112,15,10,grad(0,-10,0,17,'#a45127','#5f331a','#312621'),ink);
    for(let xx=-89;xx<80;xx+=19)line([[xx,-9],[xx+8,1],[xx-2,7]],'#c75324',2.1)
   });
   g.save();g.scale(1,.73);let v=g.createRadialGradient(0,-26,3,0,-26,146);
   v.addColorStop(0,'#ff8e18df');v.addColorStop(1,'#fb5f0400');oval(0,-26,146,146,v);g.restore();
   for(let i=0;i<13;i++){let u=(time*.69+.19*i)%1;oval((i-6)*16+u*wave(4,i)*15,-30-115*u,1.4*(1-u),4*(1-u),'#ffb938')}
   for(let i=0;i<12;i++){
    let a=i*16-89,b=-44-23*wave(8,i*32),c=8*wave(5,i);
    poly([[a-12,4],[a-14,-18],[a+c,b],[a+6,-29],[a+13,-14],[a+8,4]],i%2?'#f47323':'#fcc052');
    poly([[a-7,4],[a,-23+wave(5,i)*9],[a+7,4]],'#ffec80')
   }
  })
 }
 function pan(x,y,k){
  local(x,y,0,k,()=>{
   for(let d of [-1,1]){
    let a=d*119;
    line([[a,-15],[d*164,-33],[d*179,-22],[d*170,-14],[a,3]],ink,14);
    line([[a,-16],[d*164,-35],[d*178,-24]],'#aca79a',3)
   }
   poly([[-128,-34],[128,-34],[111,32],[78,50],[0,57],[-77,50],[-111,34]],grad(-126,0,130,0,'#192022','#456060','#344141','#1b2729','#68635a'),ink,4);
   path('#c58a55',3,[-108,23,-74,65,74,65,108,23]);
   for(let d of [-1,1])oval(102*d,1,5,5,'#b7b186',ink);
   oval(0,-35,130,47,'#192326',steel(-90,0,92,5),7);
   oval(0,-32,118,39,grad(0,-75,0,9,'#692d1d','#ae552b','#d08438'),'#311c13',2.5);
   for(let i=0;i<22;i++){
    let a=i*2.4+.2*wave(3,i%3),r=Math.sqrt(i/22),xx=Math.cos(a)*97*r,yy=-32+29*Math.sin(a)*r;
    local(xx,yy,a*.135,1,()=>{
     if(i%4===1){oval(0,0,11,4,'#556127','#38431c',1);return}
     box(-10,-6,11,5,3,i%4===0?'#fb9d44':i%3?'#713821':'#f6c472','#78341a',1.2);
     line([[-7,-3],[7,-3]],'#ffc581b0',1.6)
    })
   }
   for(let i=0;i<15;i++){
    let f=(time*1.3+i*.67)%1;
    oval(92*Math.cos(i*4),-31+18*Math.cos(i),.7+5*f,.5+3*f,'#e6923f','#ffdf8b',1)
   }
   steam(0,-45,88,109)
  })
 }
 function spoon(x,y,a,filled){
  local(x,y,a,1,()=>{
   line([[0,0],[0,-118]],ink,18);line([[0,0],[0,-118]],'#ad723b',13);line([[-3,0],[-3,-116]],'#e2ad65',3);
   oval(0,0,23,17,'#824427',ink,3);oval(0,-2,19,12,filled?'#ca6b2d':'#562b18','#d58a4e',2);
   if(filled)for(let i=-1;i<=1;i++)box(10*i-5,-6+i*3,10*i+4,2+i*3,2,i===-1?'#f0ac41':'#673623')
  });arm(x+94*Math.sin(a),y-94*Math.cos(a),false,-.23)
 }
 function cook(){
  let lift=E(.67,.95),angle=p*PI*5;
  fire(0,101,1.27);pan(0,19,1.16);
  arm(-188,-6+wave(3)*2,true,.28);
  let x=lerp(63*Math.cos(angle),-18,lift),y=-21+17*Math.sin(angle)-100*lift;
  spoon(x,y,1.11-.18*wave(3)+.59*lift,lift>.1);
  if(lift>.5)for(let i=0;i<3;i++){let f=(time*2.3+i*.37)%1;oval(x-4+i*5,y+12+f*59,2,4,'#e08f44')}
 }
 function jar(x,y,k,fill,cap,twist=0){
  local(x,y,0,k,()=>{
   shade(4,8,77,20);
   box(-47,-120,47,3,14,grad(-47,0,48,0,'#668075c9','#daebc6a6','#678170af','#c5dac2b9'),'#33473e',3);
   oval(0,-113,44,12,'#abc8b986','#edeeda',2);
   if(fill>0){
    let top=-6-fill*93;
    box(-40,top,40,-4,Math.min(9,fill*41),'#823e1f');oval(0,top,40,9,'#c56929');
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
     let x=-28+18*i+3*Math.cos(j*i+1),y=-16-23*j+3*Math.sin(j+i);
     if(y<top)continue;
     local(x,y,.3*Math.sin(i+j),1,()=>{box(-9,-9,9,9,4,(i+j)%3?'#ae5b30':'#69391e','#6c341c',1.5);line([[-6,-6],[4,-6]],'#cf864a',2)})
    }
   }
   box(-37,-101,-30,-17,4,'#eaf6d18c');box(32,-90,37,-15,3,'#eaf6d15c');
   for(let i=0;i<7;i++)line([[16,-16-i*11],[i%2?22:26,-16-i*11]],'#fff2c2bf',1.8);
   path('#f5ffdf',2,[-38,-7,-10,0,19,0,37,-7]);
   box(-40,-133,40,-109,4,'#b2c6b68f','#63796b',2);oval(0,-130,40,9,'#433526','#ebefd7',3);
   if(cap>0){
    let h=-130-(1-cap)*77;
    box(-45,h-4,45,h+16,6,steel(-45,0,45,2),ink);
    for(let j=-39;j<40;j+=5){let xx=j+twist*4%5;line([[xx,h+4],[xx,h+13]],'#454c48a0',1.5)}
    oval(0,h-6,44,10,'#a9ac90','#ffedb9',2);
    oval(0,h-6,32,7,'#c8c6aa','#838875',1.5)
   }
   if(cap===1){box(-29,-74,28,-36,2,'#ebd4a2','#bca16d',1);poly([[-22,-50],[-8,-67],[3,-57],[9,-61],[19,-50]],'#456055');line([[-18,-44],[17,-44]],'#9a542f',2)}
  })
 }
 function can(){
  bench();pan(-157,-41,.67);jar(151,-5,.72,1,1);jar(219,23,.69,1,1);
  let phase=ease(.03,.63,p)*3,j=Math.min(2,Math.floor(phase)),u=phase-j;
  let rise=ease(.06,.45,u),pour=ease(.45,.65,u),ret=j===2?0:ease(.7,.99,u);
  let cover=E(.68,.85),twist=E(.84,.98),off=E(.61,.687),fill=(j+pour)/3;
  jar(0,103,1.11,fill,cover,twist*10);
  arm(-56,58,true,.26);
  if(p<.68){
   let x=-137+144*(rise-ret)+330*off,y=-58-52*Math.sin((rise-ret)*PI)-7*(rise-ret)-26*off;
   if(pour>0&&pour<1){line([[2,-53],[5,-39]],'#d88738',9);oval(-2,-44,6,6,'#773816')}
   spoon(x,y,1.2+pour*.84,u<.6)
  }else{
   let a=twist*PI*2,approach=E(.68,.755);
   arm(lerp(428,46+12*Math.cos(a),approach),-42-(1-cover)*85+7*Math.sin(a),false,-.34+.14*Math.sin(a))
  }
 }
 function preserve(){
  let dry=/dry/i.test(w.a.name);
  if(dry)bench();else fire(0,108,1.36);
  for(let d of [-1,1]){
   let x=d*204;
   box(x-10,-146,x+10,135,5,grad(x-10,0,x+10,0,'#5b3521','#b97e43','#60401e'),ink);
   line([[x,-101],[x+43*d,119]],'#442a19',15);
   line([[x,-101],[x+43*d,119]],'#b57a47',8)
  }
  box(-244,-136,244,-114,9,grad(0,-136,0,-114,'#c29b66','#8d5d34','#603e29'),ink);
  for(let d of [-1,1])for(let j=0;j<4;j++)cord([[d*(193+j*6),-139],[d*(199+j*6),-112]]);
  let progress=5*ease(0,.83,p),heat=dry?0:E(.52,.95);
  for(let j=0;j<7;j++){
   let slot=progress-j+2;if(slot<0)break;
   let x=(j-3)*50,y=-115+218*(1-ease(0,.84,slot)),angle=.04*wave(3,j)+.08*(1-ease(.7,.97,slot));
   local(x,y,angle,1,()=>{
    path('#e0e4c8',4,[-4,31,-15,-10,-5,-31,7,-15,15,-3,3,4,3,13]);
    let L=154+Math.sin(j*13)*18-24*heat;
    poly([[-14,18],[0,11],[15,22],[21,L*.61],[10,L+8],[-11,L],[-19,L*.51]],grad(-18,0,15,0,'#61321e','#bf7547','#73371c'),ink);
    for(let i=0;i<5;i++){let h=24+i*(L-42)/5;line([[-10,h],[1,h+9],[12,h+11]],'#dc9965',2)}
    if(heat){g.globalAlpha*=heat;poly([[-14,18],[0,11],[15,22],[21,L*.61],[10,L+8],[-11,L],[-19,L*.51]],'#36170694')}
   })
  }
  if(!dry)steam(0,70,147,167);
  let f=Math.min(4,Math.floor(progress)),u=progress-f,yy=-94+218*(1-ease(0,.84,u)),next=f<4?ease(.83,1,u):0;
  arm(-201,7+wave(3),true,.18);arm(50*(f+next-1)+20+85*E(.82,.96),yy+218*(f===4?E(.82,.98):next),false,-.43)
 }
 function fur(){
  bench();
  for(let d of [-1,1]){
   let x=d*212,y=d*131;line([[x,-155],[x,155]],ink,22);line([[x,-155],[x,155]],'#865934',17);
   line([[-237,y],[237,y]],ink,22);line([[-237,y],[237,y]],'#a86d3a',17);
   for(let j=-3;j<=3;j++){cord([[x,j*40],[x*.69,j*28]]);cord([[j*60,y],[j*50,y*.66]])}
  }
  const hide=[[-174,-94],[-122,-78],[-50,-92],[0,-109],[54,-91],[128,-79],[172,-96],[144,-44],[167,11],[147,53],[180,98],[80,86],[3,111],[-72,89],[-173,99],[-151,47],[-169,-14],[-142,-57]];
  poly(hide,grad(-170,-82,140,108,'#8d5b38','#be8a60','#6d432a'),ink,4);
  let col=5*E(0,.95),idx=Math.min(4,Math.floor(col)),x=-121+60*(idx+(idx<4?ease(.75,1,col-idx):0)),y=75-146*Math.sin(PI*col)**2;
  g.save();g.clip();
  for(let i=0;i<5;i++){
   let cx=-121+i*60,top=col-i>.5?-86:y;if(i>col)break;
   box(cx-34,top,cx+34,110,10,'#d2af7b');
   for(let k=-3;k<=3;k++)line([[cx+k*8,top+9],[cx+k*8+3,90]],'#b59161aa',1.4)
  }
  g.restore();arm(-177,-20,true,.28);
  box(x-36,y-7,x+36,y+7,2,steel(x-35,y,x+35,y),ink);line([[x,y+5],[x+38,y+57]],ink,18);line([[x,y+5],[x+38,y+57]],'#995f31',13);
  arm(x+36,y+51,false,-.25)
 }
 g.save();g.lineCap='round';g.lineJoin='round';
 switch(w.kind){case 'loading':load();break;case 'harvest':fieldDress();break;case 'can':can();break;case 'preserve':preserve();break;case 'cook':cook();break;case 'fur':fur();break}
 g.restore()
}
