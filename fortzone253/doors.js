// Game-only door state; collision and mesh lifetime use the same state.
function registerDestructibleDoor(d,bounds,spots,marks,invalidate,animations,material,hp){
 d.maxHp=hp;d.hp=hp;d.destroyed=false;d.material=material;
 for(const b of bounds)b.door=d;
 const originalSet=d.set,originalTick=d.tick;
 function refresh(){
  for(const m of marks){
   m.spot.gone=d.destroyed||d.hp>d.maxHp*m.threshold;
   if(!m.spot.gone)m.spot.mat=m.parent.mat.clone().multiply(m.local);
  }
 }
 function destroy(){
  if(d.destroyed)return;
  d.hp=0;d.destroyed=true;d.open=true;
  for(const b of bounds)b.removed=true;
  for(const s of spots)s.gone=true;
  animations?.delete(d);refresh();invalidate();
 }
 d.set=function(value){if(d.destroyed)return;originalSet.call(d,value);refresh();};
 if(originalTick)d.tick=function(dt){if(d.destroyed)return;originalTick.call(d,dt);refresh();};
 d.damage=function(amount){
  if(d.destroyed||!Number.isFinite(amount)||amount<=0)return false;
  d.hp=Math.max(0,d.hp-Math.max(1,Math.round(amount)));
  if(!d.hp)destroy();else{refresh();invalidate();}
  return true;
 };
 d.applyDoorState=function(value){
  if(!Number.isInteger(value)||Math.abs(value)>d.maxHp||d.destroyed)return;
  if(value===0){destroy();return;}
  const hp=Math.abs(value);if(hp!==d.hp){d.hp=hp;refresh();invalidate();}
  if(d.open!==(value<0))d.set(value<0);
 };
 refresh();
 return d;
}
function doorDamageMarks(piece,mtx,x,y,z,parents){
 const marks=[];
 for(let i=0;i<2;i++)for(const side of [-1,1]){
  const spot=piece(0x332e2b,x,y,z,.01,.01,.01);
  const local=mtx(i?-.17:.13,i?-.17:.14,side*.53,i?.29:.18,i?.019:.025,.09,0,0,i?-.22:.28);
  marks.push({spot,parent:parents[i],local,threshold:i?.35:.75});spot.gone=true;
 }
 return marks;
}
// Abstract arcade game balancing, not real-world material ballistics.
function arcadeSurface(a){return a.door?.material||a.arcadeMaterial||(a.tree||a.fragile?.kind==='caixa'?'wood':Number.isInteger(a.vehicleId)||a.pump?'metal':'stone');}
function arcadePenetrate(p,a,kind){
 if(!p.stats||!a.door&&!a.fragile&&!a.arcadeMaterial||kind==='stone')return false;
 const seen=p.arcadeSurfaces??=new Set();
 if(seen.has(a))return true;
 const cost=kind==='wood'?12:34;
 if(p.damage<=cost||seen.size>=2)return false;
 seen.add(a);p.damage=(p.damage-cost)*.55;return true;
}
