const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'battle-package');
const THREE=require(root+'/engine/three.min.js');
const c=vm.createContext({assert,THREE,console,battleCosmeticId:()=> 'original',BATTLE_COSMETIC_PALETTES:{original:{}}});
vm.runInContext(fs.readFileSync(root+'/weapons.js','utf8')+`
assert.equal(ARMORY.size,44);assert.equal(Object.keys(opticLimit).length,44);
assert.equal(new Set(WEAPON_TYPES.map(t=>t.name)).size,44);
assert.equal(new Set(WEAPON_TYPES.map(t=>t.finish)).size,44,'one paint per weapon');
const tests=[];
const HALF_WORLD=4000,BattleAssets={solidAt:()=>false};
const activeMapId='costa',groundAt=()=>0,nearbyColliders=()=>[];
for(const t of WEAPON_TYPES){
 const w=makeWeapon(t.id,RARITIES[0]);
 assert(Number.isFinite(opticLimit[t.id]),t.id);
 const prop=buildGunMesh(w);
 for(const detail of [false,true]){
  const gun=buildGunMesh(w,'original',detail);
  const body=gun.getObjectByName('Corpo')||gun.getObjectByName('Cabo')||gun.getObjectByName('Lâminas');
  assert.equal(body?.material.color.getHex(),t.finish,t.name);
  buildGunMesh(w,'original',detail,'123456334455667788');
  assert.equal(body.material.color.getHex(),t.finish,'paint isolation '+t.name);
 }
 assert(prop.getObjectByName('FZ_grip'));
 assert.equal(w.ammo,magazineSize(w));
 const g={pickups:[]};
 spawnLoot(g,3,4,w,0,5);
 assert.equal(g.pickups.length,t.cap?2:1);
 assert(g.pickups.every(p=>p.airdrop===5));
 assert.equal(w.ammo,0);
 if(t.cap){
  const pk=g.pickups[1];
  assert.equal(pk.item.id,t.id);const qty=t.id==='flare'?1:60;assert.equal(pk.item.usesLeft,qty);
  const a={slots:[w,null,makeAmmo(compatibleAmmo(t.id,'akm')?'fuzil':'akm'),pk.item]};
  finishLoad(a,w);
  assert.equal(w.ammo,Math.min(qty,t.cap));assert.equal(a.slots[2].usesLeft,60);
  assert.equal(w.ammo+reserveAmmo(a,w),qty);
  const before=w.ammo;
  w.ammo--;finishLoad(a,w);
  assert.equal(w.ammo+reserveAmmo(a,w),qty-1);assert(w.ammo<=before);
  spawnPickup(g,0,0,w,0);assert.equal(g.pickups.length,3,'discard never duplicates rounds');
 }
 for(const id of opticIDs){
  const bit=attachmentBit(id),power=opticPowers[id],ok=validParts(w,bit);
  tests.push(ok);
  if(['akm','scar','m16','fuzil','aug','m762','g36','famas','ace'].includes(t.id))assert.equal(ok,power<=6);
  if(['kar98','sniper','m24','mosin','sks','mini14','mk14','slr','qbu'].includes(t.id))assert(ok);
  if(['p90','win94','vss','pan','karambit','knife','flare'].includes(t.id))assert(!ok);
  for(const other of opticIDs)if(other!==id)assert(!validParts(w,bit|attachmentBit(other)));
  if(!ok)continue;
  const equipped={...w,attachments:bit},s=buildGunMesh(equipped,'original',true,'aa45111de522dd33ff');
  assert(s.getObjectByName('Mira'));assert(s.getObjectByName('Vidro'));
  assert.equal(sightPower(equipped),power);
  assert.equal(opticSteps(equipped).at(-1),power);
  assert.equal(s.getObjectByName('Mira').material.color.getHex(),0xdd33ff);
 }
 assert(!validParts(w,1<<partIDs.length));assert(!validParts(w,-1));
}
for(const id of partIDs){
 const a=accessoryProp(id),b=accessoryProp(id);
 assert(a.children.length&&b!==a);assert.equal(a.children[0].geometry,b.children[0].geometry);
}
console.log('PASS 44 armas, '+tests.length+' combinações de mira, '+tests.filter(Boolean).length+' válidas, bloqueio de duplicatas, zoom e pintura');
`,c);

