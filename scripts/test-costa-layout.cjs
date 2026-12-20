/* CPU traversal of the actual layout, before any texture uploads. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'games/battle-royale'),T=require(root+'/engine/three.min.js');
const ctx={THREE:T,console,window:null,addBattleLocationLabel(){return{}},FortzoneSettings:{get(){return 'off'}},AudioSys:{play(){}},BattleEvents:{weatherAt(){return{rain:.32}}}};
ctx.window=ctx;vm.createContext(ctx);
for(let file of ['world.js','arena-content.js','build.js','fleet-models.js','costa-districts.js','costa-wild.js','fortzone-coast.js']){
 const src=fs.readFileSync(path.join(root,file),'utf8').replace('return {crate,height,','return {models,mats,crate,height,');
 vm.runInContext(src,ctx,{filename:file});
}
const F=ctx.FortzoneCoast;
for(let i=0;i<10;i++)F.mats.push(new T.MeshStandardMaterial({map:new T.Texture()}));
for(const id of ['tree',...Array.from({length:2},(_,i)=>'tree'+i),...Array.from({length:6},(_,i)=>'tuft'+i),...Array.from({length:9},(_,i)=>'bush'+i),'sofa_02','wooden_crate_01','modern_arm_chair_01','WoodenTable_01','WoodenChair_01','GothicBed_01','Shelf_01','drawer_cabinet','electric_stove','Barrel_02'])F.models[id]={size:new T.Vector3(1,1,.66),parts:[{transform:new T.Matrix4(),geometry:new T.BoxGeometry(),material:new T.MeshStandardMaterial()}]};
ctx.addBattleLocationLabel=()=>({});
ctx.selectBattleMap('costa');
const scene=new T.Scene();
console.time('layout');
const w=F.build(scene);ctx.game={world:w,worldColliders:w.colliders,build:{structures:[]}};
ctx.prepareWorldCollisionIndex(w.colliders);
console.timeEnd('layout');
console.log(w.details,'doors',w.doors.length,'loot',w.lootSpots.length,'colliders',w.colliders.length,'meshes',scene.children.length,'MB',process.memoryUsage().rss/1048576);
const view=new T.PerspectiveCamera(65,1.7,.1,3400);
view.position.set(-700,11,-580);
console.time('stream');for(let i=0;i<60;i++){view.position.x+=5;w.update(view.position,i,false,view);}console.timeEnd('stream');
assert.equal(w.houses.length,1000);
assert.equal(w.urban.buildings.length,1348);
assert.equal(w.urban.containers.length,300);
assert.equal(w.urban.stations.filter(s=>s.store&&s.nozzles.length===2).length,26);
assert.equal(w.wild.mines.filter(s=>s.kind==='mine').length,15);
assert(w.details.trees>=62000&&w.details.pines>8000);
assert(w.lootSpots.length<4800);
assert.deepEqual({...w.details.counts},{house:850,cabin:150,school:10,clinic:8,apartments:60,ruin:8,church:12,shop:80,barn:40,workshop:30,factory:20,warehouse:80});
function probe(x,y,z){
 const p={phase:'playing',pos:new T.Vector3(x,y,z),height:2,radius:.5,vy:0};
 return {p:p.pos,walk(dx,dz){ctx.resolveMovement3D(p,dx,dz,w.colliders)}};
}
for(const b of w.urban.buildings){
 const f=b.f,door=b.door?.set?b.door:w.doors[w.houses.indexOf(b)];
 const q=probe(door.x,b.y,door.z+1.35*f);
 assert(w.urban.doorsAt(door.x,door.z).includes(door));
 q.walk(0,-2*f);assert((q.p.z-door.z)*f>0,'porta fechada '+b.kind);
 door.set(true);q.walk(0,-3*f);
 assert((q.p.z-door.z)*f<0,'entrada '+JSON.stringify(b));door.set(false);
 for(let j=0;j<b.storeys-(b.roofAccess?0:1);j++){
  const st=probe(b.x+b.width/2-1,b.y+3.2*j,b.z+3.3*f);
  st.walk(0,-6.6*f);
  assert(Math.abs(st.p.y-(b.y+3.2*(j+1)))<.04,'escada '+JSON.stringify([b,st.p]));
 }
}
for(const b of w.urban.containers){
 const q=probe(b.x,b.y,b.z+b.f*4.3);
 q.walk(0,-2*b.f);assert((q.p.z-b.z)*b.f>3);
 b.leaves.forEach(d=>d.set(true));q.walk(0,-3*b.f);assert(Math.abs(q.p.z-b.z)<1.1);
 b.leaves.forEach(d=>d.set(false));
 const top=probe(b.x+2,b.y,b.z+b.f*3.25);
 top.walk(0,-4*b.f);top.walk(-2,0);
 assert(Math.abs(top.p.y-b.y-2.7)<.02&&Math.abs(top.p.x-b.x)<.1,'teto do contêiner');
}
for(const t of w.wild.mines.filter(m=>m.kind!=='cave')){
 const q=probe(t.x,ctx.arenaMeshHeight(t.x,t.z-t.half-1),t.z-t.half-1);
 for(let j=0;j<t.half*4+4;j++){q.walk(0,.5);q.p.y=ctx.groundAt(q.p.x,q.p.z,q.p.y);}
 assert(q.p.z>t.z+t.half,'passagem '+JSON.stringify(t));
}
const same=(a,b,tol=.15)=>Math.abs(a-b)<=tol;
function onFloor(x,y,z,tag){
 const h=ctx.groundAt(x,z,y);
 assert(same(h,y,.26),tag+' floor '+[h,x,y,z]);
}
for(const c of w.urban.containers){
 const found=w.lootSpots.filter(pt=>same(pt.x,c.x)&&same(pt.z,c.z,1));
 assert(found.some(p=>same(p.y,c.y))&&found.some(p=>same(p.y,c.y+2.7)));
 for(const p of found)onFloor(p.x,p.y,p.z,'cargo');
}
for(const b of w.urban.buildings.filter(b=>b.roofAccess)){
 const inside=w.lootSpots.filter(p=>same(p.x,b.x,6)&&same(p.z,b.z,5));
 for(let i=0;i<=b.storeys;i++){
  const drop=inside.find(p=>same(p.y,b.y+3.2*i));
  assert(drop);onFloor(drop.x,drop.y,drop.z,'tower');
 }
}
for(const s of w.urban.stations.filter(s=>s.store)){
 const d=s.door;const q=probe(d.x,d.y,d.z+1.64*s.f);
 q.walk(0,-2.6*s.f);assert((q.p.z-d.z)*s.f>0);
 d.set(true);q.walk(0,-2.6*s.f);assert((q.p.z-d.z)*s.f<0);d.set(false);
}
const perTown=w.urban.stations.map((s,i)=>w.houses.filter(h=>h.city===i&&h.kind==='house'));
assert(perTown.length===26&&perTown.every(h=>h.length>=20&&new Set(h.map(z=>z.f)).size===2));
assert.equal(new Set(w.houses.filter(h=>h.kind==='house'&&!h.classic).map(h=>h.model)).size,24);
console.log('PASS • loot nos dois níveis de 300 contêineres, andares e terraços de prédios e portas de lojas dos postos');
console.log('PASS • entradas, andares, terraços, contêineres e passagens');
