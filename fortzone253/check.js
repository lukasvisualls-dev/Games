async () => {
 const assert=(v,m)=>{if(!v)throw Error(m)};
 assert(typeof registerDestructibleDoor==='function','Door script not loaded');
 const bounds=[{},{}],spots=[{gone:false,mat:new THREE.Matrix4()}],mark={spot:{},parent:spots[0],local:new THREE.Matrix4(),threshold:.75};
 const d=registerDestructibleDoor({open:false,set(v){this.open=v;bounds[0].removed=v;bounds[1].removed=!v;}},bounds,spots,[mark],()=>{},null,'wood',100);
 assert(mark.spot.gone,'Undamaged mark visible');
 d.damage(30);assert(!mark.spot.gone,'Damage mark hidden');
 d.applyDoorState(-40);assert(d.open&&d.hp===40,'Replication failed');
 d.damage(40);assert(bounds.every(b=>b.removed)&&d.destroyed&&spots[0].gone&&mark.spot.gone,'Destroyed door still active');
 const all=WEAPON_TYPES.filter(w=>w.baseId!=='melee');
 for(const w of all){const s=FZ2Combat.stats({typeId:w.id,attachments:0});assert(Number.isFinite(s.vertical)&&s.recover>0,'Bad recoil '+w.id);}
 await FortzoneCoast.load();
 startMatch({...battlePreferences(),mapId:'costa',training:true});
 const g=game;
 FZ253.tick(g);
 console.log('World',g.lifts253.length,g.trains253.length,g.world.details.bunkers);
 assert(g.lifts253.length&&g.trains253.length&&g.world.details.bunkers,'Missing map systems');
 const l=g.lifts253[0],a=g.player,v=g.vehicles[0];
 a.pos.set(l.x,l.base,l.z);a.onGround=true;
 assert(FZ253.action(a,{kind:'lift253',id:0}),'lift call');
 g.events.time+=2;FZ253.tick(g);assert(Math.abs(a.pos.y-l.base-3.2)<.001,'lift transport');
 a.pos.copy(v.group.position);v.speed=0;
 const i=a.slots.findIndex((it,i)=>i>=2&&!it);assert(i>=2,'no slot');
 a.slots[i]=makeHeal('medkit');
 assert(FZ253.action(a,{kind:'cargo253',id:v.index,rev:0,from:i}),'store');
 assert(!a.slots[i]&&FZ253.action(a,{kind:'cargo253',id:v.index,rev:1,from:0,take:true}),'retrieve');
 const door=g.world.doors.find(d=>d.damage);door.damage(999);assert(door.destroyed,'real door');
 v.harvest.hp=110;FZ253.body(v);assert(v.damage253>0,'damage');
 assert(g.world.urban.buildings.some(b=>b.kind==='factory'),'factory');
 return {door:true,recoil:all.length,ready:window.__jarvisGameReady};
}
