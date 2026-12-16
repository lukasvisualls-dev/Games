import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=process.argv[2]||'games/battle-royale';
const game={camYaw:0,pickups:[]};
const ctx=vm.createContext({game,console,assert,groundAt:()=>0,BattleEvents:{grant:()=>false},});
vm.runInContext(readFileSync(join(root,'weapons.js'),'utf8')+'\n'+readFileSync(join(root,'player.js'),'utf8')+`
const makePlayer=()=>Object.assign(Object.create(Player.prototype),{
 alive:true,phase:'playing',pos:{x:0,y:0,z:0},slots:Array(5).fill(null),
 activeSlot:0,backpackLevel:0,armor:{helmet:null,vest:null},refreshArmor(){},refreshHeld(){}
});
// Keep the real inventory methods, mocking only scene rendering and world pickup generation.
spawnPickup=(g,x,z,item,y)=>g.pickups.push({x,z,baseY:y,item});
for(const [bag,base] of [3,13,28,38].entries())for(const [vest,bonus] of [0,2,5,6].entries()){
 const p=makePlayer();
 if(bag)assert(p.pickupItem(makeBackpack(bag)));
 if(vest)assert(p.pickupItem(makeArmor('vest',vest)));
 assert.equal(p.slots.length-2,base+bonus);
}
{
 const p=makePlayer();assert.equal(p.slots.length,5);
 for(const [l,size] of [[1,7],[2,10],[3,11]]){assert(p.pickupItem(makeArmor('vest',l)));assert.equal(p.slots.length,size);}
 p.slots[0]=makeWeapon('fuzil',RARITIES[0]);p.slots[1]=makeWeapon('sniper',RARITIES[0]);
 const stored=Array.from({length:9},()=>makeHeal('mini'));stored.forEach((v,i)=>p.slots[i+2]=v);
 const before=game.pickups.length;assert(p.inventoryAction({kind:'dropEquipment',equipment:'vest',level:3}));
 assert.equal(p.slots.length,5);assert.equal(p.slots[0].kind,'weapon');assert.equal(p.slots[1].kind,'weapon');
 const dropped=game.pickups.slice(before);assert.equal(dropped.length,7);
 for(const it of stored)assert.equal(p.slots.filter(x=>x===it).length+dropped.filter(x=>x.item===it).length,1);
 assert.equal(new Set(dropped.map(v=>v.x+','+v.z)).size,dropped.length);
}
{
 const p=makePlayer();p.slots[2]=makeArmor('vest',3);assert(p.inventoryAction({kind:'equipArmor',from:2}));assert.equal(p.slots.length,11);
 p.slots[7]=makeArmor('vest',1);p.slots[10]=makeHeal('medkit');const spill=p.slots[10];
 assert(p.inventoryAction({kind:'equipArmor',from:7}));assert.equal(p.slots.length,7);assert(p.slots.includes(spill));
 p.slots[2]=makeArmor('vest',3,0);assert(!p.inventoryAction({kind:'equipArmor',from:2}));
 const extras=Array.from({length:5},()=>makeHeal('bandagem'));extras.forEach((v,i)=>p.slots[i+2]=v);
 const before=game.pickups.length;p.armorDamage(1000,false);assert.equal(p.slots.length,5);assert.equal(game.pickups.length,before+2);
 for(const it of extras)assert.equal(p.slots.filter(x=>x===it).length+game.pickups.slice(before).filter(x=>x.item===it).length,1);
}
{
 const p=makePlayer();p.pickupItem(makeBackpack(3));p.pickupItem(makeArmor('vest',2));
 const stored=Array.from({length:43},()=>makeHeal('mini'));stored.forEach((v,i)=>p.slots[i+2]=v);
 const before=game.pickups.length;assert(p.inventoryAction({kind:'dropEquipment',equipment:'backpack',level:3}));assert.equal(p.slots.length,10);
 for(const it of stored)assert.equal(p.slots.filter(x=>x===it).length+game.pickups.slice(before).filter(x=>x.item===it).length,1);
}
{
 const p=makePlayer(),w=makeWeapon('fuzil',RARITIES[0]);p.slots[0]=w;w.attachments=7;w.ammo=45;
 assert(!p.inventoryAction({kind:'detach',from:0,id:'optic',to:1}));assert.equal(w.attachments,7);
 assert(p.inventoryAction({kind:'detach',from:0,id:'optic',to:2}));assert.equal(p.slots[2].id,'optic');
 assert(p.inventoryAction({kind:'attach',from:2,to:0}));assert.equal(w.attachments,7);
 assert(p.inventoryAction({kind:'detach',from:0,id:'grip',ground:true}));assert.equal(game.pickups.at(-1).item.id,'grip');
 p.slots.fill(makeHeal('mini'),2);
 assert(!p.inventoryAction({kind:'detach',from:0,id:'magazine',to:2}));assert(w.attachments&2);
 assert(p.inventoryAction({kind:'detach',from:0,id:'magazine'}));assert.equal(game.pickups.at(-1).item.id,'magazine');assert.equal(w.ammo,30);
 assert(!p.inventoryAction({kind:'detach',from:0,id:'magazine'}));
}
console.log('PASS: 16 capacity combinations, armor equipment/downgrade/breakage, exact overflow conservation, floor drops, attachment installation and removal');
`,ctx);
