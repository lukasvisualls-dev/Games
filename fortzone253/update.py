"""Apply against the verified release, never overwrite unrelated files."""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parent
def replace(file,a,b):
 p=Path(file);s=p.read_text()
 if s.count(a)!=1: raise ValueError(f'{file}: expected 1 anchor: {a[:80]!r}, got {s.count(a)}')
 p.write_text(s.replace(a,b))
p=Path('fortzone-coast.js')
p.write_text((ROOT/'doors.js').read_text()+'\n'+p.read_text())
replace('fortzone-coast.js','   }};doors.push(door);','   }};registerDestructibleDoor(door,[gate,swung],[leaf,knob],doorDamageMarks(piece,mtx,x,y,front,[leaf,leaf]),()=>{dirty=true;},null,"wood",100);doors.push(door);')
replace('costa-districts.js','  doors.push(d);return d;','  registerDestructibleDoor(d,[closed,open],parts.map(p=>p[0]),doorDamageMarks(piece,mtx,x,y,z,[leaf,leaf]),invalidate,animations,cargo||H>3?"metal":"wood",cargo?240:H>3?180:100);\n  doors.push(d);return d;')
replace('costa-districts.js','  d.tick(0);doors.push(d);return d;','  d.tick(0);registerDestructibleDoor(d,[barrier],slats,doorDamageMarks(piece,mtx,x,y,z,[slats[4],slats[8]]),invalidate,animations,"metal",240);doors.push(d);return d;')
replace('game.js','          if(a.glass){if(!a.removed)FZ2Destroy.glass(a,px,py,pz,p.vel);continue;}','''          if(a.removed)continue;
          if(a.glass){FZ2Destroy.glass(a,px,py,pz,p.vel);continue;}
          if(p.arcadeSurfaces?.has(a))continue;
          if(a.door){
            const d=a.door,kind=d.material;
            d.damage(p.damage);FZ2FX.impact(kind,px,py,pz);recordImpact(kind,px,py,pz);
            if(arcadePenetrate(p,a,kind))continue;
            dead=true;break;
          }''')
replace('game.js',"          if(a.fragile)FZ2Destroy.damage(a,p.damage,p.owner);","""          if(a.fragile){
           FZ2Destroy.damage(a,p.damage,p.owner);
           const kind=arcadeSurface(a);
           if(arcadePenetrate(p,a,kind)){recordImpact(kind,px,py,pz);continue;}
          }""")
replace('game.js','    const distance=Math.hypot(Math.max(0,Math.abs(door.x-p.pos.x)-(door.garage||0)),door.z-p.pos.z);','    if(door.destroyed)continue;\n    const distance=Math.hypot(Math.max(0,Math.abs(door.x-p.pos.x)-(door.garage||0)),door.z-p.pos.z);')
replace('friend-multiplayer.js','doors:game.world?.doors?.map(d=>d.open),','doors:game.world?.doors?.map(d=>d.destroyed?0:(d.open?-1:1)*(d.hp??1)),')
replace('friend-multiplayer.js',"body.doors.every(v=>typeof v==='boolean')","body.doors.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=(doors[i].maxHp??1)&&(v!==0||!!doors[i].applyDoorState))")
replace('friend-multiplayer.js','if(doors)doors.forEach((d,i)=>d.set(body.doors[i]));','if(doors)doors.forEach((d,i)=>d.applyDoorState?d.applyDoorState(body.doors[i]):d.set(body.doors[i]<0));')
replace('friend-multiplayer.js','const content=30;','const content=31;')
# Complete game-specific recoil presets without changing inventory, aim or weapon models.
replace('fz2-combat.js','deagle:[1.9,1.4,.98]','deagle:[1.9,1.4,.98],kar98:[.97,.84,.98],m24:[1.04,.78,.96],sniper:[1.23,1.12,.92],win94:[.83,.9,1],mosin:[1.02,1.05,.97],smg:[1.08,.88,1],s686:[1.24,1.12,.98],s1897:[1.09,.92,.98],escopeta:[.94,1.15,1],dbs:[.85,.89,1],lmg:[1.04,1.07,.95],pistola:[.88,.82,1],p1911:[1.19,.94,1],revolver:[1.14,.88,1],p18:[.76,1.16,1],r45:[1.03,1.14,1],sawed:[1.35,1.34,1],flare:[.48,.48,1]')
replace('fz2-combat.js','recover:f[2],','recover:f[2]/Math.sqrt(Math.max(.5,t[0])),')
# Wetness responds gradually, shelters prevent new rain accumulation; existing skin shader retained.
replace('operator-motion.js','    a.uniforms.wetness.value=limit(rain||0,0,1);','''    const now=performance.now(),dt=limit((now-(state.weatherAt??now))*.001,0,.25);state.weatherAt=now;
    const target=limit(rain||0,0,1),wet=a.uniforms.wetness.value;
    a.uniforms.wetness.value=wet+(target-wet)*(1-Math.exp(-dt*(target>wet?.16:.035)));''')
# Vehicle handling progressively worsens with the number of flat tyres.
replace('battle-vehicles.js','const hp=v.harvest.hp,limp=(v.tyres?.58:1)*(hp<75?.67:1),','const hp=v.harvest.hp,flatCount=v.wheels.reduce((n,w,i)=>n+Number(!!(v.tyres&(1<<i))),0),limp=Math.max(.32,1-flatCount*.21)*(hp<75?.67:1),')
# Preserve existing climate cycle, but make street lighting follow the lightning flash.
replace('fz2-render.js','e.sun.intensity=sky.power*day*(1-cloudy*.30)*(1-storm*.5);','e.sun.intensity=sky.power*day*(1-cloudy*.30)*(1-storm*.5)+sky.flash*1.15;')
p=Path('multiplayer.json');j=json.loads(p.read_text());assert j['version'] in ('2.5.0','2.5.2') and j['content']==30;j.update(version='2.5.3',content=31);p.write_text(json.dumps(j,separators=(',',':'))+'\n')
# Do not announce incomplete test branch in the production catalog.
# Breathing is driven by the avatar's stamina rather than affecting the camera.
replace('player.js','this.char.animate?.({gestureTime:','this.char.animate?.({fatigue:1-Math.max(0,Math.min(100,this.stamina??100))/100,gestureTime:')
replace('kinemiq.js','   const chestBend=lerp(','   const fatigue=smooth("fatigue",clamp(o.fatigue??run,0,1),2),breathPhase=blend.breathPhase=(blend.breathPhase??0)+dt*(1.8+fatigue*2.8);\n   const chestBreath=Math.sin(breathPhase)*(.012+.036*fatigue)*(1-walk)*(1-down)*(1-Swim);\n   const chestBend=chestBreath+lerp(')
replace('operator-motion.js','const breathe=Math.sin(time*1.95),squat=','const fatigue=lerp("fatigue",limit(opt.fatigue??run,0,1),2),breathPhase=state.breathPhase=(state.breathPhase??0)+dt*(1.95+fatigue*2.6);\n   const breathe=Math.sin(breathPhase)*(1+1.9*fatigue),squat=')
# Ambient nature effects use existing original audio engine and positional mixer.
replace('fz2-audio.js','   case \'glass\':','''   case 'natureBird':{
    P=T('ambientNature',.20*ch('ambient'),.08);if(P)for(let i=0;i<3;i++)osc(t+i*.16,.09,'sine',1900+i*210,3300-i*260,.28,P.in,.012);return true;
   }
   case 'natureInsect':{
    P=T('ambientNature',.15*ch('ambient'),.04);if(P)for(let i=0;i<5;i++)noise(t+i*.16,.045,'bandpass',5100,4500,.30,P.in,12);return true;
   }
   case 'natureWind':{
    P=T('ambientNature',.10*ch('ambient'),.10);if(P)noise(t,1.6,'bandpass',460,290,.65,P.in,.7);return true;
   }
   case 'glass':''')
replace('audio.js','vehicle:180,steps:35,','vehicle:180,ambientNature:70,steps:35,')
replace('fz2-audio.js',"  // Intensidade: combate próximo, dano, zona final e número de vivos.","""  const e=game.events;
  if(e&&p.alive&&p.phase==='playing'&&!indoor&&T>(e.natureAt||0)){
   e.natureAt=T+3.5+Math.random()*5;
   const angle=Math.random()*Math.PI*2,d=9+Math.random()*18;
   const origin={x:p.pos.x+Math.cos(angle)*d,y:p.pos.y+2.4,z:p.pos.z+Math.sin(angle)*d};
   const name=w.rain>.35?'natureWind':Math.random()<.55?'natureBird':'natureInsect';
   extra(name,origin);
  }
  // Intensidade: combate próximo, dano, zona final e número de vivos.""")
replace('fz2-render.js','window.FZ2Audio?.thunder(.4+Math.random()*2.2);','if(typeof FZ2Audio!=="undefined")FZ2Audio.thunder(.4+Math.random()*2.2);')
# Shelter caching keeps the spatial query bounded for nearby visible avatars.
replace('game.js','function updateBattleLOD(){','''function characterRain(actor,rain){
 if(!rain||!actor?.pos)return 0;
 const now=performance.now();
 if(now>(actor.rainCheckAt||0)){
  actor.rainCheckAt=now+350;
  const p=actor.pos;
  actor.rainShelter=actor.vehicleId>=0&&!BattleVehicles.current(actor)?.open||nearbyColliders(game.worldColliders,p.x,p.z,.1).some(c=>!c.removed&&!c.tree&&Number.isFinite(c.bottom)&&c.bottom>p.y+1.6&&c.bottom<p.y+12&&circleRectOverlapXZ(p.x,p.z,.1,c));
 }
 return actor.rainShelter?0:rain;
}
function updateBattleLOD(){''')
replace('game.js','a.char?.setWeather?.(rain,a.running?1:0)','a.char?.setWeather?.(characterRain(a,rain),a.running?1:0)')
replace('game.js','game.fpView?.hands?.actor?.setWeather?.(rain,game.player.running?1:0)','game.fpView?.hands?.actor?.setWeather?.(characterRain(game.player,rain),game.player.running?1:0)')
replace('game.js','b.char?.setWeather?.(rain,b.running?1:0)','b.char?.setWeather?.(characterRain(b,rain),b.running?1:0)')
replace('costa-districts.js','{supportOnly,botDoor:doorPoint}','{supportOnly,botDoor:doorPoint,arcadeMaterial:m===oak||siding.includes(m)?"wood":metal.includes(m)?"metal":"stone"}')
replace('costa-districts.js','{supportOnly,cargoRoof:!supportOnly}','{supportOnly,cargoRoof:!supportOnly,arcadeMaterial:m===coat?"metal":"wood"}')
replace('game.js','          if(Number.isInteger(a.vehicleId))BattleVehicles.hit','          if(a.arcadeMaterial&&arcadePenetrate(p,a,a.arcadeMaterial)){FZ2FX.impact(a.arcadeMaterial,px,py,pz);recordImpact(a.arcadeMaterial,px,py,pz);continue;}\n          if(Number.isInteger(a.vehicleId))BattleVehicles.hit')
# Loaded by the release patch after the 2.5.2 compatibility checks.
replace('index.html','FORTZONE '+('2.5.2' if 'FORTZONE 2.5.2' in Path('index.html').read_text() else '2.5.0'),'FORTZONE 2.5.3')
replace('operator-surface.js','   const code=part===',"""   if(part==='body'){
    s.vertexShader='uniform float clothT,clothWind,barraY,wetness;\\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float hem=(1.-smoothstep(.02,.17,abs(position.y-barraY-.05)))*(1.-smoothstep(.17,.29,abs(position.x)));
      float gust=sin(clothT*3.7+position.x*18.+position.y*8.)+.35*sin(clothT*7.+position.z*19.);
      transformed.z+=hem*gust*clothWind*.006*(1.-.56*wetness);`);
   }
   const code=part===""")
replace('operator-surface.js','u.wetness={value:0};','u.clothT={value:0};u.clothWind={value:0};u.wetness={value:0};')
replace('operator-motion.js','    const target=limit(rain','''    a.uniforms.clothT.value=now*.001;
    a.uniforms.clothWind.value=typeof FZ2Render!=='undefined'?FZ2Render.windForce.value:.4;
    const target=limit(rain''')
replace('fz2-audio.js','g.connect(fxBus);g.connect(wetIn);noise(t,.09,','''const pan=ctx.createStereoPanner(),angle=(game.events.time*.47)%6.283;
 const m=camera.matrixWorld.elements;
 pan.pan.value=Math.max(-1,Math.min(1,m[0]*Math.cos(angle)+m[2]*Math.sin(angle)));
 g.connect(pan).connect(fxBus);g.connect(wetIn);noise(t,.09,''')
replace('fz2-audio.js',"const bpm=mood==='menu'?84:92+heat*26","const station=mood==='jogo'&&game?.player&&BattleVehicles.current(game.player)?game.radio||0:0,bpm=station===1?84:station===2?118:mood==='menu'?84:92+heat*26")
replace('fz2-audio.js','t=nextT,h=heat;', 't=nextT,h=station===2?.95:station===1?.05:heat;')
replace('fz2-audio.js',"if(mood==='menu'){if(bar","if(station===1||mood==='menu'){if(bar")
replace('player.js','if(action.kind===\'unarmed\')','''if(action.kind==='cargo253'||action.kind==='lift253')return FZ253.action(this,action);
    if(action.kind==='unarmed')''')
replace('game.js','function inventorySignature(p){return JSON.stringify([','function inventorySignature(p){return JSON.stringify([FZ253.key(p),')
replace('game.js','const p=game.player;renderNearbyInventory(p);','const p=game.player;renderNearbyInventory(p);FZ253.bag(p);')
replace('game.js','game.world=world;','game.world=world;FZ253.setup(game);')
replace('game.js','function update(dt, t) {','function update(dt, t) {\n  FZ253.tick(game);')
replace('friend-multiplayer.js',"type:'world',revision:++net.revision,","type:'world',revision:++net.revision,systems:FZ253.pack(game,itemOut),")
replace('friend-multiplayer.js','const alive=new Set(body.harvest);','if(!FZ253.unpack(game,body.systems,itemIn))return;\\n  const alive=new Set(body.harvest);'.replace('\\n','\n'))
replace('battle-vehicles.js','if(v.broken&&!v.hiddenGlass)','FZ253.body(v);if(v.broken&&!v.hiddenGlass)')
replace('battle-vehicles.js','FZ2Destroy.burn(v);','''if(friendBattle?.role!=='guest')for(const item of v.cargo253||[])if(item)spawnPickup(game,v.group.position.x,v.group.position.z,item,v.group.position.y+.2);
    v.cargo253=[];FZ2Destroy.burn(v);''')
replace('player.js','const vault=!car&&rise<=1.22','const vault=!car&&rise<=1.32')
replace('costa-districts.js','     const mid=1.85;','''     const mid=1.85;''')
replace('costa-districts.js','      panel(skin,side*w,k*h,mid,.23,1.06,2.04);','''      if(tower&&side<0){
       panel(skin,side*w,k*h+2.42,mid,.23,h-2.42,2.04);
       draw(0xffb025,side*w,k*h+.025,mid,.32,.05,2.04);continue;
      }
      panel(skin,side*w,k*h,mid,.23,1.06,2.04);''')
replace('costa-districts.js',"   if(kind==='factory')for(const X of [-4,-1]){","""   if(kind==='factory'){
    for(const side of S){
     const X=side*3.4;
     panel(slate,X,0,-2,2,1.1,3);
     draw(trim,X,1.14,-2,2.12,.12,3.14);
     for(const sign of S)draw(0xce8721,X+sign*.79,1.97,-2,.21,1.65,1.2);
     draw(slate,X,2.82,-2,2.13,.36,1.48);
     piece(trim,x+X,y+2.18,z-2*f,.32,1.13,.32,0,0,0,cylinder);
     draw(0x384449,X,1.56,-2,1.24,.23,1.03);
     solid(x+X,y+1,z-2*f,2,2,1.45);
     for(let j=0;j<6;j++)draw(trim,X,.83,.3+j*.35,1.2,.12,.27);
     panel(slate,X,0,1,1.28,.76,2);
     lootSpots.push({x:x+X,z:z+f,y:y+1});
    }
   }
   if(kind==='factory')for(const X of [-4,-1]){""")
replace('costa-wild.js',"  if(kind==='cave')rock", """  if(kind==='cave'&&index%2===0){
   for(const side of S){
    const X=x+side*1.85,Z=z+half*.42,Y=g(X,Z);
    piece(slate,X,Y+1.38,Z,1.78,2.76,.32);solid(X,Y,Z,1.78,2.76,.32);
    piece(0xaf8031,X,Y+2.38,Z+.18,1.68,.14,.04);
    piece(slate,x+side*2.5,g(x,z)+1.42,z,.19,2.84,half);
    prop('Shelf_01',X,g(X,z-3),z-3,1.84);
   }
   piece(slate,x,g(x,z)+2.85,z,5.2,.14,half);
   piece(0xe4dcab,x,g(x,z)+2.74,z,1.53,.06,.31);
   lootSpots.push({x,z:z-3,y:g(x,z-3)+.08});
   details.bunkers=(details.bunkers||0)+1;
  }
  if(kind==='cave')rock""")

p=Path('game.js')
p.write_text(p.read_text()+r"""
const FZ253=(()=>{
 function vehicle(p){const v=BattleVehicles.current(p)||BattleVehicles.nearby(p);return v&&Math.abs(v.speed)<.5?v:null}
 function key(p){const v=vehicle(p);return v?[v.index,v.cargoRev||0]:null}
 function action(p,a){
  if(p.downed||p.healing||!p.alive||p.phase!=='playing')return false;
  if(a.kind==='lift253'){
   const l=game.lifts253[a.id];
   if(!l||!Number.isInteger(a.id)||!near(p,l)||Math.abs(l.y-l.goal)>.02)return false;
   const floor=Math.round((p.pos.y-l.base)/3.2);
   l.from=l.y;l.goal=l.base+3.2*(Math.abs(p.pos.y-l.y)<.45?(floor+(a.down?-1:1)+l.n)%l.n:Math.max(0,Math.min(l.n-1,floor)));
   l.start=game.events.time;return true;
  }
  const v=vehicle(p),i=a.from;
  if(!v||v.index!==a.id||!Number.isInteger(i)||a.rev!==(v.cargoRev||0))return false;
  const bag=p.slots,cargo=v.cargo253??=Array(8).fill(null);
  const src=a.take?cargo:bag,dst=a.take?bag:cargo;
  if(i<0||i>=src.length||!src[i]||!a.take&&(i<2||p.quickKit().includes(i))||src[i].reload>0)return false;
  const j=dst.findIndex((it,k)=>!it&&(!a.take||k>=2));if(j<0)return false;
  dst[j]=src[i];src[i]=null;v.cargoRev=a.rev+1;return true;
 }
 function bag(p){
  document.getElementById('trunk253')?.remove();
  const v=vehicle(p);if(!v)return;
  const panel=document.createElement('div');panel.id='trunk253';
  panel.style.cssText='position:absolute;left:2%;bottom:8%;width:16%;max-height:42%;overflow:auto;background:#101e2bee;color:white;padding:10px;z-index:40;pointer-events:auto';
  const items=v.cargo253||[],rev=v.cargoRev||0;
  panel.textContent='Porta-malas · '+items.filter(Boolean).length+'/8';
  for(const take of [true,false])(take?items:p.slots).forEach((it,i)=>{
   if(!it||!take&&(i<2||p.quickKit().includes(i)))return;
   const b=document.createElement('button');b.textContent=(take?'Retirar · ':'Guardar · ')+it.name;
   b.style.cssText='display:block;width:100%;padding:6px;text-align:left;color:white;background:#304354;border:1px solid #526475;margin-top:4px;cursor:pointer';
   b.onclick=()=>applyInventoryAction({kind:'cargo253',id:v.index,rev,from:i,take});panel.append(b);
  });
  el.inventory.append(panel);
 }
 function pack(g,out){return [g.vehicles.filter(v=>v.cargoRev&&!v.destroyed).map(v=>[v.index,v.cargoRev,v.cargo253.map(out)]),g.lifts253.map(l=>[l.from,l.goal,l.start])]}
 function unpack(g,data,decode){
  if(!Array.isArray(data)||!Array.isArray(data[0])||!Array.isArray(data[1])||data[1].length!==g.lifts253.length)return false;
  for(const row of data[0]){
   if(!Array.isArray(row))return false;
   const [i,r,items]=row,v=g.vehicles[i];
   if(!Number.isInteger(i)||!v||!Number.isSafeInteger(r)||!Array.isArray(items)||items.length!==8)return false;
   const cargo=items.map(decode);if(items.some((x,j)=>x&&!cargo[j]))return false;
   v.cargoRev=r;v.cargo253=cargo;
  }
  for(const [i,l] of g.lifts253.entries()){
   const a=data[1][i];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite)||a.slice(0,2).some(y=>y<l.base||y>l.base+3.2*(l.n-1)+.01))return false;
   [l.from,l.goal,l.start]=a;
  }return true;
 }
 function setup(g){
  g.lifts253=[];g.trains253=[];
  if(!g.world.urban)return;
  const geom=new THREE.BoxGeometry(),materials=new Map();
  function box(parent,x,y,z,w,h,d,col){
   if(!materials.has(col))materials.set(col,new THREE.MeshStandardMaterial({color:col,metalness:.55,roughness:.54}));
   const part=new THREE.Mesh(geom,materials.get(col));part.position.set(x,y,z);part.scale.set(w,h,d);parent.add(part);return part;
  }
  function platform(x,y,z,w,d){
   const mesh=new THREE.Group();g.scene.add(mesh);mesh.position.set(x,y,z);
   const bound={minX:x-w,maxX:x+w,minZ:z-d,maxZ:z+d,bottom:y-.14,top:y,supportOnly:true};
   g.world.colliders.push(bound);return {mesh,bound,x,y,z,w,d};
  }
  for(const b of g.world.urban.buildings.filter(b=>b.kind==='apartments')){
   const x=b.x-b.width/2-1.15,z=b.z+b.f*1.85,l=platform(x,b.y,z,1.1,.98);
   Object.assign(l,{base:b.y,n:b.storeys,from:b.y,goal:b.y,start:0,id:g.lifts253.length});g.lifts253.push(l);
   box(l.mesh,0,-.08,0,2.2,.16,2,0x46515c);
   for(const s of [-1,1]){
    box(g.scene,x-1,b.y+b.storeys*1.6,z+s*.92,.12,b.storeys*3.2,.12,0x333e47);
    box(l.mesh,0,1,z*0+s*.93,2,.095,.08,0xefad28);
    for(const k of [-1,1])box(l.mesh,k*.88,.5,s*.93,.06,1,.06,0x46515c);
   }
  }
  for(const m of g.world.wild?.mines||[])if(m.kind==='mine'){
   const l=platform(m.x,arenaMeshHeight(m.x,m.z)+.48,m.z,.85,3.1);l.mid=m.z;l.range=m.half-8;g.trains253.push(l);
   for(const s of [-1,1]){
    const z=s*1.56;box(l.mesh,0,-.14,z,1.69,.27,2.95,0x454e53);
    for(const side of [-1,1]){
     box(l.mesh,side*.8,.15,z,.09,.3,2.89,0xb55e28);
     for(const k of [-1,1]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.13,14),materials.get(0x454e53));wheel.rotation.z=Math.PI/2;wheel.position.set(side*.62,-.22,z+k*.92);l.mesh.add(wheel);}
    }
   }
  }
 }
 function near(p,l){return Math.abs(p.pos.x-l.x)<1.66&&Math.abs(p.pos.z-l.z)<1.2&&p.pos.y>=l.base-.55&&p.pos.y<l.base+3.2*l.n}
 function move(g,l,y,z){
  for(const p of friendBattle?.humans||[g.player]){
   if(p.vehicleId>=0||!p.onGround||Math.abs(p.pos.y-l.y)>.18||Math.abs(p.pos.x-l.x)>l.w||Math.abs(p.pos.z-l.z)>l.d)continue;
   p.pos.z+=z-l.z;p.pos.y+=y-l.y;
  }
  l.y=y;l.z=z;l.mesh.position.set(l.x,y,z);Object.assign(l.bound,{minZ:z-l.d,maxZ:z+l.d,top:y,bottom:y-.15});
  l.mesh.visible=Math.hypot(l.x-g.player.pos.x,z-g.player.pos.z)<220;
 }
 function tick(g){
  const t=g.events.time;
  for(const l of g.lifts253)move(g,l,l.from+Math.sign(l.goal-l.from)*Math.min(Math.abs(l.goal-l.from),Math.max(0,t-l.start)*2),l.z);
  for(const l of g.trains253){const z=l.mid+l.range*Math.sin(t*.16);move(g,l,arenaMeshHeight(l.x,z)+.48,z)}
  const l=g.lifts253.find(l=>near(g.player,l));
  if(l&&t>(g.liftNotice||0)){g.liftNotice=t+3;FZ2HUD.toast?.('Elevador · ↑ subir / ↓ descer ou chamar')}
 }
 function body(v){
  const damage=1-v.harvest.hp/(v.amphibious?650:250),stage=Math.floor(damage*5);
  if(stage<=0||stage===v.damage253||v.watercraft||v.glider)return;
  v.damage253=stage;
  v.model.traverse(o=>{
   if(!o.isMesh||!o.geometry.attributes.position||/glass|wheel|tyre|tire|window/i.test(o.name+' '+o.material?.name))return;
   const pos=o.geometry.attributes.position;if(pos.count<120)return;
   if(!o.userData.dent253){o.geometry=o.geometry.clone();o.userData.sharedBattleGeometry=false;o.userData.dent253=o.geometry.attributes.position.clone();o.geometry.computeBoundingBox()}
   const src=o.userData.dent253,dst=o.geometry.attributes.position,bb=o.geometry.boundingBox,size=bb.getSize(new THREE.Vector3());
   if(size.x*size.y*size.z<.001)return;
   for(let i=0;i<src.count;i++){
    const x=src.getX(i),y=src.getY(i),z=src.getZ(i);
    const u=(x-bb.min.x)/size.x,h=(y-bb.min.y)/size.y,w=(z-bb.min.z)/size.z;
    const dent=Math.exp(-18*((w-.72)**2+(h-.46)**2))*Math.pow(u,3);
    dst.setX(i,x-size.x*stage*.022*dent);
   }
   dst.needsUpdate=true;o.geometry.computeVertexNormals();
  });
 }
 window.addEventListener('keydown',e=>{
  if(e.repeat||!game?.player||invOpen||game.matchEnded||game.player.phase!=='playing'||!document.pointerLockElement)return;
  if(e.code==='KeyJ'&&BattleVehicles.current(game.player)){game.radio=((game.radio||0)+1)%3;FZ2HUD.toast?.(['Rádio desligado','Rádio · Horizonte','Rádio · Pulso'][game.radio]);}
  if(['ArrowUp','ArrowDown'].includes(e.code)){
   const l=game.lifts253.find(l=>near(game.player,l));if(l){e.preventDefault();e.stopImmediatePropagation();applyInventoryAction({kind:'lift253',id:l.id,down:e.code==='ArrowDown'});}
  }
 },true);
 return {setup,tick,action,key,bag,pack,unpack,body};
})();
""")
# Restrained paint wear, tied to the deformed mesh rather than the world.
replace('game.js','   dst.needsUpdate=true;o.geometry.computeVertexNormals();',"""   dst.needsUpdate=true;o.geometry.computeVertexNormals();
   if(!o.userData.wear253){
    const marks=new THREE.BufferGeometry(),line=new THREE.LineSegments(marks,new THREE.LineBasicMaterial({color:0xb8b9b4}));
    o.add(line);o.userData.wear253=line;
   }
   const pts=[],normal=o.geometry.attributes.normal;
   for(let i=0;i<src.count&&pts.length<stage*12;i++){
    if(src.getX(i)-dst.getX(i)<size.x*.005)continue;
    const a=new THREE.Vector3().fromBufferAttribute(dst,i).addScaledVector(new THREE.Vector3().fromBufferAttribute(normal,i),.002);
    pts.push(a,a.clone().add(new THREE.Vector3(0,.008*size.y,.032*size.z)));
   }
   const wear=o.userData.wear253;wear.geometry.dispose();wear.geometry=new THREE.BufferGeometry().setFromPoints(pts);wear.visible=pts.length>0;""")
# Low window opening: retain full height at takeoff and landing.
replace('player.js','(a.bottom??-Infinity)<q.y+2&&circleRectOverlapXZ(q.x,q.z,.5,a)','(a.bottom??-Infinity)<q.y+(vault&&q.y>from.y+.12?1.12:2)&&circleRectOverlapXZ(q.x,q.z,.5,a)')
# Avoid broad phase scans of distant fixed shafts.
replace('game.js','   Object.assign(l,{base:b.y','   l.bound.coastStatic=true;\n   Object.assign(l,{base:b.y')
