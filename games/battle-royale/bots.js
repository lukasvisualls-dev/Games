// bots.js — bots que pulam do ônibus, planam até o chão e lutam com IA simples;
// cada um tem um nível de habilidade (ruim → médio, nunca bom)

// 2.4.8: quantos bonecos detalhados podem nascer neste quadro. Montar um
// personagem (esqueleto de 95 ossos, roupa, arma na mao e colete) custa
// 10,5 ms medidos aqui, e o quadro inteiro a 60 FPS tem 16,7. Quando o
// circulo fechava e meia duzia entrava no alcance junto, eram 60 ms de
// congelamento -- o travao que se via. Um por quadro: quem nao couber
// espera o seguinte, e a 145 m ninguem nota a troca. game.js repoe por
// quadro, logo antes do laco dos bots.
const orcamento={resta:1};

const BOT_COLORS = [0xff5e5e, 0xffa93d, 0xc66bff, 0x4dd0a6, 0xf06292, 0x7986cb, 0xa1887f, 0x4db6e2];

// Stable fictional names by slot: both peers use the same roster.
const BATTLE_BOT_NAMES=Object.freeze(["Leon","Rafael","Gabriel","Matheus","Bruno","Gustavo","Felipe","Thiago","Pedro","Vinícius","Daniel","Leonardo","André","Eduardo","Marcelo","Diego","Rodrigo","Henrique","Samuel","Arthur","Miguel","Bernardo","Davi","Enzo","Caio","Vitor","Igor","Nicolas","João","Guilherme","Renan","Leandro","Otávio","Alex","Hugo","Murilo","Heitor","Fábio","Ricardo","César","Alice","Laura","Helena","Sofia","Isabela","Manuela","Júlia","Beatriz","Mariana","Camila","Larissa","Luana","Ana","Clara","Lívia","Valentina","Vitória","Letícia","Gabriela","Amanda","Natália","Fernanda","Carolina","Bianca","Renata","Paula","Aline","Bruna","Nicole","Melissa","Yasmin","Lara","Elisa","Cecília","Estela"]);
// Spread landing destinations over real loot locations, not a single flight corridor.
function botLandingSites(world,n){
 const pool=[...world.lootSpots,...world.chestSpots].filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.abs(s.x)<HALF_WORLD-8&&Math.abs(s.z)<HALF_WORLD-8);
 if(!pool.length)return Array.from({length:n},(_,i)=>({x:Math.cos(i*2.4)*HALF_WORLD*.7,z:Math.sin(i*2.4)*HALF_WORLD*.7}));
 const centers=FZ311.landingCenters(pool,Math.ceil(n/3),Math.floor(Math.random()*pool.length));
 return Array.from({length:n},(_,i)=>{const c=centers[Math.floor(i/3)],a=(i%3)*Math.PI*2/3;return {x:clamp(c.x+Math.cos(a)*5,-HALF_WORLD+8,HALF_WORLD-8),z:clamp(c.z+Math.sin(a)*5,-HALF_WORLD+8,HALF_WORLD-8)};});
}
function focusLandingBots(g){
 if(g.hotDropPlanned||g.training||g.fz2Mode?.arena||g.fz2Mode?.extract||g.fz2Mode?.openWorld||friendBattle||g.player.phase==='bus')return;
 if((g.events?.time||0)<(g.hotDropTryAt||0))return;
 g.hotDropTryAt=(g.events?.time||0)+1;const p=g.player.pos,cfg=FZ311.CONFIG;
 const sites=[...g.world.lootSpots,...g.world.chestSpots].filter(s=>{const d=Math.hypot(s.x-p.x,s.z-p.z);return d>=cfg.hotDropMin&&d<=cfg.hotDropMax&&terrainHeight(s.x,s.z)>.65;});
 if(!sites.length)return;
 const from=g.bus.group.position,distance=b=>{const q=b.phase==='bus'?from:b.pos;return Math.hypot(q.x-p.x,q.z-p.z);},available=g.bots.filter(b=>!b.mate&&(b.phase==='bus'||(b.phase==='air'&&b.pos.y-terrainHeight(b.pos.x,b.pos.z)>65))&&distance(b)<cfg.hotDropMax*4).sort((a,b)=>distance(a)-distance(b));
 const targets=FZ311.landingCenters(sites,Math.min(available.length,Math.ceil(g.bots.length*cfg.hotDropFraction)),Math.floor(Math.random()*sites.length));
 if(!targets.length)return;g.hotDropPlanned=true;
 for(let i=0;i<targets.length;i++){const b=available[i],s=targets[i];b.landSpot={x:s.x,z:s.z};if(b.phase==='bus')b.startAir(from);}
}
function botOutfit(index,seed=0){
 const i=(index*37+seed)%1200,shirt=window.FORTZONE_SKINS.shirt.filter(x=>!x.seasonReward),pants=window.FORTZONE_SKINS.pants,gloves=window.FORTZONE_SKINS.gloves.filter(x=>!x.seasonReward),boots=window.FORTZONE_SKINS.boots.filter(x=>!x.seasonReward);
 if(index%3===0){
  const id='campo'+((index+seed)%4);
  return fortzoneCosmetics({clothesMask:15,shirtSkin:id+'shirt',pantsSkin:id+'pants',bootsSkin:id+'boots',glovesSkin:id+'gloves',maskSkin:id+'mask',headwearSkin:id+'cap'});
 }
 if(index%3===1)return fortzoneCosmetics({...OperatorKit.pronto((index*5+seed)%OperatorKit.prontos),hairSkin:FORTZONE_HAIR[(index+seed)%FORTZONE_HAIR.length].id});
 return fortzoneCosmetics({clothesMask:15,shirtSkin:shirt[i%shirt.length].id,pantsSkin:pants[Math.floor(i/5)%pants.length].id,glovesSkin:gloves[Math.floor(i/20)%gloves.length].id,bootsSkin:boots[Math.floor(i/80)%boots.length].id,hairSkin:FORTZONE_HAIR[Math.floor(i/320)%FORTZONE_HAIR.length].id});
}
// AI uses only locally visible entities and recent, imprecise sound cues.
function botClear(x,z,y,r=.48,h=1.8){return !BattleAssets.blockedAt(x,z,y,r,h)&&!nearbyColliders(game.frameColliders||game.worldColliders,x,z,r).some(a=>!a.removed&&!a.supportOnly&&y<a.top-.1&&(!Number.isFinite(a.bottom)||y+h>a.bottom)&&circleRectOverlapXZ(x,z,r,a));}
function botLineClear(from,to,ignoreVehicle=-1){const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y,d=Math.hypot(dx,dz);if(d<.1)return true;
 const candidates=nearbyColliders(game.frameColliders||game.worldColliders,(from.x+to.x)/2,(from.z+to.z)/2,d/2+1);
 for(const a of candidates){if(a.removed||a.supportOnly||a.vehicleId===ignoreVehicle)continue;let lo=0,hi=1;for(const [o,v,min,max] of [[from.x,dx,a.minX,a.maxX],[from.z,dz,a.minZ,a.maxZ],[from.y+1.25,dy,a.bottom??-Infinity,a.top]]){if(Math.abs(v)<1e-6){if(o<min||o>max){lo=2;break;}}else{let e=(min-o)/v,f=(max-o)/v;if(e>f)[e,f]=[f,e];lo=Math.max(lo,e);hi=Math.min(hi,f);if(lo>hi)break;}}if(lo<=hi&&hi>.04&&lo<.98)return false;}
 if(activeMapId==='serra')for(let i=1,n=Math.ceil(d/1.5);i<n;i++){const t=i/n;if(BattleAssets.solidAt(from.x+dx*t,from.z+dz*t,from.y+1.25+dy*t,.12))return false;}return true;}
const BOT_PERSONALITIES=[{name:'agressivo',approach:19,cover:.35,walk:1},{name:'defensivo',approach:33,cover:.85,walk:.75},{name:'equilibrado',approach:26,cover:.65,walk:.9},{name:'explorador',approach:38,cover:.75,walk:1.1}];
/* 2.5: o clipe de nado deita o corpo na altura do quadril, e o quadril de quem
   nada esta a mais de um metro da superficie: bots e operadores do elenco
   nadavam inteiros debaixo d'agua, so com a sombra aparecendo. O corpo agora
   boia: sobe ate a cabeca ficar para fora, com um balanco de onda. */
const _cabeca=new THREE.Vector3();
function boiar(p,nadando,moving,dt){
 const cabeca=p.char?.rig?.head;
 if(!nadando||!cabeca||p.pos.y<-1.75){p.boia=nadando?(p.boia||0)*Math.exp(-dt*5):0;p.mesh.position.y+=p.boia;return;}
 p.mesh.updateMatrixWorld(true);cabeca.getWorldPosition(_cabeca);
 p.ondaT=(p.ondaT||p.pos.x)+dt;
 const alvo=(moving?.10:.17)+.035*Math.sin(p.ondaT*2.1)-_cabeca.y;
 p.boia=(p.boia||0)+(clamp(alvo,-.4,1.9)-(p.boia||0))*(1-Math.exp(-dt*6));
 p.mesh.position.y+=p.boia;
}
class Bot {
  constructor(scene, index, dropT, landSpot=null, outfitSeed=0) {
    this.index=index;this.scene=scene;this.personality=FZ2Bots.personality(index);this.team=null;this.vehicleId=-1;this.vehicleSeat=-1;this.reaction=0;this.crouchTime=0;this.jumpCd=0;this.vy=0;this.onGround=true;this.name = `${BATTLE_BOT_NAMES[index<38?index:40+(index-38)%35]} ${index + 1}`; if(index>=73)this.name=BATTLE_BOT_NAMES[index%BATTLE_BOT_NAMES.length]+' '+(index+1);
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
    this.characterId=AnimePilot.id;this.cosmetics=botOutfit(index,outfitSeed);this.colorHex=fortzoneSkin('shirt',this.cosmetics.shirtSkin).colors[0];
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

  wildlife24(dt){
    const deer=this.wild==='deer',p=game.player,pos=this.pos,t=game.survival.seconds;
    const d=pos.distanceTo(p.pos),night=(14+t/30)%24;
    if(d>180)return;
    this.ensureAppearance();
    const chase=d<(deer?24:night>=18||night<6?85:48)&&p.alive;
    const heading=chase?Math.atan2(p.pos.x-pos.x,p.pos.z-pos.z)+(deer?Math.PI:0):Math.sin(t*.19+this.index)*3.1;
    this.bite24=Math.max(0,(this.bite24||0)-dt);
    const close=!deer&&chase&&d<1.65;
    if(close&&!this.bite24&&p.vehicleId<0&&botLineClear(pos,p.pos)){
     this.bite24=1.25;AudioSys.play('zumbiAtaque',pos);damageEntity(p,9,this,true,'melee');
    }
    if(this.wild==='infected'){
     this.growl24=Math.max(0,(this.growl24||0)-dt);
     if(chase&&!this.growl24){this.growl24=2.2+Math.random()*3.4;AudioSys.play('zumbiRosnado',pos);}
    }
    const speed=close?0:chase?(deer?7.4:night>=18||night<6?4.3:3.15):.62;
    const a=Campo.steer(this,heading,dt);
    if(speed){
      const old=pos.clone();
      resolveMovement3D(this,Math.sin(a)*speed*dt,Math.cos(a)*speed*dt,game.frameColliders);
      const y=groundAt(pos.x,pos.z,pos.y+.35);
      if(y<-.46||Math.abs(y-pos.y)>1.2)pos.copy(old);else pos.y=y;
    }
    this.yaw=close?heading:a;this.running=chase&&!close;
    if(!deer){
      this.flash=Math.max(0,this.flash-dt);
      if(this.limbs24){
       this.mesh.position.copy(pos);this.mesh.rotation.y=a;
       const passo=t*(chase?10.5:3.2)*(this.passo24||1)+this.index;
       // bracos e pernas do mesmo lado em oposicao, como numa passada
       this.limbs24.forEach((m,i)=>{
        const braco=i%2===0,lado=i<2?1:-1;
        m.rotation.x=Math.sin(passo+(braco?Math.PI:0))*lado*(chase?(braco?.82:.92):(braco?.20:.25));
       });
      }else this.syncMesh(speed>0,dt);
      this.mesh.rotation.x=.20+Math.max(0,this.bite24-1)*1.3;
      this.mesh.rotation.z=.06*Math.sin(t*4+this.index);return;
    }
    this.mesh.position.copy(pos);this.mesh.rotation.y=a;
    this.hooves24.forEach((leg,i)=>leg.rotation.x=Math.sin(t*(chase?15:4))*(i===1||i===2?-1:1)*(chase?.68:.2));
  }
  // Criatura do Exilio. Feita de primitivas como o cervo, porque os modelos
  // CC0 de zumbi sao poses congeladas e deslizariam pelo chao sem esqueleto.
  // Aqui os membros sao grupos de verdade e andam.
  // 2.4.5: as cinco criaturas do mapa eram identicas. Agora sao tres racas,
  // com altura, largura, cor, brilho dos olhos e ritmo de passada proprios.
  // Espreitador: alto, magro e rapido. Bruto: baixo, largo e pesado.
  // Esfolado: medio, pele clara e muito osso a mostra.
  static RACAS24=[
   {nome:'Espreitador',alt:1.14,larg:.84,pele:0x2f3a2a,escuro:0x12170f,osso:0xc3b790,olho:0x9bff4e,brilho:3.1,passo:1.26},
   {nome:'Bruto',      alt:.90, larg:1.26,pele:0x44392c,escuro:0x1a1410,osso:0xa89a76,olho:0xff5a16,brilho:2.4,passo:.80},
   {nome:'Esfolado',   alt:1.0, larg:1.0, pele:0x5a4040,escuro:0x241818,osso:0xd6cbaa,olho:0xff2b2b,brilho:2.8,passo:1.0}
  ];
  makeMonster24(){
    for(const o of this.mesh.children)if(o!==this.tag?.sprite)o.visible=false;
    const R=Bot.RACAS24[this.index%Bot.RACAS24.length],alt=R.alt,larg=R.larg;
    this.raca24=R.nome;this.passo24=R.passo;
    const pele=new THREE.MeshStandardMaterial({color:R.pele,roughness:.99}),
          escuro=new THREE.MeshStandardMaterial({color:R.escuro,roughness:.97}),
          osso=new THREE.MeshStandardMaterial({color:R.osso,roughness:.66}),
          brasa=new THREE.MeshStandardMaterial({color:0x160c05,emissive:R.olho,emissiveIntensity:R.brilho,roughness:.4});
    const oval=(x,y,z,w,h,l,m=pele,parent=this.mesh)=>{
     const part=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),m);
     part.position.set(x*larg,y*alt,z*larg);part.scale.set(w*larg,h*alt,l*larg);parent.add(part);return part;
    };
    oval(0,1.12,.06,.30,.40,.25).rotation.x=.34;
    oval(0,.80,.02,.26,.24,.22,escuro);
    for(let i=0;i<3;i++)oval(0,1.17+i*.11,.23,.21-i*.02,.028,.038,osso).rotation.x=.3;
    oval(0,1.46,.20,.17,.19,.26).rotation.x=.42;
    oval(0,1.37,.36,.12,.07,.17,escuro).rotation.x=.5;
    this.limbs24=[];
    for(const s of [-1,1]){
     oval(s*.07,1.52,.33,.030,.030,.030,brasa);
     oval(s*.10,1.58,.11,.05,.13,.05,osso).rotation.z=-s*.52;
     const braco=new THREE.Group();braco.position.set(s*.30*larg,1.26*alt,.04*larg);this.mesh.add(braco);this.limbs24.push(braco);
     oval(0,-.26,0,.085,.30,.095,pele,braco);
     oval(0,-.68,.04,.065,.26,.075,pele,braco);
     for(let g=-1;g<=1;g++)oval(g*.042,-.95,.10,.017,.11,.02,osso,braco).rotation.x=.4;
     const perna=new THREE.Group();perna.position.set(s*.14*larg,.84*alt,0);this.mesh.add(perna);this.limbs24.push(perna);
     oval(0,-.22,-.03,.10,.26,.12,pele,perna);
     oval(0,-.58,.05,.07,.24,.08,escuro,perna);
     oval(0,-.80,.13,.07,.05,.13,escuro,perna);
    }
    this.detailedCharacter=true;this.height=1.78*alt;
  }
  makeDeer24(){
    const fur=new THREE.MeshStandardMaterial({color:0x946443,roughness:.95}),cream=new THREE.MeshStandardMaterial({color:0xe2c79a}),dark=new THREE.MeshStandardMaterial({color:0x251a12});
    const oval=(x,y,z,w,h,l,m=fur,parent=this.mesh)=>{
     const part=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),m);part.position.set(x,y,z);part.scale.set(w,h,l);parent.add(part);return part;
    };
    oval(0,.93,0,.26,.32,.63);oval(0,1.22,.47,.16,.41,.19).rotation.x=.43;
    oval(0,1.58,.68,.165,.18,.245);oval(0,1.51,.86,.122,.103,.158,cream);oval(0,1.53,1,.09,.06,.06,dark);
    oval(0,1.04,-.59,.082,.16,.075,cream).rotation.x=-.54;
    this.hooves24=[];
    for(const sign of [-1,1]){
     oval(sign*.143,1.64,.75,.024,.024,.026,dark);
     oval(sign*.16,1.77,.58,.065,.16,.053).rotation.z=-sign*.74;
     oval(sign*.16,1.86,.52,.025,.32,.024,cream).rotation.z=-sign*.33;
     oval(sign*.23,2,.58,.021,.16,.021,cream).rotation.x=.68;
     for(const z of [-.36,.36]){
      const leg=new THREE.Group();leg.position.set(sign*.14,.93,z);this.mesh.add(leg);this.hooves24.push(leg);
      oval(0,-.2,0,.085,.27,.112,fur,leg);oval(0,-.625,0,.044,.3,.049,fur,leg);oval(0,-.88,.02,.054,.06,.085,dark,leg);
     }
    }
    this.detailedCharacter=true;this.height=1.45;
  }
  ensureAppearance(){
    if(this.detailedCharacter)return;
    // Fila de montagem: ver orcamentoVisual() em game.js.
    if(!this.wild&&orcamento.resta<=0)return;
    if(!this.wild)orcamento.resta--;
    if(this.wild==='deer')return this.makeDeer24();
    if(this.wild==='infected')return this.makeMonster24();
    const old=this.mesh,next=AnimePilot.create(this.index);next.setCosmetics(this.cosmetics);
    if(this.wild==='infected'){
      next.group.traverse(o=>{if(!o.isMesh||!o.material?.color)return;
       const m=o.material=o.material.clone();m.color.multiply(new THREE.Color(0x95b77a));m.roughness=.93;
      });
    }
    const glider=this.glider;old.remove(this.tag.sprite);if(glider)old.remove(glider);
    this.scene.remove(old);disposeScene(old);this.char=next;this.mesh=next.group;this.mesh.add(this.tag.sprite);if(glider)this.mesh.add(glider);
    this.scene.add(this.mesh);this.mesh.position.copy(this.pos);this.mesh.rotation.y=this.facing??this.yaw;this.detailedCharacter=true;this.refreshHeld();this.refreshArmor();
  }
  refreshHeld(){const mount=this.char.gunMount;for(const o of [...mount.children]){mount.remove(o);disposeScene(o);}const item=this.healing?.item||this.weapon;this.visualHeld=item;if(item)mount.add(item.kind==='weapon'?buildGunMesh(item,['original','delta21','abismo21','oxido21','cinza21'][this.index%5],false):item.kind==='heal'?buildHealMesh(item,true):buildItemMesh(item));mount.visible=this.phase==='playing';}
  refreshArmor(){for(const k of ['helmet','vest']){const mount=this.char[k+'Mount'];if(!mount)continue;for(const o of [...mount.children]){mount.remove(o);disposeScene(o);}if(this.armor[k]?.durability>0)attachCharacterEquipment(this.char,k,this.armor[k].level,this.cosmetics);else if(k==='helmet')this.char.setHelmet?.(0);}const pack=this.char.packMount;if(pack){for(const o of [...pack.children]){pack.remove(o);disposeScene(o);}if(this.backpackLevel)attachCharacterEquipment(this.char,'backpack',this.backpackLevel,this.cosmetics);}}
  armorDamage(damage,head){const k=head?'helmet':'vest',a=this.armor[k];if(!a||a.durability<=0)return damage;const result=absorbArmor(a,damage);if(a.durability<=0)this.refreshArmor();return result;}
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
   let best=null,score=Infinity;for(const pk of PickupGrid.near(game,this.pos.x,this.pos.z,this.mate?55:420)){if(FZ2Bots.skipped(this,pk)||pk.onDisplay||pk.airdrop&&pk.item.kind!=='ammo'||!this.wants(pk.item,pk.airdrop))continue;const d=Math.hypot(pk.x-this.pos.x,pk.z-this.pos.z);if(d>(this.mate?26:60)&&this.weapon&&pk.item.kind!=='ammo'||d>(this.mate?55:420))continue;if(d<2.6&&Math.abs(pk.baseY-this.pos.y)>2.2)continue;const priority=pk.item.kind==='ammo'?(this.weapon?.ammo||this.rounds? .58:.06):pk.item.kind==='weapon'&&!this.weapon ? .1:pk.item.id==='bandagem'?.65:1;const n=d*priority+Math.abs(pk.baseY-this.pos.y)*3;if(n<score){score=n;best=pk;}}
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
    if(this.wild&&game.survival)return this.wildlife24(dt);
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
        gun.reload=Math.max(0,gun.reload-dt*FZ2Gestos.ritmo(gun));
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
    if(viewer&&this.pos.distanceToSquared(viewer.pos)>botDetailRange(this)**2)return;
    this.ensureAppearance();this.mesh.position.copy(this.pos);this.mesh.rotation.y=this.facing;
    // 2.5: em escada o corpo sobe 20 cm de uma vez; o boneco alcanca o degrau.
    const salto=this.pos.y-(this.pisoY??this.pos.y);this.pisoY=this.pos.y;
    if(this.onGround&&Math.abs(salto)>.035&&Math.abs(salto)<.8&&Math.abs(this.pos.y-terrainHeight(this.pos.x,this.pos.z))>.03)this.degrau=clamp((this.degrau||0)-salto,-.6,.6);
    this.degrau=this.onGround?(this.degrau||0)*Math.exp(-Math.max(0,dt)*11):0;this.mesh.position.y+=this.degrau;
    this.mesh.rotation.order='YXZ';const airTarget=this.phase==='air'?(this.glider?.10:1.48):0;this.mesh.rotation.x+=(airTarget-this.mesh.rotation.x)*(1-Math.exp(-Math.max(0,dt)*8));if(this.visualHeld!==(this.healing?.item||this.weapon))this.refreshHeld();this.char.gunMount.visible=this.phase==='playing'&&!!this.visualHeld;
    this.visualElapsed=(this.visualElapsed||0)+dt;
    const distance=this.pos.distanceToSquared(game.events?.spectator&&game.events.target?.alive?game.events.target.pos:game.player.pos);const interval=distance>65*65?.10:distance>35*35?.05:0;
    if(this.visualElapsed<interval)return;
    dt=this.visualElapsed;this.visualElapsed=0;
    const swimming=true&&this.phase==='playing'&&this.pos.y<-.87;
    if(true&&this.char.gunMount)this.char.gunMount.visible=!swimming&&this.phase==="playing"&&!!this.visualHeld;
    this.char.animate?.({cast:this.healing,swimming,moving,prone:!!this.prone,lean:this.lean||0,running:moving&&this.running&&!this.target,aim:!!this.target&&!this.weapon?.reload,reload:this.weapon?.reload||0,recoil:Math.max(0,1-(performance.now()-(this.shotAt??-1000))/150),dt,crouch:this.crouchTime>0,grounded:this.onGround,vy:this.vy,phase:this.phase==='air'?(this.glider?'glider':'freefall'):this.phase,weapon:!!this.weapon&&!this.healing,heldKind:this.healing?'heal':this.weapon?'weapon':null,detail:distance<35*35,airMoving:true,pitch:this.target?Math.atan2(this.target.pos.y-this.pos.y,Math.max(1,this.target.pos.distanceTo(this.pos))):-.12});
    const antes=this.posAnt||(this.posAnt=this.pos.clone());
    this.velSolo=dt>0?Math.hypot(this.pos.x-antes.x,this.pos.z-antes.z)/dt:0;
    antes.copy(this.pos);
    this.passoClipe(moving,swimming,dt);
    if(!this.char.pilot&&(swimming||this.boia))boiar(this,swimming,moving,dt);
    animateGlider(this.glider,dt);

    updateContactShadow(this,groundAt(this.pos.x,this.pos.z,this.pos.y),this.yaw);
    this.tag.sprite.position.y=this.prone?.92:this.crouchTime>0?1.93:2.45;
    this.tag.update(this.hp / this.maxHp);

    const f = Math.max(0, this.flash / 0.12) * 0.9;
    for (const m of this.char.mats) m.emissive?.setRGB(f, f, f);
  }

  // Poe um clipe do pacote por cima da pose procedural. nome null desliga.
  /* 2.4.8: o que o boneco mostra de cada clipe do pacote.
     Carro e agua: corpo inteiro -- ali ele nao esta mirando nem olhando em
     volta, entao nenhum IK se perde. Andar e correr: so as pernas, porque o
     tronco e quem segura a arma e aponta para o alvo. O andar do procedural
     quase nao mexia a perna e o boneco escorregava pelo mapa em pe; o
     relogio do clipe anda junto com a velocidade real, senao o pe patina. */
  passoClipe(moving,swimming,dt){
    if(this.vehicleId>=0)return this.clipePose('Driving_Loop',dt);
    if(swimming)return this.clipePose(moving?'Swim_Fwd_Loop':'Swim_Idle_Loop',dt);
    this.clipePose(null,dt);
    if(this.char?.pilot)return;
    const ok=typeof OperatorAnim!=='undefined'&&OperatorAnim.pronto&&this.char?.group;
    const anda=moving&&!this.prone&&this.onGround&&this.phase==='playing';
    if(!ok||!anda){
      // Sai devagar: sem isso a perna salta de volta para o procedural.
      if(ok&&this.pernaNome&&(this.pernaPeso||0)>0){
        this.pernaPeso=Math.max(0,this.pernaPeso-Math.max(0,dt)*6);
        this.pernaT=(this.pernaT||0)+Math.max(0,dt);
        if(this.pernaPeso>0)OperatorAnim.pose(this.char,this.pernaNome,this.pernaT,this.pernaPeso,{partes:'pernas'});
        else this.pernaNome=null;
      }
      return;
    }
    const v=this.velSolo||0;
    let nome=this.crouchTime>0?'Crouch_Fwd_Loop':this.running?(v>(this.pernaNome==='Sprint_Loop'?4.8:5.6)?'Sprint_Loop':'Jog_Fwd_Loop'):'Walk_Loop';
    if(!OperatorAnim.tem(nome))nome=OperatorAnim.tem('Walk_Loop')?'Walk_Loop':null;
    if(!nome)return;
    const ref=nome==='Sprint_Loop'?6.2:nome==='Jog_Fwd_Loop'?3.6:nome==='Crouch_Fwd_Loop'?1.3:1.5;
    if(this.pernaNome!==nome){this.pernaNome=nome;this.pernaPeso=0;}
    this.pernaT=(this.pernaT||0)+Math.max(0,dt)*Math.max(.55,Math.min(1.9,(v||ref)/ref));
    this.pernaPeso=Math.min(1,(this.pernaPeso||0)+Math.max(0,dt)*6);
    OperatorAnim.pose(this.char,nome,this.pernaT,this.pernaPeso,{partes:'pernas'});
  }

  clipePose(nome,dt){
    if(this.char?.pilot)return false;
    if(!nome||typeof OperatorAnim==='undefined'||!OperatorAnim.pronto||!this.char?.group){
      this.clipeNome=null;this.clipePeso=0;return false;
    }
    if(this.clipeNome!==nome){this.clipeNome=nome;this.clipeT=0;this.clipePeso=0;}
    this.clipeT=(this.clipeT||0)+Math.max(0,dt);
    this.clipePeso=Math.min(1,(this.clipePeso||0)+Math.max(0,dt)*5);
    // Sentado o quadril quem manda e o banco do carro, nao o clipe.
    return OperatorAnim.pose(this.char,nome,this.clipeT,this.clipePeso,{raiz:nome!=='Driving_Loop'});
  }

  // Corpo no chao depois da morte, enquanto a animacao de queda roda.
  corpseStep(dt){
    const c=this.corpo;if(!c)return;
    c.t+=Math.max(0,dt);
    if(this.char?.gunMount)this.char.gunMount.visible=false;
    const parado=Math.min(c.t,c.dur-.02);
    if(this.char?.pilot){this.char.firstPerson(false);this.char.animate({death:c.t,dt,grounded:true,phase:'dead'});}else OperatorAnim.pose(this.char,'Death01',parado,1);
    this.mesh.rotation.x=0;
    this.mesh.position.set(this.pos.x,groundAt(this.pos.x,this.pos.z,this.pos.y+1),this.pos.z);
    if(c.t>c.some){
      // Some devagar no ultimo segundo em vez de piscar fora.
      const f=Math.max(0,1-(c.t-c.some));
      for(const m of this.char.mats){m.transparent=true;m.opacity=f;}
      if(f<=0){this.corpo=null;this.mesh.visible=false;
        for(const m of this.char.mats){m.transparent=false;m.opacity=1;}}
    }
  }

  die() {
    if(!this.alive)return;
    this.alive = false;
    // 2.4.8: o boneco sumia no mesmo instante em que morria. Agora cai com a
    // animacao do pacote e o corpo fica uns segundos no chao.
    const temClipe=typeof OperatorAnim!=='undefined'&&OperatorAnim.pronto&&
      this.char?.group&&!this.wild&&OperatorAnim.tem('Death01');
    if(this.char?.pilot)this.corpo={t:0,dur:2.37,some:11};else if(temClipe)this.corpo={t:0,dur:OperatorAnim.duracao('Death01')||1.6,some:11};
    this.mesh.visible = !!this.corpo;
    this.shadow.visible = false;
    Campo.drop(this);
    if(game.survival){const id=this.wild==='deer'?'food':['food','water','axe','stone','jacket','boots'][this.index%6];const pk=spawnPickup(game,this.pos.x+.38,this.pos.z-.36,FZ22Survival.item(id),this.pos.y);pk.fromBot=true;}
  }
}





