const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||'real/pkg');
const THREE=require(root+'/engine/three.min.js');
const ctx=vm.createContext({THREE,console});ctx.window=ctx;
for(const name of ['fortzone-skins','operator-kit','operator-surface','operator-rig','operator-gear','field-wrap','operator-motion','fortzone-human','kinemiq'])
 vm.runInContext(fs.readFileSync(root+'/'+name+'.js','utf8'),ctx,{filename:name});
const {kit,lib,controller,motion}=vm.runInContext('({kit:OperatorKit,lib:OperatorSurface.lib,controller:OperatorMotion,motion:KinemIQ})',ctx);
motion.install(JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/kiq/motion.gz'))));
const V=(...x)=>new THREE.Vector3(...x),pos=b=>b.getWorldPosition(V());
assert.equal(Object.keys(kit.roster).length,4);
for(const [id,{file}] of Object.entries(kit.variants)){
 const data=lib[id]=JSON.parse(zlib.gunzipSync(fs.readFileSync(root+'/assets/operators/'+file+'.bin')));data.file=file;data.images={};
 for(const key of ['body_color','body_normal','head_color','head_normal','hair'])data.images[key]=new THREE.Texture();
 const c=controller.create(id);assert.equal(c.nativeClips.length,35);
 const dt=1/60;
 const tick=(o={})=>{c.animate({dt,...o});assert(c.bones.every(b=>Number.isFinite(pos(b).length()))&&Number.isFinite(c.gunMount.quaternion.length()),JSON.stringify(o));};
 const r=c.rig;
 console.log(id,c.bones.length,pos(r.head).toArray(),pos(r.R.hand).toArray(),pos(r.L.foot).toArray());
 for(let j=0;j<5;j++)c.setCosmetics({...kit.defaults(id),...kit.outfit(id,j)});
 for(const opts of [{},{crouch:true},{running:true},{prone:true},{grounded:false,phase:'glider'},{grounded:false,phase:'freefall'},{swimming:true},{seated:true},{guard:true},{emote:'dance'},{pickup:.9},{grounded:false,vy:3},{},{}])for(let i=0;i<30;i++)tick(opts);
 const start=performance.now();
 for(const speed of [1.7,6.5,10.075,1.55]){
  let maxSlide=0,contact=0,min=100,prior,priorY;
  for(let j=0;j<8;j++)for(let i=0;i<75;i++){
   c.group.position.addScaledVector(V(Math.sin(j*Math.PI/4),0,Math.cos(j*Math.PI/4)),speed*dt);
   tick({moving:true,crouch:speed===1.55,running:speed>7,floor:(x,z)=>j===0?0:-z*.12});
   const foot=pos(r.L.foot),sole=foot.y-data.landmarks['L Foot'][1]*c.model.scale.y;
   if(i>20&&j===0){
    min=Math.min(min,sole);
    if(sole<.04&&priorY<.04){maxSlide=Math.max(foot.distanceTo(prior),maxSlide);contact++;}
   }
   prior=foot;priorY=sole;
  }
  assert(min<.012&&min>-.015&&contact>=4&&maxSlide<.04);
  console.log(speed,'min',min.toFixed(3),'drift/frame',maxSlide.toFixed(3),'contact',contact);
 }
 console.log('ms/frame (including pose assertions)',(performance.now()-start)/2400);
 const build=fs.readFileSync(root+'/build.js','utf8'),player=fs.readFileSync(root+'/player.js','utf8');
 const plan=vm.runInNewContext('const treeColliderIndexes=new WeakMap();'+build.slice(build.indexOf('function nearbyColliders'),build.indexOf('function prepareWorldCollisionIndex'))+build.match(/function circleRectOverlapXZ[^]*?\n}/)[0]+player.slice(player.indexOf('function planLedge'),player.indexOf('class Player {'))+';planLedge',{THREE,clamp:THREE.MathUtils.clamp,game:{vehicles:[{speed:0}]}});
 for(const [kind,top,width,extra] of [['contêiner',2.7,4,{cargoRoof:true}],['telhado',2.3,2,{}],['rocha',1.6,3,{rock:true,surfaceY:()=>1.6}],['carro',1.65,3,{vehicleId:0}],['muro',1.1,.25,{}],['janela',.88,.15,{}]]){
  const box={...extra,minZ:.62,maxZ:.62+width,minX:-2,maxX:2,top};
  const p={char:c,pos:V()},land=width>1?top:0;
  const v=plan(p,0,[box],()=>land);assert(v,kind);
  let miss=0,hold=0;
  for(let j=0;j<=80;j++){
   const t=j/80,q=v.sample(t),weight=THREE.MathUtils.smoothstep(t,0,.16)*(1-THREE.MathUtils.smoothstep(t,.30,.49));
   c.group.position.copy(q);tick({ledge:{t,weight,kind:v.kind,y:top-q.y,z:v.lip-q.z},grounded:false});
   if(weight>.999){
    hold++;
    for(const k of ['L','R'])miss=Math.max(miss,pos(r[k].hand).distanceTo(V((k==='L'?1:-1)*.222,top+.043,v.lip-.065)));
   }
  }
  console.log(kind,miss.toFixed(3));
  assert(miss<.015&&hold>5&&Math.abs(c.group.position.y-land)<1e-6);
  assert.equal(plan(p,0,[box,{...box,bottom:top+.2,top:top+2,maxZ:4}],()=>land),null);
 }
}
