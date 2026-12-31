// Match the diagonal split used in the terrain mesh. The map switches from
// two-metre to four-metre tiles outside the valley, except beside the creek.
function trailGround(x,z){
 let step=2;
 if(Math.max(Math.abs(x),Math.abs(z))>=148){
  const a=Math.floor(x/4)*4,b=Math.floor(z/4)*4;
  step=Math.abs(a+2-streamX(b+2))<9?1:4;
 }
 const X=Math.floor(x/step)*step,Z=Math.floor(z/step)*step;
 const u=(x-X)/step,v=(z-Z)/step;
 return (1-Math.max(u,v))*height(X,Z)+Math.min(u,v)*height(X+step,Z+step)+
  (u>v?(u-v)*height(X+step,Z):(v-u)*height(X,Z+step));
}

// Compact fire lay, including an ash bed that follows the surrounding slope.
function drawTrailHearth(m,x,z,lit,cooking=false){
 const y=trailGround(x,z),p=(u,h,w)=>[x+u,y+h,z+w];
 const q=rng((x*97451+z*19717)|0);
 const g=(u,h,w)=>[x+u,trailGround(x+u,z+w)+h,z+w];
 const ash=color('58544e'),soot=color('292726'),char=color('3d322d'),split=color('d5a26b');
 const bed=[],edge=[];
 for(let i=0;i<16;i++){
  const a=i*TAU/16,dx=Math.cos(a),dz=Math.sin(a),r=.55+.104*q();
  edge.push(g(dx*r,.012,dz*r));
  bed.push(g(dx*.35,.060+q()*.018,dz*.35));
 }
 for(let i=0;i<16;i++){
  const j=(i+1)%16;
  m.quad(edge[i],edge[j],bed[j],bed[i],tint(soot,.95+q()*.35));
  m.tri(bed[i],bed[j],p(0,.085,0),tint(ash,.83+q()*.39));
 }
 // A broken circle of angular stones, partly buried into the dirt.
 for(let i=0;i<11;i++){
  const a=i*TAU/11+q()*.144,r=.59+q()*.035,u=Math.cos(a)*r,w=Math.sin(a)*r;
  const c=shade(color('5c615f'),color('a39d8e'),q()),h=.088+q()*.084;
  const b=g(u,0,w)[1]-y,foot=[],rim=[];
  for(let j=0;j<5;j++){
   const t=j*TAU/5+a,dx=Math.cos(t)*(.132+q()*.058),dz=Math.sin(t)*(.132+q()*.058);
   foot.push(g(u+dx,-.052,w+dz));
   rim.push(p(u+dx*.69,b+h*(.57+.35*q()),w+dz*.65));
  }
  for(let j=0;j<5;j++){
   let k=(j+1)%5;
   m.quad(foot[j],foot[k],rim[k],rim[j],c,10);
   m.tri(rim[j],rim[k],p(u+.02,b+h,w-.025),tint(c,1.11),10);
  }
 }
 // Staggered, split sticks with pale cut ends. The middle of each log is
 // blackened under the flame. The cold lay collapses low into the ash.
 function log(a,d,level,len,r){
  const dx=Math.cos(a),dz=Math.sin(a);
  const at=(t,side,elev)=>g(t*dx-(d+side)*dz,level+elev,t*dz+(d+side)*dx);
  const section=(t,w)=>[[-1,-.32],[-.43,-.90],[.78,-.55],[.93,.35],[-.58,.85]]
    .map(([s,h])=>at(t,s*w,h*w));
  const rows=[section(-len,r),section(-len*.59,r*.94),section(len*.51,r*.93),section(len,r*.91)];
  for(let j=0;j<5;j++){
   const k=(j+1)%5;
   for(let f=0;f<3;f++){
    const c=f===1?soot:j===3&&lit?split:lit?C.bark:char;
    m.quad(rows[f][j],rows[f][k],rows[f+1][k],rows[f+1][j],tint(c,.86+.26*q()),j===3?7:11);
   }
   for(let end of [0,3])m.tri(rows[end][k],rows[end][j],at(end?len:-len,0,0),lit?split:ash,7);
  }
 }
 for(let side of [-1,1]){
  log(.32,.192*side,.115,.467,.085);
  log(1.93+.094*side,.145*side,lit?.246:.16,lit?.42:.354,.073);
 }
 for(let i=0;i<24;i++){
  const ang=i*2.4,d=.125+q()*.32,u=d*Math.cos(ang),w=d*Math.sin(ang),r=.026+.043*q();
  const live=lit&&i%3!==0,c=live?(i%2?color('ff7121'):color('cb391a')):tint(ash,.51+q()*.91);
  const tip=g(u,.103+r*.89,w);
  for(let j=0;j<4;j++){
   const pt=k=>g(u+r*Math.cos(k*PI/2),.058,w+r*.82*Math.sin(k*PI/2));
   m.tri(pt(j),pt(j+1),tip,c,live?5:0);
  }
 }
 if(!lit)return;
 // Folded flame tongues share a coal bed, lean in the same wind and break
 // into amber and yellow tips. All emissive facets use the fire material.
 const amber=color('ff8a1d'),red=color('ff4c13'),gold=color('ffcc39'),hot=color('fff29a');
 function tongue(u,w,r,h,phase,c,cap){
  const a=[],b=[],tip=p(u+.096+Math.cos(phase)*.076,h,w+.058*Math.sin(phase));
  for(let i=0;i<5;i++){
   const t=phase+i*TAU/5,dx=r*Math.cos(t),dz=r*Math.sin(t);
   a.push(p(u+dx,.205,w+dz));
   b.push(p(u+dx*.67-.036,.16+h*(.37+.12*Math.cos(t)),w+dz*.64));
  }
  for(let i=0;i<5;i++){
   const j=(i+1)%5;
   m.quad(a[i],a[j],b[j],b[i],i===0?gold:c,5);
   m.tri(b[i],b[j],tip,i===2?c:cap,5);
  }
 }
 tongue(0,0,.199,cooking?.655:.89,.2,amber,gold);
 for(let i=0;i<8;i++){
  const a=i*TAU/8,d=.162+.052*(i%2),h=.40+.32*q();
  tongue(Math.cos(a)*d,Math.sin(a)*d,.089+.046*q(),cooking?h*.86:h,a,i%2?gold:red,i%2?hot:amber);
 }
 if(!cooking)return;
 // Three forked poles hold a soot-blackened billy pot on a wire bail.
 const iron=color('404448'),black=color('27282a'),steel=color('a0a6a5');
 for(let i=0;i<3;i++){
  const a=TAU*i/3-PI/2,dx=Math.cos(a),dz=Math.sin(a);
  m.beam(g(dx*.75,-.065,dz*.75),p(-dx*.076,1.45+.05*i,-dz*.076),.034,C.wood,5,11);
 }
 for(let i=0;i<3;i++)m.cone(x,y+1.269+i*.024,z,.075,.075,.021,split,7);
 m.beam(p(0,1.31,0),p(0,1.062,0),.009,iron,4);
 for(let d of [-1,1]){
  m.beam(p(.198*d,.864,0),p(.124*d,1.065,0),.009,steel,4);
  m.box(x+.198*d-.016,y+.842,z-.002,.034,.042,.05,iron);
 }
 m.beam(p(-.124,1.065,0),p(.124,1.065,0),.009,steel,4);
 m.cone(x,y+.634,z,.153,.20,.055,black,10);
 m.cone(x,y+.688,z,.20,.202,.199,iron,10);
 m.cone(x,y+.886,z,.208,.213,.021,steel,10);
 m.cone(x,y+.907,z,.191,.103,.029,black,10);
 m.cone(x,y+.936,z,.038,.047,.037,C.woodDark,6,7);
}
