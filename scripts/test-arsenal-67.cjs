const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'battle-package');
const THREE=require(root+'/engine/three.min.js');
const c=vm.createContext({assert,THREE,console,battleCosmeticId:()=> 'original',BATTLE_COSMETIC_PALETTES:{original:{}}});
vm.runInContext(fs.readFileSync(root+'/weapons.js','utf8')+`
assert.equal(ARMORY.size,43);assert.equal(Object.keys(opticLimit).length,43);
assert.equal(new Set(WEAPON_TYPES.map(t=>t.name)).size,43);
const tests=[];
for(const t of WEAPON_TYPES){
 const w=makeWeapon(t.id,RARITIES[0]);
 assert(Number.isFinite(opticLimit[t.id]),t.id);
 const prop=buildGunMesh(w);
 assert(prop.getObjectByName('FZ_grip'));
 assert.equal(w.ammo,magazineSize(w));
 for(const id of opticIDs){
  const bit=attachmentBit(id),power=opticPowers[id],ok=validParts(w,bit);
  tests.push(ok);
  if(['akm','scar','fuzil','aug','m762','g36','famas','ace'].includes(t.id))assert.equal(ok,power<=6);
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
console.log('PASS 43 armas, '+tests.length+' combinações de mira, '+tests.filter(Boolean).length+' válidas, bloqueio de duplicatas, zoom e pintura');
`,c);

