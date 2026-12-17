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
 const i=(index*37+seed)%1200,shirt=window.FORTZONE_SKINS.shirt,pants=window.FORTZONE_SKINS.pants,gloves=window.FORTZONE_SKINS.gloves,boots=window.FORTZONE_SKINS.boots;
 return fortzoneCosmetics({clothesMask:15,shirtSkin:shirt[i%shirt.length].id,pantsSkin:pants[Math.floor(i/5)%pants.length].id,glovesSkin:gloves[Math.floor(i/20)%gloves.length].id,bootsSkin:boots[Math.floor(i/80)%boots.length].id,hairSkin:FORTZONE_HAIR[Math.floor(i/320)%FORTZONE_HAIR.length].id});
}
class Bot {
  constructor(scene, index, dropT, landSpot=null, outfitSeed=0) {
    this.index=index;this.scene=scene;this.name = `${BATTLE_BOT_NAMES[index<38?index:40+(index-38)%35]} ${index + 1}`; if(index>=38&&index>=73)this.name=['Lara','Elisa','Cecília','Estela'][index-73]+' '+(index+1);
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
    this.skill = Math.random() * 0.5;
    this.speed = 4.8 + this.skill * 1.4;
    this.aimErr = 0.12 - this.skill * 0.12;        // erro de pontaria
    this.cdMult = 3.2 - this.skill * 2;            // demora entre tiros
    this.detect = 45 + this.skill * 30;            // distância que enxerga
    this.canBuild = this.skill > 0.22;             // os médios sabem construir
    this.buildCd = 2;
    this.lastHp = 100;

    this.phase = 'bus'; // 'bus' | 'air' | 'playing'
    this.dropT = dropT; // fração da rota do ônibus em que pula
    this.landSpot = landSpot;
    this.glider = null;

    this.lootWeapon=null;this.weapon=null;this.healItem=null;this.healing=null;this.armor={helmet:null,vest:null};this.grenade=null;this.lootTimer=0;this.lootTarget=null;
    this.characterId=index<38?'soldier-male':'soldier-female';this.cosmetics=botOutfit(index,outfitSeed);this.colorHex=fortzoneSkin('shirt',this.cosmetics.shirtSkin).colors[0];
    this.fireCooldown = 1 + Math.random();
    this.decisionTimer = 0;
    this.strafeDir = 1;
    this.wanderTarget = null;

    const char = buildCharacter({
      shirt: this.colorHex,
      pants: 0x33383f,
      hair: [0x2a1a10, 0x5a4a20, 0x1a1a1a][index % 3],
    });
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
    this.scene.add(this.mesh);this.mesh.position.copy(this.pos);this.mesh.rotation.y=this.yaw;this.detailedCharacter=true;this.refreshHeld();this.refreshArmor();
  }
  refreshHeld(){const mount=this.char.gunMount;for(const o of [...mount.children]){mount.remove(o);disposeScene(o);}if(this.weapon)mount.add(buildGunMesh(this.weapon,'original',false));mount.visible=this.phase==='playing';}
  refreshArmor(){for(const k of ['helmet','vest']){const mount=this.char[k+'Mount'];if(!mount)continue;for(const o of [...mount.children]){mount.remove(o);disposeScene(o);}if(this.armor[k]?.durability>0)attachCharacterEquipment(this.char,k,this.armor[k].level,this.cosmetics);else if(k==='helmet')this.char.setHelmet?.(0);}}
  armorDamage(damage,head){const k=head?'helmet':'vest',a=this.armor[k];if(!a||a.durability<=0)return damage;const absorbed=Math.min(a.durability,damage*[0,.2,.35,.5][a.level]);a.durability-=absorbed;if(a.durability<=0)this.refreshArmor();return damage-absorbed;}
  wants(it){return !!it&&(it.kind==='weapon'?!this.weapon:it.kind==='heal'?it.stat==='hp'&&!this.healItem&&it.usesLeft>0:['helmet','vest'].includes(it.kind)?!this.armor[it.kind]&&it.durability>0:it.kind==='grenade'?it.id!==0&&this.grenade===null:false);}
  collect(pk){if(!this.wants(pk.item)||!game.pickups.includes(pk)||Math.hypot(pk.x-this.pos.x,pk.z-this.pos.z)>2.6||Math.abs(pk.baseY-this.pos.y)>2.2)return false;
   const it=pk.item;if(it.kind==='weapon'){this.lootWeapon=it;this.weapon={...it,damage:Math.max(2,Math.round(it.damage*(.4+this.skill*.3)))};this.refreshHeld();}
   else if(it.kind==='heal')this.healItem=it;else if(it.kind==='grenade')this.grenade=it.id;else{this.armor[it.kind]=it;this.refreshArmor();}
   pk.remove(game.scene);game.pickups.splice(game.pickups.indexOf(pk),1);disposeScene(pk.group);this.lootTarget=null;return true;
  }
  chooseLoot(){
   let best=null,score=Infinity;for(const pk of game.pickups){if(!this.wants(pk.item))continue;const d=Math.hypot(pk.x-this.pos.x,pk.z-this.pos.z);if(d<2.6&&Math.abs(pk.baseY-this.pos.y)>2.2)continue;const priority=pk.item.kind==='weapon'&&!this.weapon ? .1:pk.item.id==='bandagem'?.65:1;const n=d*priority+Math.abs(pk.baseY-this.pos.y)*3;if(n<score){score=n;best=pk;}}
   return best;
  }
  healStep(dt){
   if(this.healing){this.healing.left-=dt;if(this.healing.left<=0){const h=this.healItem;if(h){this.hp=Math.min(h.cap,this.hp+h.heal);h.usesLeft--;if(h.usesLeft<=0)this.healItem=null;}this.healing=null;}return true;}
   if(this.hp<50&&this.healItem?.usesLeft>0){this.healing={left:this.healItem.castTime};return true;}return false;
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
      this.phase = 'playing';
      if (this.glider) {
        this.mesh.remove(this.glider);
        this.glider = null;
      }
    }
    this.syncMesh(false, dt);
  }

  update(dt) {
    if (!this.alive) return;
    if (this.phase === 'bus') return;
    if (this.phase === 'air') {
      this.updateAir(dt);
      return;
    }

    this.fireCooldown -= dt;
    this.decisionTimer -= dt;
    if (this.flash > 0) this.flash -= dt;

    const zone = game.zone;
    this.lootTimer-=dt;
    if(this.lootTimer<=0||this.lootTarget&&!game.pickups.includes(this.lootTarget)){this.lootTimer=.8+Math.random()*.6;this.lootTarget=this.chooseLoot();}
    if(this.lootTarget)this.collect(this.lootTarget);
    if(this.healStep(dt)){this.syncMesh(false,dt);return;}
    let moveX = 0;
    let moveZ = 0;
    let speed = this.speed;

    this.senseTimer=(this.senseTimer??Math.random()*.2)-dt;
    let target = this.target?.alive?this.target:null;
    let best = target?Math.hypot(target.pos.x-this.pos.x,target.pos.z-this.pos.z):Infinity;
    if(this.senseTimer<=0){this.senseTimer=.2;best=Infinity;target=null;
    for (const e of livingEntities()) {
      if (e === this || e.phase !== 'playing') continue;
      const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z);
      if (d < best) {
        best = d;
        target = e;
      }
    }
    this.target=target;}

    const outside = !zone.contains(this.pos.x, this.pos.z);

    const effect=BattleEvents.botEffect(this);
    if(effect?.kind===1){this.target=null;this.syncMesh(false,dt);return;}
    if(effect?.kind===0||target&&BattleEvents.obscured(this,target)){target=null;this.target=null;}
    if (outside) {
      const a = Math.atan2(zone.x - this.pos.x, zone.z - this.pos.z);
      moveX = Math.sin(a);
      moveZ = Math.cos(a);
      this.yaw = a;
      speed *= 1.2;
    } else if(effect?.kind===2&&!target){const a=Math.atan2(effect.x-this.pos.x,effect.z-this.pos.z);this.yaw=a;moveX=Math.sin(a)*.65;moveZ=Math.cos(a)*.65;
    } else if (this.lootTarget&&(!this.weapon||best>this.detect)) {
      const a=Math.atan2(this.lootTarget.x-this.pos.x,this.lootTarget.z-this.pos.z);this.yaw=a;moveX=Math.sin(a);moveZ=Math.cos(a);
    } else if (target && best < this.detect && this.weapon) {
      const a = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
      this.yaw = a;

      if (this.decisionTimer <= 0) {
        this.decisionTimer = 0.8 + Math.random();
        this.strafeDir = Math.random() < 0.5 ? -1 : 1;
      }

      let advance = 0;
      if (best > 30) advance = 1;
      else if (best < 16) advance = -1;

      moveX = Math.sin(a) * advance + Math.cos(a) * this.strafeDir * 0.8;
      moveZ = Math.cos(a) * advance - Math.sin(a) * this.strafeDir * 0.8;

      if(this.grenade!==null&&best>=10&&best<22&&this.fireCooldown<=0&&Math.random()<.10&&BattleEvents.botThrow(this,this.grenade,a,best)){this.grenade=null;this.fireCooldown=2;}
      if (best < 45 && this.fireCooldown <= 0) {
        this.fireCooldown = this.weapon.fireRate * this.cdMult + Math.random() * 0.6;
        const muzzle = this.pos.clone().add(new THREE.Vector3(Math.sin(a) * 0.7, 1.4, Math.cos(a) * 0.7));
        const aimAt = target.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
        const dir = aimAt.sub(muzzle).normalize();
        applySpread(dir, this.aimErr); // bots ruins erram MUITO
        fireWeapon(this, muzzle, dir, this.weapon);
        AudioSys.shot(weaponClass(this.weapon));
      }

      // bots médios levantam uma parede quando estão apanhando
      this.buildCd -= dt;
      if (this.canBuild && this.buildCd <= 0 && this.hp < this.lastHp - 0.5) {
        this.buildCd = 5 + Math.random() * 5;
        game.build.tryPlace('wall', this.pos.x, this.pos.y, this.pos.z, this.yaw, livingEntities(), { free: true });
      }
    } else {
      const needNew =
        !this.wanderTarget ||
        this.decisionTimer <= 0 ||
        Math.hypot(this.wanderTarget.x - this.pos.x, this.wanderTarget.z - this.pos.z) < 4;
      if (needNew) {
        this.decisionTimer = 3 + Math.random() * 4;
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * zone.radius * 0.8;
        this.wanderTarget = { x: zone.x + Math.cos(ang) * r, z: zone.z + Math.sin(ang) * r };
      }
      const a = Math.atan2(this.wanderTarget.x - this.pos.x, this.wanderTarget.z - this.pos.z);
      moveX = Math.sin(a);
      moveZ = Math.cos(a);
      this.yaw = a;
      speed *= 0.6;
    }

    for (const b of game.bots) {
      if (b === this || !b.alive) continue;
      const d = Math.hypot(b.pos.x - this.pos.x, b.pos.z - this.pos.z);
      if (d < 2.5 && d > 0.01) {
        moveX += ((this.pos.x - b.pos.x) / d) * 0.6;
        moveZ += ((this.pos.z - b.pos.z) / d) * 0.6;
      }
    }

    const len = Math.hypot(moveX, moveZ);
    let moving = false;
    if (len > 0.01) {
      moving = true;
      const prior=this.pos.clone();resolveMovement3D(this, (moveX / len) * speed * dt, (moveZ / len) * speed * dt, game.frameColliders);
      if(this.pos.distanceToSquared(prior)<.0001){this.stuckTime=(this.stuckTime||0)+dt;const turn=this.yaw+Math.PI/2;resolveMovement3D(this,Math.sin(turn)*speed*dt,Math.cos(turn)*speed*dt,game.frameColliders);if(this.stuckTime>1){this.wanderTarget={x:this.pos.x+Math.sin(turn)*12,z:this.pos.z+Math.cos(turn)*12};this.decisionTimer=2;}}else this.stuckTime=0;
    }

    // bots acompanham o chão dinâmico (rampas, pisos, telhados)
    const ground = groundAt(this.pos.x, this.pos.z, this.pos.y);
    this.pos.y += (ground - this.pos.y) * Math.min(1, dt * 10);

    this.lastHp = this.hp;
    this.syncMesh(moving, dt);
  }

  syncMesh(moving, dt) {
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
    if(game?.player&&this.pos.distanceToSquared(game.player.pos)>100*100)return;
    this.ensureAppearance();this.mesh.position.copy(this.pos);this.mesh.rotation.y=this.yaw;
    this.mesh.rotation.x=this.phase==='air'&&!this.glider?1.25:0;this.char.gunMount.visible=this.phase==='playing'&&!!this.weapon;
    this.char.animate?.({moving,dt,phase:this.phase==='air'?(this.glider?'glider':'freefall'):this.phase,weapon:!!this.weapon&&!this.healing,airMoving:true,pitch:-.2});
    animateGlider(this.glider,dt);

    this.shadow.position.set(this.pos.x, terrainHeight(this.pos.x, this.pos.z) + 0.05, this.pos.z);
    this.tag.update(this.hp / this.maxHp);

    const f = Math.max(0, this.flash / 0.12) * 0.9;
    for (const m of this.char.mats) m.emissive?.setRGB(f, f, f);
  }

  die() {
    this.alive = false;
    this.mesh.visible = false;
    this.shadow.visible = false;
    for(const item of [this.lootWeapon,this.healItem,this.armor.helmet,this.armor.vest,this.grenade===null?null:makeGrenade(this.grenade)])if(item&&(item.durability??1)>0)spawnPickup(game,this.pos.x,this.pos.z,item,this.pos.y);
  }
}

