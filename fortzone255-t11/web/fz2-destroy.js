/* FORTZONE 2.0 · destruição local: vidro estilhaçado, faíscas e detritos. */
const FZ2Destroy=(()=>{
 const shard=new THREE.BufferGeometry();shard.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.4,0,.5,-.3,0,.05,.6,0],3));shard.computeVertexNormals();
 const mat=new THREE.MeshStandardMaterial({color:0xbfd6da,metalness:.5,roughness:.05,transparent:true,opacity:.75,side:THREE.DoubleSide,envMapIntensity:2});
 // Um único lote instanciado reaproveitado por todos os estilhaços.
 const MAX=260;let mesh=null,scene=null,items=[],cursor=0;const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),zero=new THREE.Matrix4().makeScale(0,0,0);
 function ensure(){if(scene===game.scene)return;scene=game.scene;items=[];cursor=0;mesh=new THREE.InstancedMesh(shard,mat,MAX);mesh.userData.sharedBattleGeometry=mesh.userData.sharedBattleMaterial=true;mesh.frustumCulled=false;for(let i=0;i<MAX;i++)mesh.setMatrixAt(i,zero);scene.add(mesh);}
 function glass(c,x,y,z,vel){
  if(c.removed)return;c.removed=true;if(c.spot)c.spot.gone=true;c.refresh?.();
  const near=game.player.pos.distanceToSquared(c.center??=new THREE.Vector3((c.minX+c.maxX)/2,(c.bottom+c.top)/2,(c.minZ+c.maxZ)/2))<90*90;
  AudioSys.play('glass',{x,y,z});if(!near)return;ensure();
  const n=FortzoneSettings.get('particles')==='low'?10:26,v=vel?vel.clone().normalize():new THREE.Vector3();
  for(let i=0;i<n;i++)items[cursor=(cursor+1)%MAX]={x:c.minX+Math.random()*(c.maxX-c.minX),y:c.bottom+Math.random()*(c.top-c.bottom),z:c.minZ+Math.random()*(c.maxZ-c.minZ),vx:v.x*(1+Math.random()*3)+(Math.random()-.5)*1.6,vy:Math.random()*1.2,vz:v.z*(1+Math.random()*3)+(Math.random()-.5)*1.6,a:Math.random()*6,b:Math.random()*6,s:.10+Math.random()*.26,life:3.2,floor:(c.botDoor?.y??c.bottom-.8)+.02};
 }
 function blast(x,y,z,r){for(const c of nearbyColliders(game.worldColliders,x,z,r))if(c.glass&&!c.removed&&c.bottom<y+r&&c.top>y-r)glass(c,x,y,z,new THREE.Vector3((c.minX+c.maxX)/2-x,0,(c.minZ+c.maxZ)/2-z));}
 // Caixas quebram; barris explodem e podem iniciar reações em cadeia.
 function damage(c,d,by){const f=c.fragile;if(!f||c.removed)return;f.hp-=d;if(f.hp>0)return;c.removed=true;f.spot.gone=true;f.refresh();const x=(c.minX+c.maxX)/2,y=(c.bottom+c.top)/2,z=(c.minZ+c.maxZ)/2;
  if(f.kind==='barril'){FZ2FX.explosion(x,y,z,6);setTimeout(()=>{if(game)hurt(x,y,z,6.5,by,88);},60);}
  else{for(let i=0;i<4;i++)FZ2FX.impact('wood',x+(Math.random()-.5)*.7,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*.7,[0,1,0]);AudioSys.play('break',{x,y,z});if(Math.random()<.16)spawnPickup(game,x,z,randomConsumable(),c.bottom);}}
 function hurt(x,y,z,r,by,power){const q=new THREE.Vector3(x,y,z);for(const e of livingEntities()){if(e.phase!=='playing')continue;const d=e.pos.distanceTo(q);if(d<r)damageEntity(e,power*(1-d/r)*(botLineClear({x,y:y-.6,z},e.pos)?1:.25),by?.pos?by:'explosao',true,'frag',false,q);}boom(x,y,z,r,by);}
 function boom(x,y,z,r,by){for(const c of nearbyColliders(game.worldColliders,x,z,r))if(c.fragile&&!c.removed)damage(c,140*(1-Math.min(.9,Math.hypot((c.minX+c.maxX)/2-x,(c.minZ+c.maxZ)/2-z)/r)),by);for(const v of game.vehicles||[]){if(v.destroyed)continue;const d=v.group.position.distanceTo(new THREE.Vector3(x,y,z));if(d<r+1.5){if(by?.pos)v.fzHit={by,at:game.events.time};BattleVehicles.damage(v,150*(1-d/(r+1.5)));}}}
 // Carcaça queimada permanece como cobertura.
 const burnt=new THREE.MeshStandardMaterial({color:0x17140f,roughness:.95,metalness:.25});burnt.name='carcaça';
 function burn(v){if(v.fzBurn||!game)return;v.fzBurn=true;const w=v.model.clone(true);w.traverse(o=>{if(o.isMesh){if(o.material?.transparent)o.visible=false;o.material=burnt;o.userData.sharedBattleMaterial=true;o.userData.sharedBattleGeometry=true;}if(o.isLight)o.visible=false;});const g=new THREE.Group();g.position.copy(v.group.position);g.rotation.y=v.yaw;g.position.y-=.14;w.rotation.z+=.05;g.add(w);game.scene.add(g);const c=v.collider;game.worldColliders.push({minX:c.minX,maxX:c.maxX,minZ:c.minZ,maxZ:c.maxZ,bottom:c.bottom,top:c.bottom+v.height*.8,wreck:true});v.wreckGroup=g;}
 function update(dt){
  if(!mesh||scene!==game.scene||!items.length)return;let live=false;
  for(let i=0;i<MAX;i++){const p=items[i];if(!p)continue;p.life-=dt;if(p.life<=0){items[i]=null;mesh.setMatrixAt(i,zero);live=true;continue;}live=true;
   if(p.y>p.floor){p.vy-=15*dt;p.x+=p.vx*dt;p.y=Math.max(p.floor,p.y+p.vy*dt);p.z+=p.vz*dt;p.a+=dt*9;p.b+=dt*7;if(p.y===p.floor){p.a=Math.PI/2;}}
   mesh.setMatrixAt(i,m.compose(s.set(p.x,p.y,p.z),q.setFromEuler(e.set(p.a,p.b,0)),new THREE.Vector3().setScalar(p.s*Math.min(1,p.life))));}
  if(live)mesh.instanceMatrix.needsUpdate=true;
 }
 return {glass,blast,update,damage,boom,burn,hurt};
})();
