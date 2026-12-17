import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const root=process.argv[2]||'games/battle-royale';
const src=fs.readFileSync(root+'/player.js','utf8');
const ctx=vm.createContext({BattleEvents:{equipped:p=>!!p.grenade,stow:p=>{p.grenade=false;}}});
const Player=vm.runInContext(src+'\nPlayer',ctx),p=Object.create(Player.prototype);
const a={kind:'weapon',ammo:7,attachments:3},b={kind:'weapon',ammo:12,attachments:0};
Object.assign(p,{slots:[a,b],activeSlot:-1,refreshHeld(){this.rendered=this.item;}});
for(const i of [0,1]){
 p.selectSlot(i);const w=p.slots[i];assert.equal(p.weapon,w);assert.equal(p.rendered,w);
 p.selectSlot(i);assert.equal(p.activeSlot,-1);assert.equal(p.weapon,null);assert.equal(p.rendered,null);assert.equal(p.slots[i],w);
 p.selectSlot(i);assert.equal(p.weapon,w);assert.equal(p.rendered,w);
 p.selectUnarmed();
}
p.selectSlot(0);p.selectSlot(1);assert.equal(p.weapon,b);
p.grenade=true;p.selectSlot(1);assert.equal(p.weapon,b);assert.equal(p.grenade,false);
p.selectSlot(1);assert.equal(p.weapon,null);assert.equal(a.ammo,7);assert.equal(a.attachments,3);
p.slots[1]=null;p.selectSlot(1);assert.equal(p.activeSlot,-1);
p.selectSlot(-2);assert.equal(p.activeSlot,-1);
const game=fs.readFileSync(root+'/game.js','utf8');
assert(game.includes("!e.repeat && bindMatches('slot1'"));assert(game.includes("!e.repeat && bindMatches('slot2'"));
console.log('PASS slot toggle, preserved ammo and attachments, empty slot, grenade stow, held model and keyboard repeat guard');
