// weapons.js — itens do jogo: armas (com raridade), curas, drops no chão e baús

const RARITIES = [
  { idx: 0, name: 'Comum',    color: '#9da3a8', colorHex: 0x9da3a8, mult: 1.0,  weight: 38 },
  { idx: 1, name: 'Incomum',  color: '#3ddc55', colorHex: 0x3ddc55, mult: 1.15, weight: 30 },
  { idx: 2, name: 'Raro',     color: '#3aa0ff', colorHex: 0x3aa0ff, mult: 1.3,  weight: 17 },
  { idx: 3, name: 'Épico',    color: '#b04ddb', colorHex: 0xb04ddb, mult: 1.5,  weight: 10 },
  { idx: 4, name: 'Lendário', color: '#ffa321', colorHex: 0xffa321, mult: 1.75, weight: 5 },
];

const WEAPON_CLASSES = [
  { id: 'pistola',  name: 'Pistola',      icon: '🔫', damage: 16, fireRate: 0.3,  speed: 90,  spread: 0.02,  len: 0.45 },
  { id: 'smg',      name: 'SMG',          icon: '⚡', damage: 9,  fireRate: 0.09, speed: 90,  spread: 0.05,  len: 0.55 },
  { id: 'fuzil',    name: 'Fuzil',        icon: '🎯', damage: 22, fireRate: 0.18, speed: 110, spread: 0.02,  len: 0.8 },
  { id: 'sniper',   name: 'Sniper',       icon: '🔭', damage: 70, fireRate: 1.3,  speed: 200, spread: 0.003, len: 1.0 },
  { id: 'escopeta', name: 'Escopeta',     icon: '💥', damage: 9,  fireRate: 0.8,  speed: 70,  spread: 0.06,  len: 0.85, pellets: 8, life: 0.5 },
  { id: 'revolver', name: 'Revólver',     icon: '🌀', damage: 40, fireRate: 0.65, speed: 110, spread: 0.012, len: 0.5 },
  { id: 'lmg',      name: 'Metralhadora', icon: '🔥', damage: 14, fireRate: 0.11, speed: 100, spread: 0.055, len: 0.95 },
];

// FORTZONE. IDs de classe já gravados continuam válidos. Os valores são de jogo.
// id, nome, família, capacidade, dano base, intervalo, escala, acabamento, perfil
const ARMORY_ROWS=[
 ['akm','AKM','fuzil',30,26,.2,1.04,0xaa512c,'curve'],
 ['scar','SCAR-L','fuzil',30,21,.165,1.02,0xd0ad71,'rail'],
 ['fuzil','M4','fuzil',30,22,.18,1,0x425e78,'rail'],
 ['m16','M16A4','fuzil',30,23,.192,1.118,0x647c70,'service'],
 ['aug','AUG','fuzil',30,20,.146,.87,0x82924d,'bull'],
 ['m762','M762','fuzil',30,25,.189,1.024,0x843832,'curve'],
 ['g36','G36C','fuzil',30,21,.158,.89,0x81909b,'bridge'],
 ['famas','FAMAS','fuzil',25,17,.121,.91,0xc4bba5,'bull'],
 ['ace','ACE32','fuzil',30,24,.176,.979,0x615a68,'curve'],
 ['kar98','Kar98k','sniper',5,66,1.21,1.28,0x985630,'wood'],
 ['m24','M24','sniper',5,68,1.25,1.24,0x5c753e,'bolt'],
 ['sniper','AWM','sniper',5,70,1.3,1.34,0x396367,'bolt'],
 ['win94','Win94','sniper',8,52,.79,1.1,0xb3864d,'lever'],
 ['mosin','Mosin','sniper',5,67,1.28,1.355,0x734331,'wood'],
 ['sks','SKS','sniper',10,42,.47,1.15,0x99684d,'curve'],
 ['vss','VSS','sniper',10,31,.32,.97,0x405947,'quiet'],
 ['mini14','Mini 14','sniper',20,33,.34,1.13,0x778999,'slim'],
 ['mk14','Mk14','sniper',10,46,.52,1.16,0x56516a,'rail'],
 ['slr','SLR','sniper',10,44,.48,1.196,0x84804f,'slim'],
 ['qbu','QBU','sniper',10,39,.41,1.056,0x437265,'bull'],
 ['smg','UMP45','smg',25,9,.09,.79,0x937048,'fold'],
 ['vector','Vector','smg',19,8,.066,.68,0x467577,'drop'],
 ['bizon','Bizon','smg',53,8,.114,.82,0x805855,'helix'],
 ['mp5','MP5','smg',30,9,.084,.745,0x384963,'curve'],
 ['p90','P90','smg',50,8,.081,.62,0xb19a50,'top'],
 ['s686','S686','escopeta',2,13,.38,1.18,0xa76543,'pair'],
 ['s1897','S1897','escopeta',5,11,.93,1.135,0x7d5632,'pump'],
 ['escopeta','S12K','escopeta',6,9,.8,1.01,0x665563,'curve'],
 ['dbs','DBS','escopeta',14,8,.66,.977,0x527164,'bull'],
 ['lmg','M249','lmg',50,14,.11,1.18,0xb29552,'box'],
 ['dp28','DP-28','lmg',47,18,.15,1.285,0x727547,'disk'],
 ['mg3','MG3','lmg',75,12,.091,1.29,0x516279,'belt'],
 ['pistola','P92','pistola',12,16,.3,.368,0x597988,'slide'],
 ['p1911','P1911','pistola',7,23,.34,.383,0x885435,'slide'],
 ['revolver','R1895','revolver',6,40,.65,.5,0x997963,'drum'],
 ['p18','P18C','pistola',17,12,.17,.35,0x505676,'slide'],
 ['r45','R45','revolver',6,36,.55,.409,0xb38558,'drum'],
 ['sawed','Serrada','escopeta',2,10,.62,.49,0x773935,'short'],
 ['flare','Sinalizadora','pistola',1,0,2,.37,0xe51923,'signal'],
 ['deagle','Desert Eagle','pistola',7,33,.45,.463,0xc8bfa8,'slide'],
 ['pan','Frigideira','melee',0,42,.78,.58,0x627484,'pan'],
 ['knife','Faca tática','melee',0,30,.51,.38,0x41695f,'knife'],
 ['karambit','Karambit','melee',0,26,.42,.34,0x983747,'hook'],
 ['besta','Besta','bow',1,76,1.5,.898,0x748957,'bow']
];
const WEAPON_TYPES=ARMORY_ROWS.map(([id,name,baseId,cap,damage,fireRate,len,finish,profile],voice)=>{
 const base=WEAPON_CLASSES.find(t=>t.id===baseId)||{icon:baseId==='bow'?'➶':'⚔',speed:baseId==='bow'?71:0,spread:.006};
 return {...base,id,assetId:id,baseId,name,cap,damage,fireRate,len,finish,profile,voice};
});
// Retain source id for Rivais, group and consume by the shared ammunition type.
const supplyTypes=new Map();
for(const [label,tint,models] of [
 ['7,62 mm',0xb07c39,'akm m762 ace kar98 m24 mosin sks mk14 slr dp28 mg3 revolver'],
 ['5,56 mm',0x669237,'scar fuzil m16 aug g36 famas mini14 qbu lmg'],
 ['9 mm',0xf1961b,'vss bizon mp5 pistola p18'],
 ['.45 ACP',0x3187c1,'smg vector win94 p1911 r45 deagle'],
 ['5,7 mm',0x924bab,'p90'],['12 Gauge',0xb43327,'s686 s1897 escopeta dbs sawed'],
 ['.300 Magnum',0x47543a,'sniper'],['Sinal',0xea4247,'flare'],['Virotes',0x74563b,'besta']
]){
 const type={label,tint};
 for(const id of models.split(' '))supplyTypes.set(id,type);
}
function compatibleAmmo(a,b){return supplyTypes.has(a)&&supplyTypes.get(a)===supplyTypes.get(b);}
// spawnLoot cria munição nova. Descartes e réplicas preservam o saldo.
const AMMO_PACK=60,AMMO_STACK=600;
function makeAmmo(id,count=id==='flare'?1:AMMO_PACK){
 const t=ARMORY.get(id);
 if(!t?.cap||!Number.isInteger(count)||count<=0||count>AMMO_STACK)throw Error('Caixa inválida');
 return {kind:'ammo',id,usesLeft:count,name:supplyTypes.get(id).label+' ×'+count,
  color:'#'+supplyTypes.get(id).tint.toString(16).padStart(6,'0'),colorHex:supplyTypes.get(id).tint,icon:'▥'};
}
function reserveAmmo(p,w){
 if(!p||!w)return 0;
 let n=0;
 for(const i of p.slots)if(i?.kind==='ammo'&&compatibleAmmo(i.id,w.typeId))n+=i.usesLeft;
 return n;
}
function finishLoad(p,w){
 // Consumir apenas ao final da animação. Um descarte antes desse instante
 // cancela a transferência, inclusive se houver duas armas para o mesmo item.
 for(let i=2;i<p.slots.length&&w.ammo<magazineSize(w);i++){
  const stack=p.slots[i];
  if(stack?.kind!=='ammo'||!compatibleAmmo(stack.id,w.typeId))continue;
  const n=Math.min(stack.usesLeft,magazineSize(w)-w.ammo);
  w.ammo+=n;
  p.slots[i]=n===stack.usesLeft?null:makeAmmo(stack.id,stack.usesLeft-n);
 }
}
const ammoCases=new Map();
function buildAmmoCase(item){
 if(ammoCases.has(item.id))return ammoCases.get(item.id).clone(true);
 const g=new THREE.Group();
 const band=new THREE.MeshStandardMaterial({color:item.colorHex,roughness:.74,metalness:.13});
 if(armorTextures.enamel)band.map=armorTextures.enamel;
 const rubber=new THREE.MeshStandardMaterial({color:0x303632,roughness:.88});
 const brass=new THREE.MeshStandardMaterial({color:0xdda759,roughness:.42,metalness:.53});
 const box=(w,h,d,y,m,x=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,0);g.add(o);};
 box(.27,.117,.153,0,band);box(.281,.024,.161,-.064,rubber);box(.275,.016,.159,.054,rubber);
 for(const x of [-.10,.10])box(.018,.156,.168,.004,brass,x);
 if(typeof document!=='undefined'){
  const cv=document.createElement('canvas');cv.width=256;cv.height=96;
  const ctx=cv.getContext('2d');ctx.fillStyle='#ece1bc';ctx.fillRect(0,0,256,96);
  ctx.fillStyle='#272621';ctx.textAlign='center';ctx.font='900 31px sans-serif';ctx.fillText(supplyTypes.get(item.id).label,128,44,242);
  ctx.font='bold 17px monospace';ctx.fillText('FZ  /  COSTA',128,77);
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.162,.064),new THREE.MeshStandardMaterial({map:tex,roughness:.87}));
  face.position.z=.0775;g.add(face);
 }
 const signal=item.id==='flare';
 if(signal){
  const cartridge=new THREE.Mesh(new THREE.CylinderGeometry(.037,.037,.155,16),band);
  cartridge.rotation.x=Math.PI/2;cartridge.position.y=.096;g.add(cartridge);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.039,.039,.027,16),brass);
  cap.rotation.x=Math.PI/2;cap.position.set(0,.096,.073);g.add(cap);
 }
 if(!signal)for(let j=-2;j<=2;j++){
  const o=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.102,10),brass);
  o.rotation.x=Math.PI/2;o.position.set(j*.031,.075,0);g.add(o);
 }
 g.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.userData.sharedBattleMaterial=true;}});
 g.name=item.name;ammoCases.set(item.id,g);return g.clone(true);
}
function spawnLoot(g,x,z,item,y,airdrop=0){
 const base=Number.isFinite(y)?y:terrainHeight(x,z);
 const pair=item.kind==='weapon'&&ARMORY.get(item.typeId)?.cap;
 if(pair){item.ammo=0;item.reload=0;}
 const main=spawnPickup(g,x,z,item,base);
 if(airdrop)main.airdrop=airdrop;
 if(!pair)return;
 // Mesmo andar e sem atravessar uma parede. Tente o lado oposto em locais apertados.
 let ax=x+.17,az=z,ay=base;
 for(let i=0;i<16;i++){
  const a=(i%8)*Math.PI/4,r=i<8?.84:.45;
  const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
  if(Math.max(Math.abs(u),Math.abs(v))>=HALF_WORLD-.2)continue;
  const h=groundAt(u,v,base+.24);
  if(!Number.isFinite(h)||Math.abs(h-base)>.34)continue;
  if(BattleAssets.solidAt(u,v,h+.48,.14))continue;
  if(nearbyColliders(g.worldColliders,(x+u)*.5,(z+v)*.5,r+.1).some(c=>
    !c.supportOnly&&h+.5<c.top&&h+.5>=(c.bottom??-Infinity)&&[.35,.7,1].some(f=>circleRectOverlapXZ(x+(u-x)*f,z+(v-z)*f,.14,c))))continue;
  ax=u;az=v;ay=h;break;
 }
 const pk=spawnPickup(g,ax,az,makeAmmo(item.typeId),ay);
 if(airdrop)pk.airdrop=airdrop;
}


const ARMORY=new Map(WEAPON_TYPES.map(t=>[t.id,t]));
function weaponClass(w){return ARMORY.get(w?.typeId)?.baseId||w?.typeId;}
const armorTextures={},armoryMeshes=new Map();
async function registerImportedWeapons(){
 if(typeof document!=='undefined'&&THREE.TextureLoader&&!armorTextures.enamel){
  const loader=new THREE.TextureLoader();
  await Promise.all(['enamel','relief','abrasion'].map(async key=>{
   const t=await loader.loadAsync('assets/fleet/'+key+'.jpg');
   if(key==='enamel')t.encoding=THREE.sRGBEncoding;
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;armorTextures[key]=t;
  }));
  armoryMeshes.clear();armoryPartsCache.clear();
 }
 for(const t of WEAPON_TYPES)BattleAssets.playableWeapons.set(t.id,armoryTemplate(t,0,true));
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

function magazineSize(w){const n=ARMORY.get(w.typeId)?.cap??0;return w.attachments&2?Math.ceil(n*1.5):n;}
// Regras do FORTZONE. IDs de rede estáveis, uma única mira por arma.
const ARMORY_PARTS=Object.freeze({optic:'Mira 4×',magazine:'Carregador ampliado',grip:'Empunhadura',suppressor:'Supressor',stock:'Coronha',dot:'Red Dot',holo:'Holográfica',x2:'Mira 2×',x3:'Mira 3×',x6:'Mira 6×',x8:'Mira 8×',x15:'Mira 15×'});
const opticPowers=Object.freeze({dot:1,holo:1,x2:2,x3:3,optic:4,x6:6,x8:8,x15:15});
const partIDs=Object.keys(ARMORY_PARTS);
const opticIDs=Object.keys(opticPowers);
const opticMask=opticIDs.reduce((n,id)=>n|attachmentBit(id),0);
const opticLimit=Object.freeze({
 akm:6,m16:6,scar:6,fuzil:6,aug:6,m762:6,g36:6,famas:6,ace:6,
 kar98:15,m24:15,sniper:15,win94:0,mosin:15,
 sks:15,vss:0,mini14:15,mk14:15,slr:15,qbu:15,
 smg:6,vector:6,bizon:6,mp5:6,p90:0,
 s686:0,s1897:0,escopeta:4,dbs:6,lmg:6,dp28:6,mg3:6,
 pistola:1,p1911:1,revolver:0,p18:1,r45:1,sawed:0,flare:0,deagle:1,
 pan:0,knife:0,karambit:0,besta:6
});
const integralSight=Object.freeze({vss:4,win94:2.7,p90:2});
function opticID(bits){return opticIDs.find(id=>bits&attachmentBit(id));}
function sightPower(w){
 if(!w)return 0;
 const id=opticID(w.attachments);
 return id?opticPowers[id]:integralSight[w.typeId]||(weaponClass(w)==='sniper'?4:0);
}
const zoomStops=Object.freeze({2:[2],2.7:[2.7],3:[3],4:[4],6:[3,4,6],8:[4,6,8],15:[8,10,12,15]});
function opticSteps(w){return zoomStops[sightPower(w)]||[1];}
function makeAttachment(id){if(!attachmentBit(id))throw Error('invalid attachment');return {kind:'attachment',id,name:ARMORY_PARTS[id],icon:'⚙',color:'#69cbe0',colorHex:0x69cbe0,usesLeft:1};}
function attachmentBit(id){const i=partIDs.indexOf(id);return i<0?0:1<<i;}
function validParts(w,bits){
 const t=ARMORY.get(w.typeId);
 if(!t||!Number.isInteger(bits)||bits<0||bits>=1<<partIDs.length)return false;
 if(!bits)return true;
 const sights=bits&opticMask;
 if(sights&(sights-1)||t.baseId==='melee'||t.profile==='signal')return false;
 if(sights){
  const id=opticID(bits);
  if(opticPowers[id]>opticLimit[t.id]||opticLimit[t.id]===1&&id!=='dot')return false;
 }
 if(t.baseId==='bow')return !(bits&~opticMask);
 if(bits&2&&(t.baseId==='revolver'||t.baseId==='escopeta'||['wood','lever'].includes(t.profile)))return false;
 if((bits&20)&&(['pistola','revolver'].includes(t.baseId)||t.profile==='short'))return false;
 if(bits&16&&['bull','top'].includes(t.profile))return false;
 return !(bits&8&&['quiet','short','pair'].includes(t.profile));
}
const opticLabels=new Set(['Base óptica','Mira','Ajuste','Vidro','Ponto','Borracha da mira','Travas','Entalhes','Anel de zoom','Parafusos','Marcações']);
const armoryPartsCache=new Map();
function accessoryProp(id){
 if(armoryPartsCache.has(id))return armoryPartsCache.get(id).clone(true);
 const host=id==='x8'||id==='x15'?'sniper':'fuzil',bit=attachmentBit(id);
 const source=armoryTemplate(ARMORY.get(host),bit,true),group=new THREE.Group();
 const labels={magazine:['FZ_magazine'],grip:['Punho'],suppressor:['Bocal','Colar'],stock:['Coronha','Soleira','Textura']};
 for(const o of [...source.children]){
  if(labels[id]?labels[id].includes(o.name):opticLabels.has(o.name))group.add(o);
  else o.traverse(q=>{if(q.isMesh){q.geometry.dispose();q.material.dispose();}});
 }
 const center=new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3());
 for(const o of group.children)o.position.sub(center);
 group.name=ARMORY_PARTS[id];
 group.traverse(q=>{if(q.isMesh){q.userData.sharedBattleGeometry=true;q.userData.sharedBattleMaterial=true;}});
 armoryPartsCache.set(id,group);return group.clone(true);
}

function makeWeapon(typeId, rarity) {
  const t = WEAPON_TYPES.find((w) => w.id === typeId);
  return {
    kind: 'weapon',attachments:0,ammo:t.cap,reload:0,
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
 if(char.kiq&&kind==='backpack'){
  mesh.scale.multiply(new THREE.Vector3(.82,.84,.72));
  mesh.position.set(0,-.032,-.034);
 }
 socket.add(mesh);if(kind==='helmet')char.setHelmet?.(level);return mesh;
}
function makeGrenade(id){return {kind:'grenade',id,name:['Smoke','Flashbang','Distração','Explosiva'][id],colorHex:[0x809c8a,0xd6c28b,0xc58e56,0x526846][id]};}
function randomLootItem(luck = 0) {
  if(Math.random()<.22)return makeGrenade(Math.floor(Math.random()*4));
  if(Math.random()<.055)return makeAttachment(partIDs[Math.floor(Math.random()*partIDs.length)]);
  if(Math.random()<.18){const r=Math.random();return makeArmor(Math.random()<.5?'helmet':'vest',r<.12?3:r<.45?2:1);}
  if(Math.random()<.09)return makeBackpack(Math.random()<.12?3:Math.random()<.35?2:1);
  if (Math.random() < 0.45) return randomConsumable();
  return randomWeapon(luck);
}

// ---------- modelos 3D dos itens (cada arma tem silhueta própria) ----------
// Peças originais do jogo, em coordenadas locais do personagem (+Z adiante).
// O mesmo construtor alimenta o inventário, os jogadores, os bots e o GLB.
function armoryTemplate(t,bits,detail){
 const key=[t.id,bits,detail].join('/');
 if(armoryMeshes.has(key))return armoryMeshes.get(key);
 const T=THREE,root=new T.Group(),parts=new Map(),{id,profile:p,baseId:c}=t;
 const compact=c==='pistola'||c==='revolver'||p==='short',bull=p==='bull'||p==='top';
 const paint=t.finish,black=0x202328,steel=0x434c54,light=0x899298,bronze=0xb4894e;
 root.name=t.name;root.userData.importedWeapon=detail?t.id:null;
 root.userData.melee=c==='melee';
 const mag=new T.Group();mag.name='FZ_magazine';
 function socket(name,y,z){const a=new T.Object3D();a.name=name;a.position.set(0,y,z);root.add(a);}
 function add(label,color,g,x,y,z,rx=0,ry=0,rz=0){
  const k=label+'/'+color;
  if(!parts.has(k))parts.set(k,{label,color,pos:[],uv:[],nor:[],idx:[]});
  const a=parts.get(k),n=a.pos.length/3;
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  for(const [name,to] of [['position',a.pos],['normal',a.nor],['uv',a.uv]])for(const f of g.attributes[name].array)to.push(f);
  if(g.index)for(const i of g.index.array)a.idx.push(i+n);
  else for(let i=0;i<g.attributes.position.count;i++)a.idx.push(n+i);
  g.dispose();
 }
 const box=(l,k,w,h,d,y,z,x=0,r=0)=>add(l,k,new T.BoxGeometry(w,h,d),x,y,z,r);
 const tube=(l,k,r,d,y,z,x=0,a=Math.PI/2,end=r)=>add(l,k,new T.CylinderGeometry(end,r,d,detail?18:7),x,y,z,a);
 const ring=(l,k,r,w,y,z)=>add(l,k,new T.TorusGeometry(r,w,detail?8:4,detail?28:10),0,y,z,0,Math.PI/2);
 function wall(l,k,width,points,bevel=.004,x=0){
  const s=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)));s.closePath();
  const b=detail?bevel:0;
  const g=new T.ExtrudeGeometry(s,{depth:width-2*b,steps:1,bevelEnabled:!!b,bevelThickness:b,bevelSize:b,bevelSegments:2});
  g.translate(0,0,b-width*.5);g.rotateY(Math.PI/2);
  add(l,k,g,x,0,0);
 }
 const pin=(y,z,w=.084)=>add('Fixadores',light,new T.CylinderGeometry(.005,.005,w,10),0,y,z,0,0,Math.PI/2);
 const melee=c==='melee',rear=bull?-.312:compact?-.045:p==='wood'?-.36:-.288;
 const front=t.len+rear,optic=sightPower({typeId:id,attachments:bits}),suppressed=bits&8||p==='quiet';
 const extended=!!(bits&2),shortMag=c==='sniper'&&!['sks','vss','mini14','mk14','slr','qbu'].includes(id);
 if(!melee)socket('FZ_muzzle',compact?.048:.021,front+(suppressed?(compact?.13:.165):.021));
 socket('FZ_grip',-.105,0);
 if(!melee&&!compact)socket('FZ_butt',-.022,rear-(bull?.014:.024)-(bits&16&&!bull?.048:0));
 socket('FZ_support',bits&4?-.106:-.04,Math.min(front*.68,.231));
 if(melee){
  tube('Cabo',paint,.029,.212,-.106,0,0,0,.024);
  if(p==='pan'){
   tube('Chapa',paint,.178,.027,.219,0);
   add('Borda',steel,new T.TorusGeometry(.177,.013,8,44),0,.219,.014);
   box('Haste',steel,.045,.11,.024,.025,0);
   if(detail)for(const x of [-.012,.012])tube('Rebites',light,.006,.041,.068,0,x);
  }else{
   const curve=p==='hook';
   if(curve)ring('Anel',steel,.037,.009,-.235,.008);
   box('Guarda',steel,.056,.022,curve?.094:.118,.003,0);
   const edge=curve?[[0,-.026],[.05,-.042],[.118,-.083],[.153,-.152],[.14,-.064],[.094,-.009],[.029,.032],[0,.028]]:
    [[0,-.032],[.15,-.031],[.254,.025],[.132,.038],[0,.033]];
   // Curva transversal da lâmina no plano do polegar.
   const outline=edge.map(([y,z])=>[z,y]);
   wall('Lâmina',steel,.017,outline,.002);
   wall('Fio',0xd6dce0,.019,curve?[[.017,0],[.032,.023],[-.009,.094],[-.064,.14],[-.151,.153],[-.066,.13],[-.02,.085]]:[[-.032,0],[-.031,.15],[.025,.254],[-.02,.146],[-.02,0]],.0008);
  }
  if(detail)for(let i=0;i<10;i++)tube('Borracha',black,.03,.007,-.026-i*.018,0,0,0);
 }else{
  const dark=c==='revolver'||id==='p1911'?paint:black;
  wall('Empunhadura',dark,.056,[[-.039,-.016],[.038,-.022],[.018,-.115],[.01,-.184],[-.06,-.182],[-.042,-.102]]);
  if(detail){
   ring('Guarda',steel,.035,.005,-.049,.063);
   box('Gatilho',light,.01,.036,.009,-.048,.053,0,-.28);
   for(let j=0;j<8;j++)box('Ranhuras',steel,.059,.004,.047,-.073-j*.012,-.003-j*.002);
   pin(-.158,-.023,.06);
  }
  if(compact){
   const silver=id==='deagle'||id==='r45';
   wall('Corpo',silver?light:steel,.07,[[-.052,-.029],[-.057,.035],[-.026,.064],[front-.03,.064],[front-.02,.003],[.124,-.024]]);
   if(p==='drum'){
    tube('Tambor',black,.068,.123,.013,.097);
    if(detail)for(let j=0;j<6;j++)tube('Câmaras',steel,.017,.101,.013+.057*Math.sin(j*Math.PI/3),.095,.056*Math.cos(j*Math.PI/3));
    tube('Cano',silver?light:steel,.028,front-.14,.039,(front+.14)/2);
   }else if(p==='short'||p==='signal'){
    for(const x of p==='short'?[-.029,.029]:[0])tube('Cano',p==='signal'?paint:steel,.032,front,.048,front/2,x);
    box('Báscula',paint,.086,.07,.135,.016,.045);
   }else{
    wall('Ferrolho',id==='p1911'?steel:paint,.074,[[-.058,.018],[-.057,.064],[-.03,.077],[front-.022,.077],[front,.061],[front,.018]],.003);
    tube('Cano',black,.019,.036,.044,front-.013);
    box('Pente',steel,.05,.149+(extended?.054:0),.058,-.124-(extended?.027:0),-.015,0,-.17);
    box('Pente',black,.065,.017,.079,extended?-.252:-.198,-.03);
    if(detail)for(let i=0;i<7;i++)box('Serrilhas',black,.076,.038,.004,.044,-.043+i*.009,0,-.19);
   }
   box('Massa',black,.011,.015,.025,.084,front-.045);
   for(const x of [-.022,.022])box('Alça',black,.013,.022,.033,.084,-.02,x);
  }else{
   const wide=c==='lmg',wood=['wood','lever','pump','pair','slim'].includes(p),hand=front*(wood?.61:p==='bow'?.91:.75);
   const start=bull?rear:-.071;
   wall('Corpo',p==='curve'||wood?steel:paint,wide?.102:.078,[[start,-.023],[start,.051],[start+.016,.066],[hand-.025,.066],[hand,.042],[hand,-.009],[.175,-.042],[.012,-.04]]);
   if(!bull){
    const end=bits&16?rear-.048:rear;
    if(['fold','quiet','bolt'].includes(p)){
     box('Coronha',paint,.048,.037,-end,.034,end*.5);
     box('Coronha',paint,.036,.021,-end,-.037,end*.5,0,-.255);
    }else wall('Coronha',paint,.071,[[end,-.096],[end,.043],[end+.128,.051],[-.039,.035],[-.031,-.014],[end+.092,-.039]],.006);
    wall('Soleira',black,.072,[[end-.013,-.091],[end-.019,.029],[end-.012,.048],[end+.009,.042],[end+.012,-.092],[end,-.099]],.005);
    if(detail){
     const woodStock=['akm','sks','mosin','kar98','win94','s1897','s686','dp28'].includes(id);
     if(!woodStock){
      tube('Tubo traseiro',steel,.023,-end-.033,.028,end*.5);
      wall('Apoio',black,.077,[[end+.019,.007],[end+.024,.044],[end+.058,.058],[end+.14,.055],[end+.15,.035],[end+.13,.022]],.005);
      for(const x of [-.037,.037]){
       wall('Rebaixo',steel,.005,[[end+.02,-.062],[end+.031,-.013],[end+.127,-.009],[end+.113,-.025]],.001,x);
       for(let j=0;j<5;j++)box('Ranhuras',black,.004,.014,.005,-.028,end+.038+j*.01,x,-.21);
      }
      pin(-.012,end+.023,.08);
     }else{
      for(let j=0;j<3;j++)box('Anilhas',steel,.084,.058,.007,-.017,hand-.051+j*.016);
      pin(-.012,end+.057,.079);
     }
     for(const y of [-.064,.015])tube('Insertos',steel,.009,.009,y,end-.019);
    }
    if(detail)for(let i=0;i<6;i++)box('Textura',steel,.081,.004,.017,-.073+i*.022,end);
   }else box('Soleira',black,.084,.139,.027,.004,rear);
   tube('Cano',steel,wide?.026:.018,front-hand+.073,.021,(front+hand-.073)/2);
   if(p==='pair'||p==='pump'||p==='lever'||id==='dbs')tube('Inferior',black,.019,front-.15,-.021,(front+.15)/2);
   if(wood||p==='curve'||p==='pump')wall('Fuste',paint,.082,[[.145,-.043],[.16,.012],[hand+.046,.014],[hand+.032,-.031],[.23,-.051]]);
   if(p==='pump')tube('Telha',paint,.038,.158,-.02,hand-.025);
   if(p==='lever')ring('Alavanca',black,.052,.007,-.076,.065);
   if(p==='service'||p==='bridge'||id==='famas'||id==='aug'||wide){
    const k=id==='famas'?.144:.115;
    box('Ponte',black,.043,.023,.305,k,.056);
    for(const z of [-.07,.175])box('Ponte',black,.044,k-.054,.027,.057+(k-.054)*.5,z,0,-.26);
   }
   if(p==='bow'){
    for(const side of [-1,1]){
     for(const [x,z,ang] of [[.115,front-.071,.25],[.294,front-.159,.79]])boxWing(side,x,z,ang);
     const tip=new T.Vector3(side*.354,.041,front-.22),tail=new T.Vector3(0,.041,-.042),v=tip.clone().sub(tail);
     const wire=new T.CylinderGeometry(.003,.003,v.length(),6);
     wire.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
     add('Corda',black,wire,side*.177,.041,(front-.262)/2);
    }
    function boxWing(s,x,z,r){add('Lâminas',paint,new T.BoxGeometry(x<.2?.231:.205,.06,.021),s*x,.04,z,0,s*r);}
    tube('Virote',light,.006,front,.075,front/2);
    tube('Ponta',steel,.022,.074,.075,front+.034,0,Math.PI/2,.001);
   }else{
    tube('Bocal',black,suppressed?.036:.024,suppressed?.205:.048,.021,front+(suppressed?.063:0));
    if(detail)for(let j=0;j<4;j++)tube('Colar',steel,suppressed?.037:.025,.004,.021,front-.02+j*.01);
   }
   if(detail){
    if(!wood){
     tube('Tampa superior',p==='curve'?steel:black,.031,hand*.69,.049,hand*.236);
     if(p!=='curve'&&p!=='helix')for(let j=0;j<7;j++)box('Trilho',steel,.047,.008,.013,.081,-.029+j*.023);
     if(id==='fuzil'||p==='curve'||p==='fold'){
      tube('Retém',black,.013,.061,.096,-.027);
      add('Visor',steel,new T.TorusGeometry(.016,.005,6,18),0,.103,-.033);
     }
    }
    if(!wood)for(let j=0;j<(hand-.15)*35;j++){
     box('Ventilação',black,wide?.104:.081,.019,.014,.031,.145+j*.027);
     box('Trilho',steel,.048,.009,.016,.072,.132+j*.027);
    }
    if(p==='service'){
     tube('Fuste',paint,.047,hand-.17,.012,(hand+.17)/2);
     for(let j=0;j<17;j++)tube('Estrias',black,.048,.005,.012,.189+j*.022);
    }
    if(!wood&&p!=='bow'&&p!=='disk'){
     for(let j=0;j<4;j++)box('Rebaixo',steel,wide?.103:.081,.022,.009,-.011,-.062+j*.012,0,-.24);
     for(const x of [-.043,.043])box('Comando',black,.01,.015,.067,-.005,.032,x,-.38);
    }
    box('Janela',black,wide?.104:.08,.026,.099,.027,.028);
    box('Cursor',light,wide?.108:.084,.013,.063,.029,.011);
    for(const z of [-.048,.022,.107])pin(-.012,z,wide?.105:.083);
    if(!wood&&p!=='bow'){
     box('Massa',black,.013,.056,.021,.072,hand-.023);
     for(const x of [-.019,.019])box('Alça',black,.012,.028,.029,.079,-.04,x);
    }
    if(wide||id==='qbu')for(const s of [-1,1])add('Bipé',steel,new T.CylinderGeometry(.009,.008,.285,10),s*.063,-.083,hand-.053,.46,0,s*.43);
    if(p==='bolt'||p==='wood'){add('Manípulo',steel,new T.CylinderGeometry(.007,.007,.081,9),.064,.027,-.019,0,0,1.15);add('Botão',black,new T.SphereGeometry(.015,10,8),.098,.013,-.019);}
   }
   const h=extended?.244:shortMag?.095:wide?.191:.18,at=bull?-.137:p==='drop'?.073:.141;
   if(p==='disk')tube('Pente',steel,extended?.192:.16,.061,.098,.143,0,0);
   else if(p==='helix')tube('Pente',black,extended?.052:.042,.261,-.056,.211);
   else if(p==='top')box('Pente',bronze,.066,.048,extended?.331:.254,.089,-.044);
   else if(p==='box'||p==='belt'){
    box('Pente',paint,.156,h,.143,-h/2-.024,at);
    if(detail)for(let i=0;i<7;i++)tube('Pente',bronze,.011,.076,-.125+i*.022,at,-.082);
   }else if(!['pump','pair','wood','lever','bow'].includes(p)){
    const curve=p==='curve'?.064:p==='drop'?-.061:.009;
    wall('Pente',steel,.057,[[at-.046,-.027],[at+.04,-.027],[at+.04+curve*.19,-h*.6],[at+.042+curve,-h-.025],[at-.048+curve,-h-.027],[at-.048+curve*.19,-h*.6]]);
    if(detail)for(let i=0;i<3;i++){
     const z=at-.03+i*.02;
     wall('Pente',black,.061,[[z,-.047],[z+.006,-.047],[z+.006+curve*.19,-h*.6],[z+.006+curve,-h-.016],[z+curve,-h-.016],[z+curve*.19,-h*.6]],.0006);
    }
   }
   if(bits&4)wall('Punho',black,.05,[[.205,-.02],[.258,-.02],[.233,-.171],[.192,-.17]]);
  }
  if(compact&&bits&8)tube('Bocal',black,.029,.148,.045,front+.065);
  if(optic){
   const y=(id==='famas'?.215:p==='disk'?.21:bull||c==='lmg'||p==='bridge'?.18:.139);
   const scope=optic>1,l=.102+optic*.019,r=.021+.00125*optic;
   box('Base óptica',steel,.048,y-.067,.091,(y+.058)/2,.012);
   box('Travas',black,.062,.018,.108,.084,.012);
   if(scope){
    tube('Mira',black,.024,l,y,.013);
    for(const s of [-1,1]){
     const bell=s===1?r+.008:.034;
     tube('Mira',steel,.024,l*.18,y,.013+s*l*.31,0,s*Math.PI/2,bell);
     tube('Mira',black,bell,l*.19,y,.013+s*l*.495);
     tube('Vidro',0x3f789f,bell*.89,.003,y,.013+s*l*.593);
     tube('Borracha da mira',steel,bell*1.025,.008,y,.013+s*l*.568);
     tube('Travas',steel,.027,.016,y,.013+s*l*.159);
     if(detail)for(let n=0;n<4;n++)tube('Entalhes',steel,bell+.0006,.002,y,.013+s*l*(.428+.028*n));
    }
    tube('Anel de zoom',optic>=8?bronze:steel,.029,.019,y,.013-l*.262);
    tube('Ajuste',steel,.017,.033,y+.034,.01,0,0);
    add('Ajuste',steel,new T.CylinderGeometry(.016,.016,.031,16),.028,y,.01,0,0,Math.PI/2);
    if(detail)for(let j=0;j<18;j++){
     const a=j*Math.PI/9;
     box('Entalhes',black,.003,.017,.003,y+.04,.01+Math.cos(a)*.016,Math.sin(a)*.016);
     box('Marcações',light,.002,j%3?.004:.009,.002,y+.022*Math.cos(a),.013-l*.27,.021*Math.sin(a));
    }
   }else{
    if(bits&32){
     for(const z of [-.012,.012])add('Mira',black,new T.TorusGeometry(.031,.005,9,30),0,y,z);
     tube('Vidro',0x508a92,.028,.002,y,0);
     tube('Ajuste',steel,.012,.015,y+.038,0,0,0);
    }else{
     box('Mira',black,.084,.01,.05,y+.038,0);for(const x of [-.038,.038])box('Mira',black,.01,.078,.05,y,0,x);
     box('Vidro',0x4e7078,.068,.062,.003,y,0);
     add('Ponto',0xf44a27,new T.TorusGeometry(.014,.0015,5,24),0,y,-.003);
    }
    tube('Ponto',0xff3434,.0035,.007,y,-.004);
   }
   for(const z of [-.023,.043])add('Parafusos',light,new T.CylinderGeometry(.005,.005,.066,6),0,.085,z,0,0,Math.PI/2);
  }
 }

 for(const {label,color,pos,uv,nor,idx} of parts.values()){
  const g=new T.BufferGeometry();
  for(const [k,v,n]of [['position',pos,3],['uv',uv,2],['normal',nor,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n));
  g.setIndex(idx);
  const rubber=['Borracha','Empunhadura','Soleira','Cabo','Coronha','Fuste'].includes(label);
  const m=new T.MeshStandardMaterial({color,roughness:rubber?.89:.7,metalness:rubber?.07:.54});
  m.name=label;
  // Esmalte próprio do modelo. Preserve o metal exposto e o fio das lâminas.
  if(['Corpo','Ferrolho','Báscula','Fuste','Coronha','Chapa','Cabo','Lâminas','Anel'].includes(label)){
   m.color.setHex(paint);
   m.metalness=.18;
  }else if(['Pente','Empunhadura','Lâmina','Tambor'].includes(label)){
   m.color.lerp(new T.Color(paint),.58);
   m.metalness=.32;
  }
  if(['Coronha','Fuste','Empunhadura'].includes(label)&&['akm','kar98','mosin','sks','win94','s686'].includes(t.id)){m.color.setHex(0xa25124);m.metalness=.015;m.roughness=.53;}
  if(label==='Vidro'){m.transparent=true;m.opacity=optic===1?.19:.61;m.depthWrite=false;m.roughness=.16;}
  if(label==='Ponto')m.emissive.setHex(0xc9260d);
  if(detail&&armorTextures.enamel&&label!=='Vidro'){
   m.map=armorTextures.enamel;m.normalMap=armorTextures.relief;m.normalScale.set(.32,.32);m.roughnessMap=armorTextures.abrasion;
  }
  if(detail&&['Corpo','Fuste','Coronha','Pente','Empunhadura','Mira','Lâmina','Soleira'].includes(label)){
   const colors=[],v=g.attributes.position;
   for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    const grain=label==='Coronha'||label==='Fuste'?Math.sin(570*y+Math.sin(z*33)*1.8+Math.cos(y*178+z*47))*.07:0;
    const wear=Math.abs(g.attributes.normal.getY(i))>.98?.09:0;
    const l=.94+grain+wear+.08*Math.sin(127*z+417*x+305*y);
    colors.push(l,l,l);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));m.vertexColors=true;
  }
  const obj=new T.Mesh(g,m);obj.name=label;obj.userData.sharedBattleGeometry=true;obj.userData.sharedBattleMaterial=true;
  (label==='Pente'?mag:root).add(obj);
 }
 if(mag.children.length){
  const center=new T.Box3().setFromObject(mag).getCenter(new T.Vector3());
  for(const child of mag.children)child.position.sub(center);
  mag.position.copy(center);root.add(mag);
 }
 root.children.sort((a,b)=>Number(!!b.isMesh)-Number(!!a.isMesh));
 if(!bits)armoryMeshes.set(key,root);
 // Combinations stay owned by their callers to avoid growing a permanent cache.
 else root.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=false;o.userData.sharedBattleMaterial=false;}});
 return root;
}
function buildGunMesh(weapon,skin='original',detailed=true,paint=''){
 const t=ARMORY.get(weapon.typeId),bits=weapon.attachments||0;
 const root=armoryTemplate(t,bits,detailed),model=bits?root:root.clone(true);
 if(skin!=='original'||paint){
  const palette=BATTLE_COSMETIC_PALETTES[battleCosmeticId(skin)];
  model.traverse(o=>{
   if(!o.isMesh||['Vidro','Ponto','Fio'].includes(o.name))return;
   if(o.userData.sharedBattleMaterial)o.material=o.material.clone();
   o.userData.sharedBattleMaterial=false;
   const i=opticLabels.has(o.name)?12:o.name==='Pente'?6:0;
   const color=paint?parseInt(paint.slice(i,i+6),16):i===6?palette.detail:palette.body;
   if(o.name==='Fixadores'||o.name==='Parafusos'||o.name==='Marcações')return;
   o.material.color.lerp(new THREE.Color(color),['Corpo','Pente','Mira','Coronha','Fuste','Lâmina','Chapa'].includes(o.name)?1:.69);
  });
 }
 return model;
}


function buildHealMesh(item,using=false){
 const g=new THREE.Group(),blue=item.id==='mini',kit=item.id==='medkit',gauze=item.id==='bandagem';
 function part(geo,color,x,y,z,metal=0){
  const m=new THREE.MeshStandardMaterial({color,roughness:metal?.32:.81,metalness:metal});
  if(armorTextures.relief&&!metal){m.normalMap=armorTextures.relief;m.normalScale.set(.25,.25);}
  const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;
 }
 const box=(w,h,d,c,x=0,y=0,z=0)=>part(FortzoneModels.roundedBox(w,h,d,.013),c,x,y,z);
 const cyl=(r,h,c,y=0,m=0)=>part(new THREE.CylinderGeometry(r,r,h,28),c,0,y,0,m);
 if(using&&kit){
  cyl(.016,.128,0xb3d6d7);cyl(.019,.012,0x325055,-.066);cyl(.007,.046,0xeceaea,.084);cyl(.024,.006,0x55937b,.107);cyl(.004,.024,0xc0bfbd,-.084,.7);
 }else if(using&&gauze){
  cyl(.042,.069,0xe9e6cd);cyl(.018,.070,0x796549);
 }else if(kit||gauze){
  box(.34,.207,.166,kit?0x4b5935:0x6f8054);
  for(const x of [-.127,.127])box(.028,.214,.175,0x303827,x);
  box(.205,.13,.028,kit?0x617144:0xd5cead,0,-.01,.087);
  if(kit){
   box(.122,.024,.035,0x262a22,0,.14);
   for(const x of [-.051,.051])box(.024,.055,.035,0x262a22,x,.123);
   box(.032,.10,.009,0xb32d22,0,-.01,.105);box(.10,.032,.009,0xb32d22,0,-.01,.105);
   box(.33,.009,.168,0x242c24,0,.076);
  }else{
   for(let i=0;i<4;i++)box(.145,.007,.006,0x4c5941,0,.026-i*.021,.104);
   g.scale.set(.59,.54,.4);
  }
 }else{
  const r=blue?.048:.058;
  cyl(r,.155,blue?0x1855aa:0xf1efe3);cyl(r+.001,.077,blue?0x368adf:0xf0812e);
  cyl(r*.76,.037,0xc8cbcc,.087);cyl(r*.9,.036,blue?0x123560:0xe7e6d7,.112);
  for(const y of [.10,.111,.122])cyl(r*.92,.004,0x979da0,y,.36);
  box(.044,.012,.005,0xffffff,0,0,r+.002);box(.012,.044,.005,0xffffff,0,0,r+.002);
 }
 return g;
}
function buildItemMesh(item) {
  if(item.kind==="resource")return FZ22Survival.mesh(item);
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
  if(item.kind==='ammo')return buildAmmoCase(item);
  if(item.kind==='attachment')return accessoryProp(item.id);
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
    if (typeof activeMapId === 'undefined') this.materialize();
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

    if(!pickupRingMaterials.has(item.colorHex)) pickupRingMaterials.set(item.colorHex,new THREE.MeshBasicMaterial({color:item.colorHex,transparent:true,opacity:0.5,side:THREE.DoubleSide,depthWrite:false}));
    const ring = new THREE.Mesh(pickupRingGeometry??=new THREE.RingGeometry(0.40,0.43,32),pickupRingMaterials.get(item.colorHex));
    ring.userData.sharedBattleGeometry=true;
    ring.userData.sharedBattleMaterial=true;
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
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
    if(!this.onDisplay){this.rarityRing.visible=d2<=20;if(!this.angle)this.angle=1+this.phase;}
    {
      if(this.detail){this.detail.visible=d2<144;this.proxy.visible=!this.detail.visible;}
      if(!this.placed){
        const gun=this.item.kind==='weapon',s=this.spin;
        if(this.detail){this.detail.visible=true;this.proxy.visible=false;}
        s.rotation.set(0,(gun?Math.PI/2:0)+(this.angle||0),gun?Math.PI/2:0,'YXZ');
        s.scale.setScalar(this.onDisplay?(gun?1.14:1.55):gun?1.12:['helmet','vest','backpack'].includes(this.item.kind)?1.05:1.3);
        this.group.updateWorldMatrix(true,true);
        const box=new THREE.Box3().setFromObject(s,true),mid=box.getCenter(new THREE.Vector3());
        s.position.x+=this.x-mid.x;s.position.y+=this.baseY-box.min.y+.006;s.position.z+=this.z-mid.z;
        this.placed=true;
      }
      return;
    }
    this.rarityRing.visible = d2 <= 25;
    if(this.detail){const near=d2<1024;this.detail.visible=near;this.proxy.visible=!near;}
    const fade = d2<=1225 ? 1 : Math.max(0,(40-Math.sqrt(d2))/5);
    this.spin.scale.setScalar(1.6*fade*fade*(3-2*fade));
    this.spin.position.y = this.item?.kind==='ammo'?.35+Math.sin(t*2+this.phase)*.047:1.1+Math.sin(t*2+this.phase)*.15;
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
  const pk=new Pickup(gameRef.scene,x,z,item,y);gameRef.pickups.push(pk);return pk;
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
    if(true){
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
    spawnLoot(gameRef, this.x + Math.sin(a) * 1.6, this.z + Math.cos(a) * 1.6, randomWeapon(1),groundAt(this.x+Math.sin(a)*1.6,this.z+Math.cos(a)*1.6,this.baseY));
    if (Math.random() < 0.65) {
      spawnPickup(gameRef, this.x - Math.sin(a) * 1.6, this.z - Math.cos(a) * 1.6, randomConsumable(),groundAt(this.x-Math.sin(a)*1.6,this.z-Math.cos(a)*1.6,this.baseY));
    }
    const gx=this.x+Math.cos(a)*1.5,gz=this.z-Math.sin(a)*1.5;spawnPickup(gameRef,gx,gz,makeGrenade(Math.floor(Math.random()*4)),groundAt(gx,gz,this.baseY));
    addMaterial('wood', 30);
  }
}

