// Caixas, barris e veículos.
const FZ2Destroy=(()=>{
 // Caixas quebram; barris explodem e podem iniciar reações em cadeia.
 function damage(c,d,by){const f=c.fragile;if(!f||c.removed)return;f.hp-=d;if(f.hp>0)return;c.removed=true;f.spot.gone=true;f.refresh();const x=(c.minX+c.maxX)/2,y=(c.bottom+c.top)/2,z=(c.minZ+c.maxZ)/2;
  if(f.kind==='barril'){FZ2FX.explosion(x,y,z,6);setTimeout(()=>{if(game)hurt(x,y,z,6.5,by,88);},60);}
  else{for(let i=0;i<4;i++)FZ2FX.impact('wood',x+(Math.random()-.5)*.7,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*.7,[0,1,0]);AudioSys.play('break',{x,y,z});if(Math.random()<.16)spawnPickup(game,x,z,randomConsumable(),c.bottom);}}
 function hurt(x,y,z,r,by,power){const q=new THREE.Vector3(x,y,z);for(const e of livingEntities()){if(e.phase!=='playing')continue;const d=e.pos.distanceTo(q);if(d<r)damageEntity(e,power*(1-d/r)*(botLineClear({x,y:y-.6,z},e.pos)?1:.25),by?.pos?by:'explosao',true,'frag',false,q);}boom(x,y,z,r,by);}
 function boom(x,y,z,r,by){for(const c of nearbyColliders(game.worldColliders,x,z,r))if(c.fragile&&!c.removed)damage(c,140*(1-Math.min(.9,Math.hypot((c.minX+c.maxX)/2-x,(c.minZ+c.maxZ)/2-z)/r)),by);for(const v of game.vehicles||[]){if(v.destroyed)continue;const d=v.group.position.distanceTo(new THREE.Vector3(x,y,z));if(d<r+1.5){if(by?.pos)v.fzHit={by,at:game.events.time};BattleVehicles.damage(v,150*(1-d/(r+1.5)));}}}
 // Carcaça queimada permanece como cobertura.
 const burnt=new THREE.MeshStandardMaterial({color:0x17140f,roughness:.95,metalness:.25});burnt.name='carcaça';
 function burn(v){if(v.fzBurn||!game)return;v.fzBurn=true;const w=v.model.clone(true);w.traverse(o=>{if(o.isMesh){if(o.material?.transparent)o.visible=false;o.material=burnt;o.userData.sharedBattleMaterial=true;o.userData.sharedBattleGeometry=true;}if(o.isLight)o.visible=false;});const g=new THREE.Group();g.position.copy(v.group.position);g.rotation.y=v.yaw;g.position.y-=.14;w.rotation.z+=.05;g.add(w);game.scene.add(g);const c=v.collider;const collider={minX:c.minX,maxX:c.maxX,minZ:c.minZ,maxZ:c.maxZ,bottom:c.bottom,top:c.bottom+v.height*.8,wreck:true};game.worldColliders.push(collider);v.wreckGroup=g;if(game.war)(game.warWrecks??=[]).push({group:g,collider,until:game.war.time+Math.min(12,FZ311War.config.respawnSeconds*.5)});}
 return {damage,boom,burn,hurt};
})();
