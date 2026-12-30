// Regras locais de campo. A simulação continua usando colisão, armas e inventário do núcleo.
const Campo=(()=>{
 function nextWeapon(p,delta){
  const kit=p.quickKit?.()||[0,1];
  const ids=kit.map((_,n)=>n).filter(n=>p.slots[kit[n]]?.kind==='weapon');
  if(!delta||!ids.length)return -1;
  const at=ids.indexOf(kit.indexOf(p.activeSlot));
  if(at<0)return delta>0?ids[0]:ids.at(-1);
  return ids.length>1?ids[(at+(delta>0?1:-1)+ids.length)%ids.length]:-1;
 }
 function stride(a,now){
  const p=a.pos;
  let s=a.footTrace;
  if(!s||now-s.at>700)s=a.footTrace={x:p.x,z:p.z,at:now,walk:0,last:0};
  const d=Math.hypot(p.x-s.x,p.z-s.z);
  s.x=p.x;s.z=p.z;s.at=now;
  const stance=a.prone?'prone':a.crouching||a.crouchTime>0?'crouch':'stand';
  if(s.stance!==stance||!a.walking||!a.onGround||d>5||a.slideT>0||a.rollT>0||a.launchT>0){s.stance=stance;s.walk=0;return false;}
  if(d<.0025)return false;
  s.walk+=d;
  const length=a.prone?.77:a.crouching||a.crouchTime>0?.95:a.running?2.28:1.64;
  if(s.walk<length||now-s.last<175)return false;
  s.walk%=length;s.last=now;return true;
 }
 function motion(p,x,z,dt){
  const dot=(p.dirX||0)*x+(p.dirZ||0)*z;
  const amount=1-Math.exp(-dt*(dot<0?15:p.running?13:21));
  p.dirX=((p.dirX||0)*(1-amount)+x*amount);
  p.dirZ=((p.dirZ||0)*(1-amount)+z*amount);
  return [p.dirX,p.dirZ];
 }
 // Decide from cover, recently seen contacts and local landmarks, never hidden player positions.
 function patrol(b,zone){
  const p=b.pos,t=game.events.time;
  if(b.lastSeen?.until>t&&Math.hypot(p.x-b.lastSeen.x,p.z-b.lastSeen.z)>5)
   return {x:b.lastSeen.x,z:b.lastSeen.z};
  const towns=CITIES.filter(c=>Math.hypot(c.x-p.x,c.z-p.z)<420&&zone.contains(c.x,c.z));
  const hub=towns.length?towns[b.index%towns.length]:null;
  let best,score=-Infinity;
  for(let j=0;j<9;j++){
   const a=(b.yaw||0)+(j-4)*.74,r=16+Math.random()*36,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
   if(Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-6)continue;
   const y=terrainHeight(x,z);
   if(y<-.75||!botClear(x,z,y+.15))continue;
   const value=(zone.contains(x,z)?15:0)+Math.cos((j-4)*.74)*2+Math.random()*4
     -(hub?Math.hypot(hub.x-x,hub.z-z)*.07:0)-Math.abs(y-p.y)*.17-(b.recentPatrol||[]).reduce((cost,q)=>cost+Math.max(0,16-Math.hypot(q.x-x,q.z-z))*.6,0);
   if(value>score){score=value;best={x,z};}
  }
  if(best){(b.recentPatrol??=[]).push(best);if(b.recentPatrol.length>5)b.recentPatrol.shift();return best;}for(let i=0;i<12;i++){const a=i*Math.PI/6,r=12,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,y=terrainHeight(x,z);if(y>.5&&botClear(x,z,y+.15))return {x,z};}return {x:p.x,z:p.z};
 }
 function steer(b,heading,dt){
  const p=b.pos;
  if((b.routeTTL=(b.routeTTL||0)-dt)>0&&Math.cos(heading-b.routeHeading)>.72)return heading+b.routeOffset;
  b.routeTTL=.16+Math.random()*.13;b.routeHeading=heading;
  const side=b.routeSide||(b.index%2?1:-1);
  let best=-Infinity,offset=0;
  for(const turn of [0,.62,-.62,1.18,-1.18,1.68,-1.68,2.4,-2.4,Math.PI]){
   const a=heading+turn*side;
   let clear=0;
   for(const d of [.64,1.24,2.1,3.1]){
    const x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;
    if(!botClear(x,z,p.y+.35,.42,1.31))break;
    clear=d;
   }
   if(!turn&&clear>=2.1)break;
   const score=clear*1.45+Math.cos(turn)*1.68+(turn>0?.24:0);
   if(score>best){best=score;offset=turn*side;}
  }
  b.routeOffset=offset;
  if(offset)b.routeSide=Math.sign(offset);
  return heading+offset;
 }
 function drop(b){
  const p=b.pos,gun=b.lootWeapon||b.weapon;
  const items=[gun,b.healItem,b.medItem,b.shieldItem,b.backpackLevel?makeBackpack(b.backpackLevel):null,
   b.armor.helmet,b.armor.vest,Number.isInteger(b.grenade)?makeGrenade(b.grenade):null];
  if(gun){gun.reload=0;gun.ammo=b.weapon?.ammo??gun.ammo;gun.attachments=b.weapon?.attachments??gun.attachments;
   if(ARMORY.get(gun.typeId)?.cap)for(let left=Math.floor(b.rounds||0);left>0;left-=AMMO_STACK)items.push(makeAmmo(gun.typeId,Math.min(left,AMMO_STACK)));}
  let n=0;
  for(const it of new Set(items)){
   if(!it||(it.durability??1)<=0||(it.usesLeft??1)<=0)continue;
   let x=p.x,z=p.z,y=p.y;
   for(let k=0;k<12;k++){
    const a=2.4*n+k*.52,r=.46+.082*n;
    const X=p.x+Math.cos(a)*r,Z=p.z+Math.sin(a)*r,Y=groundAt(X,Z,p.y+.35);
    if(!Number.isFinite(Y)||Math.abs(Y-p.y)>.65||!botClear(X,Z,Y+.1,.18,.3))continue;
    x=X;z=Z;y=Y;break;
   }
   const pk=spawnPickup(game,x,z,it,y);pk.fromBot=true;n++;
  }
 }
 return {nextWeapon,stride,motion,patrol,steer,drop};
})();
