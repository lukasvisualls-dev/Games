const Expedition=(()=>{
 const V=THREE.Vector3,G=THREE.Group,now=()=>performance.now()/1000;
 function rig(v){
  if(v.jet){v.gear=[];v.model.traverse(m=>{if(m.isMesh&&/Object_14/.test(m.name))v.gear.push(m)});return}
  if(!v.tank)return;
  const turret=v.turret=new G(),gun=v.gun=new G(),tip=v.tip=new G(),parts=[];
  v.model.traverse(o=>{if(o.isMesh&&/^(Turret|Gun)/.test(o.name))parts.push(o)});
  turret.position.set(0,1.82,-.92);gun.position.set(0,.37,2.12);tip.position.z=3.35;
  v.model.add(turret);turret.add(gun);gun.add(tip);v.model.updateMatrixWorld(true);
  for(const m of parts)(m.name.startsWith('Gun')?gun:turret).attach(m);
 }
 function aim(v,dt){
  const a=game.camYaw-v.yaw-v.turret.rotation.y;
  v.turret.rotation.y+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.4*dt,1.4*dt);
  v.gun.rotation.x+=clamp(-clamp(game.camPitch,-.16,.38)-v.gun.rotation.x,-dt,dt);
  v.recoil=Math.max(0,(v.recoil||0)-dt*.75);v.gun.position.z=2.12-v.recoil;
 }
 function engines(g,p){
  for(const v of g.vehicles){
   if(v.destroyed||!(v.jet||v.tank))continue;
   if(v.jet)for(const o of v.gear||[])o.visible=!v.airborne;
   if(!v.driver&&!v.airborne||p.distanceToSquared(v.group.position)>380000)continue;
   if(now()>(v.noise||0)){v.noise=now()+(v.jet?.27:.17);AudioSys.play(v.jet?'turbine':'tracks',v.group.position)}
   if(v.jet&&v.speed>9&&p.distanceToSquared(v.group.position)<40000){
    const q=v.group.localToWorld(new V(0,2,-7.45));FZ2FX.emit(FZ2FX.glow,q.x,q.y,q.z,-Math.sin(v.yaw)*6,0,-Math.cos(v.yaw)*6,.11,[.65,.76,1],.9,.47,.12)
   }
  }
 }
 function bounds(g,x,y,z,w,h,d,extra={}){
  const c={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,...extra};g.worldColliders.push(c);if(c.coastStatic)registerTreeCollider(g.worldColliders,c);return c
 }
 function track(g,points){
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;
   bounds(g,(a.x+b.x)/2,Math.min(a.y,b.y)-.28,(a.z+b.z)/2,Math.abs(dx)+4,Math.abs(a.y-b.y)+.35,Math.abs(dz)+4,{coastStatic:true,supportOnly:true,rail:true,surfaceY(x,z){const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l,0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<2?a.y+(b.y-a.y)*t+.08:-Infinity}})
  }
 }
 function prop(g,k,x,y,z,solid=true,yaw=0){
  const o=FieldKit.model(k);o.position.set(x,y,z);o.rotation.y=yaw;g.scene.add(o);g.props.push(o);
  if(solid){const [w,h,d]=FieldKit.dims[k];bounds(g,x,y,z,w,h,d,{coastStatic:true})}return o
 }
 function house(g,h,i){
  const {x,y,z}=h,at=(k,a,b)=>prop(g,k,x+a,y,z+b);
  at('counter',i%2?2.4:-2.4,-3.1);at('table',i%2?-2.5:2.5,.1);at('chair',i%2?-2.5:2.5,-1);
  const pivot=new G(),leaf=FieldKit.model(i%2?'door':'steel');leaf.position.x=.69;pivot.add(leaf);pivot.position.set(x+.34,y,z+3.89);g.scene.add(pivot);
  const c=bounds(g,x+1.03,y,z+3.89,1.38,2.28,.14),side=bounds(g,x+.34,y,z+4.58,.14,2.28,1.38,{removed:true});
  const door={x:x+1.03,y,z:z+3.89,open:false,angle:0,set(open){if(this.open===open)return;this.open=open;AudioSys.play(open?'doorOpen':'doorShut',this)},tick(dt){this.angle+=clamp(+this.open-this.angle,-dt*3,dt*3);pivot.rotation.y=-this.angle*Math.PI/2;c.removed=this.angle>.87;side.removed=this.angle<.87}};
  g.extraDoors.push(door);
  for(const dx of [-2.7,-.9,2.7]){const window=prop(g,i%2?'wood':'window',x+dx,y+.71,z+3.99,false);window.traverse(m=>{if(m.material&&/glass|_g_/i.test(m.material.name+' '+m.name)){m.material.transparent=true;m.material.opacity=.38}})}
 }
 function strip(g,a,b,width,color){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/4),verts=[],idx=[],yaw=Math.atan2(b.x-a.x,b.z-a.z);
  for(let i=0;i<=n;i++){for(const k of [-1,1]){const x=a.x+(b.x-a.x)*i/n+k*width/2*Math.cos(yaw),z=a.z+(b.z-a.z)*i/n-k*width/2*Math.sin(yaw);verts.push(x,terrainHeight(x,z)+.035,z)}const j=i*2;if(i)idx.push(j-2,j,j-1,j-1,j,j+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));m.receiveShadow=true;g.scene.add(m)
 }
 function animal(g,k,x,z){
  const o=prop(g,k,x,terrainHeight(x,z),z,false),a={o,k,hp:60,angle:Math.random()*6.28,t:0,next:0,phase:0,home:o.position.clone(),legs:[]};
  o.traverse(m=>{if(!m.isMesh)return;const geo=m.geometry=m.geometry.clone();m.userData.sharedBattleGeometry=false;geo.computeBoundingBox();const b=geo.boundingBox;a.legs.push({p:geo.attributes.position,src:geo.attributes.position.array.slice(),b})});g.fauna.push(a);return a
 }
 function wildlife(g,a,dt){
  const q=a.o.position,p=g.player.pos,d=q.distanceTo(p);if(d>145||a.hp<=0)return;
  a.t+=dt;const shot=g.botSounds?.some(s=>s.until>performance.now()&&Math.hypot(q.x-s.x,q.z-s.z)<85),fear=d<14||shot||a.scared>a.t;
  if(fear){a.angle=Math.atan2(q.x-p.x,q.z-p.z);if(!a.flee)AudioSys.play('wildCall',q)}
  else if(a.t>a.next){a.next=a.t+2+Math.random()*5;a.rest=Math.random()<.36;a.angle+=Math.random()*2-1;if(q.distanceTo(a.home)>35)a.angle=Math.atan2(a.home.x-q.x,a.home.z-q.z)}
  a.flee=fear;let speed=fear?5:a.rest?0:1.15;
  const x=q.x+Math.sin(a.angle)*speed*dt,z=q.z+Math.cos(a.angle)*speed*dt,y=terrainHeight(x,z);
  if(y<.1||Math.abs(y-q.y)>.55||nearbyColliders(g.worldColliders,x,z,.4).some(c=>!c.removed&&!c.supportOnly&&c.top>y+.2&&c.bottom<y+1.2&&circleRectOverlapXZ(x,z,.4,c))){a.angle+=1.8;speed=0}else q.set(x,y,z);
  a.o.rotation.y=a.angle;a.phase+=speed*dt*5;
  for(const {p,src,b} of a.legs){const h=b.max.y-b.min.y,l=b.max.z-b.min.z;
   for(let i=0;i<p.count;i++){const j=i*3,u=src[j],v=src[j+1],w=src[j+2],leg=clamp(1-(v-b.min.y)/h*2.2,0,1),front=(w-b.min.z)/l,sign=(u>(b.min.x+b.max.x)/2?1:-1)*(front>.5?1:-1),s=speed?Math.sin(a.phase)*sign:0;
    p.array[j+2]=w+s*leg*l*.103;p.array[j+1]=v+Math.max(0,s)*leg*h*.085+(speed?Math.abs(s)*.018:Math.sin(a.t*2)*.018)*h-(speed?0:Math.max(0,front-.65)*h*(.3+.25*Math.sin(a.t)))}
   p.needsUpdate=true}
 }
 function hit(g,s,x,y,z){for(const a of g.fauna||[]){if(a.hp<=0)continue;const q=a.o.position;if(Math.abs(x-q.x)>.65||Math.abs(z-q.z)>.9||y<q.y||y>q.y+FieldKit.dims[a.k][1])continue;a.hp-=s.damage;a.scared=a.t+5;if(a.hp<=0)a.o.rotation.z=Math.PI*.5;return true}return false}
 function setup(g){
  g.props=[];g.fauna=[];g.extraDoors=[];
  const occupied=new Set(g.pickups.map(o=>Math.floor(o.x/4)+','+Math.floor(o.z/4)));
  for(const h of g.world.houses){if(!Number.isFinite(h.y)||h.fieldKit||occupied.has(Math.floor(h.x/4)+','+Math.floor(h.z/4)))continue;
   for(const [dx,dz] of [[0,0],[1,0],[-1,1],[0,-1]]){const x=h.x+dx,z=h.z+dz,y=groundAt(x,z,h.y+.22);if(Math.abs(y-h.y)>.36||nearbyColliders(g.worldColliders,x,z,.38).some(c=>!c.supportOnly&&!c.removed&&c.top>y+.18&&(c.bottom??-Infinity)<y+1.6&&circleRectOverlapXZ(x,z,.38,c)))continue;
    spawnPickup(g,x,z,randomLootItem(0),y);break}
  }
  const homes=g.world.houses.filter(h=>h.fieldKit);homes.forEach((h,i)=>house(g,h,i));
  for(const [i,d] of g.fieldDistricts.entries()){
   const c=CITIES.reduce((a,b)=>Math.hypot(a.x-d.x,a.z-d.z)<Math.hypot(b.x-d.x,b.z-d.z)?a:b);
   const road=g.world.roads.filter(r=>r.a&&r.b).map(r=>{const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=clamp(((d.x-r.a.x)*dx+(d.z-r.a.z)*dz)/(dx*dx+dz*dz||1),0,1);return {x:r.a.x+dx*t,z:r.a.z+dz*t}}).sort((a,b)=>Math.hypot(a.x-d.x,a.z-d.z)-Math.hypot(b.x-d.x,b.z-d.z))[0]||c;
   if(Math.hypot(road.x-d.x,road.z-d.z)<900)strip(g,d,road,5,0x907657);
   const yaw=Math.atan2(road.x-d.x,road.z-d.z),x=d.x+Math.cos(yaw)*3.7,z=d.z-Math.sin(yaw)*3.7;prop(g,i%2?'sign':'bend',x,terrainHeight(x,z),z,false,yaw);
   animal(g,['fox','boar','bear'][i%3],d.x+8,d.z+6);
   if(i%3===0)prop(g,'garage',d.x-9,terrainHeight(d.x-9,d.z),d.z);
   prop(g,'barrel',d.x-5,terrainHeight(d.x-5,d.z),d.z);
  }
  if(g.training){
   strip(g,{x:106,z:CAMP_NORTH-37},{x:106,z:CAMP_NORTH+94},16,0x494c50);
   for(const [i,k] of ['fox','boar','bear'].entries())animal(g,k,-36+i*6,CAMP_NORTH+20);
   for(let i=0;i<5;i++)prop(g,'barrel',-45+i*2,13,CAMP_NORTH+34);
   prop(g,'garage',-55,13,CAMP_NORTH+34);dev(g)
  }
  prepareWorldCollisionIndex(g.worldColliders)
 }
 function dev(g){
  const panel=document.createElement('div');panel.style.cssText='position:fixed;z-index:99999;right:14px;top:75px;background:#10191ff5;color:white;padding:16px;width:300px;font:14px system-ui;border-left:3px solid #edb64b;max-height:75vh;overflow:auto';panel.hidden=true;
  const d=g.dev={panel,enabled:false,fly:false,god:false,clip:true,speed:25,boxes:[],spawned:[],frames:0,time:0};document.body.append(panel);
  const button=(text,fn)=>{const b=document.createElement('button');b.style.cssText='margin:3px;padding:7px;background:#304454;color:white;border:0;cursor:pointer';b.textContent=text;b.onclick=fn;panel.append(b);return b};
  const line=t=>{const l=document.createElement('div');l.style.margin='9px 0';l.textContent=t;panel.append(l);return l};
  line('MODO DESENVOLVEDOR · F9');d.stats=line('');const p=g.player;
  const toggle=(k,label)=>{const b=button(label,()=>{if(k==='fly'&&p.vehicleId>=0)return;d[k]=!d[k];b.style.background=d[k]?'#147863':'#304454';if(k==='fly'){d.eye=p.pos.clone();p.vy=0;close()}});return b};
  function close(){panel.hidden=true;captureGameMouse()}
  toggle('fly','Voo livre');toggle('free','Câmera independente');toggle('noclip','Atravessar');toggle('god','Invencível');toggle('show','Colisões');
  line('WASD · Espaço sobe · Ctrl desce · F10 alterna voo');const slider=document.createElement('input');slider.type='range';slider.min=2;slider.max=240;slider.value=25;slider.oninput=()=>d.speed=+slider.value;panel.append(slider);
  line('Teletransporte');const go=(x,z)=>{if(p.vehicleId>=0)return;p.pos.set(x,terrainHeight(x,z)+1,z);p.vy=0;d.eye=p.pos.clone();close()};
  for(const [n,x,z] of [['Arsenal',0,CAMP_SOUTH],['Pista',92,CAMP_NORTH],['Garagem',0,CAMP_NORTH],['Estação',g.fieldRail?.points[0].x+5,g.fieldRail?.points[0].z]])button(n,()=>go(x,z));
  const select=document.createElement('select');select.style.cssText='color:black;background:white;max-width:100%';for(const c of CITIES)select.add(new Option(c.name));panel.append(select);button('Ir',()=>{const c=CITIES[select.selectedIndex];go(c.x,c.z)});
  line('Gerar no campo');const drop=i=>spawnPickup(g,p.pos.x,p.pos.z,i,terrainHeight(p.pos.x,p.pos.z));
  const weapon=document.createElement('select');weapon.style.cssText=select.style.cssText;for(const [id,w] of ARMORY)weapon.add(new Option(w.name||id,id));panel.append(weapon);
  button('Arma',()=>drop(makeWeapon(weapon.value,RARITIES[2])));button('Munição',()=>{if(ARMORY.get(weapon.value)?.cap)drop(makeAmmo(weapon.value))});
  for(const l of [1,2,3])button('Kit '+l,()=>[makeArmor('vest',l),makeArmor('helmet',l),makeBackpack(l)].forEach(drop));
  for(const [k,n] of [['tank','Tiger II'],['jet','Gripen'],['car','Carro'],['fox','Raposa'],['boar','Javali'],['bear','Urso']])button(n,()=>{const x=p.pos.x+Math.sin(g.camYaw)*13,z=p.pos.z+Math.cos(g.camYaw)*13;if(k==='car')g.spawnCar(x,z);else if(k==='tank'||k==='jet')g.spawnField(k,x,z);else animal(g,k,x,z)});
  button('Recuperar vida',()=>p.hp=100);button('Recarregar',()=>p.slots.forEach(w=>{if(w?.kind==='weapon'&&ARMORY.get(w.typeId)?.cap)w.ammo=magazineSize(w)}));
  const initial=g.vehicles.filter(v=>v.tank||v.jet||g.trainingCars?.includes(v)).map(v=>[v,v.group.position.clone(),v.yaw]);
  button('Reiniciar veículos',()=>{for(const [v,q,yaw] of initial){if(v.occupants.some(Boolean))continue;v.speed=0;v.airborne=false;v.destroyed=false;v.harvest.hp=v.maxHp||250;v.fuel=100;v.collider.removed=false;v.group.visible=true;v.wreckGroup?.removeFromParent();v.fzBurn=false;BattleVehicles.setPose(v,q.x,q.z,yaw,{y:q.y,pitch:0,roll:0})}});
  button('Voltar ao jogo',close);button('Desativar',()=>{d.enabled=d.fly=d.free=d.god=d.show=d.noclip=false;close()});
  d.key=e=>{if(game!==g||!g.training||e.repeat)return;if(e.code==='F9'){e.preventDefault();e.stopImmediatePropagation();if(!panel.hidden){close();return}d.enabled=true;panel.hidden=false;document.exitPointerLock?.();input.keys={};input.mouseDown=false}else if(e.code==='F10'&&d.enabled&&p.vehicleId<0){e.preventDefault();d.fly=!d.fly;d.eye=p.pos.clone();p.vy=0;close()}};
  window.addEventListener('keydown',d.key,true)
 }
 function step(g,dt){
  if(now()>(g.propTick||0)){g.propTick=now()+.22;for(const o of g.props||[])o.visible=o.position.distanceToSquared(g.player.pos)<260*260;for(const o of g.fieldHouses||[])o.visible=o.position.distanceToSquared(g.player.pos)<750*750}
  for(const door of g.extraDoors||[])if(door.angle!==+door.open)door.tick(dt);
  for(const a of g.fauna||[])wildlife(g,a,dt);
  const d=g.dev;if(!d)return;const p=g.player;
  d.frames++;d.time+=dt;if(d.time>.5){d.stats.textContent=Math.round(d.frames/Math.max(.001,now()-(d.lastReport||now()-d.time)))+' FPS · '+renderer.info.render.calls+' chamadas · '+d.speed+' m/s';d.lastReport=now();d.frames=d.time=0}
  if(!d.panel.hidden){input.mouseDown=false;input.keys={}}
  if(d.fly){const k=input.keys,f=forwardVec(g.camYaw,g.camPitch),r=new V(-Math.cos(g.camYaw),0,Math.sin(g.camYaw)),q=d.free?d.eye:p.pos;
   const dest=q.clone().addScaledVector(f,dt*d.speed*(!!k.KeyW-!!k.KeyS)).addScaledVector(r,dt*d.speed*(!!k.KeyD-!!k.KeyA));dest.y+=dt*d.speed*(!!k.Space-!!k.ControlLeft);
   if(!d.noclip)dest.y=Math.max(dest.y,terrainHeight(dest.x,dest.z)+.15);
   if(d.noclip||!nearbyColliders(g.worldColliders,dest.x,dest.z,.4).some(c=>!c.removed&&!c.supportOnly&&c.top>dest.y&&(c.bottom??-Infinity)<dest.y+1.7&&circleRectOverlapXZ(dest.x,dest.z,.4,c)))q.copy(dest);
   p.mesh.position.copy(p.pos);p.vy=0;p.onGround=false
  }
  if(d.show||d.boxes.length){const list=d.show?nearbyColliders(g.worldColliders,p.pos.x,p.pos.z,20).filter(c=>!c.removed).slice(0,100):[];for(let i=0;i<Math.max(list.length,d.boxes.length);i++){const c=list[i];if(!d.boxes[i]){const o=new THREE.Box3Helper(new THREE.Box3(),0x45ffaf);d.boxes.push(o);g.scene.add(o)}const o=d.boxes[i];o.visible=!!c;if(c){o.box.min.set(c.minX,c.bottom??c.top-2,c.minZ);o.box.max.set(c.maxX,c.top,c.maxZ)}}}
 }
 function view(g){if(g.dev?.fly&&g.dev.free){camera.position.copy(g.dev.eye);camera.lookAt(g.dev.eye.clone().add(forwardVec(g.camYaw,g.camPitch)))}}
 function dispose(g){if(g.dev){window.removeEventListener('keydown',g.dev.key,true);g.dev.panel.remove()}}
 return {setup,step,dispose,camera:view,hit,rig,aim,engines,track,animal,house}
})();
