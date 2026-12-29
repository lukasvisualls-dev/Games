// Costa prototype: terrain masks, distant scenery and low-cost surface effects.
// Original integration; geometry data from the supplied MIT libraries.
const Costa = (() => {
 const clamp=(v)=>Math.max(0,Math.min(1,v)), smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const weights=(x,z,h)=>{const nx=x/h,nz=z/h;const wobble=.025*Math.sin(nx*9+nz*7);const snow=smooth((-nz-.25+wobble)/.23);const lava=smooth((-nx-.32+wobble)/.20)*(1-snow);const forest=smooth((nx-.24-wobble)/.25)*(1-snow)*(1-lava);return {snow,lava,forest}};
 const color=(x,z,y,h)=>{const w=weights(x,z,h);const c=new THREE.Color(y<4?0xb7a27a:y>50?0x737369:0x547957);
   if(y>=3){c.lerp(new THREE.Color(0x243d20),w.forest);c.lerp(new THREE.Color(0x48332e),w.lava);c.lerp(new THREE.Color(0xd5e5ea),w.snow)}return c};
 const lavaCenter=(z,h)=>-.68*h+Math.sin(z/h*8)*h*.05;
 const lavaAt=(x,z,h)=>weights(x,z,h).lava>.85&&Math.abs(x-lavaCenter(z,h))<15&&z>-.19*h&&z<.55*h;
 const motionCache={};
 function bytes(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
 function rig(key,geometry,material){
  const source=CostaMotion[key];let cache=motionCache[key];
  if(!cache){cache=motionCache[key]={};for(const [name,clip] of Object.entries(source.clips))cache[name]={...clip,matrices:new Int16Array(bytes(clip.data).buffer)};}
  if(!geometry.getAttribute('skinIndex')){
   geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Uint16Array.from(bytes(source.index)),4));
   geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(bytes(source.weights),v=>v/255),4));
  }
  // Detached bind, as in animaJS skin.js; source matrices are local to each animal.
  const bones=Array.from({length:source.bones},()=>new THREE.Bone()),skeleton=new THREE.Skeleton(bones);
  const mesh=new THREE.SkinnedMesh(geometry,material);mesh.bindMode='detached';mesh.bind(skeleton,new THREE.Matrix4());mesh.normalizeSkinWeights();mesh.frustumCulled=false;
  const matrix=new THREE.Matrix4();
  return {mesh,pose(name,elapsed){const clip=cache[name]||cache.idle,phase=((elapsed/clip.duration)%1+1)%1*clip.frames,i=Math.floor(phase),j=(i+1)%clip.frames,f=phase-i;
   for(let k=0;k<bones.length;k++){const a=(i*bones.length+k)*16,b=(j*bones.length+k)*16;for(let q=0;q<16;q++)matrix.elements[q]=(clip.matrices[a+q]*(1-f)+clip.matrices[b+q]*f)/4096;bones[k].matrixWorld.copy(matrix);}skeleton.update();
  }};
 }
 const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function decode(a){const b=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),p=new Int16Array(b(a.p).buffer),c=b(a.c),i=new Uint16Array(b(a.i).buffer),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(p,x=>x/1000),3));g.setAttribute('color',new THREE.BufferAttribute(Float32Array.from(c,x=>x/255),3));g.setIndex(new THREE.BufferAttribute(i,1));g.computeVertexNormals();g.computeBoundingSphere();return g}
 function makeWater(size){return CostaEffects.water(size,arenaBaseHeight);}
 function lavaMaterial(){return CostaEffects.lava();}
 function setup(scene,world,h){
  const random=rng(65482), groups=[],animals=[],timeMaterials=[];
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const geometries={};function geo(group,key){let id=group+key;return geometries[id]??(geometries[id]=decode(CostaAssets[group][key]))}
  const water=scene.children.find(o=>o.userData.costaWater);if(water)timeMaterials.push(water.material);
  const onRoad=(x,z)=>world.roads.some(({a,b})=>{let dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<14});
  const safe=(x,z)=>!isInCity(x,z)&&!onRoad(x,z)&&!isBlockedAt(x,z,3,world.colliders)&&terrainHeight(x,z)>3&&!lavaAt(x,z,h);
  // Vegetation chunks: distant groups hidden, with a hard per-chunk budget.
  const size=220,dummy=new THREE.Object3D();
  for(let cx=-h+110;cx<h;cx+=size)for(let cz=-h+110;cz<h;cz+=size){
    let w=weights(cx,cz,h);if(w.snow>.6||w.lava>.6)continue;
    const plants=w.forest>.5?['ostrichFern','bramble','meadow']:['meadow','poppy','lavender'];
    if(cz>h*.18&&cx>-h*.32&&cx<h*.33)plants.push('maize','wheat','sunflower');
    const group=new THREE.Group();group.position.set(cx,0,cz);let total=0;
    for(const key of plants){let spots=[];for(let i=0;i<20;i++){const x=cx+(random()-.5)*size,z=cz+(random()-.5)*size;if(!safe(x,z))continue;spots.push([x,z,random()])}
      if(!spots.length)continue;const mesh=new THREE.InstancedMesh(geo('plants',key),material,spots.length);mesh.userData.sharedBattleGeometry=false;
      spots.forEach(([x,z,r],i)=>{dummy.position.set(x-cx,terrainHeight(x,z),z-cz);dummy.rotation.set(0,r*6.28,0);dummy.scale.setScalar(.8+r*.7);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;group.add(mesh);total+=spots.length;}
    if(total){group.visible=false;scene.add(group);groups.push(group)}
  }
  for(let z=-h*.8;z<h*.8;z+=110){const x=Math.sin(z/h*4)*h*.12;const group=new THREE.Group();group.position.set(x,0,z);group.visible=false;
   for(const key of ['reeds','whiteWaterLily']){const spots=[];for(let i=0;i<12;i++){const zz=z+random()*70-35,center=Math.sin(zz/h*4)*h*.12,xx=center+(random()<.5?-1:1)*(key==='reeds'?23+random()*5:4+random()*4),y=terrainHeight(xx,zz);if(onRoad(xx,zz)||isInCity(xx,zz)||weights(xx,zz,h).snow>.5)continue;if(key==='reeds'?(y<-.4||y>3):(y>-.25))continue;spots.push([xx,zz,key==='reeds'?Math.max(0,y):.06,random()]);}
    if(!spots.length)continue;const mesh=new THREE.InstancedMesh(geo('plants',key),material,spots.length);spots.forEach(([xx,zz,yy,r],i)=>{dummy.position.set(xx-x,yy,zz-z);dummy.rotation.set(0,r*6.28,0);dummy.scale.setScalar(1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;group.add(mesh);}
   if(group.children.length){scene.add(group);groups.push(group);}
  }
  // Actual Konstrukt ranch fence and benches, placed off traffic lanes.
  for(const c of CITIES){for(let i=0;i<6;i++){const x=c.x+100+i*8,z=c.z+100;if(!safe(x,z)||!safe(x+5,z))continue;
   let y=terrainHeight(x,z),y1=terrainHeight(x+5,z);if(Math.abs(y-y1)>.3)continue;
   const key=i%2?'bench':'ranch',m=new THREE.Mesh(geo('structures',key),material);m.position.set(x,y,z);scene.add(m);
   const b=new THREE.Box3().setFromObject(m);world.colliders.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,bottom:y,top:b.max.y});
  }}
  // Decorative wildlife uses genuine distant meshes. No gameplay collisions
  // or network-authoritative hunting in this candidate.
  const animalKeys=['red-deer','horse','red-fox','cow','sheep','goat','pig','wild-boar','border-collie','domestic-cat','wild-rabbit','hen','mallard','song-thrush','common-frog','fire-salamander','small-white'];
  const farmland=new Set(['horse','cow','sheep','goat','pig','border-collie','domestic-cat','hen']);
  const wet=new Set(['mallard','common-frog','fire-salamander']);
  const fine=new Set(['common-frog','fire-salamander','small-white']);
  const wildlifeSafe=(key,x,z)=>{if(!wet.has(key))return safe(x,z);if(onRoad(x,z)||isInCity(x,z)||weights(x,z,h).snow>.6||isBlockedAt(x,z,.3,world.colliders))return false;const y=terrainHeight(x,z);return key==='mallard'?y<-.3:y>=.03&&y<4;};
  const wildlifeY=(key,x,z)=>key==='mallard'?0:terrainHeight(x,z)+(key==='small-white'?1:0);
  for(const key of animalKeys){let placed=0;for(let attempt=0;attempt<250&&placed<5;attempt++){
   const farm=farmland.has(key),z=h*(farm?(.30+random()*.45):(-.17+random()*.86));let x=h*(farm?(-.25+random()*.55):(.28+random()*.55));if(wet.has(key))x=Math.sin(z/h*4)*h*.12+(random()<.5?-1:1)*(key==='mallard'?random()*10:15+random()*23);if(!wildlifeSafe(key,x,z))continue;
   const r=rig(key,geo('animals',key),material),mesh=r.mesh;mesh.position.set(x,wildlifeY(key,x,z),z);mesh.visible=false;scene.add(mesh);animals.push({mesh,rig:r,key,x,z,phase:random()*6.28,clock:random()*3,mode:'idle'});placed++;
  }}
  const p=[];for(let z=-h*.19;z<h*.55;z+=8){let z2=z+8;for(const [zz,side]of [[z,-1],[z2,-1],[z2,1],[z,-1],[z2,1],[z,1]]){let x=lavaCenter(zz,h)+side*15;p.push(x,terrainHeight(x,zz)+.12,zz)}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const lm=lavaMaterial(),lava=new THREE.Mesh(lg,lm);scene.add(lava);timeMaterials.push(lm);
  // Lightweight snowflakes local to the camera. Buffers stay fixed.
  const snowG=new THREE.BufferGeometry(),snowP=new Float32Array(220*3);snowG.setAttribute('position',new THREE.BufferAttribute(snowP,3));const snow=new THREE.Points(snowG,new THREE.PointsMaterial({color:0xf2fbff,size:.16,transparent:true,opacity:.7}));snow.frustumCulled=false;scene.add(snow);
  const ashG=new THREE.BufferGeometry(),ashP=new Float32Array(90*3);ashG.setAttribute('position',new THREE.BufferAttribute(ashP,3));const ash=new THREE.Points(ashG,new THREE.PointsMaterial({color:0xd28b65,size:.6,opacity:.5,transparent:true,depthWrite:false}));ash.frustumCulled=false;scene.add(ash);
  const fire=CostaEffects.fire();fire.root.visible=false;scene.add(fire.root);
  let next=0;return {groups,animals,update(t,dt,pos){for(const m of timeMaterials){m.uniforms.clock.value=t;if(m.uniforms.player)m.uniforms.player.value.copy(pos)}
   if(t>=next){next=t+.3;for(const g of groups)g.visible=Math.hypot(g.position.x-pos.x,g.position.z-pos.z)<430&&pos.y<terrainHeight(pos.x,pos.z)+120}
   for(const a of animals){const m=a.mesh,near=Math.hypot(m.position.x-pos.x,m.position.z-pos.z);m.visible=near<(fine.has(a.key)?35:220);if(!m.visible)continue;
    const cycle=(t+a.phase*6)%35,mode=near<18?'run':cycle<14?'walk':cycle<22?'feed':cycle<27?'idle':'rest',speed=(mode==='run'?2.8:mode==='walk'?1:0)*(fine.has(a.key)?.15:a.key==='hen'?.35:1);
    if(speed){let angle=near<18?Math.atan2(m.position.z-pos.z,m.position.x-pos.x):t*.06+a.phase,nx=m.position.x+Math.cos(angle)*dt*speed,nz=m.position.z+Math.sin(angle)*dt*speed;
     if(Math.hypot(nx-a.x,nz-a.z)>70){angle=Math.atan2(a.z-m.position.z,a.x-m.position.x);nx=m.position.x+Math.cos(angle)*dt*speed;nz=m.position.z+Math.sin(angle)*dt*speed;}
     if(wildlifeSafe(a.key,nx,nz)){m.position.set(nx,wildlifeY(a.key,nx,nz),nz);m.rotation.y=-angle;}else {a.phase+=.5;}}
    if(a.mode!==mode){a.mode=mode;a.clock=0;}a.clock+=dt;a.rig.pose(mode,a.clock);}
   fire.root.visible=weights(pos.x,pos.z,h).lava>.3&&pos.y<terrainHeight(pos.x,pos.z)+100; if(fire.root.visible){const z=Math.round(pos.z/80)*80,x=lavaCenter(z,h)+22;fire.root.position.set(x,terrainHeight(x,z),z);fire.update(t);}
   ash.visible=weights(pos.x,pos.z,h).lava>.2&&pos.y<terrainHeight(pos.x,pos.z)+140;if(ash.visible){let z=Math.max(-h*.19,Math.min(h*.55,pos.z)),x=lavaCenter(z,h);ash.position.set(x,terrainHeight(x,z),z);for(let i=0;i<90;i++){let age=((t*.45+i*.17)%1);ashP[i*3]=Math.sin(i*2.3+age*2)*8+age*9;ashP[i*3+1]=age*18;ashP[i*3+2]=Math.cos(i*1.7+age)*12;}ashG.attributes.position.needsUpdate=true}
   snow.visible=weights(pos.x,pos.z,h).snow>.55;if(snow.visible){snow.position.copy(pos);for(let i=0;i<220;i++){snowP[i*3]=((i*73%101)/101-.5)*40;snowP[i*3+1]=((i*.77-t)%22+22)%22-4;snowP[i*3+2]=((i*41%103)/103-.5)*40;}snowG.attributes.position.needsUpdate=true}
  }}
 }
 return {weights,color,lavaAt,makeWater,setup,decode,rig};
})();
