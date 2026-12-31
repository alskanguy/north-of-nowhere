/* The meal and tool follow one cooking clock. All inventory changes are left to
   the action callback. Reuse the cooked food drawing on small enamel plates. */
'use strict';
const skilletArt=(()=>{
 const pi=Math.PI, edge='#261f18',shine='#ffeab5';
 const recipes={
  steak:['Laying out the steak and potato','Turning the steak','Resting the browned steak'],
  salmon:['Laying in the salmon','Searing the fillet','Lifting out the salmon'],
  trout:['Heating the skillet','Turning the fillet','Lifting out the fish'],
  stew:['Stirring in the game','Simmering the stew','Ladling out a serving'],
  soup:['Stirring in the peas','Simmering the soup','Ladling out a serving'],
  hash:['Spreading the potatoes','Turning the hash','Crisping the edges'],
  bannock:['Patting out the dough','Turning the bannock','Checking the golden crust']
 };
 function profile(key){
  if(!Object.hasOwn(recipes,key))return null;
  return {kind:'meal',steps:recipes[key],sound:'fire',ms:key==='soup'||key==='stew'?3850:3450};
 }
 function painter(g,A,time=0){
  const {line,oval,poly,grad,spot,arm,ease}=A;
  const wave=(rate,seed=0)=>Math.sin(time*rate+seed);
  const steel=(x,y,X,Y)=>grad(x,y,X,Y,'#303f46','#8b9390','#e0ddbb','#697677','#303831');
  function place(x,y,angle,draw){
   g.save();g.translate(x,y);g.rotate(angle);draw();g.restore()
  }
  function paint(fill,stroke,width=2){
   if(fill){g.fillStyle=fill;g.fill()}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function curve(x,y,X,Y,a,b,color,width){
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(X,Y,a,b);paint(null,color,width)
  }
  function flecks(n,rx,ry,salt){
   for(let i=0;i<n;i++){
    let r=Math.sqrt((i+.5)/n),x=rx*r*Math.cos(i*2.4),y=ry*r*Math.sin(i*2.4);
    line([[x,y],[x+1+i%4,y-1.4]],i%4?'#5429119e':salt,1.3+i%3*.7)
   }
  }
  function steak(done){
   g.beginPath();g.moveTo(-98,-22);g.bezierCurveTo(-77,-76,3,-54,49,-41);
   g.bezierCurveTo(117,-24,119,28,61,45);g.bezierCurveTo(-3,72,-67,39,-87,17);
   g.quadraticCurveTo(-105,3,-98,-22);g.closePath();
   paint(done?grad(0,-57,9,44,'#693320','#a65424','#67301e'):grad(0,-60,0,50,'#b73d30','#913526','#74251d'),done?'#ca8035':'#d99672',5);
   curve(-82,-21,-53,-62,-4,-34,'#f6bc729c',4);
   curve(-11,-46,-36,-12,-28,37,done?'#663122':'#da8973',4);
   curve(-31,2,14,27,65,31,done?'#bf663c':'#cb7360',3);
   if(done){
    g.save();g.beginPath();g.ellipse(0,0,91,45,.09,0,2*pi);g.clip();
    for(let i=-5;i<6;i++){
     let x=i*22;line([[x-32,-49],[x+32,49]],'#401b10d6',7);line([[x-28,-49],[x+36,49]],'#f4a5538f',2)
    }
    g.restore();flecks(45,89,43,'#ffda80')
   }
  }
  function fish(salmon,done){
   let palette=salmon?(done?['#fdb76a','#fa7e3d','#bd4121']:['#fa9d77','#eb6844','#d64f30']):(done?['#ffe7a5','#e9b15b','#b97533']:['#f5dfba','#eab39c','#b68170']);
   g.beginPath();g.moveTo(-130,-15);g.quadraticCurveTo(-83,-57,47,-46);g.quadraticCurveTo(118,-44,128,-18);
   g.quadraticCurveTo(141,6,112,43);g.quadraticCurveTo(36,64,-40,39);g.lineTo(-136,13);g.closePath();paint(grad(0,-46,4,51,...palette),'#7e3821',3);
   g.save();g.clip();
   for(let i=0;i<11;i++){
    let x=i*24-113;
    curve(x-13,-49,x-12,-25,x+11,-5,salmon?'#ffdeaa':'#fff3c4',4);
    curve(x+11,-5,x-3,12,x-3,52,salmon?'#ffd699':'#fff3c4',4);
    curve(x-7,-49,x-6,-25,x+17,-5,'#8b3e2177',1.9)
   }
   if(!salmon){
    curve(-130,6,-12,54,132,17,'#4c5143',21);curve(-130,3,-12,51,132,14,'#919684',10);
    for(let i=0;i<26;i++){let x=i*10-125;oval(x,30-.001*x*x+Math.sin(i*5)*5,2.5,2,'#222f30')}
   }
   if(done){
    for(let i=0;i<19;i++){
     let x=i*14-130;
     line([[x,-40+6*Math.cos(i*7)],[x+5,-28+5*Math.sin(i*5)]],'#7b35149e',6)
    }
    flecks(31,116,33,shine)
   }
   g.restore()
  }
  function bannock(done){
   oval(0,0,124,65,grad(-25,-60,20,60,...(done?['#f2b355','#e98d3a','#a7531e']:['#fff5d3','#efdbac','#d3ad73'])),'#865522',4);
   for(let i=0;i<17;i++){
    let a=i*2.4,r=Math.sqrt(i/17);
    oval(104*r*Math.cos(a),52*r*Math.sin(a),8+i%3*4,3+i%3*2,done?'#8d471c8f':'#b4834b40')
   }
   for(let i=-1;i<=1;i++){
    let x=i*52;curve(x-29,-39,x,-5,x+23,37,done?'#994c1c':'#b6864f',11);
    curve(x-29,-40,x,-6,x+23,36,done?'#fcd589':'#fff3d0',6)
   }
   flecks(40,116,50,'#fff0be')
  }
  function wedge(x,y,r,angle,done){
   place(x,y,angle,()=>{
    g.scale(r,r);
    g.beginPath();g.moveTo(-32,-3);g.bezierCurveTo(-31,27,28,26,33,-3);g.lineTo(24,-10);g.lineTo(-24,-10);g.closePath();
    paint(done?'#9e4f1a':'#b6824c','#572c14',2);
    oval(0,-6,31,13,grad(0,-17,0,7,...(done?['#ffe7a2','#eea237']:['#fff4bf','#f9d580'])),'#cf8227',2);
    if(done)flecks(8,25,10,shine)
   })
  }
  function sides(done){
   for(let [x,y,a] of [[58,-62,.30],[110,-36,.94],[122,6,-.69],[96,44,-.18],[48,61,-.23]])wedge(x,y,1,a,done)
  }
  function morsel(k,done=true){
   if(k==='peas'){oval(0,0,8,7,'#a4b742','#49511a',1.6);oval(-1,-2,4,2,'#e2df75');return}
   if(k==='onion'){curve(-18,-7,2,15,14,-4,'#8b5022',8);curve(-18,-8,2,14,14,-5,'#f4d89e',5);return}
   let [light,side,top]=k==='meat'?['#d5813c','#542314','#853719']:k==='carrot'?['#ffcb63','#ac4418','#f4771b']:done?['#ffeb99','#a24f1a','#f4b345']:['#fffdd4','#c6904a','#ffe6a5'];
   poly([[-16,-5],[-7,-11],[12,-8],[16,4],[6,12],[-14,8]],side,'#5f371d',1.5);
   poly([[-15,-5],[-6,-12],[12,-8],[7,5],[-15,2]],top);
   line([[-14,-4],[-6,-10],[8,-7]],light,2);
   if(done)line([[-7,-3],[-1,-2]],side,2)
  }
  function hash(turn,done){
   for(let i=0;i<35;i++){
    let u=Math.sqrt((i+1)/35),a=i*2.4,v=Math.sin(turn*pi)*(.45+(i%5)*.18);
    place(u*139*Math.cos(a+turn*.24),u*63*Math.sin(a+turn*.24)-v*19,a*.7+turn*(i%4),()=>morsel(i%5?'potato':'onion',done))
   }
  }
  function entree(key,done){
   // A dark lower edge gives the cuts depth when lifted from the pan.
   if(key==='bannock'){oval(0,9,125,65,'#834317',edge);bannock(done)}
   else if(key==='steak'){oval(0,11,99,51,'#54251a',edge);steak(done)}
   else{
    g.beginPath();g.moveTo(-135,9);g.quadraticCurveTo(-9,86,109,58);g.lineTo(127,21);g.lineTo(123,-3);g.closePath();
    paint('#434639',edge);fish(key==='salmon',done)
   }
  }
  function broth(key,turn){
   let pea=key==='soup',base=pea?['#687529','#a29a39','#7d821e']:['#7c3816','#ce6c24','#a04d1f'];
   oval(0,0,173,85,grad(0,-80,0,65,...base),'#422713',3);
   for(let i=0;i<38;i++){
    let a=i*2.4+turn*(1-i/58),r=Math.sqrt((i+.5)/38),x=145*r*Math.cos(a),y=70*r*Math.sin(a);
    place(x,y,a,()=>morsel(pea?['peas','peas','carrot','peas','peas'][i%5]:['meat','carrot','onion','meat','carrot'][i%5]))
   }
   for(let i=0;i<19;i++){
    let a=i*2.4,f=(i*.73+time*1.3)%1,x=145*Math.cos(a),y=65*Math.sin(a);
    oval(x,y,1+7*f,1+3*f,pea?'#bbce5a':'#ef903e','#ffe699',1.4)
   }
  }
  function plate(key,x,y,size){
   place(x,y,0,()=>{
    g.scale(size/430,size/430);g.lineCap='round';g.lineJoin='round';
    spot(0,38,218,139);
    let wet=key==='stew'||key==='soup';
    oval(0,21,206,117,'#a6ac99','#20392f',7);
    oval(0,0,207,124,grad(0,-120,0,110,'#fdf4d6','#c4cec1','#ece9c9'),'#3f7772',10);
    oval(0,-1,181,102,'#d9d8bd','#889f8e',3);
    if(wet){
     g.scale(1,1.17);broth(key,.3)
    }else{
     spot(6,12,172,80,'#6d381995');
     g.scale(1.1,1.30);
     if(key==='hash'){hash(1,true);return}
     if(key==='steak')sides(true);
     place(key==='steak'?-42:0,-5,key==='steak'?.16:-.14,()=>entree(key,true))
    }
   })
  }
  function heat(){
   spot(0,115,349,111);
   spot(0,103,320,109,'#ff6409da');
   for(let d of [-1,1])place(0,114,.17*d,()=>{
    g.beginPath();g.roundRect(-160,-18,320,36,12);paint(grad(0,-17,0,19,'#be602d','#763a1f','#36231b'),edge,3);
    for(let i=-6;i<7;i++){
     let x=i*23;
     line([[x,-15],[x+7,-6],[x+4,4],[x+14,11]],i%3?'#d9571a':'#552b17',2)
    }
   });
   for(let i=0;i<17;i++){
    let x=(i-8)*16,y=129-5*Math.abs(i-8)+6*wave(5,i),h=41+21*wave(8,i*13),lean=7*wave(5,i);
    poly([[x-15,y-5],[x+lean,y-h-31],[x+5,y-23],[x+17,y-h],[x+10,y+1]],i%2?'#f76a23':'#ef8c2d');
    poly([[x-8,y-2],[x+lean,y-h],[x+9,y]],'#ffdc62')
   }
   for(let i=0;i<11;i++){
    let f=(i*.71+time*.67)%1;
    oval((i%2?-1:1)*(165+35*f+19*wave(3,i)),106-f*159,1.3,3,'#ffbc43')
   }
  }
  function stove(){
   spot(0,180,387,70);
   for(let d of [-1,1]){
    let x=d*223;
    poly([[x-22,172],[x+22,172],[x+17,227],[x-17,227]],steel(x-20,177,x+20,177),edge)
   }
   // Raised cooking surface and a firebox with a brass latch.
   poly([[-223,-148],[223,-148],[288,123],[-288,123]],grad(-190,-130,70,164,'#273637','#596665','#384340','#192621'),edge,4);
   for(let d of [-1,1])for(let j=0;j<5;j++){
    let xx=-213+j*8;
    line([[xx*d,-115],[(xx-43)*d,107]],'#172021',5);
    line([[(xx+3)*d,-115],[(xx-40)*d,107]],'#938f76',1.6)
   }
   g.beginPath();g.roundRect(-272,125,544,86,11);paint(grad(-262,0,270,0,'#141f1e','#384849','#222f31','#171f1b'),edge,4);
   line([[-284,126],[284,126]],'#151e1b',14);
   line([[-285,122],[285,122]],'#9f9577',3);
   g.beginPath();g.roundRect(-146,137,292,67,10);paint('#192124','#726f5d',3);
   g.beginPath();g.roundRect(-118,145,236,49,8);paint(grad(0,145,0,195,'#441612','#ac431f','#ed8429'),'#0d1513',4);
   for(let i=0;i<12;i++){
    let x=-91+16*i,tip=159+7*wave(8,i),lean=8*wave(6,i);
    poly([[x-12,191],[x+lean,tip],[x+6,179],[x+13,tip+7],[x+10,191]],'#ffaf37');
    poly([[x-7,191],[x-4,tip+13],[x+7,191]],'#ffe372')
   }
   for(let x=-84;x<=90;x+=28)line([[x,144],[x,195]],'#251f1b',6);
   for(let y of [151,190]){
    line([[-153,y],[-128,y]],'#141915',18);line([[-153,y-2],[-128,y-2]],'#777969',6)
   }
   line([[138,167],[197,159]],'#181713',14);line([[138,165],[197,157]],'#c59649',8);
   oval(197,157,12,11,'#ae6c37',edge);oval(194,154,6,4,'#ffe189')
  }
  function iron(wet){
   let r=wet?192:222,h=wet?99:116,b=wet?112:132;
   let metal=grad(-r,0,r,0,'#152126','#53605b','#212d30','#121919','#635849');
   if(wet){
    for(let d of [-1,1]){
     let grip=[[d*174,-13],[d*231,-17],[d*239,-3],[d*233,8],[d*163,18]];
     line(grip,edge,18);line(grip,steel(0,-24,0,15),12)
    }
   }else{
    line([[-170,48],[-307,120]],edge,40);
    line([[-170,48],[-307,120]],steel(-226,62,-206,98),33);
    line([[-221,74],[-315,124]],'#462715',34);
    line([[-221,71],[-315,121]],'#95572c',26);
    line([[-219,63],[-313,113]],'#da974b',4);
    oval(-315,124,8,6,'#1e2624',shine,1.3)
   }
   g.beginPath();g.moveTo(-r,0);g.lineTo(-r*.9,b*.53);g.bezierCurveTo(-r*.72,b*1.45,r*.72,b*1.45,r*.90,b*.53);g.lineTo(r,0);g.closePath();
   paint(metal,'#191c1b',4);
   curve(-r*.70,b*.79,0,b*1.41,r*.70,b*.79,'#bd7135',4);
   oval(0,0,r,h,grad(0,-h,0,h,'#171f21','#2d3132','#69614f'),steel(-r,0,r,0),8);
   if(!wet){
    oval(0,5,r-15,h-15,grad(-66,-88,0,125,'#171b1b','#50473a','#342d23'),'#0f1618',2);
    for(let i=0;i<32;i++){
     let a=i*2.4,r=.76+.16*wave(4,i),f=(i*.56+time*2)%1,x=193*r*Math.cos(a),y=95*r*Math.sin(a);
     oval(x,y,1+3*f,1+1.7*f,'#edb96e88','#fbe495c2',.85)
    }
    for(let d of [-1,1])oval(-185,d*13+3,5,6,'#9e9f87','#23211b')
   }
  }
  function vapor(strength){
   for(let i=0;i<8;i++){
    let f=(time*.51+i*.59)%1,x=96*Math.sin(i*5)+17*wave(2,i),y=-22-f*154;
    g.save();g.globalAlpha*=.36*strength*Math.sin(f*pi);
    g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-28,y-32,x+27,y-42,x+9,y-75);
    paint(null,'#fff1d4',2+f*7);g.restore()
   }
  }
  function turner(x,y,a){
   place(x,y,a,()=>{
    let blade=steel(-33,-16,-23,27);
    line([[43,0],[234,0]],edge,19);line([[43,0],[234,0]],steel(0,-8,0,8),14);
    line([[128,0],[235,0]],edge,24);line([[128,0],[235,0]],'#a96937',19);line([[128,-6],[235,-6]],'#dfa654',3);
    for(let xx of [139,223])oval(xx,1,3.5,3.5,'#ddd9bd',edge,1);
    poly([[-56,-31],[33,-27],[73,-8],[73,8],[33,27],[-56,31]],blade,edge);
    for(let v of [-14,0,14])line([[-39,v],[22,v]],'#374150',5)
   })
  }
  function ladle(key,p){
   const u=ease(.05,.72,p),lift=ease(.66,.90,p),a=u*4*pi+.20,
    x=(1-lift)*89*Math.cos(a)-38*lift,y=(1-lift)*38*Math.sin(a)-137*lift;
   let gripX=188+47*Math.cos(a),gripY=38+31*Math.sin(a)-98*lift;
   let tilt=Math.atan2(gripY-y,gripX-x),length=Math.hypot(gripY-y,gripX-x)+32;
   place(x,y,tilt,()=>{
    line([[0,0],[length,0]],edge,20);line([[0,0],[length,0]],'#a56835',14);line([[0,-4],[length,-4]],'#d89b52',3);
   });
   if(lift>.2){
    for(let i=0;i<4;i++){
     let f=(time*2.6+i*.7)%1;
     oval(x-15+i*6,y+lift*(25+f*f*97),2.4,4,key==='soup'?'#c2c33f':'#e2883e')
    }
   }
   oval(x,y+8,42,25,grad(x-42,y,x+42,y,'#572915','#bd7338','#652913'),edge);
   oval(x,y,43,18,key==='soup'?'#8f922c':'#b65c27','#edb460',4);
   for(let i=-1;i<2;i++)place(x+i*19,y+i*3,i,()=>{
    g.scale(.72,.72);morsel(key==='soup'?'peas':i?'meat':'carrot')
   });
   arm(gripX,gripY,false,tilt)
  }
  function fry(key,p){
   let entry=1-ease(.04,.26,p),under=ease(.28,.46,p),flip=ease(.42,.65,p),serve=ease(.71,.94,p),toss=Math.sin(flip*pi);
   let hashMeal=key==='hash',x0=key==='steak'?-42:0,tilt=.18*(1-serve)+.08*wave(4),done=flip>.5;
   let x=x0+115*entry+19*serve+21*toss,y=-7-82*entry-93*serve-85*toss;
   let toolX=x+(hashMeal?64*Math.cos(p*13):97*(1-under)*(1-entry)),toolY=y+20+(hashMeal?16*Math.sin(p*11):0);
   if(key==='steak')sides(done);
   if(hashMeal)hash(flip,done);
   turner(toolX,toolY,tilt);
   if(!hashMeal){
    place(x,y,key==='steak'?.15:-.12,()=>{
     // Roll across the long axis of the cut. Present the seared face on landing.
     g.scale(1,.14+.86*Math.abs(Math.cos(flip*pi)));
     entree(key,done)
    })
   }else place(toolX-14,toolY,.19,()=>{
    for(let i=-1;i<2;i++)place(i*23,-13-i*3,i,()=>morsel('potato',done));
    morsel('onion')
   });
   arm(toolX+177*Math.cos(tilt),toolY+177*Math.sin(tilt),false,tilt-.45);
  }
  function scene(key,p,onStove){
   let wet=key==='soup'||key==='stew';
   if(onStove)stove();
   else place(0,wet?0:37,0,heat);
   g.save();g.translate(0,wet?-48:-29);iron(wet);
   if(wet){broth(key,5*ease(.05,.74,p));arm(-232,-4,true,.27);ladle(key,p)}
   else{arm(-274,102,true,.29);fry(key,p)}
   vapor(.4+.6*ease(.03,.45,p));g.restore()
  }
  return {plate,scene}
 }
 return {profile,painter}
})();
function drawRecipeIcon(g,key,x,y,size){if(key==='syrupBannock')key='bannock';if(key==='herbHash')key='hash';if(drawWildDish(g,key,x,y,size))return;skilletArt.painter(g,workArt(g)).plate(key,x,y,size)}
function drawRecipeWork(g,w,p,time,A){if(drawWildDish(g,w.a.recipe,0,0,535,p,time))return;skilletArt.painter(g,A,time).scene(w.a.recipe==='syrupBannock'?'bannock':w.a.recipe==='herbHash'?'hash':w.a.recipe,p,w.stove)}
// Draw in the same 430-unit space as the other cookbook plates. During a
// cooking action, lay out the food and finish it with fresh garnishes.
function wildDishSteps(id){
 const steps={
  panGame:['Slicing the seared game','Chopping wild chives','Scattering chives over the steak'],
  greens:['Wilting fireweed shoots','Turning the greens','Adding wild onion'],
  cranRoast:['Resting the game','Spooning on the sauce','Finishing with lowbush cranberries'],
  berryCake:['Browning the bannock','Checking the crust','Topping with fresh blueberries'],
  syrupBannock:['Mixing the dough','Browning the bannock','Drizzling birch syrup'],
  herbHash:['Heating the skillet','Turning the potatoes','Adding dried herbs'],
  spruceTea:['Warming the mug','Steeping the spruce tips','Pouring a cup of tea']
 }[id];
 return steps?{kind:'meal',steps,sound:'fire',ms:3250}:null;
}
function drawWildDish(g,id,x,y,size,progress=1,time=0){
 if(!['panGame','greens','cranRoast','berryCake','spruceTea'].includes(id))return false;
 const {poly,line,oval,grad,spot,ease}=workArt(g),p=progress;
 const twopi=Math.PI*2,edge='#342921',shine='#ffecbc',teal='#356c66';
 const done=ease(.29,.65,p);
 function at(xx,yy,a,fn){
  g.save();g.translate(xx,yy);g.rotate(a);fn();g.restore();
 }
 function finish(fill,stroke=null,width=2){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function arc(x,y,cx,cy,X,Y,col,width){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,X,Y);finish(null,col,width);
 }
 function scatter(i,xx,yy,a,fn){
  let f=ease(.53+i%7*.032,.75+i%7*.033,p);
  if(f>0)at(xx+30*(1-f),yy-166*(1-f*f),a-3*(1-f),fn);
 }
 function steam(xx,yy,h,a){
  g.save();g.globalAlpha*=a;
  for(let i=-1;i<=1;i++){
   const xx0=xx+i*36,dx=Math.cos(time*3+i*2)*9,w=h*(i===0?1:.74);
   g.beginPath();g.moveTo(xx0,yy);
   g.bezierCurveTo(xx0+31+dx,yy-w*.36,xx0-25+dx,yy-w*.60,xx0+dx,yy-w);
   finish(null,grad(0,yy,0,yy-w,'#fff7d300','#ffffea','#e4f5ff00'),10);
  }
  g.restore();
 }
 function plate(){
  spot(0,40,218,136);oval(0,21,206,117,'#a6ac99','#20392f',7);
  oval(0,0,207,124,grad(0,-120,0,110,'#fdf4d6','#c4cec1','#ece9c9'),teal,10);
  oval(0,-1,181,102,'#d9d8bd','#889f8e',3);
  spot(4,14,179,100,'#6d3819bf');
  arc(-146,-78,0,-146,144,-79,'#ffffdfbb',4);
 }
 function berry(xx,yy,r,red){
  const pal=red?['#ff8861','#d42033','#740f25']:['#a7c8ff','#5367ad','#24234d'];
  const b=g.createRadialGradient(xx-r*.35,yy-r*.42,0,xx,yy,r*1.06);
  pal.forEach((c,i)=>b.addColorStop(i*.5,c));
  oval(xx,yy+r*.29,r*1.08,r*.94,'#4518258c');
  oval(xx,yy,r,r*.95,b,red?'#81162b':'#292452',1.6);
  oval(xx-r*.34,yy-r*.41,r*.29,r*.14,'#fff6dcda');
  if(red)oval(xx+r*.39,yy-r*.27,r*.16,r*.1,'#570f1f');
  else{
   let star=[];
   for(let k=0;k<10;k++){
    let a=k*twopi/10,L=r*(k%2?.16:.36);
    star.push([xx+r*.25+L*Math.sin(a),yy-r*.22+L*Math.cos(a)*.83]);
   }
   poly(star,'#1d2149');
  }
 }
 function slicedGame(sauce){
  oval(0,19,144,60,'#6c301aa8');
  for(let i=0;i<5;i++){
   const f=ease(.03+i*.06,.23+i*.06,p),t=(i-2);
   if(!f)continue;
   at(t*46+35*(1-f),t*10-68*(1-f),.39-.038*t,()=>{
    const H=62-t*t*4;
    g.beginPath();g.moveTo(-31,-H*.86);
    g.bezierCurveTo(-22,-H*1.12,25,-H*1.05,32,-H*.84);
    g.bezierCurveTo(45,-H*.27,39,H*.59,22,H*.95);
    g.quadraticCurveTo(-12,H*1.24,-34,H*.88);g.closePath();
    finish(grad(-24,0,35,0,'#63291a','#a54b27','#ea976a','#a0482f'),edge,3);
    arc(29,-H*.73,37,0,18,H*.79,'#ffd5a0',3);
    g.beginPath();g.moveTo(-37,-H*.90);
    g.bezierCurveTo(-18,-H*1.26,21,-H*1.16,26,-H*.97);
    g.quadraticCurveTo(31,1,10,H*.78);
    g.quadraticCurveTo(-17,H*1.05,-34,H*.71);
    g.quadraticCurveTo(-41,0,-37,-H*.90);
    finish(grad(0,-H,0,H,'#cb7a3d','#843a18','#b96526','#5a2916'),'#5e2413',3);
    for(let j=-1;j<=1;j++){
     const v=H*j*.50;
     arc(-34,v-15,-13,v-8,14,v+3,'#401b13',7);
     line([[-30,v-9],[-8,v+1]],'#f5b252',2);
    }
    arc(-32,-H*.9,-11,-H*1.11,19,-H*.96,shine,3);
    for(let k=0;k<10;k++)oval(-27+(k*19+i*4)%37,H*((k*11+i*7)%19/12-.79),1.7,1.3,k%3?'#472215':'#ffe8a2');
   });
  }
  if(sauce){
   if(done>0)at(5,-6,.15,()=>{
    g.scale(done,done);g.beginPath();g.moveTo(-118,-15);
    g.bezierCurveTo(-103,-62,-51,-34,8,-42);g.bezierCurveTo(99,-54,135,-20,115,11);
    g.bezierCurveTo(101,38,111,63,92,61);g.bezierCurveTo(68,58,105,11,48,20);
    g.bezierCurveTo(9,28,41,68,19,66);g.bezierCurveTo(-1,64,8,30,-54,24);
    g.bezierCurveTo(-113,19,-130,17,-118,-15);g.closePath();
    finish(grad(0,-43,0,35,'#ec4d38','#a51227','#761421'),'#6c1622',2.5);
    arc(-98,-21,-68,-36,-43,-27,'#ffae76',4);
    arc(30,-35,60,-39,83,-29,'#ffae76',3);
   });
   let pts=[[-72,-19],[-45,-31],[4,-43],[36,-36],[57,-13],[94,2],[-101,-12],[-49,0],[-17,-13],[16,-7],[43,14],[-117,38],[-90,46],[-131,20]];
   pts.forEach(([u,v],i)=>scatter(i,u,v,0,()=>berry(0,0,12+i%4,true)));
  }else{
   for(let i=0;i<35;i++){
    let a=i*2.4,r=Math.sqrt(i/35),u=121*r*Math.cos(a),v=48*r*Math.sin(a)+.2*u-6;
    scatter(i,u,v,i*1.85,()=>{
     let w=6+i%6;
     poly([[-w,-4],[w,-4],[w,4],[-w,4]],i%3?'#63a32e':'#92c346','#324a18',1.5);
     line([[-w,-2],[w-2,-2]],'#c9e376',2);
     oval(w,0,2,4,'#53770d','#deee97',1.4);
    });
   }
  }
 }
 function greens(){
  spot(0,52,215,119);
  line([[82,2],[194,-94]],edge,32);line([[82,2],[194,-94]],'#9d5c33',23);
  line([[132,-51],[192,-99]],'#e2a76f',4);oval(193,-94,6,6,edge);
  oval(-16,20,175,112,grad(-180,0,173,0,'#191e21','#50585a','#171d20'),edge,5);
  oval(-16,-9,182,112,grad(0,-108,0,121,'#172323','#484637','#25282a'),'#aaa990',8);
  oval(-16,-7,164,94,'#413522','#1a2222',5);
  at(-13,-3,-.11,()=>{
   for(let i=0;i<12;i++){
    let a=i*2.40,r=Math.sqrt((i+1)/12),u=r*83*Math.cos(a),v=r*59*Math.sin(a);
    let f=ease(i*.025,.21+i*.025,p);
    if(!f)continue;
    at(u,v-79*(1-f),-.37+.54*Math.sin(a)+.18*Math.sin(p*Math.PI*4+i)*(1-done),()=>{
     let top=i%3?'#b7cd46':'#84b54e';
     arc(-70,6,-17,-7,59,0,'#354418',12);
     arc(-70,4,-17,-9,59,-2,'#df8783',7);
     for(let j=0;j<5;j++){
      let t=-42+j*17,d=(j%2?1:-1);
      g.beginPath();g.moveTo(t,-2);g.quadraticCurveTo(t+17,d*28,t+47,d*20);
      g.quadraticCurveTo(t+31,1,t,-2);
      finish(grad(t,0,t+39,d*22,'#386721',top),'#304820',1.8);
      arc(t+3,-2,t+17,d*9,t+35,d*17,'#e0e984b0',1.5);
     }
     poly([[39,-3],[58,-13],[73,-6],[65,-2],[50,3]],'#c94c70','#593840');
     line([[51,-6],[63,-8]],'#ffbda0',2);
    });
   }
   for(let i=0;i<12;i++){
    let a=i*2.4,r=Math.sqrt((i+1)/12);
    scatter(i,r*124*Math.cos(a),r*67*Math.sin(a),a,()=>{
     arc(-24,-7,0,23,24,-7,'#915322',10);
     arc(-24,-9,0,21,24,-9,'#f8df9f',7);
     arc(-22,-10,0,17,22,-10,'#fff8d8',2);
    });
   }
  });
 }
 function cake(){
  oval(0,11,156,86,grad(-151,0,150,0,'#793517','#bb6423','#783118'),'#572912',4);
  oval(0,-10,158,86,grad(0,-96,0,72,'#ffe09a','#eba84b',done>.5?'#a9571e':'#eab564'),'#863e1b',4);
  for(let i=0;i<64;i++){
   let a=i*2.4,r=Math.sqrt((i+1)/64);
   oval(143*r*Math.cos(a),71*r*Math.sin(a)-10,2+i%8,2+i%3,i%4?'#81351482':'#fff1b9');
  }
  for(let j=-1;j<=1;j++){
   const xx=j*66;
   arc(xx-30,-64,xx,-7,xx+28,36,'#883b18',13);
   arc(xx-30,-66,xx,-9,xx+28,34,'#ffeaa6',7);
  }
  for(let i=0;i<15;i++){
   let a=i*2.4,r=Math.sqrt((i+1)/15),xx=126*r*Math.cos(a),yy=65*r*Math.sin(a)-13;
   oval(xx,yy+3,18,14,'#5828437d');berry(xx,yy,10+i%3,false);
  }
  for(let i=0;i<8;i++){
   let a=i*2.4,r=Math.sqrt((i+1)/8);
   scatter(i,54*r*Math.cos(a),28*r*Math.sin(a)-19,0,()=>berry(0,0,14+i%4,false));
  }
 }
 function spruce(xx,yy,a,scale){
  at(xx,yy,a,()=>{
   g.scale(scale,scale);line([[0,0],[97,-2]],'#714622',6);
   for(let i=0;i<16;i++){
    const t=19+i*4.8,d=1-.029*i;
    for(let s of [-1,1]){
     line([[t,-2],[t+17*d,s*(30+(i%3)*4)*d]],'#234822',6);
     line([[t,-3],[t+17*d,s*(28+(i%3)*4)*d]],i>10?'#e1ed6f':i%2?'#8bb947':'#659436',3.8);
    }
   }
   line([[80,-2],[111,-3]],'#d7e976',5);
  });
 }
 function tea(){
  at(-24,4,0,()=>{
   spot(5,103,177,63);
   g.beginPath();g.moveTo(104,-44);g.bezierCurveTo(216,-102,223,74,101,59);
   for(const [c,w] of [[edge,33],['#648780',26],['#dfedcd',13]])finish(null,c,w);
   g.beginPath();g.moveTo(-126,-58);g.lineTo(-113,90);
   g.bezierCurveTo(-106,145,108,145,114,90);g.lineTo(127,-58);g.closePath();
   finish(grad(-122,0,122,0,'#255358','#5ba29a','#58958e','#286461','#133a42'),edge,5);
   arc(-107,87,0,156,107,87,'#163a39',8);
   line([[-98,-17],[-91,71]],'#bafff650',6);
   for(let i=0;i<45;i++){
    let u=(i*53)%179-89,v=(i*17)%96-6;
    oval(u,v+13-u*u*.002,1+i%3*.45,1.4,i%3?'#efecc177':'#10363399');
   }
   // A small mountain patch on the enamel.
   poly([[-67,78],[-13,9],[9,40],[28,20],[71,79]],'#f7eaca');
   poly([[-65,78],[-26,32],[-19,44],[-11,26],[10,54],[22,45],[34,52],[37,41],[70,79]],'#1e5151');
   oval(0,-59,129,49,'#e2e2bf','#1a3136',7);oval(0,-59,121,42,'#88846a');
   oval(0,-55,116,38,grad(0,-94,0,-16,'#52341b','#a15c1f','#edab42'),'#554526',2);
   arc(-98,-55,-92,-79,-27,-82,'#ffe284',4);
   arc(-75,-31,-35,-19,38,-23,'#f4cd69',3);
   if(p>.34)spruce(45,-49,-2.79,.64);
   steam(0,-57,107,.94*done);
  });
  spruce(-88,94,2.65,.89);spruce(-75,91,-3.04,1.04);
  spruce(-67,101,2.17,.68);
 }
 g.save();
 g.translate(x,y);g.scale(size/430,size/430);g.lineCap='round';g.lineJoin='round';
 if(id==='spruceTea')tea();
 else{
  if(id==='greens')greens();
  else{
   plate();
   if(id==='berryCake')cake();
   else slicedGame(id==='cranRoast');
  }
  if(progress<1)steam(0,-36,130,.54);
 }
 g.restore();return true;
}
