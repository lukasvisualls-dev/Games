// bots.js — bots que pulam do ônibus, planam até o chão e lutam com IA simples;
// cada um tem um nível de habilidade (ruim → médio, nunca bom)

const BOT_COLORS = [0xff5e5e, 0xffa93d, 0xc66bff, 0x4dd0a6, 0xf06292, 0x7986cb, 0xa1887f, 0x4db6e2];

// Stable fictional names by slot: both peers use the same roster.
const BATTLE_BOT_NAMES=Object.freeze(["Lucas","Rafael","Gabriel","Matheus","Bruno","Gustavo","Felipe","Thiago","Pedro","Vinícius","Daniel","Leonardo","André","Eduardo","Marcelo","Diego","Rodrigo","Henrique","Samuel","Arthur","Miguel","Bernardo","Davi","Enzo","Caio","Vitor","Igor","Nicolas","João","Guilherme","Renan","Leandro","Otávio","Alex","Hugo","Murilo","Heitor","Fábio","Ricardo","César","Alice","Laura","Helena","Sofia","Isabela","Manuela","Júlia","Beatriz","Mariana","Camila","Larissa","Luana","Ana","Clara","Lívia","Valentina","Vitória","Letícia","Gabriela","Amanda","Natália","Fernanda","Carolina","Bianca","Renata","Paula","Aline","Bruna","Nicole","Melissa","Yasmin","Lara","Elisa","Cecília","Estela"]);
// Spread landing destinations over real loot locations, not a single flight corridor.
function botLandingSites(world,n){
 const pool=[...world.lootSpots,...world.chestSpots].filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.abs(s.x)<HALF_WORLD-8&&Math.abs(s.z)<HALF_WORLD-8);
 if(!pool.length)return Array.from({length:n},(_,i)=>({x:Math.cos(i*2.4)*HALF_WORLD*.7,z:Math.sin(i*2.4)*HALF_WORLD*.7}));
 const centers=[],count=Math.ceil(n/3);
 let site=pool[Math.floor(Math.random()*pool.length)];
 for(let i=0;i<count;i++){centers.push(site);let best=-1,next=pool[0];for(const candidate of pool){const score=Math.min(...centers.map(c=>(c.x-candidate.x)**2+(c.z-candidate.z)**2));if(score>best){best=score;next=candidate;}}site=next;}
 return Array.from({length:n},(_,i)=>{const c=centers[Math.floor(i/3)],a=(i%3)*Math.PI*2/3;return {x:clamp(c.x+Math.cos(a)*5,-HALF_WORLD+8,HALF_WORLD-8),z:clamp(c.z+Math.sin(a)*5,-HALF_WORLD+8,HALF_WORLD-8)};});
}
function botOutfit(index,seed=0){
 const i=(index*37+seed)%1200,shirt=window.FORTZONE_SKINS.shirt.filter(x=>!x.seasonReward),pants=window.FORTZONE_SKINS.pants,gloves=window.FORTZONE_SKINS.gloves.filter(x=>!x.seasonReward),boots=window.FORTZONE_SKINS.boots.filter(x=>!x.seasonReward);
 if(index%3===0){
  const id='campo'+((index+seed)%4);
  return fortzoneCosmetics({clothesMask:15,shirtSkin:id+'shirt',pantsSkin:id+'pants',bootsSkin:id+'boots',glovesSkin:id+'gloves',maskSkin:id+'mask',headwearSkin:id+'cap'});
 }
 return fortzoneCosmetics({clothesMask:15,shirtSkin:shirt[i%shirt.length].id,pantsSkin:pants[Math.floor(i/5)%pants.length].id,glovesSkin:gloves[Math.floor(i/20)%gloves.length].id,bootsSkin:boots[Math.floor(i/80)%boots.length].id,hairSkin:FORTZONE_HAIR[Math.floor(i/320)%FORTZONE_HAIR.length].id});
}
// AI uses only locally visible entities and recent, imprecise sound cues.
function botClear(x,z,y,r=.48,h=1.8){return !BattleAssets.blockedAt(x,z,y,r,h)&&!nearbyColliders(game.frameColliders||game.worldColliders,x,z,r).some(a=>!a.removed&&!a.supportOnly&&y<a.top-.1&&(!Number.isFinite(a.bottom)||y+h>a.bottom)&&circleRectOverlapXZ(x,z,r,a));}
function botLineClear(from,to){const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y,d=Math.hypot(dx,dz);if(d<.1)return true;
 const candidates=nearbyColliders(game.frameColliders||game.worldColliders,(from.x+to.x)/2,(from.z+to.z)/2,d/2+1);
 for(const a of candidates){if(a.removed||a.supportOnly||a.glass)continue;let lo=0,hi=1;for(const [o,v,min,max] of [[from.x,dx,a.minX,a.maxX],[from.z,dz,a.minZ,a.maxZ],[from.y+1.25,dy,a.bottom??-Infinity,a.top]]){if(Math.abs(v)<1e-6){if(o<min||o>max){lo=2;break;}}else{let e=(min-o)/v,f=(max-o)/v;if(e>f)[e,f]=[f,e];lo=Math.max(lo,e);hi=Math.min(hi,f);if(lo>hi)break;}}if(lo<=hi&&hi>.04&&lo<.98)return false;}
 if(activeMapId==='serra')for(let i=1,n=Math.ceil(d/1.5);i<n;i++){const t=i/n;if(BattleAssets.solidAt(from.x+dx*t,from.z+dz*t,from.y+1.25+dy*t,.12))return false;}return true;}
const BOT_PERSONALITIES=[{name:'agressivo',approach:19,cover:.35,walk:1},{name:'defensivo',approach:33,cover:.85,walk:.75},{name:'equilibrado',approach:26,cover:.65,walk:.9},{name:'explorador',approach:38,cover:.75,walk:1.1}];
class Bot {
  constructor(scene, index, dropT, landSpot=null, outfitSeed=0) {
    this.index=index;this.scene=scene;this.personality=FZ2Bots.personality(index);this.team=null;this.vehicleId=-1;this.vehicleSeat=-1;this.reaction=0;this.crouchTime=0;this.jumpCd=0;this.vy=0;this.onGround=true;this.name = `${BATTLE_BOT_NAMES[index<38?index:40+(index-38)%35]} ${index + 1}`; if(index>=38&&index>=73)this.name=['Lara','Elisa','Cecília','Estela'][index-73]+' '+(index+1);
    this.colorHex = BOT_COLORS[index % BOT_COLORS.length];
    this.pos = new THREE.Vector3(0, 120, 0);
    this.radius = 0.5;
    this.height = 2.0;
    this.hp = 100;
    this.maxHp = 100;
    this.shield = 0;
    this.alive = true;
    this.flash = 0;
    this.yaw = Math.random() * Math.PI * 2;
    this.animT = 0;

    // nível: 0 = ruim, 0.5 = médio (nunca chega perto de "bom")
    this.skill = FZ2Bots.skill();
    this.speed = 4.8 + this.skill * 1.4;
    this.aimErr = 0.12 - this.skill * 0.12;        // erro de pontaria
    this.cdMult = 3.2 - this.skill * 2;            // demora entre tiros
    this.detect = 50 + this.skill * 25;            // distância que enxerga
    FZ2Bots.tune(this);
    this.lastHp = 100;

    this.phase = 'bus'; // 'bus' | 'air' | 'playing'
    this.dropT = dropT; // fração da rota do ônibus em que pula
    this.landSpot = landSpot;
    this.glider = null;

    this.lootWeapon=null;this.weapon=null;this.healItem=null;this.medItem=null;this.shieldItem=null;this.backpackLevel=0;this.dropTarget=null;this.healing=null;this.armor={helmet:null,vest:null};this.grenade=null;this.lootTimer=(index%15)*.06;this.lootTarget=null;
    this.characterId=Object.keys(OperatorKit.roster)[index%4];this.cosmetics=botOutfit(index,outfitSeed);this.colorHex=fortzoneSkin('shirt',this.cosmetics.shirtSkin).colors[0];
    this.fireCooldown = 1 + Math.random();
    this.decisionTimer = 0;
    this.strafeDir = 1;
    this.wanderTarget = null;

    // Keep distant bots cheap until they enter the render radius.
    const char={group:new THREE.Group(),gunMount:new THREE.Group(),mats:[]};
    this.char = char;
    this.mesh = char.group;
    this.mesh.visible = false; // dentro do ônibus
    scene.add(this.mesh);
    this.detailedCharacter=false;

    this.tag = makeNameTag(this.name);
    this.mesh.add(this.tag.sprite);
    this.shadow = makeBlobShadow(scene);
    this.shadow.visible = false;
  }

  ensureAppearance(){
    if(this.detailedCharacter)return;
    const old=this.mesh,next=buildImportedCharacter(this.characterId);next.setCosmetics(this.cosmetics);
    const glider=this.glider;old.remove(this.tag.sprite);if(glider)old.remove(glider);
    this.scene.remove(old);disposeScene(old);this.char=next;this.mesh=next.group;this.mesh.add(this.tag.sprite);if(glider)this.mesh.add(glider);
    this.scene.add(this.mesh);this.mesh.position.copy(this.pos);this.mesh.rotation.y=this.facing??this.yaw;this.detailedCharacter=true;this.refreshHeld();this.refreshArmor();
  }
  refreshHeld(){const mount=this.char.gunMount;for(const o of [...mount.children]){mount.remove(o);disposeScene(o);}const item=this.healing?.item||this.weapon;this.visualHeld=item;if(item)mount.add(item.kind==='weapon'?buildGunMesh(item,['original','delta21','abismo21','oxido21','cinza21'][this.index%5],false):item.kind==='heal'?buildHealMesh(item,true):buildItemMesh(item));mount.visible=this.phase==='playing';}
  refreshArmor(){for(const k of ['helmet','vest']){const mount=this.char[k+'Mount'];if(!mount)continue;for(const o of [...mount.children]){mount.remove(o);disposeScene(o);}if(this.armor[k]?.durability>0)attachCharacterEquipment(this.char,k,this.armor[k].level,this.cosmetics);else if(k==='helmet')this.char.setHelmet?.(0);}const pack=this.char.packMount;if(pack){for(const o of [...pack.children]){pack.remove(o);disposeScene(o);}if(this.backpackLevel)attachCharacterEquipment(this.char,'backpack',this.backpackLevel,this.cosmetics);}}
  armorDamage(damage,head){const k=head?'helmet':'vest',a=this.armor[k];if(!a||a.durability<=0)return damage;const absorbed=Math.min(a.durability,damage*[0,.2,.35,.5][a.level]);a.durability-=absorbed;if(a.durability<=0)this.refreshArmor();return damage-absorbed;}
  wants(it,airdrop=false){
   if(!it)return false;
   if(it.kind==='ammo')return compatibleAmmo(this.weapon?.typeId,it.id)&&(this.rounds||0)+it.usesLeft<=AMMO_STACK&&(this.rounds||0)<60;
   if(it.kind==='weapon')return weaponClass(it)!=='melee'&&it.typeId!=='flare'&&(!this.weapon||it.rarity?.idx>(this.lootWeapon?.rarity?.idx??-1)+(airdrop?0:1));
   if(it.kind==='attachment')return !!this.weapon&&!(this.weapon.attachments&attachmentBit(it.id))&&validParts(this.weapon,(this.weapon.attachments||0)|attachmentBit(it.id));
   if(it.kind==='backpack')return it.level>(this.backpackLevel||0);
   if(it.kind==='heal'){
    if(it.usesLeft<=0)return false;
    if(it.stat==='shield')return !this.shieldItem;
    if(!this.healItem)return true;
    return airdrop&&!this.medItem&&this.healItem.id!==it.id;
   }
   if(['helmet','vest'].includes(it.kind))return it.durability>0&&(!this.armor[it.kind]||this.armor[it.kind].durability<=0||it.level>this.armor[it.kind].level);
   return it.kind==='grenade'&&it.id!==0&&this.grenade===null;
  }
  collect(pk){if(pk.onDisplay||!this.wants(pk.item,pk.airdrop)||!game.pickups.includes(pk)||Math.hypot(pk.x-this.pos.x,pk.z-this.pos.z)>2.6||Math.abs(pk.baseY-this.pos.y)>2.2)return false;
   const it=pk.item,discard=old=>{if(old)spawnPickup(game,this.pos.x+.45,this.pos.z,old,this.pos.y);};
   if(it.kind==='ammo'){this.rounds=(this.rounds||0)+it.usesLeft;}
   else if(it.kind==='attachment'){this.lootWeapon.attachments=(this.lootWeapon.attachments||0)|attachmentBit(it.id);this.weapon.attachments=this.lootWeapon.attachments;this.refreshHeld();}
   else if(it.kind==='weapon'){
    if(this.rounds&&this.lootWeapon)discard(makeAmmo(this.lootWeapon.typeId,this.rounds));
    this.rounds=0;it.reload=0;discard(this.lootWeapon);this.lootWeapon=it;this.weapon={...it,damage:Math.max(2,Math.round(it.damage*(.4+this.skill*.3)))};this.refreshHeld();}
   else if(it.kind==='heal'){if(it.stat==='shield')this.shieldItem=it;else if(!this.healItem)this.healItem=it;else if(it.id==='bandagem'){this.medItem=this.healItem;this.healItem=it;}else this.medItem=it;}
   else if(it.kind==='backpack'){if(this.backpackLevel)discard(makeBackpack(this.backpackLevel));this.backpackLevel=it.level;this.refreshArmor();}
   else if(it.kind==='grenade')this.grenade=it.id;else{if(this.armor[it.kind]?.durability>0)discard(this.armor[it.kind]);this.armor[it.kind]=it;this.refreshArmor();}
   pk.remove(game.scene);game.pickups.splice(game.pickups.indexOf(pk),1);this.lootTarget=null;return true;
  }
  chooseLoot(){
   let best=null,score=Infinity;for(const pk of game.pickups){if(FZ2Bots.skipped(this,pk)||pk.onDisplay||pk.airdrop&&pk.item.kind!=='ammo'||!this.wants(pk.item,pk.airdrop))continue;const d=Math.hypot(pk.x-this.pos.x,pk.z-this.pos.z);if(d>(this.mate?26:60)&&this.weapon&&pk.item.kind!=='ammo'||d>(this.mate?55:420))continue;if(d<2.6&&Math.abs(pk.baseY-this.pos.y)>2.2)continue;const priority=pk.item.kind==='ammo'?(this.weapon?.ammo||this.rounds? .58:.06):pk.item.kind==='weapon'&&!this.weapon ? .1:pk.item.id==='bandagem'?.65:1;const n=d*priority+Math.abs(pk.baseY-this.pos.y)*3;if(n<score){score=n;best=pk;}}
   return best;
  }
  healStep(dt){
   if(this.healing){this.healing.left-=dt;if(this.healing.left<=0){const h=this.healing.item||this.healItem;if(h){const stat=h.stat==='shield'?'shield':'hp';this[stat]=Math.min(h.cap,this[stat]+h.heal);h.usesLeft--;if(h.usesLeft<=0){if(this.healItem===h){this.healItem=this.medItem||null;this.medItem=null;}else if(this.shieldItem===h)this.shieldItem=null;else if(this.medItem===h)this.medItem=null;}}this.healing=null;if(this.pos)AudioSys.play('heal',this.pos);}return true;}
   const h=this.hp<50&&this.healItem?.usesLeft>0?this.healItem:this.shield<50&&this.shieldItem?.usesLeft>0?this.shieldItem:null;
   if(h){this.healing={left:h.castTime,item:h};return true;}return false;
  }
  lootDrop(c){
   if(!c||Math.hypot(c.x-this.pos.x,c.z-this.pos.z)>1.1||Math.abs(c.baseY-this.pos.y)>2.2||!BattleEvents.chest(this,c))return false;
   for(const pk of [...game.pickups])if(pk.airdrop===c.eventIndex+1)this.collect(pk);
   return true;
  }
  chooseDrop(){
   let best=null,dist=150;for(const c of game.events?.drops||[]){if(c.opened||!BattleEvents.active(c)||!game.zone.contains(c.x,c.z))continue;const d=Math.hypot(c.x-this.pos.x,c.z-this.pos.z);if(d<dist&&Math.abs(c.baseY-this.pos.y)<30){dist=d;best=c;}}return best;
  }
  startAir(busPos) {
    this.phase = 'air';
    this.pos.copy(busPos).add(new THREE.Vector3((Math.random() - 0.5) * 4, -3.2, (Math.random() - 0.5) * 4));
    this.mesh.visible = true;
    this.shadow.visible = true;
    // escolhe um lugar para pousar perto de onde pulou
    const a = Math.random() * Math.PI * 2;
    const d = 20 + Math.random() * 60;
    this.landSpot ??= {
      x: Math.max(-HALF_WORLD + 10, Math.min(HALF_WORLD - 10, this.pos.x + Math.cos(a) * d)),
      z: Math.max(-HALF_WORLD + 10, Math.min(HALF_WORLD - 10, this.pos.z + Math.sin(a) * d)),
    };
    this.vy = -10;this.landingTime=0;
  }

  updateAir(dt) {
    const ground = terrainHeight(this.pos.x, this.pos.z);
    const high = this.pos.y - ground > 30;
    this.landingTime+=dt;this.vy = high ? Math.max(-30, this.vy - 25 * dt) : -6;
    if (!high && !this.glider) {
      this.glider = makeGlider(this.colorHex);
      this.mesh.add(this.glider);
    }
    const priorY=this.pos.y;

    // guia até o ponto de pouso
    const dx = this.landSpot.x - this.pos.x;
    const dz = this.landSpot.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 2) {
      const budget=Math.max(1,(this.pos.y-ground-25)/24+5),speed=Math.min(d/dt,Math.max(8,d/budget*1.8));
      resolveMovement3D(this,(dx/d)*speed*dt,(dz/d)*speed*dt,game.frameColliders);
      this.yaw = Math.atan2(dx, dz);
    }

    const landing=groundAt(this.pos.x,this.pos.z,priorY);
    this.pos.y=priorY+this.vy*dt;
    if (this.pos.y <= landing) {
      this.pos.y = landing;
      this.phase = 'playing';this.vy=0;this.onGround=true;recoverLandingOverlap(this,game.frameColliders||game.worldColliders);
      if (this.glider) {
        this.mesh.remove(this.glider);
        disposeScene(this.glider);
        this.glider = null;
      }
    }
    this.syncMesh(false, dt);
  }

  reactToHit(source){if(!source?.pos||!this.alive)return;this.healing=null;this.threat={x:source.pos.x,z:source.pos.z,y:source.pos.y};this.threatTime=3;this.reaction=.18+Math.random()*.45;if(Math.random()<.65)this.crouchTime=.6+Math.random()*.8;else if(this.onGround&&this.jumpCd<=0){this.vy=5.5;this.onGround=false;this.jumpCd=4;}this.coverWanted=!!(this.hp<50&&this.healItem?.usesLeft>0)||Math.random()<(this.personality?.cover??.65);this.coverPoint=null;}
  findCover(threat){let result=null;for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=this.pos.x+Math.sin(a)*5,z=this.pos.z+Math.cos(a)*5,y=groundAt(x,z,this.pos.y);if(Math.abs(y-this.pos.y)>.6||!botClear(x,z,y))continue;if(!botLineClear({x,y,z},threat)){result={x,y,z};break;}}return result;}
  update(dt) {
    if (!this.alive) return;
    if (this.phase === 'bus') return;
    if (this.phase === 'air') {
      if(this.mate&&game.player.phase!=='bus'){const p=game.player.pos,a=this.index*2.1;this.landSpot={x:p.x+Math.cos(a)*7,z:p.z+Math.sin(a)*7};}
      this.updateAir(dt);
      return;
    }
    if(FZ2Bots.before(this,dt))return;
    const range=FZ2Bots.sight(this);

    const gun=this.weapon;
    if(gun&&this.lootWeapon&&gun.ammo<=0){
      // A IA procura uma caixa compatível e decide recarregar o próprio equipamento.
      if(this.rounds>0){
        if(!gun.reload){
         gun.reload=1.3;
         if(this.target?.alive&&this.onGround){
          this.coverPoint=this.findCover(this.target.pos);
          if(!this.coverPoint)this.crouchTime=1.25;
         }
         AudioSys.play('latch',this.pos);
        }
        gun.reload=Math.max(0,gun.reload-dt);
        if(!gun.reload){
          const n=Math.min(magazineSize(gun),this.rounds);
          gun.ammo=n;this.lootWeapon.ammo=n;this.rounds-=n;
        }
      }else if(!this.lootTarget&&this.lootTimer<=0){
        const box=this.chooseLoot();
        if(box?.item.kind==='ammo')this.lootTarget=box;
        else{spawnPickup(game,this.pos.x,this.pos.z,this.lootWeapon,this.pos.y);this.weapon=this.lootWeapon=null;this.refreshHeld();}
      }
    }
    this.fireCooldown -= dt;this.reaction=Math.max(0,this.reaction-dt);this.threatTime=Math.max(0,(this.threatTime||0)-dt);this.crouchTime=Math.max(0,this.crouchTime-dt);this.jumpCd=Math.max(0,this.jumpCd-dt);this.height=this.crouchTime>0?1.2:2;
    this.decisionTimer -= dt;
    if (this.flash > 0) this.flash -= dt;

    const zone = game.zone;
    const stormEnabled=!game.training&&game.customRules?.storm!==false;
    const outside=stormEnabled&&!zone.contains(this.pos.x,this.pos.z);
    const nextDistance=Math.hypot(this.pos.x-zone.targetX,this.pos.z-zone.targetZ);
    const margin=Math.min(8,zone.targetRadius*.2);
    const travel=Math.max(0,nextDistance-zone.targetRadius+margin)/Math.max(1,this.speed*1.2);
    const remaining=zone.timer+(zone.state==='waiting'?(zone.phases[zone.phaseIndex]?.shrink||0):0);
    const stormRoute=stormEnabled&&(outside||nextDistance>Math.max(0,zone.targetRadius-margin)&&travel+10>=remaining);
    let flee=stormRoute;
    const needsHeal=this.hp<50&&this.healItem?.usesLeft>0||this.shield<50&&this.shieldItem?.usesLeft>0;
    let moveX = 0;
    let moveZ = 0;
    let speed = this.speed;

    this.senseTimer=(this.senseTimer??Math.random()*.4)-dt;
    let target=this.target?.alive?this.target:null,best=target?Math.hypot(target.pos.x-this.pos.x,target.pos.z-this.pos.z):Infinity;
    if(this.senseTimer<=0){this.senseTimer=.35+Math.random()*.2;let prior=target;target=null;best=Infinity;
      const nearby=[];for(const e of livingEntities()){if(e===this||e.phase!=='playing'||e.downed||FZ2Bots.same(e,this)||FZ2Modes.shield(e))continue;const dx=e.pos.x-this.pos.x,dz=e.pos.z-this.pos.z,d2=dx*dx+dz*dz;if(d2>range*range)continue;const d=Math.sqrt(d2);if(d>7&&(Math.sin(this.yaw)*dx+Math.cos(this.yaw)*dz)/d<.15)continue;nearby.push([d,e]);}
      nearby.sort((a,b)=>a[0]-b[0]);for(const [d,e] of nearby.slice(0,4)){if(botLineClear(this.pos,e.pos)&&!BattleEvents.obscured(this,e)){target=e;best=d;break;}}
      if(target)this.lastSeen={x:target.pos.x,z:target.pos.z,until:game.events.time+5};
      else if(prior&&this.lastSeen?.until>game.events.time){this.wanderTarget={...this.lastSeen};this.decisionTimer=4.2;}
      if(target&&prior!==target)this.reaction=(.22+Math.random()*.5+best*.0022)*(this.react||1);
      if(!target){const sounds=game.botSounds||[];let cue=sounds.findLast(e=>e.owner!==this&&e.until>performance.now()&&!FZ2Bots.same(e.owner,this)&&Math.hypot(e.x-this.pos.x,e.z-this.pos.z)<FZ2Bots.hearing(this,e));if(cue&&cue!==this.lastNoise&&!this.personality.shy&&!this.mate){this.lastNoise=cue;const e=8+Math.hypot(cue.x-this.pos.x,cue.z-this.pos.z)*.3;this.wanderTarget={x:cue.x+(Math.random()-.5)*e,z:cue.z+(Math.random()-.5)*e};this.decisionTimer=2.6;}else{const walker=nearby.find(([d,e])=>d<(e.running?22:e.crouching||e.prone?3:11)&&e.walking);if(walker){this.wanderTarget={x:walker[1].pos.x+3,z:walker[1].pos.z-3};this.decisionTimer=2;}}}
      this.target=target;
    }
    if(target&&this.coverWanted&&!this.coverPoint&&this.threatTime>0&&this.hp<70){
     this.coverPoint=this.findCover(target.pos);this.coverWanted=false;
    }
    if(this.threatTime>0&&!target&&this.threat){this.yaw=Math.atan2(this.threat.x-this.pos.x,this.threat.z-this.pos.z);if(this.coverWanted&&!this.coverPoint){this.coverPoint=this.findCover(this.threat);this.coverWanted=false;}}


    const effect=BattleEvents.botEffect(this);
    if(effect?.kind===1){this.target=null;this.syncMesh(false,dt);return;}
    if(effect?.kind===0||target&&BattleEvents.obscured(this,target)){target=null;this.target=null;}
    const close=!!target&&best<=30&&this.weapon?.ammo>0;
    const reach=Math.min(range,this.personality.scope?120:weaponClass(this.weapon)==='sniper'?115:weaponClass(this.weapon)==='escopeta'?24:72);
    const tactical=!!target&&best<=reach&&!!this.weapon&&remaining>travel+15;
    const critical=outside&&(this.hp<=25||remaining<travel+3);
    flee=stormRoute&&(critical||!(close||tactical));
    const healTime=this.healing?.left??(this.hp<50?this.healItem?.castTime:this.shieldItem?.castTime)??0;
    const canWait=!stormEnabled||!outside&&!stormRoute||remaining>travel+healTime+3&&!critical;
    const threat=target?.pos||(this.threatTime>0?this.threat:null);
    const exposed=!!threat&&botLineClear(this.pos,threat);
    if((needsHeal||this.healing)&&canWait&&!exposed&&this.reaction<=0){
      this.coverPoint=null;if(this.healStep(dt)){this.walking=false;this.syncMesh(false,dt);return;}
    }
    if(this.healing)this.healing=null;
    if(needsHeal&&canWait&&exposed&&!this.coverPoint&&this.coverWanted){this.coverPoint=this.findCover(threat);this.coverWanted=false;}
    if(flee){this.lootTarget=null;this.coverPoint=null;this.crouchTime=0;}
    if(this.dropTarget&&(this.dropTarget.opened||!BattleEvents.active(this.dropTarget)||flee||close)){this.dropTarget=null;this.wanderTarget=null;this.decisionTimer=0;}
    if(!flee&&!close&&!target&&!this.coverPoint){
     this.dropScan=(this.dropScan||0)-dt;if(this.dropScan<=0){this.dropScan=1.5+Math.random();this.dropTarget=this.chooseDrop();}
     const c=this.dropTarget;
     if(c&&Math.hypot(c.x-this.pos.x,c.z-this.pos.z)<=.85&&Math.abs(c.baseY-this.pos.y)<2.2){
      this.lootDrop(c);
      this.dropTarget=null;this.wanderTarget=null;this.decisionTimer=0;
     }
    }
    this.lootTimer-=dt;
    if(!flee&&!close&&(this.lootTimer<=0&&!this.lootTarget||this.lootTarget&&(!game.pickups.includes(this.lootTarget)||!this.wants(this.lootTarget.item,this.lootTarget.airdrop)))){this.lootTimer=.8+Math.random()*.6;this.lootTarget=this.chooseLoot();}
    if(this.lootTarget&&!close)this.collect(this.lootTarget);
    FZ2Bots.audit(this,dt);
    if (flee) {
      const tx=zone.phaseIndex>=1?zone.targetX:zone.x,tz=zone.phaseIndex>=1?zone.targetZ:zone.z;
      const a = Math.atan2(tx - this.pos.x, tz - this.pos.z);
      moveX = Math.sin(a);
      moveZ = Math.cos(a);
      this.yaw = a;
      speed *= 1.2;
      if(target&&best<=reach&&this.weapon?.ammo>0&&this.reaction<=0&&this.fireCooldown<=0&&botLineClear(this.pos,target.pos)){const aim=Math.atan2(target.pos.x-this.pos.x,target.pos.z-this.pos.z);this.yaw=aim;this.fireCooldown=FZ2Bots.cadence(this,best);const muzzle=this.pos.clone().add(new THREE.Vector3(Math.sin(aim)*.7,1.4,Math.cos(aim)*.7));const dir=FZ2Bots.lead(this,target,muzzle).sub(muzzle).normalize();applySpread(dir,FZ2Bots.error(this,target,best)*1.5);this.weapon.ammo--;if(this.lootWeapon)this.lootWeapon.ammo=this.weapon.ammo;fireWeapon(this,muzzle,dir,this.weapon);}
    } else if(this.coverPoint){const d=Math.hypot(this.coverPoint.x-this.pos.x,this.coverPoint.z-this.pos.z);if(d<1.2){this.coverPoint=null;this.crouchTime=1.2;}else{const a=Math.atan2(this.coverPoint.x-this.pos.x,this.coverPoint.z-this.pos.z);moveX=Math.sin(a);moveZ=Math.cos(a);this.yaw=a;}}
    else if(effect?.kind===2&&!target){const a=Math.atan2(effect.x-this.pos.x,effect.z-this.pos.z);this.yaw=a;moveX=Math.sin(a)*.65;moveZ=Math.cos(a)*.65;
    } else if(this.dropTarget&&!target){const a=Math.atan2(this.dropTarget.x-this.pos.x,this.dropTarget.z-this.pos.z);this.yaw=a;moveX=Math.sin(a);moveZ=Math.cos(a);
    } else if (this.lootTarget&&(!this.weapon?.ammo||best>range)) {
      const a=FZ2Bots.heading(this,this.lootTarget);this.yaw=a;moveX=Math.sin(a);moveZ=Math.cos(a);
    } else if (target && best < range*1.1 && this.weapon) {
      const a = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
      this.yaw = a;

      if (this.decisionTimer <= 0) {
        this.decisionTimer = 0.8 + Math.random();
        this.strafeDir = Math.random() < 0.5 ? -1 : 1;
      }

      let advance = 0;
      if (best > this.personality.approach+6) advance = 1;
      else if (best < this.personality.approach-7) advance = -1;

      const wide=.8+this.personality.flank*.9;if(this.personality.scope&&best>30&&!advance&&Math.random()<dt*.7)this.crouchTime=1.4;
      moveX = Math.sin(a) * advance + Math.cos(a) * this.strafeDir * wide;
      moveZ = Math.cos(a) * advance - Math.sin(a) * this.strafeDir * wide;
      if(this.personality.scope&&this.crouchTime>0)moveX=moveZ=0;

      if(this.grenade!==null&&best>=10&&best<22&&this.fireCooldown<=0&&Math.random()<.10&&BattleEvents.botThrow(this,this.grenade,a,best)){this.grenade=null;this.fireCooldown=2;}
      if (best <= reach && this.weapon.ammo>0 && this.reaction<=0&&this.fireCooldown <= 0&&botLineClear(this.pos,target.pos)) {
        this.fireCooldown = FZ2Bots.cadence(this,best);
        const muzzle = this.pos.clone().add(new THREE.Vector3(Math.sin(a) * 0.7, 1.4, Math.cos(a) * 0.7));
        const aimAt = FZ2Bots.lead(this,target,muzzle);
        const dir = aimAt.sub(muzzle).normalize();
        applySpread(dir, FZ2Bots.error(this,target,best));
        this.weapon.ammo--;if(this.lootWeapon)this.lootWeapon.ammo=this.weapon.ammo;fireWeapon(this, muzzle, dir, this.weapon);
        
      }

    } else {
      const needNew =
        !this.wanderTarget ||
        this.decisionTimer <= 0 ||
        Math.hypot(this.wanderTarget.x - this.pos.x, this.wanderTarget.z - this.pos.z) < 4;
      if (needNew) {
        this.decisionTimer = 3 + Math.random() * 4;
        this.wanderTarget=Campo.patrol(this,zone);
      }
      const a = FZ2Bots.heading(this,this.wanderTarget);
      moveX = Math.sin(a);
      moveZ = Math.cos(a);
      this.yaw = a;
      speed *= this.hurry?1.18:.6*this.personality.walk;
    }

    for (const b of game.bots) {
      if (b === this || !b.alive) continue;
      const dx=b.pos.x-this.pos.x,dz=b.pos.z-this.pos.z,d2=dx*dx+dz*dz;
      if (d2 < 6.25 && d2 > 0.0001) {
        const d=Math.sqrt(d2);
        moveX += ((this.pos.x - b.pos.x) / d) * 0.6;
        moveZ += ((this.pos.z - b.pos.z) / d) * 0.6;
      }
    }

    // Route through the actual doorway when leaving a procedural interior.
    this.doorTimer=(this.doorTimer||0)-dt;
    if(this.doorTimer<=0){
      this.doorTimer=.45;
      const floor=nearbyColliders(game.frameColliders||game.worldColliders,this.pos.x,this.pos.z,1).find(c=>c.botDoor&&!c.removed&&this.pos.x>=c.minX&&this.pos.x<=c.maxX&&this.pos.z>=c.minZ&&this.pos.z<=c.maxZ&&Math.abs(this.pos.y-c.top)<.8);
      if(floor&&(flee||!close&&!this.coverPoint&&(!this.lootTarget||this.lootTarget.x<floor.minX||this.lootTarget.x>floor.maxX||this.lootTarget.z<floor.minZ||this.lootTarget.z>floor.maxZ)))this.exitDoor={x:floor.botDoor.x,z:floor.botDoor.z+2*(floor.botDoor.f||1),y:floor.botDoor.y};
      else if(floor)this.exitDoor=null;
    }
    if(close&&!flee)this.exitDoor=null;
    if(this.exitDoor){
      const dx=this.exitDoor.x-this.pos.x,dz=this.exitDoor.z-this.pos.z;
      if(Math.hypot(dx,dz)<.7)this.exitDoor=null;
      else {const a=FZ2Bots.heading(this,{x:this.exitDoor.x,z:this.exitDoor.z,baseY:this.exitDoor.y});moveX=Math.sin(a);moveZ=Math.cos(a);this.yaw=a;}
    }
    if(this.idleT>0){this.idleT-=dt;if(!target&&!flee&&!this.lootTarget)moveX=moveZ=0;}
    if(target&&!flee&&!this.coverPoint&&this.weapon?.ammo>0&&best>12){
     speed*=.72;
     if((this.plantTimer=(this.plantTimer??0)-dt)<=0){
      this.plantTimer=1.45+Math.random()*1.8;
      this.plantUntil=game.events.time+(this.personality.scope?.58:.18+Math.random()*.22);
     }
     if(this.plantUntil>game.events.time&&this.threatTime<=0)moveX=moveZ=0;
    }
    const len = Math.hypot(moveX, moveZ);
    let moving = false;
    if (len > 0.01) {
      moving = true;
      if(this.crouchTime>0)speed*=.55;
      if(true){
       if(this.pos.y<-.87)speed=Math.min(speed,3.7);
       else for(const d of game.world.urban?.doorsAt(this.pos.x,this.pos.z)||game.world.doors)if(!d.open&&Math.abs(d.y-this.pos.y)<1.7&&Math.hypot(d.x-this.pos.x,d.z-this.pos.z)<2.55&&(d.x-this.pos.x)*moveX+(d.z-this.pos.z)*moveZ>0){d.set(true);this.routeTTL=0;}
      }
      const priorX=this.pos.x,priorZ=this.pos.z,heading=Math.atan2(moveX,moveZ);
      const chosen=Campo.steer(this,heading,dt);
      resolveMovement3D(this,Math.sin(chosen)*speed*dt,Math.cos(chosen)*speed*dt,game.frameColliders);
      const progress=Math.hypot(this.pos.x-priorX,this.pos.z-priorZ);
      moving=progress>.001;this.running=progress>dt*5.2&&!this.crouchTime;
      if(!target)this.yaw=chosen;
      if(progress<speed*dt*.24){
       this.stuckTime=(this.stuckTime||0)+dt;this.routeTTL=0;FZ2Bots.hop(this,heading);
       if(this.stuckTime>.65){
        this.routeSide=-(this.routeSide||1);this.stuckTime=0;this.coverPoint=null;this.doorTimer=0;
        if(this.lootTarget)(this.skip??=new Map()).set(this.lootTarget,game.events.time+12);
        this.lootTarget=null;this.lootTimer=1.2;this.wanderTarget=Campo.patrol(this,zone);this.decisionTimer=2;
       }
      }else this.stuckTime=0;
    }

    // bots acompanham o chão dinâmico (rampas, pisos, telhados)
    const ground = groundAt(this.pos.x, this.pos.z, this.pos.y);
    if(!this.onGround||this.vy>0){this.vy-=22*dt;this.pos.y+=this.vy*dt;if(this.pos.y<=ground){this.pos.y=ground;this.vy=0;this.onGround=true;}}else this.pos.y+=(ground-this.pos.y)*Math.min(1,dt*10);

    this.lastHp = this.hp;
    this.prone=!!(this.onGround&&this.target?.alive&&this.crouchTime>0&&!moving&&this.pos.distanceToSquared(this.target.pos)>18**2&&this.pos.y>-.87);
    this.height=this.prone?.68:this.crouchTime>0?1.45:2;
    this.lean=((this.lean||0)+((this.coverPoint&&!moving&&!this.prone?this.strafeDir*.75:0)-(this.lean||0))*(1-Math.exp(-10*dt)));
    if(!moving)this.running=false;this.walking=moving;this.syncMesh(moving, dt);
  }

  syncMesh(moving, dt) {
    this.mesh.position.copy(this.pos);
    const turn=this.yaw-(this.facing??this.yaw);
    this.facing=(this.facing??this.yaw)+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*(this.target?17:10)));
    this.mesh.rotation.y=this.facing;
    const viewer=game.events?.spectator&&game.events.target?.alive?game.events.target:game.player;
    if(viewer&&this.pos.distanceToSquared(viewer.pos)>(this.detailedCharacter?165:145)**2)return;
    this.ensureAppearance();this.mesh.position.copy(this.pos);this.mesh.rotation.y=this.facing;
    this.mesh.rotation.order='YXZ';const airTarget=this.phase==='air'?(this.glider?.10:1.48):0;this.mesh.rotation.x+=(airTarget-this.mesh.rotation.x)*(1-Math.exp(-Math.max(0,dt)*8));if(this.visualHeld!==(this.healing?.item||this.weapon))this.refreshHeld();this.char.gunMount.visible=this.phase==='playing'&&!!this.visualHeld;
    this.visualElapsed=(this.visualElapsed||0)+dt;
    const distance=this.pos.distanceToSquared(game.events?.spectator&&game.events.target?.alive?game.events.target.pos:game.player.pos);const interval=distance>65*65?.10:distance>35*35?.05:0;
    if(this.visualElapsed<interval)return;
    dt=this.visualElapsed;this.visualElapsed=0;
    const swimming=true&&this.phase==='playing'&&this.pos.y<-.87;
    if(true&&this.char.gunMount)this.char.gunMount.visible=!swimming&&this.phase==="playing"&&!!this.visualHeld;
    this.char.animate?.({cast:this.healing,swimming,moving,prone:!!this.prone,lean:this.lean||0,running:moving&&this.running&&!this.target,aim:!!this.target&&!this.weapon?.reload,reload:this.weapon?.reload||0,recoil:Math.max(0,1-(performance.now()-(this.shotAt??-1000))/150),dt,crouch:this.crouchTime>0,grounded:this.onGround,vy:this.vy,phase:this.phase==='air'?(this.glider?'glider':'freefall'):this.phase,weapon:!!this.weapon&&!this.healing,heldKind:this.healing?'heal':this.weapon?'weapon':null,detail:distance<35*35,airMoving:true,pitch:this.target?Math.atan2(this.target.pos.y-this.pos.y,Math.max(1,this.target.pos.distanceTo(this.pos))):-.12});
    animateGlider(this.glider,dt);

    updateContactShadow(this,groundAt(this.pos.x,this.pos.z,this.pos.y),this.yaw);
    this.tag.sprite.position.y=this.prone?.92:this.crouchTime>0?1.93:2.45;
    this.tag.update(this.hp / this.maxHp);

    const f = Math.max(0, this.flash / 0.12) * 0.9;
    for (const m of this.char.mats) m.emissive?.setRGB(f, f, f);
  }

  die() {
    if(!this.alive)return;
    this.alive = false;
    this.mesh.visible = false;
    this.shadow.visible = false;
    Campo.drop(this);
    if(game.survival){const id=['food','water','wood','stone','jacket','boots'][this.index%6];const pk=spawnPickup(game,this.pos.x+.38,this.pos.z-.36,FZ22Survival.item(id),this.pos.y);pk.fromBot=true;}
  }
}




