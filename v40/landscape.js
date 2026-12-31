/* Alaskan daylight, ground shadows and wood smoke. Procedural details never
   advance the random stream used for tree IDs, wildlife and supplies. */
'use strict';
const valleySky=`
precision highp float;
varying vec2 uv;
uniform vec3 right,up,forward,sun,fog;
uniform float aspect,zoom,day,over,time,storm;
float hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float ns(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 ray=normalize(forward+right*uv.x*aspect*.79/zoom+up*uv.y*.79/zoom);
 float h=max(0.,ray.y),sd=max(0.,dot(ray,sun));
 float sunup=smoothstep(-.04,.04,sun.y),clear=1.-over;
 float dusk=exp(-abs(sun.y)*6.)*clear*smoothstep(.01,.45,day);
 vec3 top=mix(vec3(.006,.012,.042),mix(vec3(.068,.297,.558),vec3(.266,.335,.407),over),day);
 vec3 c=mix(fog,top,pow(h,.52));
 c+=vec3(.42,.143,.02)*dusk*(.35+.95*sd)*exp(-h*3.);
 c+=vec3(1.,.75,.48)*(.16*pow(sd,16.)+.40*pow(sd,275.))*sunup*clear;
 c=mix(c,vec3(1.,.96,.80),smoothstep(.99969,.99991,sd)*sunup*(1.-over*.94));
 if(h>.008){
  vec2 dome=ray.xz/(h+.19);
  if(day<.42&&over<.5){
   float night=(1.-smoothstep(.03,.42,day))*smoothstep(.02,.30,h);
   vec2 polar=ray.xz/(h+1.);
   float wave=polar.y+.102*sin(polar.x*7.+time*.036)+.028*sin(polar.x*24.-time*.05);
   float glow=exp(-abs(wave+.48)*16.)+.44*exp(-abs(wave+.36)*30.);
   float strands=.55+.45*ns(vec2(polar.x*122.,wave*6.+time*.08));
   c+=mix(vec3(.034,.28,.182),vec3(.162,.063,.22),smoothstep(-.53,-.22,wave))*strands*glow*night;
   vec2 st=polar*285.;
   float star=hash(floor(st));
   c+=vec3(.74,.85,1.)*night*smoothstep(.990,1.,star)*(1.-smoothstep(.03,.25,length(fract(st)-.5)));
  }
  vec2 p=dome*vec2(1.7,2.6)+vec2(time*.008,time*.002);
  mat2 r=mat2(1.77,1.11,-1.11,1.77);
  float a=ns(p),b=ns(r*p),d=ns(r*r*p+time*.004);
  float n=a*.53+b*.25+d*.14+ns(r*r*r*p)*.08;
  float edge=.508-.195*over;
  float cloud=smoothstep(edge-.023,edge+.101,n)*smoothstep(.01,.14,h);
  float rim=1.-smoothstep(edge,edge+.124,n);
  vec3 lit=mix(vec3(1.,.99,.94),vec3(.67,.72,.75),over);
  vec3 dark=mix(vec3(.50,.617,.723),vec3(.265,.332,.38),over);
  vec3 cumulus=mix(dark,lit,clamp(.07+.68*rim+.42*d+.22*b,0.,1.));
  cumulus=mix(cumulus,vec3(1.,.494,.256),dusk*(.25+sd*.55));
  cumulus+=vec3(1.,.87,.62)*rim*pow(sd,9.)*clear*.42;
  c=mix(c,mix(vec3(.07,.092,.139),cumulus,day),cloud*(.83+.16*over));
 }
 gl_FragColor=vec4(mix(c,fog,storm*(.40+.53*exp(-h*3.))),1.);
}`;

// Shadow silhouettes are redrawn only as the sun moves or a building/tree
// changes. Project to world x,z so slopes follow the same ground coordinates.
function bindForestShadows(renderer,state,sun){
 const gl=renderer.gl;
 if(!renderer.shadows){
  const map=document.createElement('canvas');
  map.width=map.height=Math.min(renderer.compatible?512:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  renderer.shadows={map,ctx:map.getContext('2d',{alpha:false}),tex:gl.createTexture()};
 }
 const sh=renderer.shadows;
 gl.activeTexture(gl.TEXTURE0);
 gl.bindTexture(gl.TEXTURE_2D,sh.tex);
 gl.uniform1i(renderer.u.uShade,0);
 const key=[state.day,Math.floor(state.hour*2),renderer.lastForest,state.cabin,state.smoke,
  ...remoteSites.map(p=>{let camp=state.remoteCamps[p.id];return [camp?.stage,camp?.smoker].join('/')})].join('|');
 if(sh.key===key)return;
 sh.key=key;
 const {ctx:g,map}=sh,scale=map.width/512;
 g.setTransform(scale,0,0,scale,map.width/2,map.height/2);
 g.fillStyle='#000';g.fillRect(-256,-256,512,512);
 const dx=-sun[0]/Math.max(.4,sun[1]),dz=-sun[2]/Math.max(.4,sun[1]);
 const angle=Math.atan2(dz,dx),len=Math.hypot(dx,dz);
 function contact(x,z,w,d){
  g.fillStyle='rgba(255,255,255,.28)';
  for(const k of [1.22,.86,.54]){
   g.beginPath();g.ellipse(x,z,w*k,d*k,0,0,TAU);g.fill();
  }
 }
 function building({x,z},w,d,h){
  contact(x,z,w*.64,d*.64);
  let ax=dx*h,az=dz*h;
  const a=Math.sign(ax)||1,b=Math.sign(az)||1;
  const X=w*a/2,Z=d*b/2;
  g.fillStyle='rgba(255,255,255,.90)';
  g.beginPath();g.moveTo(x-X,z-Z);g.lineTo(x+X,z-Z);g.lineTo(x+X+ax,z-Z+az);
  g.lineTo(x+X+ax,z+Z+az);g.lineTo(x-X+ax,z+Z+az);g.lineTo(x-X,z+Z);g.closePath();g.fill();
 }
 for(const t of world.trees){
  const h=state.felled[t.id]?0:t.h;
  if(!h)continue;
  const L=len*h,W=h*.179;
  contact(t.x,t.z,W*.97,W*.97);
  g.save();g.translate(t.x,t.z);g.rotate(angle);
  g.fillStyle='rgba(255,255,255,.61)';
  g.fillRect(0,-.023*h,L*.84,.046*h);
  if(t.name==='Birch'){
   g.beginPath();g.ellipse(L*.74,0,L*.30,W,0,0,TAU);g.fill();
  }else{
   g.beginPath();g.moveTo(L,0);
   for(let k=1;k<=7;k++){
    let f=k/7;
    g.lineTo(L*(1-.80*f),W*f);g.lineTo(L*(1-.70*f),W*f*.52);
   }
   g.lineTo(L*.23,0);
   for(let k=7;k>0;k--){
    let f=k/7;
    g.lineTo(L*(1-.68*f),-W*f*.48);g.lineTo(L*(1-.79*f),-W*f);
   }
   g.closePath();g.fill();
  }
  g.restore();
 }
 if(state.cabin)building(world.build,6.3,6.8,3.9);else building(world.camp,2.8,3.5,1.5);
 building({x:30,z:-41},4.1,4.6,3.0);
 if(state.smoke)building(world.smoke,2.78,2.35,2.65);
 for(const p of remoteSites){
  let c=state.remoteCamps[p.id];
  if(c?.stage==='cabin'||p.abandoned)building(p,4.5,4.9,3.1);
  else if(c)building(p,2.8,3.5,1.5);
  if(c?.smoker)building(smokerPoint(p),1.51,1.37,1.98);
 }
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);
}

function chimneyPoints(state,cam){
 const points=[];
 function openFire(p,pot){
  const {x,z}=p,d=dist(cam,p);if(d>95)return;
  let y=trailGround(x,z);
  points.push({d,stack:[x+.035,y+(pot?.97:.70),z],light:[x,y+.35,z],size:.66,embers:true});
 }
 for(const f of state.trailFires)if(f.fire)openFire(f,f.pot);
 if(!state.cabin&&state.fire>0)openFire(world.fire,false);
 for(let p of remoteSites){
  let c=state.remoteCamps[p.id];
  if(c?.fire>0&&c.stage!=='cabin')openFire(campFirePoint(p),false);
 }
 for(let {id} of smokerUnits(state)){
  const home=id==='home',p=home?world.smoke:smokerPoint(remoteSites.find(p=>p.id===id));
  const d=dist(cam,p);
  if(d>105)continue;
  const {x,z}=p,y=height(x,z);
  points.push({d,stack:home?[x+.64,y+3.68,z-.32]:[x-.395,y+2.50,z-.25],
    light:home?[x,y+.37,z+1]:[x-.095,y+.29,z+.46],size:home?1:.82});
 }
 return points.sort((a,b)=>a.d-b.d);
}
// Camera-facing, depth-tested wisps. Colour attributes hold local coordinates
// and opacity. They never enter the collision or aiming meshes.
function drawWoodSmoke(renderer,chimneys,t,right,up,over){
 if(!chimneys.length)return;
 const gl=renderer.gl,data=[];
 for(const {stack:[x,y,z],size,d} of chimneys){
  const count=d>50?16:31;
  for(let j=0;j<count;j++){
   const age=(j/count+t*.168+.5+.5*Math.sin(x))%1;
   const phase=j*2.398+t*.64,wind=(over?3.6:1.46)*age*age;
   const r=(.147+age*.88)*size*(1+.15*Math.sin(phase));
   const xx=x+size*(wind+age*(.23*Math.sin(age*10-t)+.18*Math.cos(phase)));
   const yy=y+size*(4.36*age-.02);
   const zz=z+size*(wind*.37+age*.30*Math.sin(phase));
   const alpha=Math.min(1,age*34)*Math.pow(1-age,1.34)*.53*(1-d/145);
   const a=Math.cos(phase),b=Math.sin(phase);
   const point=(u,v)=>{
    const h=r*(u*a-v*b),k=r*(v*a+u*b);
    data.push(xx+h*right[0]+k*up[0],yy+h*right[1]+k*up[1],zz+h*right[2]+k*up[2],u,v,alpha,16);
   };
   point(-1,-1);point(1,-1);point(1,1);point(-1,-1);point(1,1);point(-1,1);
  }
 }
 renderer.smokeBuffer??=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,renderer.smokeBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(renderer.a.aPos,3,gl.FLOAT,false,28,0);
 gl.vertexAttribPointer(renderer.a.aColor,3,gl.FLOAT,false,28,12);
 gl.vertexAttribPointer(renderer.a.aKind,1,gl.FLOAT,false,28,24);
 gl.depthMask(false);gl.enable(gl.BLEND);
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.drawArrays(gl.TRIANGLES,0,data.length/7);
 gl.depthMask(true);gl.disable(gl.BLEND);
}
const woodSmokeShader=`
 if(vKind==16.0){
  float n=noise(vBase.xy*2.6+vPos.y*.76);
  float radial=dot(vBase.xy,vBase.xy);
  float alpha=(1.-smoothstep(.04,.60+.36*n,radial))*vBase.z;
  vec3 smoke=mix(vec3(.23,.245,.28),vec3(.91,.903,.852),uDay);
  gl_FragColor=vec4(smoke*(.78+.32*n),alpha);return;
 }
`;
const groundLightShader=`
 if(vKind==1.0||vKind==2.0||vKind==12.0){
  float shade=texture2D(uShade,vPos.xz/512.+.5).r;
  float power=(.21+.79*smoothstep(-.02,.23,uSun.y))*(1.-.68*uOver)*uDay;
  c*=mix(vec3(1.),vec3(.40,.56,.71),shade*power);
  c*=mix(vec3(1.),vec3(1.10,1.045,.96),(1.-shade)*power);
 }
 if(vKind==5.0)c*=1.10+.115*sin(9.7*uTime+vPos.x*16.)+.103*sin(uTime*14.+vPos.y*12.);
 if(uEmber.y>-200.){
  vec3 offset=vPos-uEmber;
  float light=1.-smoothstep(.04,2.3+.08*sin(uTime*7.),length(offset));
  c+=vec3(1.,.363,.06)*light*light*(.55+.058*sin(uTime*7.)+.08*sin(uTime*12.));
 }
`;
const rockFaceShader=`
 if(vKind==14.0){
  vec2 pos=vec2(vPos.x+.68*vPos.z+.27*vPos.y,vPos.y*.38);
  float cleft=abs(noise(pos*.091)-.5);
  float crag=noise(pos*.29)*.56+noise(pos*.75)*.29+noise(pos*1.47)*.15;
  float snow=smoothstep(52.,59.,vPos.y+crag*19.-cleft*47.+uSnow*28.);
  vec3 base=mix(vec3(.224,.303,.385),vec3(.49,.55,.565),crag);
  vec3 summit=mix(vec3(.56,.643,.737),vec3(.996,.975,.927),crag);
  float warm=exp(-abs(uSun.y)*6.)*(1.-uOver);
  summit+=vec3(.25,.025,-.12)*warm;
  c=mix(base,summit,snow)*(.28+uDay*.72)*(.70+.46*vBase.g);
 }
`;
// Fireweed in small stands along the clearing, creek banks and trapline trails.
// Private seed preserves the positions and IDs of resource and wildlife spawns.
function drawMeadow(m){
 const q=rng(732506),rose=color('dc569a'),pink=color('ff9dc2'),bud=color('cc6b8c'),stem=color('777736');
 const sites=[...world.berries,...world.trapSites,...world.branches,...world.rocks,...world.trees,...regionalFish,lakeFish,...discoveries];
 const yards=[...Object.values(projects).flatMap(p=>p.sites),world.garden,world.cellar,world.smoke,{x:44,z:-51}];
 function clear(x,z){
  const p={x,z};
  if(Math.abs(x-streamX(z))<5.7||lakeDistance(x,z)<1.18||height(x,z)>9)return false;
  if(dist(p,world.camp)<12||dist(p,world.neighbor)<10||remoteSites.some(t=>dist(p,t)<10)||yards.some(t=>dist(p,t)<5))return false;
  if(z>-49&&z<5&&Math.abs(x-pathX(z))<4)return false;
  const u=(x-33)/74;
  if(u>0&&u<1&&Math.abs(z+40+10*u-Math.sin(u*PI*2)*3)<4)return false;
  if(regionalRoutes.some(r=>r.some((t,i)=>i&&pointSegmentDistance(x,z,r[i-1],t)<4)))return false;
  return !sites.some(t=>Math.abs(x-t.x)<2.6&&Math.abs(z-t.z)<2.6);
 }
 function stalk(x,z){
  let y=height(x,z),h=.57+q()*.37,a=q()*TAU,lean=.11*q();
  const at=(v,b=0,d=0)=>[x+v*lean+Math.cos(b)*d,y+h*v,z+Math.sin(b)*d];
  for(let b of [a,a+PI/2])m.quad(at(-.07,b,-.013),at(-.07,b,.013),at(.97,b,.006),at(.97,b,-.006),stem,12);
  // Narrow, folded, alternating leaves.
  for(let i=0;i<6;i++){
   let v=.09+i*.088,b=a+i*2.4,r=h*(.29-i*.021),tip=at(v+.11,b,r),base=at(v);
   m.tri(base,at(v+.11,b-.32,r*.53),tip,color('527443'),12);
   m.tri(base,tip,at(v+.11,b+.32,r*.53),color('89a459'),12);
  }
  // Individual racemes taper from open rose petals to pale buds.
  for(let i=0;i<10;i++){
   let b=a+i*2.4,v=.59+i*.034,r=.098-i*.005;
   m.tri(at(v+.005),at(v+.085,b-.58,r),at(v+.072,b+.58,r),i%3?rose:pink,12);
  }
  for(let b of [a,a+PI/2])m.tri(at(.90,b,-.024),at(.90,b,.024),at(1.03),bud,12);
 }
 function patch(x,z){
  for(let j=0;j<4;j++){
   let a=j*2.4+q()*.6,r=.14+j*.26;
   stalk(x+Math.cos(a)*r,z+Math.sin(a)*r);
  }
 }
 const anchors=[[-14,-10],[-13,1],[13,0],[15,-15],[15,-26],[-15,-24],[-15,9],[9,10],[4,-30]];
 for(let p of remoteSites)for(let j=0;j<8;j++){
  const a=j*2.4;anchors.push([p.x+12*Math.cos(a),p.z+12*Math.sin(a)]);
 }
 for(let j=0;j<260;j++){
  let z=q()*108-66,x=j%2?streamX(z)+(q()<.5?-1:1)*(6+q()*5):q()*86-43;
  anchors.push([x,z]);
 }
 const used=[];
 for(let [x,z] of anchors){
  if(!clear(x,z)||used.some(p=>Math.hypot(x-p.x,z-p.z)<4.5))continue;
  patch(x,z);used.push({x,z});
  if(used.length===60)break;
 }
}

// Split a birch crown into uneven lobes and let some sky through the tips.
function birchCrown(m,x,y,z,r,c,turn){
 const noise=rng((x*73129+z*65321+y*2073)|0);
 for(let i=0;i<4;i++){
  const a=turn+i*2.4,dx=Math.cos(a),dz=Math.sin(a);
  const w=r*(i===0?.74:.40+.19*noise()),d=i?.61*r:0;
  const cx=x+dx*d,cz=z+dz*d,cy=y+(i===0?.38:noise()*.42-.14)*r;
  const top=[cx-w*.16,cy+w*.96,cz+w*.09],bottom=[cx,cy-w*.72,cz];
  const b=tint(c,.84+noise()*.36),ring=[];
  for(let k=0;k<7;k++){
   let angle=k*TAU/7+a,rr=w*(.68+noise()*.38);
   ring.push([cx+rr*Math.cos(angle),cy+w*(noise()*.46-.14),cz+rr*Math.sin(angle)]);
  }
  for(let k=0;k<7;k++){
   const p=ring[k],q=ring[(k+1)%7];
   m.tri(p,q,top,tint(b,1.05+noise()*.16),8);m.tri(q,p,bottom,tint(b,.78+noise()*.24),8);
   if(i&&k%2===0)m.tri(p,q,[p[0]+dx*w*.28,cy-w*(.51+noise()*.39),p[2]+dz*w*.28],b,8);
  }
 }
}
function trailMarker(m,p){
 // Keep the line of sight from the cabin yard to the smoker clear.
 const x=p.x+5.9,z=p.z+1.4,y=height(x,z);
 const timber=color('764f32'),mark=color('f4dda0');
 m.box(x,y-.08,z,.148,1.66,.148,C.woodDark,7);
 m.box(x,y+1.08,z,.99,.353,.162,timber,7);
 m.box(x,y+1.433,z,1.05,.046,.22,C.roof,4);
 for(let side of [-1,1]){
  let pt=(u,v)=>[x+u,y+v,z+side*.087];
  for(let off of [-.40,.40])m.box(x+off,y+1.23,z+.085*side,.042,.042,.018,C.roof);
  m.tri(pt(-.28,1.14),pt(.0,1.14),pt(-.13,1.33),mark);
  m.tri(pt(-.083,1.14),pt(.29,1.14),pt(.095,1.38),mark);
 }
}
