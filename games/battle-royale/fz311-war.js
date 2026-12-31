/* Territorial (development) adapter to the existing simulation. */
const FZ311War=(()=>{
 const bases=[{x:-156,y:9,z:0},{x:156,y:9,z:0}];
 const colors=[0x387fd1,0xcf5646];
 const config={respawnSeconds:25,captureSeconds:25,radius:15};
 const isActive=g=>g?.fz2Mode?.territory===true;
 function slotPose(s){
  const side=s.team===0?-1:1,i=Number(s.id.split(':')[1]);
  const offsets=[[-204,-46],[-204,-15],[-204,46],[-252,-100],[-252,-45],[-205,100]];
  return {x:-side*offsets[i][0],z:offsets[i][1],yaw:0};
 }
 function canSpawn(g,s){
  const p=slotPose(s),r=s.kind==='tank'?7:12;
  return !nearbyColliders(g.worldColliders,p.x,p.z,r).some(c=>!c.removed&&!c.supportOnly&&circleRectOverlapXZ(p.x,p.z,r,c))&&
   ![g.player,...g.bots].some(e=>e?.alive&&e.phase==='playing'&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<r);
 }
 function setup(g){
  g.war=FZ311.territory({...config,bases});g.warStructures??=[];
  g.war.tick(0,[],s=>g.spawnMilitarySlot(s),s=>canSpawn(g,s));
  if(g.war.slots.some(s=>s.state!=='active'))throw Error('Não foi possível preparar todos os 12 veículos da Guerra Territorial.');
  for(const [team,p] of bases.entries()){
   const ring=new THREE.Mesh(new THREE.RingGeometry(config.radius-.28,config.radius,72),new THREE.MeshBasicMaterial({color:colors[team],side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
   ring.rotation.x=-Math.PI/2;ring.position.set(p.x,p.y+.10,p.z);g.scene.add(ring);
  }
 }
 function tick(g,dt){
  if(!g.war||g.matchEnded)return;
  const winner=g.war.tick(dt,[g.player,...g.bots],s=>g.spawnMilitarySlot(s),s=>canSpawn(g,s));
  if(winner!==null)FZ2Modes.end(winner===g.player.team);
 }
 function placePart(env,m,x,y,z,w,h,d,hp,supportOnly=false){
  const spot=env.piece(m,x,y+h/2,z,w,h,d);
  const c=env.solid(x,y,z,w,h,d,{supportOnly});
  if(hp>0)c.warStructure={hp,spot,invalidate:env.invalidate};
  return c;
 }
 function plan(K){
  const {env}=K,y=9,part=(...args)=>placePart(env,...args),wall=0xa5a18c,roof=0x667779;
  for(const side of [-1,1]){
   const color=colors[side<0?0:1];
   // A protected post, with two traversable gaps on every side.
   for(let i=-3;i<=3;i++)if(i!==0){part(color,side*156+i*5,y,side*0-21,4.9,1.7,.6,125);part(color,side*156+i*5,y,21,4.9,1.7,.6,125);}
   for(const z of [-14,14])part(wall,side*178,y,z,.55,2.2,13,180);
   // Beds of each team's landing and vehicle areas; no collision with ground.
   env.piece(0x737575,side*252,y+.035,-25,19,.07,190);
   env.piece(0x676d68,side*205,y+.035,100,26,.07,26);
  }
  let serial=0;
  for(const x of [-96,-48,48,96])for(const z of [-72,72]){
   const w=7,d=6,h=3.1,id=serial++,c=[0xb8a591,0x91a89d,0xc4b891,0xa1a9b3][id%4];
   K.reserve(x,z,w+2,d+2);const info={x,y,z,width:w*2,depth:d*2,height:h+1,kind:'casa',storeys:1,f:1,model:id};K.buildings.push(info);env.houses.push(info);
   part(0x85745f,x,y-.10,z,w*2,.12,d*2,0,true);
   // Modular sections; a two-metre door opening at each end.
   for(const f of [-1,1])for(let i=-3;i<=3;i++)if(i!==0){
    part(c,x+i*2,y,z+f*d,1.99,h,.26,110);
   }
   for(const f of [-1,1])for(let i=-2;i<=2;i++){
    const Z=z+i*2.4;
    if(i%2===0){part(c,x+f*w,y,Z,.26,.85,2.39,75);part(c,x+f*w,y+2.25,Z,.26,.85,2.39,75);
     part(0x9dbbbd,x+f*w,y+.85,Z,.09,1.4,2.39,20);}
    else part(c,x+f*w,y,Z,.26,h,2.39,110);
   }
   for(const a of [-1,0,1])part(roof,x+a*4.6,y+h,z,4.65,.2,d*2,165,true);
   // Destructible furnishings use the actual model through the sector renderer.
   for(const [key,X,Z,H] of [['sofa_02',-4,-3,1],['WoodenTable_01',-4,2,.7],['drawer_cabinet',4,-3,.85],['WoodenChair_01',4,2,.9]]){
    const spot=env.prop(key,x+X,y,z+Z,H,0,true);
    if(spot?.bound)spot.bound.warStructure={hp:55,spot,invalidate:env.invalidate};
   }
   for(const [a,b] of [[0,-3],[0,3],[3,0]])env.lootSpots.push({x:x+a,y:y+.03,z:z+b});
   env.chestSpots.push({x:x-3,y:y+.04,z});
  }
  // Central barricades, separated to provide alternate traversal routes.
  for(const x of [-30,0,30])for(const z of [-35,35]){part(wall,x,y,z,8,1.35,.55,100);env.lootSpots.push({x:x+3,y:y+.04,z:z+3});}
  for(const x of [-150,-120,-80,0,80,120,150])for(const z of [-12,12])env.lootSpots.push({x,y:y+.04,z});
 }
 function structureDamage(g,c,amount){
  if(!isActive(g)||!c?.warStructure||c.removed||amount<=0)return false;
  const s=c.warStructure;s.hp=Math.max(0,s.hp-amount);
  if(s.hp===0){
   c.removed=true;s.spot.gone=true;s.invalidate();
   const x=(c.minX+c.maxX)/2,y=(c.bottom+c.top)/2,z=(c.minZ+c.maxZ)/2;
   FZ2FX.impact('stone',x,y,z);spawnParticles(x,y,z,0xaaa292,10,4);AudioSys.play('break',{x,y,z});
  }
  return true;
 }
 function blast(g,pos,damage,radius){
  if(!isActive(g))return;
  for(const c of nearbyColliders(g.worldColliders,pos.x,pos.z,radius)){
   if(c.removed||!c.warStructure)continue;
   const x=Math.max(c.minX,Math.min(c.maxX,pos.x)),y=Math.max(c.bottom,Math.min(c.top,pos.y)),z=Math.max(c.minZ,Math.min(c.maxZ,pos.z)),d=Math.hypot(x-pos.x,y-pos.y,z-pos.z);
   if(d<radius)structureDamage(g,c,damage*(1-d/radius));
  }
 }
 function markers(g){
  if(!g?.war)return [];
  return g.war.objectives.map(o=>({x:o.x,y:o.y+2,z:o.z,kind:'objective',text:'Posto '+(o.team?'B':'A'),color:o.team?'#e96f5e':'#65aaff'}));
 }
 function status(g){
  const w=g.war;if(!w)return null;
  const a=w.objectives[0],b=w.objectives[1],alive=team=>[g.player,...g.bots].filter(e=>e.alive&&e.team===team).length;
  const text='A '+alive(0)+' × '+alive(1)+' B · Posto A '+Math.floor(a.progress*100)+'%'+(a.contested?' (contestado)':'')+' · Posto B '+Math.floor(b.progress*100)+'%'+(b.contested?' (contestado)':'');
  return {text,left:FZ2Modes.clock(w.time)};
 }
 return {bases,config,isActive,slotPose,canSpawn,setup,tick,plan,structureDamage,blast,markers,status};
})();
