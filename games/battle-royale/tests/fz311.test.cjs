'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),F=require('../fz311-systems.js');
const V=(x,z)=>[x,9,z,.2,.3,1];
const span=(road,order,x0,z0,x1,z1)=>{const p=[V(x0,z0),V(x1,z0),V(x1,z1),V(x0,z1)];return {road,order,poly:p,centerA:V((x0+x1)/2,z0),centerB:V((x0+x1)/2,z1),triangles:[[p[0],p[1],p[2]],[p[0],p[2],p[3]]]};};
function meshArea(g){let a=0;for(let i=0;i<g.index.length;i+=3)a+=Math.abs(F.area(g.index.slice(i,i+3).map(j=>g.position.slice(3*j,3*j+3))));return a;}
test('deduplica segmentos nos dois sentidos; elimina comprimento zero',()=>{
 const a={x:0,z:0},b={x:5,z:0};
 assert.equal(F.uniqueRoads([{a,b},{a:b,b:a},{a,b:a}]).length,1);
});
test('cruzamento perpendicular tem área da união, sem superfície duplicada',()=>{
 let g=F.roadSurface([span(0,0,-20,-5,20,5),span(1,1,-5,-20,5,20)]);
 assert.ok(Math.abs(meshArea(g)-700)<1e-5);assert.ok(g.marking.some(v=>v<1));
 assert.equal(g.position.length/3,g.marking.length);assert.equal(g.uv.length/2,g.marking.length);
});
test('segmentos não intersectantes preservam área e coordenadas finitas',()=>{
 const g=F.roadSurface([span(0,0,-20,-5,-10,5),span(1,1,10,-5,20,5)]);
 assert.ok(Math.abs(meshArea(g)-200)<1e-5);assert.ok(g.position.every(Number.isFinite));
});
test('sobreposição completa não gera uma segunda superfície',()=>{
 const g=F.roadSurface([span(0,0,-5,-20,5,20),span(1,1,-5,-20,5,20)]);
 assert.ok(Math.abs(meshArea(g)-400)<1e-5);
});
test('móveis determinísticos, sem sobreposição e corredor central livre',()=>{
 const items=Array.from({length:20},(_,i)=>({kind:'f'+i,width:1,height:.8,depth:.6}));
 const input={x:20,z:50,y:9,w:6,d:5,seed:4,items,blocked:a=>a.minZ<46};
 const a=F.furnish(input);assert.ok(a.length>0);assert.deepEqual(a,F.furnish(input));
 for(const p of a){const hw=(p.yaw?p.depth:p.width)/2,hd=(p.yaw?p.width:p.depth)/2;assert.ok(Math.abs(p.x-20)-hw>=.95);assert.ok(Math.abs(p.z-50)+hd<5);assert.ok(p.z-hd>=46);}
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const p=a[i],q=a[j],pw=(p.yaw?p.depth:p.width)/2,qw=(q.yaw?q.depth:q.width)/2,pd=(p.yaw?p.width:p.depth)/2,qd=(q.yaw?q.width:q.depth)/2;assert.ok(Math.abs(p.x-q.x)>=pw+qw||Math.abs(p.z-q.z)>=pd+qd);}
});
test('quantidade e intervalo conservam modos com regras e treino',()=>{
 assert.equal(F.botCount(59,null),74);assert.equal(F.botCount(1000,null),110);
 assert.equal(F.botCount(59,{bots:11}),11);assert.equal(F.botCount(59,null,true),8);
 assert.equal(F.botInterval(100,'playing',false,0),0);assert.equal(F.botInterval(1000,'playing',true,0),0);assert.ok(F.botInterval(1000,'playing',false,0)>F.botInterval(200,'playing',false,0));
});
const actor=(team,x,z,y=9)=>({team,alive:true,phase:'playing',vehicleId:-1,pos:{x,y,z}});
test('doze veículos, respawn só após destruição e área livre',()=>{
 const war=F.territory({respawnSeconds:4});let count=0;
 const spawn=s=>({id:++count,kind:s.kind,team:s.team,destroyed:false});
 war.tick(0,[],spawn,()=>true);assert.equal(count,12);
 for(const team of [0,1])assert.deepEqual(war.slots.filter(s=>s.team===team).map(s=>s.kind),['tank','tank','tank','jet','jet','helicopter']);
 war.tick(30,[],spawn,()=>true);assert.equal(count,12);
 const slot=war.slots[0];slot.vehicle.destroyed=true;
 war.tick(1,[],spawn,()=>true);assert.equal(slot.state,'waiting');
 war.tick(4,[],spawn,()=>false);assert.equal(count,12);
 war.tick(1,[],spawn,()=>true);assert.equal(count,13);assert.equal(slot.vehicle.team,0);
 war.tick(50,[],spawn,()=>true);assert.equal(count,13);
});
test('conquista exige presença, contestação pausa e vence só no posto rival',()=>{
 const w=F.territory({captureSeconds:4,bases:[{x:-40,y:9,z:0},{x:40,y:9,z:0}]});
 const spawn=()=>({destroyed:false});const enemy=actor(0,40,0),def=actor(1,40,0);
 w.tick(1,[enemy],spawn,()=>true);assert.equal(w.objectives[1].progress,.25);
 w.tick(2,[enemy,def],spawn,()=>true);assert.equal(w.objectives[1].progress,.25);assert.ok(w.objectives[1].contested);
 w.tick(3,[enemy],spawn,()=>true);assert.equal(w.winner,0);
});
test('ocupantes em veículos, mortos e pessoas acima do posto não capturam',()=>{
 const w=F.territory({bases:[{x:-40,y:9,z:0},{x:40,y:9,z:0}]});
 w.tick(10,[{...actor(0,40,0),vehicleId:0},{...actor(0,40,0),alive:false},actor(0,40,0,20)],()=>null,()=>true);
 assert.equal(w.objectives[1].progress,0);
});
test('novo estado de partida restaura objetivos e vagas',()=>{
 const w=F.territory();w.tick(9,[actor(0,150,0)],()=>({destroyed:false}),()=>true);
 const r=F.territory();assert.equal(r.objectives[1].progress,0);assert.ok(r.slots.every(s=>s.state==='empty'));
});
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function warAdapter(){
 const sandbox={FZ311:F,FZ2FX:{impact(){},smoke(){}},AudioSys:{play(){}},spawnParticles(){},Math,console};
 vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../fz311-war.js'),'utf8')+'\nthis.adapter=FZ311War;',sandbox);
 return sandbox.adapter;
}
test('mapa territorial modular cria casas, portas e colisores coerentes',()=>{
 const A=warAdapter(),c=[],spots=[],houses=[],doors=[],lootSpots=[],chestSpots=[];
 const env={houses,doors,lootSpots,chestSpots,invalidate(){},mtx:(...args)=>args,piece:(...args)=>{const o={args};spots.push(o);return o},solid:(x,y,z,w,h,d,extra)=>{const o={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,...extra};c.push(o);return o}};
 env.prop=(name,x,y,z,h)=>({bound:env.solid(x,y,z,1,h,1)});
 A.plan({env,reserve(){},buildings:[]});assert(houses.length>=4);assert.equal(doors.length,houses.length*2);assert(c.filter(k=>k.warStructure).length>150);
 const door=doors[0],pair=c.filter(x=>x.warStructure?.door===door);assert.equal(pair.length,2);assert.equal(pair.filter(c=>!c.removed).length,1);
 door.set(true);assert.equal(door.open,true);assert.equal(pair.filter(c=>!c.removed).length,1);
 const active=pair.find(k=>!k.removed),game={fz2Mode:{territory:true},bots:[]};
 assert(A.structureDamage(game,active,1000));assert(pair.every(k=>k.removed));assert(door.destroyed);assert(active.warStructure.spot.gone);
 door.set(false);assert(pair.every(k=>k.removed));
});
test('dano estrutural não muda colisão fora do novo modo',()=>{
 const A=warAdapter(),spot={},c={warStructure:{hp:10,spot,invalidate(){}}};
 assert.equal(A.structureDamage({fz2Mode:{territory:false}},c,999),false);assert.equal(c.warStructure.hp,10);assert.equal(c.removed,undefined);
});
test('pistas de decolagem e veículos iniciais têm posições simétricas sem duplicação',()=>{
 const A=warAdapter();A.escolhe('50x50');const w=F.territory(),p=w.slots.map(s=>A.slotPose(s));
 assert.equal(new Set(p.map(v=>v.x+':'+v.z)).size,12);
 for(let i=0;i<6;i++){assert.equal(p[i].x,-p[i+6].x);assert.equal(p[i].z,p[i+6].z);}
 for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)assert(Math.hypot(p[i].x-p[j].x,p[i].z-p[j].z)>=25);
});

test('distribuição por setores: centros distintos e próximos de pontos reais',()=>{const pool=Array.from({length:300},(_,i)=>({x:(i%20)*70,z:Math.floor(i/20)*70})),centers=F.landingCenters(pool,20,3);assert.equal(centers.length,20);assert.equal(new Set(centers.map(x=>x.x+','+x.z)).size,20);assert(centers.every(x=>pool.includes(x)));});
