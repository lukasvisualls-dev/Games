// weapons.js — itens do jogo: armas (com raridade), curas, drops no chão e baús

const RARITIES = [
  { idx: 0, name: 'Comum',    color: '#9da3a8', colorHex: 0x9da3a8, mult: 1.0,  weight: 38 },
  { idx: 1, name: 'Incomum',  color: '#3ddc55', colorHex: 0x3ddc55, mult: 1.15, weight: 30 },
  { idx: 2, name: 'Raro',     color: '#3aa0ff', colorHex: 0x3aa0ff, mult: 1.3,  weight: 17 },
  { idx: 3, name: 'Épico',    color: '#b04ddb', colorHex: 0xb04ddb, mult: 1.5,  weight: 10 },
  { idx: 4, name: 'Lendário', color: '#ffa321', colorHex: 0xffa321, mult: 1.75, weight: 5 },
];

const WEAPON_TYPES = [
  { id: 'pistola',  name: 'Pistola',      icon: '🔫', damage: 16, fireRate: 0.3,  speed: 90,  spread: 0.02,  len: 0.45 },
  { id: 'smg',      name: 'SMG',          icon: '⚡', damage: 9,  fireRate: 0.09, speed: 90,  spread: 0.05,  len: 0.55 },
  { id: 'fuzil',    name: 'Fuzil',        icon: '🎯', damage: 22, fireRate: 0.18, speed: 110, spread: 0.02,  len: 0.8 },
  { id: 'sniper',   name: 'Sniper',       icon: '🔭', damage: 70, fireRate: 1.3,  speed: 200, spread: 0.003, len: 1.0 },
  { id: 'escopeta', name: 'Escopeta',     icon: '💥', damage: 9,  fireRate: 0.8,  speed: 70,  spread: 0.06,  len: 0.85, pellets: 8, life: 0.5 },
  { id: 'revolver', name: 'Revólver',     icon: '🌀', damage: 40, fireRate: 0.65, speed: 110, spread: 0.012, len: 0.5 },
  { id: 'lmg',      name: 'Metralhadora', icon: '🔥', damage: 14, fireRate: 0.11, speed: 100, spread: 0.055, len: 0.95 },
];

// The licensed imported props use the existing fictional gameplay classes.
const IMPORTED_WEAPON_IDS=Array.from({length:12},(_,i)=>String(28497+i));
function weaponClass(w){return WEAPON_TYPES.find(t=>t.id===w?.typeId)?.baseId||w?.typeId;}
function importedWeaponClass(name){
 const n=name.toLowerCase();
 if(/sniper|precision|marksman|dmr/.test(n))return 'sniper';
 if(/shotgun|escopeta/.test(n))return 'escopeta';
 if(/revolver/.test(n))return 'revolver';
 if(/pistol|handgun/.test(n))return 'pistola';
 if(/submachine|smg|pdw/.test(n))return 'smg';
 if(/machine gun|machinegun|lmg/.test(n))return 'lmg';
 return 'fuzil';
}
// Grips measured on the normalized game models (X right, Y up, Z muzzle).
// Keep the loader's normalization below the transform used for equipping.
const IMPORTED_GRIPS=[
 [.028,-.113,.062],[.024,-.065,.064],[.017,-.042,.091],[-.005,-.105,.18],
 [-.003,-.042,.355],[-.003,-.022,.199],[-.002,-.013,.204],[-.003,-.019,.25],
 [.011,-.067,.205],[0,.021,.2],[-.004,.013,.223],[-.002,-.046,.188]
];
async function registerImportedWeapons(){
 if(WEAPON_TYPES.some(w=>w.assetId))return;
 const rows=IMPORTED_WEAPON_IDS.map(id=>BattleAssets.weaponPreviews.find(a=>a.id===id));
 if(rows.some(a=>!a))throw Error('Catálogo incompleto das 12 armas importadas');
 const loaded=await Promise.all(rows.map(async entry=>{
  const asset=await BattleAssets.createWeaponPreview(entry.id);
  const baseId=importedWeaponClass(entry.name),base=WEAPON_TYPES.find(w=>w.id===baseId);
  const root=asset.group;root.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(root),size=b.getSize(new THREE.Vector3());
  if(!Number.isFinite(size.x+size.y+size.z)||Math.max(size.x,size.z)<.0001)throw Error('Modelo inválido '+entry.id);
  const pivot=new THREE.Group(),oriented=new THREE.Group();oriented.add(root);
  if(size.x>size.z)oriented.rotation.y=Math.PI/2;
  oriented.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(oriented),center=box.getCenter(new THREE.Vector3()),span=box.getSize(new THREE.Vector3());
  pivot.add(oriented);oriented.position.copy(center).multiplyScalar(-1);pivot.scale.setScalar(base.len/Math.max(.001,span.z));pivot.position.z=base.len*.42;
  pivot.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.userData.sharedBattleMaterial=true;}});
  const model=new THREE.Group(),grip=new THREE.Object3D();
  grip.name='FZ_grip';grip.position.fromArray(IMPORTED_GRIPS[IMPORTED_WEAPON_IDS.indexOf(entry.id)]);
  model.add(pivot,grip);
  return {type:{...base,id:'imported-'+entry.id,baseId,assetId:entry.id,name:entry.name},model};
 }));
 for(const {type,model}of loaded){BattleAssets.playableWeapons.set(type.assetId,model);WEAPON_TYPES.push(type);}
}
// curas (verde) e escudos (azul): escudo tem barra própria de 0 a 100
const HEAL_TYPES = [
  { id: 'bandagem', name: 'Bandagem',      icon: '🩹', heal: 15,  cap: 75,  castTime: 2.5, uses: 3, stat: 'hp',     color: '#6cd06c', colorHex: 0x6cd06c },
  { id: 'medkit',   name: 'Kit Médico',    icon: '⛑️', heal: 100, cap: 100, castTime: 5,   uses: 1, stat: 'hp',     color: '#3fd07a', colorHex: 0x3fd07a },
  { id: 'mini',     name: 'Mini Escudo',   icon: '🧪', heal: 25,  cap: 50,  castTime: 2,   uses: 3, stat: 'shield', color: '#3ac6ff', colorHex: 0x3ac6ff },
  { id: 'escudo',   name: 'Escudo Grande', icon: '🛡️', heal: 50,  cap: 100, castTime: 4,   uses: 1, stat: 'shield', color: '#1a8fe0', colorHex: 0x1a8fe0 },
];

function rollRarity(luck = 0) {
  const pick = () => {
    const total = RARITIES.reduce((s, r) => s + r.weight, 0);
    let v = Math.random() * total;
    for (const r of RARITIES) {
      v -= r.weight;
      if (v <= 0) return r;
    }
    return RARITIES[0];
  };
  let r = pick();
  for (let i = 0; i < luck; i++) {
    const r2 = pick();
    if (r2.idx > r.idx) r = r2;
  }
  return r;
}

const BATTLE_MAGAZINES=Object.freeze({pistola:12,revolver:6,smg:25,fuzil:30,sniper:5,escopeta:6,lmg:50});
function magazineSize(w){const n=BATTLE_MAGAZINES[weaponClass(w)]||12;return w.attachments&2?Math.ceil(n*1.5):n;}
function makeAttachment(id){if(!['optic','magazine','grip'].includes(id))throw Error('invalid attachment');return {kind:'attachment',id,name:{optic:'Mira de precisão',magazine:'Carregador ampliado',grip:'Empunhadura estável'}[id],icon:'⚙',color:'#69cbe0',colorHex:0x69cbe0,usesLeft:1};}
function attachmentBit(id){return {optic:1,magazine:2,grip:4}[id]||0;}
function makeWeapon(typeId, rarity) {
  const t = WEAPON_TYPES.find((w) => w.id === typeId);
  return {
    kind: 'weapon',attachments:0,ammo:BATTLE_MAGAZINES[t.baseId||t.id],reload:0,
    typeId: t.id,
    name: t.name,
    icon: t.icon,
    rarity,
    color: rarity.color,
    colorHex: rarity.colorHex,
    damage: Math.round(t.damage * rarity.mult),
    fireRate: t.fireRate,
    speed: t.speed,
    spread: t.spread * (1 - 0.08 * rarity.idx),
    len: t.len,
    pellets: t.pellets || 1, // escopeta atira vários balins de uma vez
    life: t.life || 2,       // alcance (segundos de voo do projétil)
  };
}

function makeHeal(id) {
  const t = HEAL_TYPES.find((h) => h.id === id);
  return { kind: 'heal', ...t, usesLeft: t.uses };
}

function randomWeapon(luck = 0) {
  const t = WEAPON_TYPES[Math.floor(Math.random() * WEAPON_TYPES.length)];
  return makeWeapon(t.id, rollRarity(luck));
}

// consumível sorteado por peso (curas e escudos)
function randomConsumable() {
  const pool = [
    ['bandagem', 32],
    ['medkit', 14],
    ['mini', 36],
    ['escudo', 18],
  ];
  const total = pool.reduce((s, p) => s + p[1], 0);
  let v = Math.random() * total;
  for (const [id, w] of pool) {
    v -= w;
    if (v <= 0) return makeHeal(id);
  }
  return makeHeal('bandagem');
}

// loot geral: 55% arma, 45% consumível
const BATTLE_BAG_CAPACITY=Object.freeze([5,15,30,40]);
function makeBackpack(level){if(!Number.isInteger(level)||level<1||level>3)throw Error('invalid backpack');const colors=[0x73ad78,0x589ed9,0xcda84a];return {kind:'backpack',level,name:'Mochila '+level,icon:'🎒',colorHex:colors[level-1],color:'#'+colors[level-1].toString(16),usesLeft:1};}
// Same original geometry used in loot, wardrobe, inventory and gameplay.
function buildBackpackMesh(level,skin='original'){return FortzoneModels.gear('backpack',level,skin);}
function makeArmor(kind,level,durability=100){
 if(!['helmet','vest'].includes(kind)||![1,2,3].includes(level))throw Error('invalid armor');
 const colorHex=[0x829597,0x539ed9,0xad85dc][level-1];
 return {kind,level,durability:Math.max(0,Math.min(100,durability)),name:(kind==='helmet'?'Capacete':'Colete')+' nível '+level,icon:kind==='helmet'?'⛑':'🛡',colorHex,color:'#'+colorHex.toString(16),usesLeft:1};
}
function buildArmorMesh(item,skin='original'){return FortzoneModels.gear(item.kind,item.level,skin);}
function attachCharacterEquipment(char,kind,level,prefs={}){
 if(![1,2,3].includes(level))return null;
 const socket=kind==='helmet'?char.helmetMount:kind==='vest'?char.vestMount:kind==='backpack'?char.packMount:null;
 if(!socket)return null;
 const mesh=FortzoneModels.gear(kind,level,fortzoneGearSkin(prefs,kind,level),!char.anatomical);
 if(char.gearFit?.[kind])mesh.scale.fromArray(char.gearFit[kind]);else mesh.scale.setScalar(1.15);
 socket.add(mesh);if(kind==='helmet')char.setHelmet?.(level);return mesh;
}
function makeGrenade(id){return {kind:'grenade',id,name:['Smoke','Flashbang','Distração','Explosiva'][id],colorHex:[0x809c8a,0xd6c28b,0xc58e56,0x526846][id]};}
function randomLootItem(luck = 0) {
  if(Math.random()<.22)return makeGrenade(Math.floor(Math.random()*4));
  if(Math.random()<.055)return makeAttachment(['optic','magazine','grip'][Math.floor(Math.random()*3)]);
  if(Math.random()<.18){const r=Math.random();return makeArmor(Math.random()<.5?'helmet':'vest',r<.12?3:r<.45?2:1);}
  if(Math.random()<.09)return makeBackpack(Math.random()<.12?3:Math.random()<.35?2:1);
  if (Math.random() < 0.45) return randomConsumable();
  return randomWeapon(luck);
}

// ---------- modelos 3D dos itens (cada arma tem silhueta própria) ----------
function buildGunMesh(weapon,skin='original',detailed=true) {
  const definition=WEAPON_TYPES.find(w=>w.id===weapon.typeId),template=definition?.assetId&&BattleAssets.playableWeapons.get(definition.assetId);
  if(detailed&&template){const model=template.clone(true),id=battleCosmeticId(skin);model.userData.importedWeapon=definition.assetId;if(id!=='original'){const pal=BATTLE_COSMETIC_PALETTES[id];model.traverse(o=>{if(!o.isMesh)return;const tint=m=>{const copy=m.clone();copy.color?.lerp(new THREE.Color(pal.body),.7);return copy;};o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);o.userData.sharedBattleMaterial=false;});}return model;}
  const type=weaponClass(weapon);
  const g = new THREE.Group(),palette=BATTLE_COSMETIC_PALETTES[battleCosmeticId(skin)];
  const metal = new THREE.MeshLambertMaterial({ color: palette.body });
  const metal2 = new THREE.MeshLambertMaterial({ color: palette.detail });
  const wood = new THREE.MeshLambertMaterial({ color: palette.cloth });
  const accent = new THREE.MeshLambertMaterial({
    color: weapon.colorHex,
    emissive: weapon.colorHex,
    emissiveIntensity: 0.35,
  });
  const box = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(detailed?FortzoneModels.roundedBox(w,h,d,Math.min(w,h,d)*.14):new THREE.BoxGeometry(w,h,d), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const tube = (r, len, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };

  const L = weapon.len;
  switch (type) {
    case 'pistola':
      box(0.09, 0.11, L, metal, 0, 0, L / 2);
      box(0.07, 0.05, L * 0.9, metal2, 0, 0.07, L / 2); // ferrolho
      box(0.07, 0.16, 0.09, metal, 0, -0.12, 0.1).name='FZ_grip';const mag=box(.058,.16,.071,metal2,0,-.141,.1);mag.name='FZ_magazine';
      const base=box(.071,.021,.087,metal2,0,-.215,.1);mag.attach(base);
      break;
    case 'revolver':
      tube(0.028, L, metal2, 0, 0.03, L / 2 + 0.1);  // cano fino e longo
      tube(0.06, 0.14, metal, 0, 0, 0.16);           // tambor giratório
      box(0.07, 0.15, 0.09, wood, 0, -0.12, 0.05).name='FZ_grip';   // cabo de madeira
      break;
    case 'smg':
      box(0.09, 0.12, L, metal, 0, 0, L / 2);
      box(0.06, 0.18, 0.07, metal, 0, -0.14, L * 0.55); // empunhadura frontal
      box(0.06, 0.2, 0.08, metal2, 0, -0.15, 0.18).name='FZ_magazine';     // pente
      tube(0.03, 0.16, metal2, 0, 0.01, L + 0.08);
      break;
    case 'fuzil':
      box(0.09, 0.12, L, metal, 0, 0, L / 2);
      box(0.08, 0.12, 0.22, wood, 0, -0.01, -0.13);     // coronha
      box(0.06, 0.22, 0.09, metal2, 0, -0.16, L * 0.4).name='FZ_magazine'; // pente
      tube(0.028, 0.3, metal, 0, 0.02, L + 0.14);
      break;
    case 'sniper':
      tube(0.03, L * 0.7, metal, 0, 0.02, L * 0.85);    // canão longo
      box(0.09, 0.12, L * 0.6, wood, 0, 0, L * 0.3);    // corpo de madeira
      box(0.08, 0.12, 0.24, wood, 0, -0.02, -0.14);     // coronha
      tube(0.035, 0.22, metal2, 0, 0.12, L * 0.4);      // luneta em cima
      box(.056,.132,.089,metal2,0,-.105,L*.24).name='FZ_magazine';
      break;
    case 'escopeta':
      tube(0.045, L * 0.8, metal, 0, 0.03, L * 0.6);    // cano grosso
      tube(0.04, L * 0.5, metal2, 0, -0.04, L * 0.55);  // tubo de munição
      box(0.08, 0.1, 0.24, wood, 0, -0.01, -0.12);      // coronha
      box(0.075, 0.09, 0.16, wood, 0, -0.06, L * 0.45); // bomba (pump)
      break;
    case 'lmg':
      box(0.11, 0.15, L, metal, 0, 0, L / 2);
      box(0.1, 0.24, 0.16, metal2, 0, -0.18, L * 0.35).name='FZ_magazine'; // caixa de munição
      tube(0.032, 0.3, metal, 0, 0.02, L + 0.14);
      box(0.02, 0.18, 0.02, metal2, -0.05, -0.15, L * 0.85); // bipé
      box(0.02, 0.18, 0.02, metal2, 0.05, -0.15, L * 0.85);
      break;
    default:
      box(0.09, 0.12, L, metal, 0, 0, L / 2);
  }
  if (type !== 'pistola' && type !== 'revolver') {
    box(0.06, 0.14, 0.08, metal, 0, -0.12, 0.06).name='FZ_grip'; // gatilho/cabo comum
  }
  if(weapon.attachments&1)box(.085,.075,.15,metal2,0,.15,L*.4);
  if(weapon.attachments&2){const old=g.getObjectByName('FZ_magazine');if(old){old.visible=false;old.name='FZ_magazine_base';}if(type==='pistola')box(.061,.21,.076,metal2,0,-.166,.10).name='FZ_magazine';
    else if(old)box(.07,.27,.10,metal2,0,-.19,old.position.z).name='FZ_magazine';}
  if(weapon.attachments&4)box(.06,.13,.07,metal2,0,-.11,L*.7);
  // detalhe brilhante na cor da raridade
  box(0.1, 0.045, 0.16, accent, 0, 0.085, L * 0.5);
  return g;
}

function buildHealMesh(heal) {
  const g = new THREE.Group();
  if (heal.stat === 'shield') {
    // poção de escudo: garrafinha azul brilhante
    const glass = new THREE.MeshLambertMaterial({
      color: heal.colorHex,
      emissive: heal.colorHex,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.85,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 10), glass);
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), glass);
    neck.position.y = 0.21;
    g.add(neck);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.05, 8),
      new THREE.MeshLambertMaterial({ color: 0x8a5f10 })
    );
    cap.position.y = 0.29;
    g.add(cap);
    if (heal.id === 'mini') g.scale.setScalar(0.7); // mini é... mini
  } else {
    // cura: caixinha branca com cruz colorida
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.3, 0.35),
      new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })
    );
    g.add(base);
    const crossMat = new THREE.MeshLambertMaterial({ color: heal.colorHex, emissive: heal.colorHex, emissiveIntensity: 0.3 });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), crossMat);
    c1.position.set(0, 0, 0.18);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.06), crossMat);
    c2.position.set(0, 0, 0.18);
    g.add(c1);
    g.add(c2);
  }
  return g;
}

function buildItemMesh(item) {
  if(item.kind==='grenade'){
    const g=new THREE.Group(),round=item.id===3,R=round?.096:.072;
    const body=new THREE.Mesh(round?new THREE.SphereGeometry(R,22,16):new THREE.CylinderGeometry(R,R,.228,24),new THREE.MeshStandardMaterial({color:item.colorHex,roughness:.71}));
    const metal=new THREE.MeshStandardMaterial({color:0x414749,roughness:.56,metalness:.24});
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.046,.058,.048,16),metal);
    const lever=new THREE.Mesh(FortzoneModels.roundedBox(.043,.021,.117,.005),metal);
    body.name='FZ_grip';body.position.y=.06;cap.position.y=round?.169:.19;
    lever.position.set(0,cap.position.y+.026,-.017);g.add(body,cap,lever);
    if(!round)for(const y of [-.036,.155]){
     const band=new THREE.Mesh(new THREE.CylinderGeometry(.074,.074,.01,24),metal);band.position.y=y;g.add(band);
    }
    return g;
  }
  if(item.kind==='attachment'){const g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:item.colorHex});const part=new THREE.Mesh(new THREE.BoxGeometry(.18,.12,.26),m);g.add(part);return g;}
  return ['helmet','vest'].includes(item.kind)?buildArmorMesh(item):item.kind==='backpack'?buildBackpackMesh(item.level):item.kind === 'weapon' ? buildGunMesh(item) : buildHealMesh(item);
}

// ---------- item dropado no chão ----------
let pickupRingGeometry;
const pickupRingMaterials = new Map();
class Pickup {
  constructor(scene, x, z, item, y) {
    this.item = item;
    this.x = x;
    this.z = z;
    this.baseY = Number.isFinite(y)?y:terrainHeight(x, z);
    this.phase = Math.random() * Math.PI * 2;

    this.scene = scene;
    // Costa has thousands of replicated drops. Keep coordinates and inventory
    // ready for interaction, and allocate the mesh on the first local visit.
    if (typeof activeMapId === 'undefined' || activeMapId !== 'costa') this.materialize();
  }

  materialize() {
    const { x, z, item } = this;
    this.group = new THREE.Group();
    this.group.position.set(x, this.baseY, z);

    this.spin = buildItemMesh(item);
    // Keep distant imported drops lightweight; nearby drops retain the actual imported mesh.
    if(this.spin.userData.importedWeapon){
      const detail=this.spin,proxy=buildGunMesh(item,'original',false);
      this.spin=new THREE.Group();this.spin.add(detail,proxy);this.detail=detail;this.proxy=proxy;
      detail.visible=false;
    }
    this.spin.scale.setScalar(1.6);
    this.spin.position.y = 1.1;
    this.group.add(this.spin);

    if(!pickupRingMaterials.has(item.colorHex)) pickupRingMaterials.set(item.colorHex,new THREE.MeshBasicMaterial({color:item.colorHex,transparent:true,opacity:0.65,side:THREE.DoubleSide}));
    const ring = new THREE.Mesh(pickupRingGeometry??=new THREE.RingGeometry(0.55,0.8,24),pickupRingMaterials.get(item.colorHex));
    ring.userData.sharedBattleGeometry=true;
    ring.userData.sharedBattleMaterial=true;
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.15;
    this.rarityRing = ring;
    ring.visible = false;
    this.group.add(ring);

    // Keep the logical item and reusable mesh, but outside the render scene by default.
    this.group.visible = false;
  }

  update(dt, t, viewer = game?.events?.spectator && game.events.target?.alive ? game.events.target.pos : game?.player?.pos) {
    const d2 = viewer ? (viewer.x-this.x)**2 + (viewer.y-this.baseY)**2 + (viewer.z-this.z)**2 : Infinity;
    if (this.disposed) return;
    if (!(d2 < 1600)) {
      if (!this.group) return;
      if(this.group.parent) this.group.parent.remove(this.group);
      this.group.visible = false;
      this.rarityRing.visible = false;
      return; // No scene traversal, draw calls, shadows or animation for distant pickups.
    }
    if (!this.group) this.materialize();
    if(!this.group.parent) this.scene.add(this.group);
    this.group.visible = true;
    this.rarityRing.visible = d2 <= 25;
    if(this.detail){const near=d2<1024;this.detail.visible=near;this.proxy.visible=!near;}
    const fade = d2<=1225 ? 1 : Math.max(0,(40-Math.sqrt(d2))/5);
    this.spin.scale.setScalar(1.6*fade*fade*(3-2*fade));
    this.spin.position.y = 1.1 + Math.sin(t * 2 + this.phase) * 0.15;
    this.spin.rotation.y += dt * 1.5;
  }

  remove(scene) {
    if (this.disposed) return;
    this.disposed = true;
    if (!this.group) return;
    if(this.group.parent) this.group.parent.remove(this.group);
    disposeScene(this.group);
  }
}

function spawnPickup(gameRef, x, z, item, y) {
  gameRef.pickups.push(new Pickup(gameRef.scene, x, z, item,y));
}

// ---------- baú ----------
class Chest {
  constructor(scene, x, z,y) {
    this.x = x;
    this.z = z;
    this.opened = false;

    const baseY = Number.isFinite(y)?y:terrainHeight(x, z);
    this.baseY=baseY;
    this.group = new THREE.Group();
    this.group.position.set(x, baseY, z);
    this.group.rotation.y = Math.random() * Math.PI * 2;

    this.mat = new THREE.MeshLambertMaterial({
      color: 0xd8a02f,
      emissive: 0x8a5f10,
      emissiveIntensity: 0.35,
    });
    if(activeMapId==='costa'){
      FortzoneCoast.crate(this);scene.add(this.group);return;
    }
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x6e4a14 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.85), this.mat);
    base.position.y = 0.35;
    this.group.add(base);

    const band = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 0.89), darkMat);
    band.position.y = 0.42;
    this.group.add(band);

    this.lid = new THREE.Group();
    this.lid.position.set(0, 0.7, -0.425);
    const lidBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.85), this.mat);
    lidBox.position.set(0, 0.14, 0.425);
    this.lid.add(lidBox);
    this.group.add(this.lid);

    scene.add(this.group);
  }

  update(dt, t) {
    if (!this.opened) {
      this.mat.emissiveIntensity = 0.3 + 0.2 * Math.sin(t * 3 + this.x);
    } else if (this.lid.rotation.x > -1.9) {
      this.lid.rotation.x = Math.max(-1.9, this.lid.rotation.x - dt * 5);
    }
  }

  // baú: arma com sorte extra + às vezes uma cura + madeira de bônus
  open(gameRef) {
    if (this.opened) return;
    this.opened = true;
    this.mat.emissiveIntensity = 0.1;

    const a = this.group.rotation.y;
    spawnPickup(gameRef, this.x + Math.sin(a) * 1.6, this.z + Math.cos(a) * 1.6, randomWeapon(1),groundAt(this.x+Math.sin(a)*1.6,this.z+Math.cos(a)*1.6,this.baseY));
    if (Math.random() < 0.65) {
      spawnPickup(gameRef, this.x - Math.sin(a) * 1.6, this.z - Math.cos(a) * 1.6, randomConsumable(),groundAt(this.x-Math.sin(a)*1.6,this.z-Math.cos(a)*1.6,this.baseY));
    }
    const gx=this.x+Math.cos(a)*1.5,gz=this.z-Math.sin(a)*1.5;spawnPickup(gameRef,gx,gz,makeGrenade(Math.floor(Math.random()*4)),groundAt(gx,gz,this.baseY));
    addMaterial('wood', 30);
  }
}

