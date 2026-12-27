() => {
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
 return {door:true,recoil:all.length,ready:window.__jarvisGameReady};
}
