/* Pick the scene drawn under the moving dot. The wildlife mesh refreshes less
   often than the camera, so use the displayed pose, not the next simulation tick. */
'use strict';
const sceneSight=(()=>{
 const blockSize=21*24, boundsCache=new WeakMap();
 // Renderer meshes use seven floats per vertex and three vertices per face.
 // Build compact bounds once per scenery mesh. Most frames miss all wildlife
 // and never reach the scenery test.
 function meshBounds(vertices){
  let boxes=boundsCache.get(vertices);
  if(boxes)return boxes;
  boxes=new Float64Array(6*Math.ceil(vertices.length/blockSize));
  for(let i=0,k=0;i<vertices.length;i+=blockSize){
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
   for(let j=i,end=Math.min(i+blockSize,vertices.length);j<end;j+=7){
    let x=vertices[j],y=vertices[j+1],z=vertices[j+2];
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;
   }
   boxes[k++]=x0;boxes[k++]=y0;boxes[k++]=z0;boxes[k++]=x1;boxes[k++]=y1;boxes[k++]=z1;
  }
  boundsCache.set(vertices,boxes);return boxes;
 }
 // Two-sided ray/triangle test. Ray parameter is depth in view space, so its
 // near clip and distance ordering match the WebGL scene.
 function nearest(ray,v,start,end,depth){
  let {x,y,z,dx,dy,dz}=ray;
  for(let i=start;i<end;i+=21){
   if([12,20,22].includes(v[i+6]))continue; // Loose grass and summer flowers disappear under snow.
   let ax=v[i],ay=v[i+1],az=v[i+2],
    ux=v[i+7]-ax,uy=v[i+8]-ay,uz=v[i+9]-az,
    vx=v[i+14]-ax,vy=v[i+15]-ay,vz=v[i+16]-az;
   let px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx,
    det=ux*px+uy*py+uz*pz;
   if(det>-1e-12&&det<1e-12)continue;
   let ex=x-ax,ey=y-ay,ez=z-az,
    u=(ex*px+ey*py+ez*pz)/det;
   if(u<0||u>1)continue;
   let qx=ey*uz-ez*uy,qy=ez*ux-ex*uz,qz=ex*uy-ey*ux,
    w=(dx*qx+dy*qy+dz*qz)/det;
   if(w<0||w+u>1)continue;
   let d=(vx*qx+vy*qy+vz*qz)/det;
   if(d>=.1&&d<depth)depth=d;
  }
  return depth;
 }
 function covered(ray,v,limit){
  if(!v?.length)return false;
  let boxes=meshBounds(v),
   x=ray.x+ray.dx*limit,y=ray.y+ray.dy*limit,z=ray.z+ray.dz*limit,
   x0=Math.min(ray.x,x),y0=Math.min(ray.y,y),z0=Math.min(ray.z,z),
   x1=Math.max(ray.x,x),y1=Math.max(ray.y,y),z1=Math.max(ray.z,z);
  for(let j=0,i=0;j<boxes.length;j+=6,i+=blockSize){
   if(boxes[j]>x1||boxes[j+3]<x0||boxes[j+1]>y1||boxes[j+4]<y0||boxes[j+2]>z1||boxes[j+5]<z0)continue;
   if(nearest(ray,v,i,Math.min(i+blockSize,v.length),limit)<limit)return true;
  }
  return false;
 }
 function treesBlock(ray,depth){
  let extent=ray.dx*ray.dx+ray.dz*ray.dz;
  for(let t of world.trees){
   if(s.felled[t.id])continue;
   let x=t.x-ray.x,z=t.z-ray.z,u=clamp((x*ray.dx+z*ray.dz)/extent,0,depth);
   // Conservative radius covers the widest birch branch. Only the actual
   // branch or trunk triangles can block the dot through a gap.
   if((x-u*ray.dx)**2+(z-u*ray.dz)**2>(.42*t.h)**2)continue;
   if(t.vertices&&nearest(ray,t.vertices,0,t.vertices.length,depth)<depth)return true;
  }
  return false;
 }
 function sightRay(view,offset){
  let c=view?.sightCamera||cam;
  let sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),sp=Math.sin(c.pitch),cp=Math.cos(c.pitch);
  // Reticle offsets are fractions of the canvas height. Invert the projection
  // in engine.js, including right/up, jump and walking bob.
  let right=offset.x*1.58,up=-offset.y*1.58,f=cp-up*sp;
  return {x:c.x,y:eyeGround(c.x,c.z,s)+1.7+(c.bob||0)+(c.jump||0),z:c.z,
   dx:sy*f+cy*right,dy:sp+cp*up,dz:-cy*f+sy*right};
 }
 function sceneryBlocks(ray,view,depth){
  if(treesBlock(ray,depth))return true;
  let visible=view?.sightAnimals;
  // The towed sled, when present, follows the animal ranges in this buffer.
  if(visible?.length){
   let tail=visible[visible.length-1].end,v=view.sightVertices;
   if(tail<v.length&&nearest(ray,v,tail,v.length,depth)<depth)return true;
  }
  return covered(ray,view?.sightDynamic,depth)||covered(ray,view?.static?.terrain?.v,depth)||
         covered(ray,view?.static?.decor?.v,depth);
 }
 function pick(offset=aimOffset){
  if(!heldWeapon)return null;
  let view=typeof renderer!=='undefined'&&renderer,ray=sightRay(view,offset);
  let limit=heldWeapon==='bow'?18:30,depth=Infinity,target=null;
  let visible=view?.sightAnimals;
  for(let pose of visible||world.wildlife){
   let a=visible?pose.a:pose,x=pose.x-ray.x,z=pose.z-ray.z,d2=x*x+z*z;
   if(d2>(limit+4)**2||x*ray.dx+z*ray.dz< -4)continue;
   // Reject animals more than four world units from the dot's path. Even
   // a broadside moose fits well within that cylinder.
   if((x*ray.dz-z*ray.dx)**2>16*(ray.dx*ray.dx+ray.dz*ray.dz))continue;
   let v=view?.sightVertices,start=pose.start,end=pose.end;
   if(!visible){
    if(!activeDeer(a))continue;
    let m=new Mesh();wildlifeGeometry(m,a);v=m.v;start=0;end=v.length;
   }
   let hit=nearest(ray,v,start,end,depth);
   if(hit>=depth)continue;
   depth=hit;target=!pose.down&&d2>=1&&d2<=limit*limit&&activeDeer(a)?a:null;
  }
  return target&&!sceneryBlocks(ray,view,depth)?target:null;
 }
 // Only after a confirmed miss. Compare the arrow path to the displayed
 // body, including height, without enlarging the actual hit area.
 function nearMiss(offset=aimOffset){
  let view=typeof renderer!=='undefined'&&renderer,ray=sightRay(view,offset),visible=view?.sightAnimals;
  let {dx,dy,dz}=ray,horiz=dx*dx+dz*dz,len2=horiz+dy*dy,limit=18/Math.sqrt(horiz),near=[];
  if(visible)for(let pose of visible)if(pose.down)limit=nearest(ray,view.sightVertices,pose.start,pose.end,limit);
  for(let pose of visible||world.wildlife){
   let a=visible?pose.a:pose,x=pose.x-ray.x,z=pose.z-ray.z;
   if(pose.down||x*x+z*z>18*18||x*dx+z*dz<=0||(x*dz-z*dx)**2>16*horiz||!activeDeer(a))continue;
   let v=view?.sightVertices,start=pose.start,end=pose.end;
   if(!visible){let m=new Mesh();wildlifeGeometry(m,a);v=m.v;start=0;end=v.length}
   let best=1.5**2,crossing=null;
   for(let i=start;i<end;i+=7){
    let u=v[i]-ray.x,h=v[i+1]-ray.y,w=v[i+2]-ray.z,t=(u*dx+h*dy+w*dz)/len2;
    if(t<.1||t>limit)continue;
    let d2=(u-t*dx)**2+(h-t*dy)**2+(w-t*dz)**2;
    if(d2<=best){best=d2;crossing=t}
   }
   if(crossing!==null&&!sceneryBlocks(ray,view,crossing))near.push(a);
  }
  return near;
 }
 function prepare(scene){
  for(let mesh of [scene.terrain,scene.decor])if(mesh?.v)meshBounds(mesh.v);
 }
 return {pick,prepare,nearMiss};
})();
function sightTarget(offset=aimOffset){return sceneSight.pick(offset)}
function prepareSight(scene){sceneSight.prepare(scene)}
