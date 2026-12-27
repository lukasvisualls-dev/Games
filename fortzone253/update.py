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
