import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root=process.argv[2]||'battle-package',read=n=>fs.readFileSync(root+'/'+n,'utf8');
let hits=[],sounds=[],driving=false,blocked=false;
const input={keys:{},punchQueued:false},game={camYaw:0,matchEnded:false};
const targets=[{alive:true,phase:'playing',vehicleId:-1,pos:{x:0,y:0,z:1}},{alive:true,phase:'playing',vehicleId:-1,pos:{x:0,y:0,z:1.7}}];
const ctx=vm.createContext({input,game,invOpen:false,BattleEvents:{equipped:()=>false,heldItem:()=>null},BattleVehicles:{drive:()=>driving},livingEntities:()=>targets,botLineClear:()=>!blocked,damageEntity:(...a)=>hits.push(a),AudioSys:{play:(...a)=>sounds.push(a)}});
const Player=vm.runInContext(read('player.js')+'\nPlayer',ctx),p=Object.create(Player.prototype);
Object.assign(p,{alive:true,phase:'playing',activeSlot:-1,slots:[null,null],vehicleId:-1,prone:false,hp:25,shield:0,pos:{x:0,y:0,z:0},matchStats:{heals:0},refreshHeld(){},syncMesh(){},visualHeldKey(){return 'empty';}});
const attempt=(guard,click,dt=.5,predict=false)=>{input.keys.Mouse2=guard;input.punchQueued=click;p.tickFists(dt,predict);};
attempt(false,true);assert.equal(hits.length,0);assert.equal(p.punchT,0);
attempt(true,false);assert(p.fistGuard);assert.equal(hits.length,0);
attempt(true,true);assert.equal(hits.length,1);assert.equal(hits[0][0],targets[0]);assert.equal(p.punchSide,1);
attempt(true,true,.01);assert.equal(hits.length,1);
attempt(true,true);assert.equal(hits.length,2);assert.equal(p.punchSide,2);
attempt(false,false,.01);assert.equal(p.punchT,0);assert.equal(p.fistGuard,false);
blocked=true;attempt(true,true);assert.equal(hits.length,2);blocked=false;
attempt(true,true,.5,true);assert.equal(hits.length,2); // prediction is cosmetic
p.slots[0]={kind:'weapon'};p.activeSlot=0;attempt(true,true);assert.equal(p.fistGuard,false);p.activeSlot=-1;
driving=true;p.vehicleId=4;attempt(true,true);assert.equal(p.fistGuard,false);
for(const seat of [0,1])for(const [id,stat,amount,cap,time] of [['bandagem','hp',15,75,2.5],['medkit','hp',100,100,5],['mini','shield',25,50,2],['escudo','shield',50,100,4]]){
 const item={kind:'heal',id,stat,heal:amount,cap,castTime:time,usesLeft:2};p.hp=25;p.shield=0;p.vehicleSeat=seat;p.slots[2]=item;p.healing={left:time,total:time,item,slot:2};p.update(time/2);assert.equal(item.usesLeft,2);assert.equal(p.healing.left,time/2);
 p.update(time/2,true);assert.equal(item.usesLeft,2);assert.equal(p.healing.left,time/2);
 p.update(time/2);assert.equal(item.usesLeft,1);assert.equal(p.healing,null);assert.equal(p[stat==='hp'?'hp':'shield'],Math.min(cap,(stat==='hp'?25:0)+amount));
 p.healing={left:time,total:time,item,slot:2};p.healing=null;p.update(time);assert.equal(item.usesLeft,1);
}
assert.match(read('friend-multiplayer.js'),/punch:body.guard===true&&prior.punch===true/);
assert.match(read('game.js'),/input.keys.Mouse2\)input.punchQueued=true/);
console.log('PASS guard, discrete alternating punches, cooldown, nearest target, wall block, weapon/vehicle exclusion, cosmetic prediction, 4 healing types in both seats');
