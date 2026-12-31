// weapons.js — itens do jogo: armas (com raridade), curas, drops no chão e baús

const RARITIES = [
  { idx: 0, name: 'Comum',    color: '#9da3a8', colorHex: 0x9da3a8, mult: 1.0,  weight: 38 },
  { idx: 1, name: 'Incomum',  color: '#3ddc55', colorHex: 0x3ddc55, mult: 1.15, weight: 30 },
  { idx: 2, name: 'Raro',     color: '#3aa0ff', colorHex: 0x3aa0ff, mult: 1.3,  weight: 17 },
  { idx: 3, name: 'Épico',    color: '#b04ddb', colorHex: 0xb04ddb, mult: 1.5,  weight: 10 },
  { idx: 4, name: 'Lendário', color: '#ffa321', colorHex: 0xffa321, mult: 1.75, weight: 5 },
];

const WEAPON_CLASSES = [
  {id:'launcher',name:'Lançador',icon:'🚀',damage:80,fireRate:2.2,speed:35,spread:.008,len:1.1,life:5},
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
 ['rpg','RPG','launcher',1,80,2.2,1.1,0x687154,'launcher'],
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
 // 2.4.8: armas brancas do pacote enviado pelo jogador. Cada uma tem modelo
 // proprio em assets/costa/fz25melee.glb; o procedural fica de reserva.
 ['punhal','Punhal','melee',0,38,.46,.40,0x4a5a52,'knife'],
 ['facao','Facão','melee',0,46,.72,.62,0x5c6b63,'knife'],
 ['katana','Katana','melee',0,58,.68,.96,0x8d9aa6,'knife'],
 ['machado','Machado de incêndio','melee',0,62,.95,.78,0x7a4a32,'knife'],
 ['picareta','Picareta','melee',0,55,.98,.82,0x6a6f74,'knife'],
 ['pa','Pá','melee',0,48,.90,.92,0x7e8b93,'knife'],
 ['taco','Taco de beisebol','melee',0,44,.74,.82,0xb08a56,'knife'],
 ['cassetete','Cassetete','melee',0,34,.55,.58,0x30343a,'knife'],
 ['marreta','Marreta','melee',0,66,1.12,.42,0x59616a,'knife']
];
const WEAPON_TYPES=ARMORY_ROWS.map(([id,name,baseId,cap,damage,fireRate,len,finish,profile],voice)=>{
 const base=WEAPON_CLASSES.find(t=>t.id===baseId)||{icon:'⚔',speed:0,spread:.006};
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
 ['.300 Magnum',0x47543a,'sniper'],['Sinal',0xea4247,'flare'],['Foguetes',0x60734e,'rpg']
]){
 const type={label,tint};
 for(const id of models.split(' '))supplyTypes.set(id,type);
}
function compatibleAmmo(a,b){return supplyTypes.has(a)&&supplyTypes.get(a)===supplyTypes.get(b);}
// spawnLoot cria munição nova. Descartes e réplicas preservam o saldo.
const AMMO_PACK=60,AMMO_STACK=600;
function makeAmmo(id,count=id==='flare'?1:id==='rpg'?3:AMMO_PACK){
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
 if(pair){item.ammo=0;item.reload=0;item.looseMag=validParts(item,2)&&!g.training;}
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
 if(item.looseMag)spawnPickup(g,(x+ax)/2,(z+az)/2,makeAttachment('magazine'),ay);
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
 await carregarMelee25();
 await carregarArmas25();
 await carregarNpcs25();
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
 kar98:15,m24:15,sniper:15,win94:6,mosin:15,
 sks:15,vss:8,mini14:15,mk14:15,slr:15,qbu:15,
 smg:6,vector:6,bizon:6,mp5:6,p90:6,
 s686:0,s1897:0,escopeta:4,dbs:6,lmg:6,dp28:6,mg3:6,
 pistola:1,p1911:1,revolver:0,p18:1,r45:1,sawed:0,flare:0,deagle:1,
 pan:0,knife:0,karambit:0
});
const integralSight=Object.freeze({});
function opticID(bits){return opticIDs.find(id=>bits&attachmentBit(id));}
function sightPower(w){
 if(!w)return 0;
 const id=opticID(w.attachments);
 return id?opticPowers[id]:0;
}
const zoomStops=Object.freeze({2:[2],2.7:[2.7],3:[3],4:[4],6:[3,4,6],8:[4,6,8],15:[8,10,12,15]});
function opticSteps(w){return zoomStops[sightPower(w)]||[1];}
function makeAttachment(id){if(!attachmentBit(id))throw Error('invalid attachment');return {kind:'attachment',id,name:ARMORY_PARTS[id],icon:'⚙',color:'#69cbe0',colorHex:0x69cbe0,usesLeft:1};}
function attachmentBit(id){const i=partIDs.indexOf(id);return i<0?0:1<<i;}
function attachmentPlan(w,id){
 const bit=attachmentBit(id);
 if(!bit||w?.kind!=='weapon'||(w.attachments&bit))return null;
 const replaced=(bit&opticMask)?opticID(w.attachments):undefined;
 const bits=(w.attachments&~attachmentBit(replaced))|bit;
 return validParts(w,bits)?{bits,replaced}:null;
}
function validParts(w,bits){
 const t=ARMORY.get(w.typeId);
 if(!t||!Number.isInteger(bits)||bits<0||bits>=1<<partIDs.length)return false;
 if(!bits)return true;
 if(t.id==='rpg')return false;
 const sights=bits&opticMask;
 if(sights&(sights-1)||t.baseId==='melee'||t.profile==='signal')return false;
 if(sights){
  const id=opticID(bits);
  if(opticPowers[id]>opticLimit[t.id]||opticLimit[t.id]===1&&id!=='dot')return false;
 }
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
  // 2.4.8: com o pacote, as armas brancas passaram de 3 para 12. No sorteio
  // uniforme viraria quase um quarto do loot do mapa. Cada arma branca pesa
  // um terco de uma de fogo e a fatia fica nos ~9% que o jogo ja tinha.
  const peso = t => t.baseId === 'melee' ? .34 : 1;
  const soma = WEAPON_TYPES.reduce((s, t) => s + peso(t), 0);
  let v = Math.random() * soma, t = WEAPON_TYPES[WEAPON_TYPES.length - 1];
  for (const w of WEAPON_TYPES) { v -= peso(w); if (v <= 0) { t = w; break; } }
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
const BATTLE_BAG_CAPACITY=Object.freeze([5,19,24,29]);
const ARMOR_DURABILITY=Object.freeze({helmet:[0,80,150,230],vest:[0,200,220,250]});
const ARMOR_REDUCTION=Object.freeze([0,.30,.40,.55]);
function armorMax(kind,level){return ARMOR_DURABILITY[kind]?.[level]||0;}
function armorPercent(item){return item?Math.ceil(100*item.durability/armorMax(item.kind,item.level)):0;}
function absorbArmor(item,damage){const protectedHit=Math.min(Math.max(0,damage),item.durability);item.durability=Math.max(0,item.durability-protectedHit);return damage-protectedHit*ARMOR_REDUCTION[item.level];}
function makeBackpack(level){if(!Number.isInteger(level)||level<1||level>3)throw Error('invalid backpack');const colors=[0x73ad78,0x589ed9,0xcda84a];return {kind:'backpack',level,name:'Mochila '+level,icon:'🎒',colorHex:colors[level-1],color:'#'+colors[level-1].toString(16),usesLeft:1};}
// Same original geometry used in loot, wardrobe, inventory and gameplay.
// variante 1: alcas encostadas, para a mochila largada no chao. Ver buildPack.
function buildBackpackMesh(level,skin='original',noChao=false){return FortzoneModels.gear('backpack',level,skin,true,noChao?1:0);}
function makeArmor(kind,level,durability=armorMax(kind,level)){
 if(!['helmet','vest'].includes(kind)||![1,2,3].includes(level))throw Error('invalid armor');
 const colorHex=[0x829597,0x539ed9,0xad85dc][level-1];
 return {kind,level,durability:Math.max(0,Math.min(armorMax(kind,level),durability)),name:(kind==='helmet'?'Capacete':'Colete')+' nível '+level,icon:kind==='helmet'?'⛑':'🛡',colorHex,color:'#'+colorHex.toString(16),usesLeft:1};
}
function buildArmorMesh(item,skin='original'){return FortzoneModels.gear(item.kind,item.level,skin);}
function attachCharacterEquipment(char,kind,level,prefs={}){
 if(![1,2,3].includes(level))return null;
 const socket=kind==='helmet'?char.helmetMount:kind==='vest'?char.vestMount:kind==='backpack'?char.packMount:null;
 if(!socket)return null;
 // Numero fixo por personagem, sorteado uma vez, para variar o modelo do
 // equipamento entre jogadores do mesmo nivel e da mesma skin.
 char.__fzVariante??=Math.floor(Math.random()*997);
 const mesh=FortzoneModels.gear(kind,level,fortzoneGearSkin(prefs,kind,level),(char.pilot||!char.anatomical),char.__fzVariante);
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
// 2.4.8: armas brancas do pacote enviado pelo jogador. Elas entram no lugar
// do modelo procedural. Se o arquivo faltar ou vier torto, o procedural
// continua valendo e nada no jogo quebra.
const MELEE25=new Map();
const MELEE25_MAPA={
 pan:['ThirdPersonPan',.42],knife:['ThirdPersonKnife_01',.30],
 punhal:['ThirdPersonKnife_02',.40],facao:['ThirdPersonKnife_03',.62],
 katana:['ThirdPersonKatana_01',.96],machado:['ThirdPersonFireAxe',.78],
 picareta:['ThirdPersonPickAxe',.82],pa:['ThirdPersonShovel',.92],
 taco:['ThirdPersonBaseballBat',.82],cassetete:['ThirdPersonPoliceBaton_02',.58],
 marreta:['ThirdPersonHammer_01',.42]};
// A regra "cabo e a ponta fina" acerta em dez dos onze. A pa tem punho em D,
// mais grosso que o fio da lamina, e saia de cabeca para baixo -- o boneco
// segurava pela pa. Conferido um por um olhando os modelos.
const MELEE25_VIRA=new Set(['pa']);
// O jogo segura a arma branca pelo cabo: cabo descendo em -Y, cabeca em +Y,
// FZ_grip em y=-0,105. O pacote traz tudo deitado no eixo X, cada peca para
// um lado. Em vez de chutar, o cabo sai da propria malha: e a ponta fina.
function preparaMelee(no,comp,vira){
 const T=THREE,malhas=[];
 no.updateMatrixWorld(true);
 no.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position)malhas.push(o);});
 if(!malhas.length)return null;
 const pts=[];
 for(const m of malhas){
  const pos=m.geometry.attributes.position,v=new T.Vector3();
  for(let i=0;i<pos.count;i++)pts.push(v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).clone());
 }
 const caixa=new T.Box3().setFromPoints(pts),tam=caixa.getSize(new T.Vector3());
 const eixo=tam.x>=tam.y&&tam.x>=tam.z?'x':tam.y>=tam.z?'y':'z';
 const outros=['x','y','z'].filter(k=>k!==eixo);
 const L=tam[eixo],ini=caixa.min[eixo];
 if(!(L>1e-6))return null;
 // Espessura fatia a fatia ao longo do comprimento.
 const N=24,menor=new Array(N).fill(Infinity),maior=new Array(N).fill(-Infinity);
 for(const q of pts){
  const k=Math.min(N-1,Math.max(0,Math.floor((q[eixo]-ini)/L*N)));
  for(const o of outros){if(q[o]<menor[k])menor[k]=q[o];if(q[o]>maior[k])maior[k]=q[o];}
 }
 const grossura=menor.map((m,k)=>maior[k]>m?maior[k]-m:0),pico=Math.max(...grossura);
 const soma=(v)=>v.reduce((s,x)=>s+x,0);
 const caboNoInicio=(soma(grossura.slice(0,6))<soma(grossura.slice(-6)))!==!!vira;
 let nCabo=0;
 for(let i=0;i<N;i++){const k=caboNoInicio?i:N-1-i;if(grossura[k]>pico*.42)break;nCabo++;}
 const fracCabo=Math.max(1,Math.min(N-2,nCabo))/N;
 // Base: eixo fino vira X (espessura da lamina), cabo->cabeca vira +Y.
 const V3=k=>new T.Vector3(+(k==='x'),+(k==='y'),+(k==='z'));
 const eY=V3(eixo).multiplyScalar(caboNoInicio?1:-1);
 const fino=tam[outros[0]]<=tam[outros[1]]?outros[0]:outros[1];
 const eX=V3(fino),eZ=V3(outros[0]===fino?outros[1]:outros[0]);
 if(new T.Vector3().crossVectors(eX,eY).dot(eZ)<0)eZ.negate();
 const R=new T.Matrix4().makeBasis(eX,eY,eZ).transpose();
 const esc=comp/L,M=new T.Matrix4().makeScale(esc,esc,esc).multiply(R);
 const limite=ini+(caboNoInicio?fracCabo*L:L-fracCabo*L);
 const q=new T.Vector3();let yMin=Infinity,cx=0,cz=0,n=0;
 for(const ponto of pts){
  q.copy(ponto).applyMatrix4(M);
  if(q.y<yMin)yMin=q.y;
  if(caboNoInicio?ponto[eixo]<=limite:ponto[eixo]>=limite){cx+=q.x;cz+=q.z;n++;}
 }
 if(!n){n=1;cx=cz=0;}
 // A mao fecha um pouco acima da ponta do cabo.
 const alvo=-.105-Math.min(.115,fracCabo*comp*.55);
 const B=new T.Matrix4().makeTranslation(-cx/n,alvo-yMin,-cz/n).multiply(M);
 return malhas.map(m=>({geometry:m.geometry,material:m.material,
  transform:B.clone().multiply(m.matrixWorld)}));
}
async function carregarMelee25(){
 if(typeof BattleGLTF==='undefined')return false;
 let cena;
 try{cena=(await new BattleGLTF.GLTFLoader().loadAsync('assets/costa/fz25melee.glb')).scene;}
 catch(e){console.warn('Armas brancas 3D indisponiveis, usando as procedurais',e);return false;}
 cena.updateMatrixWorld(true);
 const porNome=new Map();cena.traverse(o=>{if(o.name)porNome.set(o.name,o);});
 for(const [id,[nome,comp]] of Object.entries(MELEE25_MAPA)){
  const no=porNome.get(nome);if(!no)continue;
  let peças=null;try{peças=preparaMelee(no,comp,MELEE25_VIRA.has(id));}catch(e){console.warn('Arma branca '+id+':',e);}
  if(peças&&peças.length)MELEE25.set(id,peças);
 }
 armoryMeshes.clear();armoryPartsCache.clear();
 return MELEE25.size>0;
}
/* 2.4.8: armas de fogo do mesmo pacote das brancas.

   Dezoito modelos entram no lugar do desenho em codigo das armas que o
   jogo ja tinha, uma a uma. O que NAO muda e o esqueleto: FZ_grip,
   FZ_support, FZ_butt, FZ_muzzle e FZ_magazine continuam onde o
   procedural os pos, porque e por eles que a mao agarra, o ombro encosta
   e o fogacho sai. Trocar so a casca deixa tudo isso de pe.

   No pacote toda arma vem com o cano para -X, de pe em +Y e chata em Z.
   O jogo quer o cano em +Z, entao e um quarto de volta em Y. A escala sai
   do comprimento do modelo procedural, para a boca cair no FZ_muzzle que
   ja existe.

   Com acessorio montado (mira, supressor, punho) fica o procedural: os
   acessorios sao construidos em cima dele e nao teriam onde encaixar na
   casca nova. */
const ARMAS25=new Map();
const ARMAS25_MAPA={
 akm:'ThirdPersonAK47', scar:'ThirdPersonSCARL', fuzil:'ThirdPersonM4A1',
 g36:'G36', m762:'AN94', aug:'ThirdPersonGROZA', lmg:'M249',
 sniper:'ThirdPersonAWP', kar98:'ThirdPersonKAR98K', m24:'ThirdPersonM24',
 mk14:'ThirdPersonM14', escopeta:'ThirdPersonM1014', s1897:'ThirdPersonM1873',
 revolver:'ThirdPersonM1917', deagle:'ThirdPersonDesertEagle',
 p18:'ThirdPersonG18', pistola:'ThirdPersonM9', smg:'ThirdPersonMiniUzi',
 /* 2.4.8: estas vinte e duas continuavam com o corpo desenhado em codigo --
    eram as unicas armas "antigas" que sobravam no jogo. O pacote tem
    dezenove modelos e o arsenal tem quarenta e uma armas de fogo, entao cada
    uma pega o modelo da sua familia: o que se repete e a casca, enquanto
    cano, pente, coronha, calibre e recuo seguem sendo os da arma. Vale mais
    um M14 bem feito em quatro fuzis de precisao do que quatro caixas de
    poligono. 2.5: a besta saiu do jogo (nao ha nada parecido no pacote) e a
    sinalizadora virou um revolver de plastico laranja, como as de verdade. */
 m16:'ThirdPersonM4A1', famas:'ThirdPersonGROZA', ace:'AN94',
 win94:'ThirdPersonKAR98K', mosin:'ThirdPersonKAR98K', sks:'ThirdPersonM14',
 vss:'ThirdPersonM14', mini14:'ThirdPersonM14', slr:'ThirdPersonM82B',
 qbu:'ThirdPersonGROZA', vector:'ThirdPersonMiniUzi', bizon:'ThirdPersonMiniUzi',
 mp5:'ThirdPersonMiniUzi', p90:'ThirdPersonMiniUzi', s686:'ThirdPersonM1873',
 sawed:'ThirdPersonM1873', dbs:'ThirdPersonM1014', dp28:'M249', mg3:'M249',
 p1911:'ThirdPersonM9', r45:'ThirdPersonM1917', flare:'ThirdPersonM1917'};

/* 2.4.8: tres modelos do pacote ja vem com luneta montada no proprio corpo:
   AWP, Kar98k e M24. Era luneta de enfeite -- parte da malha da arma, sem
   relacao nenhuma com a mira que o jogador equipa. A arma nascia com luneta
   mesmo sem acessorio, e quem montava uma mira ganhava uma segunda luneta
   por cima da primeira. Aqui a luneta e cortada fora no carregamento, e a
   arma passa a mostrar so a mira que estiver equipada: sem acessorio, so
   o ferro do modelo; com mira, a mira.
   O numero e a altura do corte medida em cada modelo, como fracao da altura
   total dele (0 no ponto mais baixo, 1 no mais alto). Conferido olhando os
   tres renderizados de lado: abaixo da linha fica receptor, ferrolho e alca
   de ferro; acima, so a luneta, os aneis e os botoes dela. Os outros quinze
   modelos nao tem luneta e nao entram nesta lista. */
const ARMAS25_LUNETA={sniper:.653,kar98:.849,m24:.620,
 // win94 e mosin vestem o mesmo Kar98k, entao levam o mesmo corte.
 win94:.849,mosin:.849,
 // A M82B tambem vem com luneta; so a slr a usa.
 slr:.779};

/* Separa de uma malha os triangulos que estao inteiros acima de yc. Three
   guarda os vertices num vetor plano, entao e mais simples montar duas malhas
   novas do que recortar a original. Triangulo que cruza a linha fica no corpo:
   na duvida sobra material, que e melhor do que abrir buraco na arma. */
function cortaAcima(geom,m,yc){
 const T=THREE,pos=geom.attributes.position,nor=geom.attributes.normal,uv=geom.attributes.uv;
 const idx=geom.index?geom.index.array:null,n=idx?idx.length:pos.count;
 const p=new T.Vector3(),alto=[],baixo=[];
 for(let t=0;t<n;t+=3){
  const a=idx?idx[t]:t,b=idx?idx[t+1]:t+1,c=idx?idx[t+2]:t+2;
  let acima=true;
  for(const v of [a,b,c]){p.fromBufferAttribute(pos,v).applyMatrix4(m);if(p.y<yc){acima=false;break;}}
  (acima?alto:baixo).push(a,b,c);
 }
 if(!alto.length||!baixo.length)return null;
 const monta=lista=>{
  const g=new T.BufferGeometry(),mapa=new Map(),P=[],N=[],U=[],I=[];
  for(const v of lista){
   let k=mapa.get(v);
   if(k===undefined){k=P.length/3;mapa.set(v,k);
    P.push(pos.getX(v),pos.getY(v),pos.getZ(v));
    if(nor)N.push(nor.getX(v),nor.getY(v),nor.getZ(v));
    if(uv)U.push(uv.getX(v),uv.getY(v));}
   I.push(k);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setIndex(I);return g;
 };
 return {baixo:monta(baixo),cima:monta(alto)};
}

function preparaArma(no,corteLuneta){
 const T=THREE;
 no.updateMatrixWorld(true);
 let pecas=[];
 // Um quarto de volta em Y: o cano do pacote (-X) passa a apontar para +Z.
 const giro=new T.Matrix4().makeRotationY(Math.PI/2);
 no.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position)
  pecas.push({geometry:o.geometry,material:o.material,m:giro.clone().multiply(o.matrixWorld)});});
 if(!pecas.length)throw Error('sem malha');
 // Caixa ja girada, mais a linha do cano: a fatia mais fina da ponta.
 const p=new T.Vector3();
 let zMin=Infinity,zMax=-Infinity,xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity;
 for(const q of pecas){const a=q.geometry.attributes.position;
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(q.m);
   if(p.z<zMin)zMin=p.z;if(p.z>zMax)zMax=p.z;
   if(p.x<xMin)xMin=p.x;if(p.x>xMax)xMax=p.x;
   if(p.y<yMin)yMin=p.y;if(p.y>yMax)yMax=p.y;}}
 // Corte da luneta de fabrica, e nova medida: comprimento, meio e linha do
 // cano tem de sair do corpo sozinho, senao a luneta puxava a conta para cima
 // e a arma inteira entrava torta na mao do boneco.
 let luneta=null;
 if(corteLuneta>0&&corteLuneta<1&&yMax>yMin){
  const yc=yMin+(yMax-yMin)*corteLuneta,corpo=[],altas=[];
  for(const q of pecas){
   const par=cortaAcima(q.geometry,q.m,yc);
   if(!par){corpo.push(q);continue;}
   corpo.push({geometry:par.baixo,material:q.material,m:q.m});
   altas.push({geometry:par.cima,material:q.material,m:q.m});
  }
  if(altas.length){
   pecas=corpo;luneta=altas;
   zMin=Infinity;zMax=-Infinity;xMin=Infinity;xMax=-Infinity;yMin=Infinity;yMax=-Infinity;
   for(const q of pecas){const a=q.geometry.attributes.position;
    for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(q.m);
     if(p.z<zMin)zMin=p.z;if(p.z>zMax)zMax=p.z;
     if(p.x<xMin)xMin=p.x;if(p.x>xMax)xMax=p.x;
     if(p.y<yMin)yMin=p.y;if(p.y>yMax)yMax=p.y;}}
  }
 }
 const comp=zMax-zMin;
 if(!(comp>0))throw Error('sem comprimento');
 // Altura do cano: media de Y no ultimo decimo do comprimento, onde so ha cano.
 let soma=0,n=0;
 for(const q of pecas){const a=q.geometry.attributes.position;
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(q.m);
   if(p.z>zMax-comp*.1){soma+=p.y;n++;}}}
 const yCano=n?soma/n:(yMin+yMax)/2;
 const f=FICHA25[no.name],pente=[],move=[];
 if(f&&(f.pente||f.move||f.tira)){
  const cx=new T.Box3(new T.Vector3(xMin,yMin,zMin),new T.Vector3(xMax,yMax,zMax)),corpo=[];
  for(const q of pecas){
   // `tira` e peca que veio solta no ar no modelo (a alca da M249): nao entra.
   const r=ilhasNaJanela(q,cx,[f.pente,f.move,f.tira]);
   if(r.corpo)corpo.push(r.corpo);if(r.partes[0])pente.push(r.partes[0]);if(r.partes[1])move.push(r.partes[1]);
  }
  pecas=corpo;
 }
 return {nome:no.name,pecas,luneta,pente:pente.length?pente:null,move:move.length?move:null,
  comp,alt:yMax-yMin,larg:xMax-xMin,zMin,yMin,zMax,yCano,meioX:(xMin+xMax)/2};
}

async function carregarArmas25(){
 if(typeof BattleGLTF==='undefined')return false;
 let cena;
 try{cena=(await new BattleGLTF.GLTFLoader().loadAsync('assets/costa/fz25armas.glb')).scene;}
 catch(e){console.warn('Armas de fogo 3D indisponiveis, usando as procedurais',e);return false;}
 cena.updateMatrixWorld(true);
 const porNome=new Map();cena.traverse(o=>{if(o.name)porNome.set(o.name,o);});
 for(const [id,nome] of Object.entries(ARMAS25_MAPA)){
  const no=porNome.get(nome);if(!no)continue;
  try{ARMAS25.set(id,preparaArma(no,ARMAS25_LUNETA[id]));}catch(e){console.warn('Arma '+id+':',e);}
 }
 armoryMeshes.clear();armoryPartsCache.clear();
 // Monta os dezoito agora, ainda no carregamento. Montar na hora em que a
 // arma aparece pela primeira vez na partida custava um quadro de 136 ms;
 // aqui o custo cai num lugar onde ja se espera.
 for(const id of ARMAS25.keys()){
  const t=ARMORY.get(id);if(!t)continue;
  for(const detalhe of [true,false]){
   try{armoryTemplate(t,0,detalhe);}catch(e){console.warn('Arma '+id+' (pre-montagem):',e);}
  }
 }
 return ARMAS25.size>0;
}

/* 2.5: a ficha de cada modelo do pacote, medida nele mesmo.
   Ate aqui o modelo novo era esticado ate caber na caixa da arma desenhada em
   codigo e as maos continuavam indo aos encaixes DELA. No M4 o encaixe do
   punho caia na coronha e o da mao de apoio no pente; por isso a arma parecia
   boiar ao lado das maos em quase todo o arsenal.
   Agora manda o modelo. As coordenadas sao fracoes dele, olhando de lado:
   u vai da soleira (0) a boca (1) e v do ponto mais baixo (0) ao mais alto (1).
     comp   comprimento no jogo, em metros
     punho  meio da palma da mao que atira
     apoio  onde a outra mao segura, na face de baixo do guarda-mao
     pente  janela [u0,u1,v0,v1]: as ilhas da malha que cabem inteiras nela
            sao o carregador, que sai da arma na recarga
     move   janela da peca que recua no tiro (ferrolho, alavanca) e o curso dela
     cabo   carregador que mora dentro do punho e nao aparece no modelo:
            [u,v] do meio, largura e altura, desenhado para aparecer ao sair
     trilho u onde a mira equipada assenta
     vista  quanto a arma ocupa em primeira pessoa */
const FICHA25={
 ThirdPersonAK47:{comp:.89,punho:[.289,.50],apoio:[.66,.71],pente:[.42,.62,-.01,.755],trilho:.44},
 ThirdPersonSCARL:{comp:.86,punho:[.339,.30],apoio:[.68,.575],pente:[.44,.58,-.01,.50],trilho:.50},
 ThirdPersonM4A1:{comp:.82,punho:[.242,.33],apoio:[.61,.625],pente:[.36,.50,-.01,.48],trilho:.38},
 G36:{comp:.93,punho:[.289,.315],apoio:[.66,.55],pente:[.40,.545,-.01,.48],trilho:.50},
 AN94:{comp:.93,punho:[.281,.50],apoio:[.61,.69],pente:[.40,.56,-.01,.69],trilho:.44},
 ThirdPersonGROZA:{comp:.72,punho:[.477,.425],apoio:[.70,.625],pente:[.22,.43,-.01,.62],trilho:.50},
 M249:{comp:1.02,punho:[.33,.30],apoio:[.60,.46],pente:[.42,.54,-.01,.53],tira:[.50,.66,.74,1.02],trilho:.42},
 ThirdPersonAWP:{comp:1.24,punho:[.205,.33],apoio:[.48,.65],pente:[.28,.36,.19,.62],move:[.24,.27,.42,.59,.05],trilho:.33},
 ThirdPersonKAR98K:{comp:1.14,punho:[.245,.52],apoio:[.52,.67],move:[.28,.44,.66,.96,.07],trilho:.47},
 ThirdPersonM24:{comp:1.12,punho:[.242,.44],apoio:[.53,.66],move:[.29,.33,.56,.91,.06],trilho:.42},
 ThirdPersonM14:{comp:1.02,punho:[.266,.29],apoio:[.63,.575],pente:[.40,.49,-.01,.58],trilho:.56},
 ThirdPersonM1014:{comp:1.02,punho:[.305,.33],apoio:[.64,.58],trilho:.45},
 ThirdPersonM1873:{comp:.60,punho:[.088,.53],apoio:[.66,.60],trilho:.45},
 ThirdPersonM1917:{comp:.31,punho:[.10,.38],apoio:[.10,.30],trilho:.45,vista:.72},
 ThirdPersonDesertEagle:{comp:.30,punho:[.20,.34],apoio:[.20,.26],move:[.02,.90,.71,1.01,.17],cabo:[.215,.30,.155,.56],trilho:.50,vista:.72},
 ThirdPersonG18:{comp:.235,punho:[.183,.42],apoio:[.183,.30],pente:[0,.32,-.01,.06],move:[0,1.01,.725,1.01,.18],cabo:[.18,.31,.17,.56],trilho:.45,vista:.78},
 ThirdPersonM9:{comp:.26,punho:[.146,.42],apoio:[.146,.30],cabo:[.155,.34,.12,.60],trilho:.45,vista:.78},
 ThirdPersonMiniUzi:{comp:.31,punho:[.354,.42],apoio:[.80,.72],pente:[.26,.47,-.01,.17],cabo:[.365,.30,.13,.46],trilho:.45,vista:.66},
 ThirdPersonM82B:{comp:1.26,punho:[.23,.22],apoio:[.53,.58],pente:[.30,.43,.10,.47],trilho:.40}
};

/* Agrupa os triangulos de uma malha em ilhas (partes que nao se tocam) e
   devolve as que cabem na janela [u0,u1,v0,v1]. O modelo inteiro vem numa
   malha so, mas o pente, o ferrolho e o corpo foram modelados separados. */
function ilhasNaJanela(q,cx,janelas){
 const T=THREE,a=q.geometry.attributes.position,idx=q.geometry.index?.array,n=idx?idx.length:a.count;
 const comp=cx.max.z-cx.min.z,alt=cx.max.y-cx.min.y,p=new T.Vector3();
 const pts=new Float32Array(a.count*2),pai=[],rep=new Int32Array(a.count),chave=new Map();
 const raiz=x=>{while(pai[x]!==x)x=pai[x]=pai[pai[x]];return x;};
 for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i).applyMatrix4(q.m);
  pts[2*i]=(p.z-cx.min.z)/comp;pts[2*i+1]=(p.y-cx.min.y)/alt;
  const k=Math.round(p.x/comp*3000)+','+Math.round(p.y/comp*3000)+','+Math.round(p.z/comp*3000);
  let c=chave.get(k);if(c===undefined){c=pai.length;chave.set(k,c);pai.push(c);}rep[i]=c;
 }
 const v=t=>idx?idx[t]:t;
 for(let t=0;t<n;t+=3){const r=raiz(rep[v(t)]);pai[raiz(rep[v(t+1)])]=r;pai[raiz(rep[v(t+2)])]=raiz(r);}
 const ilha=new Map();
 for(let t=0;t<n;t+=3){
  const r=raiz(rep[v(t)]);let o=ilha.get(r);if(!o)ilha.set(r,o={u0:9,u1:-9,v0:9,v1:-9,t:[]});
  o.t.push(t);
  for(let j=0;j<3;j++){const i=v(t+j),x=pts[2*i],y=pts[2*i+1];if(x<o.u0)o.u0=x;if(x>o.u1)o.u1=x;if(y<o.v0)o.v0=y;if(y>o.v1)o.v1=y;}
 }
 const sai=janelas.map(()=>[]),fica=[];
 for(const o of ilha.values()){
  const k=janelas.findIndex(j=>j&&o.u0>=j[0]&&o.u1<=j[1]&&o.v0>=j[2]&&o.v1<=j[3]);
  (k<0?fica:sai[k]).push(...o.t);
 }
 const monta=lista=>{
  if(!lista.length)return null;
  const g=new T.BufferGeometry(),I=[];
  for(const [nome,at] of Object.entries(q.geometry.attributes))g.setAttribute(nome,at);
  for(const t of lista)I.push(v(t),v(t+1),v(t+2));
  g.setIndex(I);
  // As partes dividem os vertices com o corpo, entao a caixa e a esfera
  // calculadas por elas mesmas seriam as da arma inteira. Medidas a mao.
  const caixa=new T.Box3();for(const i of I)caixa.expandByPoint(p.fromBufferAttribute(a,i));
  g.boundingBox=caixa;g.boundingSphere=caixa.getBoundingSphere(new T.Sphere());
  return {geometry:g,material:q.material,m:q.m};
 };
 return {corpo:monta(fica),partes:sai.map(monta)};
}

/* O pacote tem dezenove modelos para quarenta e uma armas. As que dividem o
   modelo ganham tamanho e acabamento proprios, para nao parecerem a mesma:
   [fator de comprimento, cor do acabamento]. */
const VAR25={m16:[1.10,0x9fb0a4],famas:[1.04,0xc9c0a8],qbu:[1.08,0x7fa395],ace:[.96,0xb5a07f],win94:[.93,0xd7b98c],mosin:[1.04,0xb98a6c],
 sks:[1.03,0xc7a27e],vss:[.92,0x8ea08f],mini14:[.96,0xc2b59b],vector:[.94,0x86b0ae],bizon:[1.18,0xb99a93],mp5:[1.12,0x9aa6b8],p90:[1.06,0xcbb878],
 s686:[1.18,0xe0b48c],sawed:[.80,0xc99a86],dbs:[.95,0x8fb0a2],dp28:[1.05,0xb7ba8d],mg3:[1.08,0x9fabb8],p1911:[1.03,0xc69f72],r45:[.94,0xd6bd8d],flare:[.86,0xf2611c,true]};
const acabados25=new Map();
function acabamento25(m,cor,liso){
 const k=m.uuid+cor;if(acabados25.has(k))return acabados25.get(k);
 // clone() mantem a textura; so a cor que multiplica muda.
 const c=m.clone();
 if(liso){c.map=null;c.color.set(cor).convertSRGBToLinear();c.metalness=.04;c.roughness=.5;}
 else c.color.multiply(new THREE.Color(cor)).multiplyScalar(1.45);
 acabados25.set(k,c);return c;
}
/* Troca a casca do modelo procedural pela do pacote. Devolve true se trocou. */
function vesteArma25(root,t){
 const d=ARMAS25.get(t.id),f=d&&FICHA25[d.nome];if(!f)return false;
 const T=THREE;
 // A casca velha e toda malha filha direta do root. O acessorio montado --
 // luneta, ponto vermelho, punho dianteiro, supressor -- fica: ele vem
 // marcado em fzAcessorio la no nascimento da peca.
 const casca=root.children.filter(o=>o.isMesh&&!o.userData.fzAcessorio);
 const acessorios=root.children.filter(o=>o.isMesh&&o.userData.fzAcessorio);
 if(!casca.length)return false;
 for(const o of casca)root.remove(o);
 const comp=f.comp*(VAR25[t.id]?.[0]||1),k=comp/d.comp,Y=v=>-.105+(v-f.punho[1])*d.alt*k,Z=u=>(u-f.punho[0])*comp;
 // O punho do modelo cai na origem da mao; o resto vem junto, em escala.
 const base=new T.Matrix4().makeTranslation(-d.meioX*k,Y(0)-d.yMin*k,Z(0)-d.zMin*k)
  .multiply(new T.Matrix4().makeScale(k,k,k));
 const prende=(q,pai,nome)=>{
  const o=new T.Mesh(q.geometry,q.material);
  o.name=nome;o.userData.fzImportado=o.userData.sharedBattleGeometry=o.userData.sharedBattleMaterial=true;o.castShadow=true;
  o.applyMatrix4(base.clone().multiply(q.m));pai.add(o);
  // Metros por unidade da malha, para a estampa ter o mesmo tamanho em todas.
  o.userData.passo=o.scale.x;
  if(q.material.map&&VAR25[t.id]?.[1]!==undefined){o.material=acabamento25(q.material,VAR25[t.id][1],VAR25[t.id][2]);}
  return o;
 };
 for(const q of d.pecas)prende(q,root,'Arma');
 const mag=root.getObjectByName('FZ_magazine');
 if(mag){
  for(const o of [...mag.children]){mag.remove(o);o.geometry?.dispose();}
  mag.position.set(0,0,0);mag.rotation.set(0,0,0);
  for(const q of d.pente||[])prende(q,mag,'Pente');
  if(f.cabo){
   // Carregador de pistola: fica escondido dentro do cabo ate ser puxado.
   const [u,v,larg,alto]=f.cabo,o=new T.Mesh(new T.BoxGeometry(d.larg*k*.42,alto*d.alt*k,larg*comp),PENTE25);
   o.name='Pente';o.userData.fzImportado=o.userData.sharedBattleGeometry=o.userData.sharedBattleMaterial=true;o.position.set(0,Y(v),Z(u));o.rotation.x=-.13;mag.add(o);
  }
 }
 if(d.move){
  const g=new T.Group();g.name='FZ_ferrolho';g.userData.curso=f.move[4]*comp;g.userData.z=Z((f.move[0]+f.move[1])/2);root.add(g);
  for(const q of d.move)prende(q,g,'Arma');
 }
 // Encaixes: maos, soleira e boca saem do proprio modelo.
 const poe=(nome,y,z)=>{const o=root.getObjectByName(nome);if(o)o.position.set(0,y,z);};
 const yCano=Y((d.yCano-d.yMin)/d.alt),punhoFrente=acessorios.some(o=>o.name==='Punho');
 poe('FZ_grip',-.105,0);
 poe('FZ_support',Y(f.apoio[1])-(punhoFrente?.062:0),Z(f.apoio[0]));
 poe('FZ_butt',yCano-.03,Z(0));
 const abafado=acessorios.find(o=>o.name==='Bocal');
 poe('FZ_muzzle',yCano,Z(1)+(abafado?.17:.012));
 /* Acessorio: cada um vai para o lugar dele no modelo. O supressor alinha com
    o cano e comeca na boca; o punho dianteiro encosta embaixo do guarda-mao;
    a mira desce ate tocar o que houver embaixo dela no trilho. */
 for(const o of acessorios)o.geometry.computeBoundingBox();
 for(const o of acessorios){
  const b=o.geometry.boundingBox;
  if(o.name==='Bocal'||o.name==='Colar')o.position.set(0,yCano-(abafado.geometry.boundingBox.min.y+abafado.geometry.boundingBox.max.y)/2,Z(1)-.03-abafado.geometry.boundingBox.min.z);
  else if(o.name==='Punho')o.position.set(0,Y(f.apoio[1])-b.max.y+.012,Z(f.apoio[0])-(b.min.z+b.max.z)/2);
 }
 const mira=acessorios.filter(o=>!['Bocal','Colar','Punho'].includes(o.name));
 if(mira.length){
  const cx=new T.Box3();for(const o of mira)cx.union(o.geometry.boundingBox);
  const pe=mira.find(o=>o.name==='Base óptica')||mira[0],bp=pe.geometry.boundingBox;
  const zPe=(bp.min.z+bp.max.z)/2,dz=Z(f.trilho)-zPe,meia=Math.max(.02,(bp.max.z-bp.min.z)/2);
  let teto=-Infinity;const v=new T.Vector3();
  for(const o of root.children){
   if(!o.userData.fzImportado)continue;
   const pos=o.geometry.attributes.position,ix=o.geometry.index?.array,n=ix?ix.length:pos.count;
   for(let i=0;i<n;i++){v.fromBufferAttribute(pos,ix?ix[i]:i).applyMatrix4(o.matrix);if(Math.abs(v.z-zPe-dz)<meia+.015&&v.y>teto)teto=v.y;}
  }
  if(Number.isFinite(teto))for(const o of mira)o.position.set(0,teto-bp.min.y-.006,dz);
 }
 root.userData.importedWeapon=t.id;root.userData.vista=f.vista||.6;root.userData.curta=f.comp<.35;
 return true;
}
const PENTE25=new THREE.MeshStandardMaterial({color:0x23262a,roughness:.55,metalness:.6});
PENTE25.name='Pente';

function meleeImportado(t,bits,detail){
 const T=THREE,root=new T.Group();
 root.name=t.name;root.userData.importedWeapon=detail?t.id:null;root.userData.melee=true;
 for(const p of MELEE25.get(t.id)){
  const o=new T.Mesh(p.geometry,p.material);
  o.name='Lâmina';o.userData.fzImportado=true;o.castShadow=true;
  o.applyMatrix4(p.transform);root.add(o);
 }
 // Encaixes que o resto do jogo procura pelo nome.
 for(const [nome,y,z] of [['FZ_grip',-.105,0],['FZ_support',-.04,.02]]){
  const a=new T.Object3D();a.name=nome;a.position.set(0,y,z);root.add(a);
 }
 const mag=new T.Group();mag.name='FZ_magazine';root.add(mag);
 root.userData.parts=new Map();
 return root;
}
function armoryTemplate(t,bits,detail){
 if(t.id==='rpg')return FZ311Assets.model('rpg')||(()=>{throw Error('Modelo RPG indisponível')})();
 const key=[t.id,bits,detail].join('/');
 if(armoryMeshes.has(key))return armoryMeshes.get(key);
 if(MELEE25.has(t.id)){const m=meleeImportado(t,bits,detail);armoryMeshes.set(key,m);return m;}
 const T=THREE,root=new T.Group(),parts=new Map(),{id,profile:p,baseId:c}=t;
 const compact=c==='pistola'||c==='revolver'||p==='short',bull=p==='bull'||p==='top';
 const paint=t.finish,black=0x202328,steel=0x434c54,light=0x899298,bronze=0xb4894e;
 root.name=t.name;root.userData.importedWeapon=detail?t.id:null;
 root.userData.melee=c==='melee';
 const mag=new T.Group();mag.name='FZ_magazine';
 function socket(name,y,z){const a=new T.Object3D();a.name=name;a.position.set(0,y,z);root.add(a);}
 /* 2.4.8: 'acessorio' marca as pecas que vem do que o jogador equipou --
    luneta, ponto vermelho, punho dianteiro, supressor -- e nao do corpo da
    arma. Precisa ser dito aqui, no nascimento da peca, e nao pelo rotulo:
    'Mira' serve tanto a luneta montada quanto a mira de ferro de fabrica, e
    separar as duas pelo nome daria na mesma confusao de sempre. Quem usa
    isso e vesteArma25: ao trocar o corpo procedural pelo modelo do pacote,
    o corpo sai e o acessorio fica. */
 let acessorio=false;
 function add(label,color,g,x,y,z,rx=0,ry=0,rz=0){
  const k=label+'/'+color+(acessorio?'/acc':'');
  if(!parts.has(k))parts.set(k,{label,color,acessorio,pos:[],uv:[],nor:[],idx:[]});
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
   // 2.4.6: a pistola so tinha um pino na frente e dois atras. Agora a massa
   // tem ponto branco e a alca tem entalhe, que e como se mira de verdade.
   box('Massa',black,.013,.018,.026,.085,front-.045);
   box('Ponto',0xf0efe6,.005,.006,.006,.092,front-.045);
   for(const x of [-.023,.023])box('Alça',black,.014,.024,.034,.085,-.02,x);
   box('Alça',black,.054,.009,.03,.078,-.02);
   if(detail){
    // Trilho de acessorio sob o guarda-po e a garra extratora.
    if(p==='slide')for(let j=0;j<4;j++)box('Trilho',steel,.03,.006,.013,.013,front-.078+j*.019);
    if(p==='slide'||p==='drum')box('Janela',black,.004,.019,.042,.052,front-.11,.036);
    // Base do carregador, que antes terminava cortada rente ao punho.
    if(p!=='short'&&p!=='signal'&&p!=='drum')
     box('Base do pente',black,.057,.013,.072,extended?-.262:-.208,-.028);
   }
  }else{
   const wide=c==='lmg',wood=['wood','lever','pump','pair','slim'].includes(p),hand=front*(wood?.61:.75);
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
   // 2.4.6: nas armas de trilho a caixa de mecanismo seguia lisa ate o cano,
   // sem guarda-mao, e a arma lia como uma peca so. Um tubo de polimero em
   // volta do cano quebra o corpo e e o que um fuzil tem de verdade.
   if(!wood&&p!=='disk'&&p!=='pump'&&p!=='pair'&&p!=='lever'){
    const z0=hand-.055,z1=z0+(front-z0)*.52;
    tube('Fuste',black,wide?.041:.035,z1-z0,.021,(z0+z1)/2);
    if(detail){
     tube('Colar',steel,wide?.043:.037,.007,.021,z0+.006);
     tube('Colar',steel,wide?.043:.037,.007,.021,z1-.006);
     // Seis estrias em volta do tubo, cada uma no seu angulo.
     for(let j=0;j<6;j++){
      const ang=j*Math.PI/3+.26,raio=wide?.042:.036;
      add('Fuste',black,new T.BoxGeometry(.007,.009,(z1-z0)*.76),Math.sin(ang)*raio,.021+Math.cos(ang)*raio,(z0+z1)/2,0,0,-ang);
     }
    }
   }
   if(p==='pair'||p==='pump'||p==='lever'||id==='dbs')tube('Inferior',black,.019,front-.15,-.021,(front+.15)/2);
   if(wood||p==='curve'||p==='pump')wall('Fuste',paint,.082,[[.145,-.043],[.16,.012],[hand+.046,.014],[hand+.032,-.031],[.23,-.051]]);
   if(p==='pump')tube('Telha',paint,.038,.158,-.02,hand-.025);
   if(p==='lever')ring('Alavanca',black,.052,.007,-.076,.065);
   if(p==='service'||p==='bridge'||id==='famas'||id==='aug'||wide){
    const k=id==='famas'?.144:.115;
    box('Ponte',black,.043,.023,.305,k,.056);
    for(const z of [-.07,.175])box('Ponte',black,.044,k-.054,.027,.057+(k-.054)*.5,z,0,-.26);
   }
   {
    acessorio=!!(bits&8);
    tube('Bocal',black,suppressed?.036:.024,suppressed?.205:.048,.021,front+(suppressed?.063:0));
    if(detail)for(let j=0;j<4;j++)tube('Colar',steel,suppressed?.037:.025,.004,.021,front-.02+j*.01);
    acessorio=false;
    // 2.4.6: sem supressor o cano terminava num tubo cortado reto. Agora tem
    // quebra-chamas com gaiola e coroa, que e o que da silhueta a ponta.
    if(detail&&!suppressed){
     tube('Bocal',black,.0295,.044,.021,front+.028);
     // As hastes da gaiola giram em torno do eixo do cano, que corre em Z,
     // entao a rotacao e em Z -- box() so gira em X, por isso add() direto.
     for(let j=0;j<5;j++){
      const ang=j*Math.PI*2/5;
      add('Bocal',steel,new T.BoxGeometry(.0065,.009,.04),Math.sin(ang)*.026,.021+Math.cos(ang)*.026,front+.03,0,0,-ang);
     }
     tube('Colar',steel,.031,.006,.021,front+.049);
     tube('Colar',steel,.027,.008,.021,front+.004);
    }
   }
   if(detail){
    if(!wood){
     tube('Tampa superior',p==='curve'?steel:black,.031,hand*.69,.049,hand*.236);
     if(p!=='curve'&&p!=='helix')for(let j=0;j<7;j++)box('Trilho',steel,.047,.008,.013,.081,-.029+j*.023);
     if(id==='fuzil'||p==='curve'||p==='fold'){
      tube('Retém',black,.013,.061,.096,-.027);
      add('Visor',steel,new T.TorusGeometry(.016,.005,6,18),0,.103,-.033);
     }
     // Punho de armar: a arma nao tinha como ser carregada a olho nu.
     if(!['bull','top','drum','slide','pair','short','signal'].includes(p)){
      const lado=p==='curve'?1:-1;
      box('Punho de armar',steel,.058,.013,.016,.046,-.012,lado*.045,.0);
      box('Punho de armar',black,.016,.017,.03,.046,-.012,lado*.072);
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
    if(!wood&&p!=='disk'){
     for(let j=0;j<4;j++)box('Rebaixo',steel,wide?.103:.081,.022,.009,-.011,-.062+j*.012,0,-.24);
     for(const x of [-.043,.043])box('Comando',black,.01,.015,.067,-.005,.032,x,-.38);
    }
    box('Janela',black,wide?.104:.08,.026,.099,.027,.028);
    box('Cursor',light,wide?.108:.084,.013,.063,.029,.011);
    for(const z of [-.048,.022,.107])pin(-.012,z,wide?.105:.083);
    if(!wood){
     // 2.4.6: a mira de ferro era um poste e dois pinos soltos no trilho.
     // Agora a massa tem orelhas de protecao e base, e a alca e uma apertura
     // de verdade -- e o que o jogador ve o tempo todo em primeira pessoa.
     const zM=hand-.023;
     box('Massa',black,.028,.019,.034,.055,zM);
     box('Massa',black,.009,.052,.013,.077,zM);
     for(const x of [-.013,.013])box('Massa',black,.006,.05,.012,.076,zM,x);
     box('Massa',black,.034,.007,.012,.100,zM);
     const zA=-.04;
     box('Alça',black,.038,.015,.03,.070,zA);
     add('Alça',black,new T.TorusGeometry(.014,.0045,6,18),0,.088,zA);
     for(const x of [-.021,.021])box('Alça',black,.008,.03,.026,.086,zA,x);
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
   }else if(!['pump','pair','wood','lever'].includes(p)){
    const curve=p==='curve'?.064:p==='drop'?-.061:.009;
    wall('Pente',steel,.057,[[at-.046,-.027],[at+.04,-.027],[at+.04+curve*.19,-h*.6],[at+.042+curve,-h-.025],[at-.048+curve,-h-.027],[at-.048+curve*.19,-h*.6]]);
    if(detail)for(let i=0;i<3;i++){
     const z=at-.03+i*.02;
     wall('Pente',black,.061,[[z,-.047],[z+.006,-.047],[z+.006+curve*.19,-h*.6],[z+.006+curve,-h-.016],[z+curve,-h-.016],[z+curve*.19,-h*.6]],.0006);
    }
    // 2.4.6: o carregador era uma caixa lisa que acabava cortada. Agora tem
    // base, boca com labios de alimentacao e tres furos de conferencia, que
    // e o que se enxerga quando a arma esta na mao.
    if(detail){
     const zBase=at+curve*.9-.004, yBase=-h-.03;
     box('Base do pente',black,.062,.016,.112,yBase,zBase);
     box('Base do pente',black,.067,.007,.03,yBase+.0105,zBase-.046);
     for(const s2 of [-1,1])box('Boca do pente',steel,.009,.03,.088,-.034,at-.003,s2*.027);
     box('Boca do pente',steel,.058,.012,.013,-.02,at-.045);
     for(let i=0;i<3;i++){
      const fy=-h*.3-i*h*.21;
      box('Conferência',black,.0045,.012,.019,fy,at+curve*(h*.3+i*h*.21)/h*.9+.004,.0295);
     }
    }
   }
   if(bits&4){acessorio=true;wall('Punho',black,.05,[[.205,-.02],[.258,-.02],[.233,-.171],[.192,-.17]]);acessorio=false;}
  }
  if(compact&&bits&8)tube('Bocal',black,.029,.148,.045,front+.065);
  if(optic){
   acessorio=true;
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
   acessorio=false;
  }
 }

 for(const {label,color,acessorio:ehAcessorio,pos,uv,nor,idx} of parts.values()){
  const g=new T.BufferGeometry();
  for(const [k,v,n]of [['position',pos,3],['uv',uv,2],['normal',nor,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n));
  g.setIndex(idx);
  const rubber=['Borracha','Empunhadura','Soleira','Cabo','Coronha','Fuste','Base do pente'].includes(label);
  const m=new T.MeshStandardMaterial({color,roughness:rubber?.89:.7,metalness:rubber?.07:.54});
  m.name=label;
  // Esmalte proprio do modelo. Preserve o metal exposto e o fio das laminas.
  // 2.4.6: corpo, fuste, coronha e punho recebiam exatamente o mesmo esmalte,
  // e por isso a arma inteira saia de um tom so, sem leitura de pecas. A skin
  // continua mandando na cor, mas cada peca tem o seu valor: o polimero do
  // fuste e do punho e mais escuro e mais fosco que a caixa de mecanismo.
  const ESMALTE={Corpo:[1,.18,.7],'Ferrolho':[.70,.64,.4],'Báscula':[1,.2,.7],
   Fuste:[.47,.06,.92],Coronha:[.6,.07,.88],Chapa:[1,.18,.7],Cabo:[.7,.1,.86],
   'Lâminas':[1,.3,.5],Anel:[1,.3,.5]};
  if(ESMALTE[label]){
   const [brilho,metal,aspero]=ESMALTE[label];
   m.color.setHex(paint);
   if(brilho!==1)m.color.multiplyScalar(brilho);
   m.metalness=metal;m.roughness=aspero;
  }else if(['Pente','Empunhadura','Lâmina','Tambor'].includes(label)){
   const punho=label==='Empunhadura';
   m.color.lerp(new T.Color(paint),punho?.3:.42);
   if(label==='Pente')m.color.multiplyScalar(.72);
   if(punho){m.color.multiplyScalar(.6);m.roughness=.9;}
   m.metalness=punho?.08:.32;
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
  const obj=new T.Mesh(g,m);obj.name=label;obj.userData.fzAcessorio=!!ehAcessorio;obj.userData.sharedBattleGeometry=true;obj.userData.sharedBattleMaterial=true;
  // Base, boca e furos fazem parte do carregador: tem de sair junto com ele
  // na recarga e no acessorio solto, senao ficam flutuando no lugar.
  (['Pente','Base do pente','Boca do pente','Conferência'].includes(label)?mag:root).add(obj);
 }
 if(mag.children.length){
  const center=new T.Box3().setFromObject(mag).getCenter(new T.Vector3());
  for(const child of mag.children)child.position.sub(center);
  mag.position.copy(center);root.add(mag);
 }
 // Casca do pacote por cima do procedural. Vale com acessorio montado
 // tambem: vesteArma25 troca so o corpo e reassenta o acessorio em cima.
 vesteArma25(root,t);
 root.children.sort((a,b)=>Number(!!b.isMesh)-Number(!!a.isMesh));
 if(!bits)armoryMeshes.set(key,root);
 // Combinations stay owned by their callers to avoid growing a permanent cache.
 else root.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=false;o.userData.sharedBattleMaterial=false;}});
 return root;
}
function buildGunMesh(weapon,skin='original',detailed=true,paint=''){
 if(weapon.typeId==='rpg')return armoryTemplate(ARMORY.get('rpg'),0,detailed);
 const t=ARMORY.get(weapon.typeId),bits=weapon.attachments||0;
 const root=armoryTemplate(t,bits,detailed),model=bits?root:root.clone(true);
 if(skin!=='original'||paint){
  const palette=BATTLE_COSMETIC_PALETTES[battleCosmeticId(skin)];
  model.traverse(o=>{
   if(!o.isMesh||['Vidro','Ponto','Fio'].includes(o.name))return;
   if(o.userData.fzImportado){
    // Modelo do pacote: a skin e pintada sobre a textura dele.
    o.material=FZ2Estampas.material(o.material,battleCosmeticId(skin),paint,o.userData.passo||1);
    o.userData.sharedBattleMaterial=true;
    return;
   }
   if(o.userData.sharedBattleMaterial)o.material=o.material.clone();
   o.userData.sharedBattleMaterial=false;
   const i=opticLabels.has(o.name)?12:o.name==='Pente'?6:0;
   const color=paint?parseInt(paint.slice(i,i+6),16):i===6||skin.endsWith('24')&&['Fuste','Coronha','Chapa','Cano'].includes(o.name)?palette.detail:palette.body;
   if(o.name==='Fixadores'||o.name==='Parafusos'||o.name==='Marcações')return;
   // 2.4.6: a skin pintava corpo, fuste, coronha e pente com a MESMA cor e
   // fator 1, apagando a diferenca entre as pecas -- era por isso que a arma
   // saia de um tom so, por mais que o modelo separasse os materiais. A skin
   // continua mandando no tom; cada peca so guarda o seu valor.
   const SOMBRA={Corpo:1,Chapa:1,'Mira':1,'Lâmina':1,Ferrolho:.72,Fuste:.5,Coronha:.62,Pente:.74};
   if(['Corpo','Pente','Mira','Coronha','Fuste','Lâmina','Chapa'].includes(o.name))
    o.material.color.set(color).multiplyScalar(SOMBRA[o.name]??1);
   else {
    // O punho, a soleira e a base do pente sao borracha preta. Puxar 69% para
    // a cor da skin clareava justamente o que tem de ficar escuro.
    const escuro={'Empunhadura':.26,'Soleira':.3,'Base do pente':.3,'Cabo':.4,'Borracha':.3}[o.name];
    o.material.color.lerp(new THREE.Color(color),escuro?.3:.69);
    if(escuro)o.material.color.multiplyScalar(escuro+.45);
   }
  });
 }
 return model;
}


function buildHealMesh(item,using=false){
 if(item.id==='medkit'){const model=FZ311Assets.model('medkit');if(model)return model;}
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
  const shell=cyl(r,.155,blue?0x95ccff:0xf1efe3);Object.assign(shell.material,{transparent:true,opacity:.25,depthWrite:false,roughness:.12});BorealFX.bottle(g,r,blue);cyl(r+.001,.046,blue?0x368adf:0xf0812e);
  cyl(r*.76,.037,0xc8cbcc,.087);cyl(r*.9,.036,blue?0x123560:0xe7e6d7,.112);
  for(const y of [.10,.111,.122])cyl(r*.92,.004,0x979da0,y,.36);
  box(.044,.012,.005,0xffffff,0,0,r+.002);box(.012,.044,.005,0xffffff,0,0,r+.002);
 }
 return g;
}
function buildItemMesh(item) {
  if(item.kind==="resource")return FZ22Survival.mesh(item);
  if(item.kind==='grenade'){
    if(item.id===0){const model=FZ311Assets.model('smoke');if(model)return model;}
    if(item.id===3){const model=FieldKit.model('frag');if(model)return model;}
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
  return ['helmet','vest'].includes(item.kind)?buildArmorMesh(item):item.kind==='backpack'?buildBackpackMesh(item.level,'original',true):item.kind === 'weapon' ? buildGunMesh(item) : buildHealMesh(item);
}

// ---------- item dropado no chão ----------
let pickupRingGeometry,pickupBeamGeometry;
/* Cilindro aberto e fino com a transparencia descendo no vertice: forte no
   pe do item, nada no topo. Sem isso o cilindro termina num corte reto no
   ar, que e o que fazia a coluna parecer uma placa. */
function colunaDeLoot(){
 const alt=1.9,g=new THREE.CylinderGeometry(.085,.17,alt,12,4,true);
 const pos=g.attributes.position,cor=new Float32Array(pos.count*4);
 for(let i=0;i<pos.count;i++){
  const t=(pos.getY(i)+alt/2)/alt;           // 0 no pe, 1 no topo
  const a=Math.max(0,1-t)**1.7;
  cor.set([1,1,1,a],i*4);
 }
 g.setAttribute('color',new THREE.BufferAttribute(cor,4));
 return g;
}
const pickupRingMaterials = new Map(),pickupBeamMaterials = new Map();
// 2.4.5: a argola de raridade tinha 3 cm de largura e so acendia a 4,5 m do
// item. Com o mato mais fechado, um lendario no chao passava despercebido.
// Agora a argola e larga e acende de longe, e do Raro para cima o item ganha
// uma coluna de luz da propria cor.
const RARITY_BY_HEX = new Map(RARITIES.map(r=>[r.colorHex,r.idx]));
/* Pose de repouso no chao, por tipo: [inclina para frente, tomba de lado].
   Colete e mochila caem de costas, com a frente para cima; a granada rola
   de lado, que e como ela para. Capacete, remedio e municao ja descansam
   bem como estao. */
const DEITA={vest:[-Math.PI/2,0],backpack:[-Math.PI/2,0],grenade:[0,Math.PI/2],
             throwable:[0,Math.PI/2],helmet:[.22,.14]};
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

    // 2.4.7: na 2.4.5 eu alarguei demais a argola -- 1,36 m de diametro. Como
    // uma arma no chao vem com munição e carregador a 40-80 cm dela, as
    // argolas se empilhavam e viravam uma mancha de circulos transparentes.
    // Volta a caber no item, com a faixa mais grossa que a original de 3 cm
    // para continuar sendo vista de longe.
    if(!pickupRingMaterials.has(item.colorHex)) pickupRingMaterials.set(item.colorHex,new THREE.MeshBasicMaterial({color:item.colorHex,transparent:true,opacity:0.6,side:THREE.DoubleSide,depthWrite:false}));
    const ring = new THREE.Mesh(pickupRingGeometry??=new THREE.RingGeometry(0.355,0.44,32),pickupRingMaterials.get(item.colorHex));
    // Munição, carregador e peças sao satelites do item principal: argola
    // menor, senao disputam espaco com ele.
    const satelite=['ammo','attachment'].includes(item.kind);
    if(satelite)ring.scale.setScalar(.62);
    ring.userData.sharedBattleGeometry=true;
    ring.userData.sharedBattleMaterial=true;
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    this.rarityRing = ring;
    ring.visible = false;
    this.group.add(ring);

    const grau = RARITY_BY_HEX.get(item.colorHex);
    if(grau>=2&&!satelite){
     // 2.4.8: a coluna tinha 96 cm de boca, 2,7 m de altura e topo reto, em
     // mistura aditiva. Dentro de casa virava uma parede clara que tapava a
     // tela e lavava a cor da propria arma. Agora e fina, mais baixa e some
     // de baixo para cima: a transparencia vai no vertice, senao o topo
     // fica com aquele corte duro que denunciava o cilindro.
     if(!pickupBeamMaterials.has(item.colorHex))pickupBeamMaterials.set(item.colorHex,new THREE.MeshBasicMaterial({color:item.colorHex,transparent:true,vertexColors:true,opacity:grau>=4?.46:grau>=3?.36:.28,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
     const coluna=new THREE.Mesh(pickupBeamGeometry??=colunaDeLoot(),pickupBeamMaterials.get(item.colorHex));
     coluna.userData.sharedBattleGeometry=true;coluna.userData.sharedBattleMaterial=true;
     coluna.position.y=.95;coluna.visible=false;
     this.rarityBeam=coluna;this.group.add(coluna);
    }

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
      if(this.rarityBeam)this.rarityBeam.visible = false;
      return; // No scene traversal, draw calls, shadows or animation for distant pickups.
    }
    if (!this.group) this.materialize();
    if(!this.group.parent) this.scene.add(this.group);
    this.group.visible = true;
    if(!this.onDisplay){this.rarityRing.visible=d2<=576;if(this.rarityBeam)this.rarityBeam.visible=d2<=1225;if(!this.angle)this.angle=1+this.phase;}
    if(this.detail){this.detail.visible=d2<144;this.proxy.visible=!this.detail.visible;}
    if(!this.placed){
     const gun=this.item.kind==='weapon',s=this.spin;
     if(this.detail){this.detail.visible=true;this.proxy.visible=false;}
     // 2.4.8: colete, mochila e granada ficavam de pe no chao, como se um
     // invisivel os vestisse -- era o que mais parecia bug no loot. Agora
     // cada tipo tem a pose de quem foi largado ali, com uma inclinada
     // pequena tirada da propria posicao para dois iguais lado a lado nao
     // sairem identicos.
     const deitar=DEITA[this.item.kind];
     const solto=deitar?Math.sin(this.x*12.9898+this.z*78.233)*.17:0;
     s.rotation.set(deitar?deitar[0]:0,
                    (gun?Math.PI/2:0)+(this.angle||0),
                    gun?Math.PI/2:(deitar?deitar[1]+solto:0),'YXZ');
     s.scale.setScalar(this.onDisplay?(gun?1.14:1.55):gun?1.12:['helmet','vest','backpack'].includes(this.item.kind)?1.05:1.3);
     this.group.updateWorldMatrix(true,true);
     const box=new THREE.Box3().setFromObject(s,true),mid=box.getCenter(new THREE.Vector3());
     s.position.x+=this.x-mid.x;s.position.y+=this.baseY-box.min.y+.006;s.position.z+=this.z-mid.z;
     this.placed=true;
    }
    // Abaixo daqui ficava a versao antiga: o item boiando a 1,1 m do chao,
    // girando e 1,6 vezes maior. Era codigo morto desde que o loot passou a
    // ser pousado no chao -- nunca rodava, porque o trecho acima sempre
    // saia da funcao. Fora.
  }

  remove(scene) {
    if (this.disposed) return;
    this.disposed = true;this.gridBucket?.delete(this);
    if (!this.group) return;
    if(this.group.parent) this.group.parent.remove(this.group);
    disposeScene(this.group);
  }
}

const PickupGrid=(()=>{
 const index=new WeakMap(),cell=(x,z)=>Math.floor(x/40)+','+Math.floor(z/40);
 function add(g,p){let v=index.get(g);if(!v)return;const k=cell(p.x,p.z);if(!v.cells.has(k))v.cells.set(k,new Set());v.cells.get(k).add(p);p.gridBucket=v.cells.get(k)}
 function rebuild(g){const v={cells:new Map(),active:index.get(g)?.active||new Set()};index.set(g,v);for(const p of g.pickups)add(g,p);return v}
 function near(g,x,z,r){const v=index.get(g)||rebuild(g),out=[];for(let i=Math.floor((x-r)/40);i<=Math.floor((x+r)/40);i++)for(let j=Math.floor((z-r)/40);j<=Math.floor((z+r)/40);j++)for(const p of v.cells.get(i+','+j)||[])if(!p.disposed&&(p.x-x)**2+(p.z-z)**2<=r*r)out.push(p);return out}
 function update(g,dt,t){const v=index.get(g)||rebuild(g),p=g.events?.spectator&&g.events.target?.alive?g.events.target.pos:g.player.pos,next=new Set(near(g,p.x,p.z,40));for(const x of v.active)if(!next.has(x)){x.update(dt,t,p);if(x.group&&!x.onDisplay&&!x.group.parent){disposeScene(x.group);x.group=null;x.detail=x.proxy=x.rarityBeam=null;x.placed=false}}for(const x of next)x.update(dt,t,p);v.active=next}
 function move(g,p,x,z,y){p.gridBucket?.delete(p);p.x=x;p.z=z;p.baseY=y;if(p.group){p.group.position.set(x,y,z);p.placed=false}add(g,p)}
 return {add,near,update,rebuild,move}
})();
function spawnPickup(gameRef, x, z, item, y) {
  if(item.kind==='weapon'&&item.attachments){
    let n=0;
    for(const id of partIDs)if(item.attachments&attachmentBit(id))spawnPickup(gameRef,x+.32,z+.22*n++,makeAttachment(id),y);
    if(item.attachments&2&&item.ammo>0)spawnPickup(gameRef,x-.33,z,makeAmmo(item.typeId,item.ammo),y);
    item={...item,attachments:0,looseMag:!!(item.attachments&2)||item.looseMag,ammo:item.attachments&2?0:item.ammo};
  }
  const pk=new Pickup(gameRef.scene,x,z,item,y);gameRef.pickups.push(pk);PickupGrid.add(gameRef,pk);return pk;
}

// ---------- baú ----------
/* 2.4.8: vinte civis e policiais do pacote de NPCs. Vem sem esqueleto e em
   T, entao nao andam e nao servem de bot nem de operador -- um boneco em T
   parado no mapa seria exatamente o enfeite que nao se quer. O que eles
   fazem aqui e render: parte dos baus do mapa deixa de ser caixote e passa a
   ser um morto no chao que se revista. A interacao, o saque e o aviso na tela
   sao os mesmos do bau, entao nao ha sistema novo para dar errado -- muda o
   que se ve e o porque de haver coisa ali.
   Deitado nao se repara que a pose e em T: os bracos abertos sao os de quem
   caiu de costas. */
const NPCS25=[];
async function carregarNpcs25(){
 if(typeof BattleGLTF==='undefined')return false;
 let cena;
 try{cena=(await new BattleGLTF.GLTFLoader().loadAsync('assets/costa/fz25npc.glb')).scene;}
 catch(e){console.warn('Pacote de NPCs indisponivel, os baus seguem caixotes',e);return false;}
 cena.updateMatrixWorld(true);
 const T=THREE;
 cena.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes?.position)return;
  // Geometria ja assada no mundo: um clone por bau sai barato depois.
  const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
  g.computeBoundingBox();
  const c=g.boundingBox;
  // Deitar de costas e encostar no chao: gira -90 em X e desce o que sobrar.
  g.translate(-(c.min.x+c.max.x)/2,-c.min.y,-(c.min.z+c.max.z)/2);
  g.rotateX(-Math.PI/2);
  g.computeBoundingBox();
  g.translate(0,-g.boundingBox.min.y,0);
  g.computeVertexNormals();
  NPCS25.push({geometry:g,material:o.material});
 });
 return NPCS25.length>0;
}

class Chest {
  constructor(scene, x, z,y,airdrop=false) {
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
    /* Um bau em cada quatro e um morto, nao um caixote. A conta sai da
       posicao e nao de Math.random: o mapa tem de sair igual em toda
       partida e nos dois lados de uma partida em dupla. A mochila ao lado
       usa o mesmo material do bau, entao o brilho que dizia "ha o que pegar
       aqui" continua dizendo, e o minimapa nao muda. */
    const semente=Math.abs(Math.round(x*7.3+z*13.1));
    if(!airdrop&&NPCS25.length&&semente%4===0){
      const d=NPCS25[semente%NPCS25.length];
      const corpo=new THREE.Mesh(d.geometry,d.material);
      corpo.castShadow=true;corpo.receiveShadow=true;
      this.group.add(corpo);
      const mochila=new THREE.Mesh(new THREE.BoxGeometry(.42,.24,.3),this.mat);
      mochila.position.set(.34,.12,-.38);
      mochila.rotation.y=.4;
      this.group.add(mochila);
      this.corpo=true;
      scene.add(this.group);return;
    }
    FortzoneCoast.crate(this);scene.add(this.group);return;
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
    } else if (this.lid && this.lid.rotation.x > -1.9) {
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


