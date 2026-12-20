// Check posed vertices and local directions, not only that a rotation changed.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(process.argv[2]||'battle-package');
const THREE=require(path.join(root,'engine/three.min.js'));
const ctx=vm.createContext({THREE,console});ctx.window=ctx;
for(const name of ['fortzone-skins','operator-kit','operator-surface','operator-rig','operator-gear','operator-motion'])
 vm.runInContext(fs.readFileSync(path.join(root,name+'.js'),'utf8'),ctx);
const {kit,lib,controller}=vm.runInContext('({kit:OperatorKit,lib:OperatorSurface.lib,controller:OperatorMotion})',ctx);
const V=()=>new THREE.Vector3(),pos=b=>b.getWorldPosition(V());
const delta=(a,b)=>pos(b).sub(pos(a)).normalize();
for(const [id,{file}] of Object.entries(kit.roster)){
 const packed=fs.readFileSync(path.join(root,'assets/operators',file+'.bin'));
 const data=lib[id]=JSON.parse(zlib.gunzipSync(packed));data.file=file;data.images={};
 for(const key of ['body_color','body_normal','head_color','head_normal','hair'])data.images[key]=new THREE.Texture();
 const c=controller.create(id),mesh=c.surfaces.body,attr=mesh.geometry.attributes.position;
 assert(attr.count>7000&&attr.count<65536);
 // Same solver in first and third person. Check both strikes and closed thumbs.
 for(const actor of [c,controller.create(id,true)]){
  for(const punchSide of [1,2]){
   const active=punchSide===1?'R':'L';
   const r=actor.rig[active];
   actor.animate({guard:true,dt:0});
   const start=pos(r.hand);
   for(const punch of [.31,.24,.16,.11,.02,0]){
    actor.animate({guard:true,punch,punchSide,dt:0});
    assert.equal(actor.animationState,punch?'punch':'guard');
    for(const side of ['L','R']){
     const fingers=actor.fingerBones[side],arm=actor.rig[side];
     const axis=delta(arm.fore,arm.hand),palm=delta(arm.hand,fingers[2][0].bone);
     assert(axis.dot(palm)>.998,'wrist alignment '+file);
     for(let i=1;i<=4;i++){
      const [base,mid,tip]=fingers[i].map(j=>j.bone);
      assert(delta(mid,tip).dot(palm)<-.95,'folded finger '+i);
      assert(delta(base,mid).dot(palm)<0,'knuckle '+i);
     }
     const width=delta(fingers[1][0].bone,fingers[4][0].bone).projectOnPlane(palm).normalize();
     const thumb=fingers[0];
     assert(delta(thumb[1].bone,thumb[2].bone).dot(width)>.35,'opposed thumb');
    }
    if(punch===.16)assert(pos(r.hand).z-start.z>.095,'punch extension '+file);
   }
  }
  actor.animate({emote:'halt',dt:0});
  const fingers=actor.fingerBones.R;
  assert(delta(fingers[2][1].bone,fingers[2][2].bone).dot(delta(actor.rig.R.hand,fingers[2][0].bone))>.72);
 }
 const sole=[],arms=[];
 for(let i=0;i<attr.count;i++){
  if(attr.getY(i)<.075)sole.push(i);
  if(Math.abs(attr.getX(i))>.32)arms.push(i);
 }
 const minimum=indices=>{
  let min=Infinity;const v=V();
  for(const i of indices){
   mesh.boneTransform(i,v.fromBufferAttribute(attr,i));
   min=Math.min(min,v.y);
  }
  return min;
 };
 for(const opts of [{},{crouch:true},{moving:true},{moving:true,running:true},{moving:true,crouch:true}]){
  c.animate({...opts,dt:0});
  for(let frame=0;frame<48;frame++){
   c.animate({...opts,dt:1/48});
   const h=minimum(sole);
   assert(h>-.023&&h<.025,'support '+file+' '+JSON.stringify(opts)+' '+h);
  }
 }
 for(const moving of [false,true]){
  c.animate({prone:true,moving,dt:0});
  for(let frame=0;frame<45;frame++){
   c.animate({prone:true,moving,dt:1/30});
   const h=minimum(arms);
   assert(h>-.018&&h<.025,'forearm support '+file+' '+h);
  }
 }
 for(const sign of [1,-1]){
  c.animate({moving:true,dt:0});
  let min=1,max=-1;
  for(let i=0;i<50;i++){
   c.group.position.x+=.044*sign;c.animate({moving:true,dt:1/48});
   const x=c.rig.L.foot.getWorldPosition(V()).x-c.group.position.x;
   min=Math.min(x,min);max=Math.max(x,max);
  }
  assert(max-min>.14,'strafe');
 }
 console.log('PASS',file,attr.count,'vertices, hands, strikes, stance, steps, strafe and crawl');
}
