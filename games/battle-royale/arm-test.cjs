const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 const {stats,frames:shots}=await host.evaluate(async(baseline)=>{
  const frames={};
  const verify=(cond,label)=>{if(!cond)throw Error(label)};
  await FortzoneCoast.load();renderer.setPixelRatio(.5);
  startMatch({mapId:'costa',characterId:'anime-pilot',training:true});
  const p=game.player;
  const probeActor=AnimePilot.create(),P=()=>new THREE.Vector3();
  probeActor.group.position.set(0,100,0);
  probeActor.setCosmetics(p.cosmetics);
  const boneAt=n=>probeActor.model.getObjectByName(n).getWorldPosition(P());
  const sample=(opts={},frames=25,pace=0)=>{
   for(let i=0;i<frames;i++){
    probeActor.group.position.z+=pace*.04;
    probeActor.animate({phase:'playing',dt:.04,grounded:true,floor:()=>0,...opts});
   }
  };
  const vertexGap=(actor,meshName,filter,floor=()=>0)=>{
   actor.group.updateMatrixWorld(true);
   const mesh=actor.model.getObjectByName(meshName),g=mesh.geometry,pos=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
   const v=P(),a=P(),root=actor.group.getWorldPosition(P());let min=Infinity,count=0;
   const access=['getX','getY','getZ','getW'];
   for(let i=0;i<pos.count;i++){
    let weight=0;
    for(const getter of access)if(filter.test(mesh.skeleton.bones[si[getter](i)]?.name||''))weight+=sw[getter](i);
    if(weight<.5)continue;
    v.fromBufferAttribute(pos,i);
    if(mesh.applyBoneTransform)mesh.applyBoneTransform(i,v);else mesh.boneTransform(i,v);
    v.applyMatrix4(mesh.matrixWorld);a.copy(v);actor.group.worldToLocal(a);
    min=Math.min(min,v.y-root.y-floor(a.x,a.z));count++;
   }
   verify(count>8,'real skinned vertices '+meshName+' '+filter+' '+count);
   return min;
  };
  const sole=(side='[lr]',floor=()=>0,actor=probeActor)=>vertexGap(actor,'Legs',new RegExp('^(foot|ball)_'+side),floor);
  const legSurface=(actor=probeActor,floor=()=>0)=>vertexGap(actor,'Legs',/^(foot|ball|calf|thigh|knee)_/,floor);
  const bodySurface=(actor=probeActor,floor=()=>0)=>vertexGap(actor,'Torso',/^(pelvis|spine_0[123])$/,floor);
  const checkFeet=(label,floor=()=>0,actor=probeActor)=>{
   const l=sole('l',floor,actor),r=sole('r',floor,actor);
   verify(Math.min(l,r)>-.035&&Math.min(l,r)<.12,label+' actual sole '+JSON.stringify({l,r}));
   return {l,r};
  };
  sample();const stand=boneAt('Head').y;checkFeet('standing');
  sample({crouch:true});const crouch=boneAt('Head').y,crouchGap=sole();
  verify(stand>crouch+.12&&Math.abs(crouchGap)<.12,'crouch height and sole '+JSON.stringify({stand,crouch,crouchGap}));
  const balanced=checkFeet('squat');verify(Math.max(balanced.l,balanced.r)<.18&&legSurface()>-.04,'both boots and knees above ground '+JSON.stringify(balanced));
  sample({prone:true});const prone=boneAt('Head').y,hips=boneAt('pelvis').y-100,chest=boneAt('spine_03').y-100;
  verify(stand>prone+.48&&bodySurface()>-.04&&bodySurface()<.22&&legSurface()>-.05,'prone real surface '+JSON.stringify({stand,prone,hips,chest,body:bodySurface(),legs:legSurface()}));
  sample({prone:true,moving:true},25,.8);
  sample({},26);
  verify(Math.abs(boneAt('Head').y-stand)<.20,'upright recovery');
  for(const [pace,running] of [[1.45,false],[3.2,false],[7.2,true]]){
   sample({moving:true,running},16,pace);
   checkFeet('moving '+pace);
  }
  const slope=(x,z)=>.15*x+.09*z;
  for(const state of [{},{crouch:true},{moving:true},{prone:true}]){
   sample({...state,floor:slope},25,state.moving?1.5:0);
   if(state.prone)verify(bodySurface(probeActor,slope)>-.05&&legSurface(probeActor,slope)>-.05,'slope prone mesh');
   else checkFeet('slope '+JSON.stringify(state),slope);
  }
  const botProbe=AnimePilot.create(1);botProbe.group.position.set(0,100,0);
  for(let i=0;i<25;i++)botProbe.animate({phase:'playing',dt:.04,grounded:true,crouch:true,detail:false,floor:slope});
  checkFeet('bot squat on slope',slope,botProbe);
  sample({grounded:false},8);sample({moving:true},2,2);
  verify(!probeActor.animationName.startsWith('Jump_'),'walking resumes after landing');
  // Same rig, time step, movement speeds and floor for the reference and build.
  const stats=[];
  const rifle=buildGunMesh(makeWeapon('fuzil',RARITIES[2]),null,true);
  for(const [pace,armed] of [[1.7,true],[6.5,true],[10.075,false],[10.075,true]]){
   if(armed)probeActor.gunMount.add(rifle);
   sample({},20);
   const dt=1/60,angles=[],bend=[],roll=[],jerk=[],height=[],gaps=[];
   for(let i=0;i<156;i++){
    probeActor.group.position.z+=pace*dt;
    probeActor.animate({phase:'playing',moving:true,grounded:true,running:pace>7,weapon:armed,heldKind:armed?'weapon':null,dt,floor:()=>0});
    if(i<36)continue;
    const l=boneAt('thigh_l'),r=boneAt('thigh_r'),k=boneAt('calf_l'),foot=boneAt('foot_l');
    const a=Math.atan2(k.z-l.z,l.y-k.y)*180/Math.PI;
    const b=180-k.clone().sub(l).angleTo(k.clone().sub(foot))*180/Math.PI;
    const n=angles.length;
    if(n>=2)jerk.push(Math.abs(a-2*angles[n-1]+angles[n-2]));
    angles.push(a);bend.push(b);roll.push(Math.atan2(l.y-r.y,Math.abs(l.x-r.x))*180/Math.PI);
    height.push(boneAt('pelvis').y-100);
    if(i%6===0)gaps.push(sole());
   }
   if(armed)probeActor.gunMount.remove(rifle);
   const range=v=>Math.max(...v)-Math.min(...v);
   const m={pace,armed,thigh:range(angles),kneeMin:Math.min(...bend),kneeRange:range(bend),hipRoll:range(roll),hipBounce:range(height),minSole:Math.min(...gaps),maxSole:Math.max(...gaps),thighAccelRMS:Math.sqrt(jerk.reduce((s,x)=>s+x*x,0)/jerk.length)};
   stats.push(m);
   console.log('CHECK gait '+JSON.stringify(m));
   if(!baseline){
    verify(m.thigh>18&&m.kneeRange>20&&m.kneeMin<43&&m.hipRoll>1&&m.hipBounce<.25,'leg motion '+JSON.stringify(m));
    verify(m.minSole>-.035&&m.maxSole<.12,'boot contact '+JSON.stringify(m));
   }
  }
  if(baseline)return {stats,frames};
  for(const typeId of ['fuzil','sniper','g36']){
   const item=makeWeapon(typeId,RARITIES[2]),gun=buildGunMesh(item,null,true);
   probeActor.gunMount.add(gun);
   for(const state of [{},{moving:true,running:true},{crouch:true},{prone:true},{aim:true},{moving:true},{aim:true,pitch:.28},{reload:.55}]){
    sample({...state,weapon:true,heldKind:'weapon'},25,state.moving?5:0);
    const grip=gun.getObjectByName('FZ_grip').getWorldPosition(P()),support=gun.getObjectByName('FZ_support').getWorldPosition(P());
    const r=boneAt('hand_r').lerp(boneAt('middle_01_r'),.58),l=boneAt('hand_l').lerp(boneAt('middle_01_l'),.58);
    verify([r.x,r.y,r.z,l.x,l.y,l.z].every(Number.isFinite),'finite arm pose');
    const R=boneAt('upperarm_r'),L=boneAt('upperarm_l'),pelvis=boneAt('pelvis'),mid=R.clone().lerp(L,.5);
    const lateral=R.clone().sub(L).normalize(),vertical=mid.clone().sub(pelvis).projectOnPlane(lateral).normalize(),normal=P().crossVectors(lateral,vertical).normalize();
    const center=mid.clone().lerp(pelvis,.34);
    const stock=gun.getObjectByName('FZ_butt').getWorldPosition(P()),tip=gun.getObjectByName('FZ_muzzle').getWorldPosition(P());
    let clearance=Infinity;
    for(let j=0;j<=100;j++){
      const v=stock.clone().lerp(tip,j/100).sub(center);
      clearance=Math.min(clearance,Math.hypot(v.dot(lateral)/(R.distanceTo(L)*.45+.061),v.dot(vertical)/(mid.distanceTo(pelvis)*.46+.091),v.dot(normal)/.186));
    }
    const face=boneAt('Head').add(new THREE.Vector3(0,0,.028));
    const faceGap=new THREE.Line3(stock,tip).closestPointToPoint(face,true,P()).distanceTo(face);
    verify(faceGap>.10,'stock near face '+JSON.stringify({typeId,state,faceGap}));
    verify(clearance>=.999,'torso contact '+JSON.stringify({typeId,state,clearance}));
    console.log('CHECK grip '+JSON.stringify({typeId,state,faceGap,clearance,right:r.distanceTo(grip),left:l.distanceTo(support),drop:boneAt('upperarm_r').y-boneAt('lowerarm_r').y}));
    verify(r.distanceTo(grip)<.035&&(state.reload||l.distanceTo(support)<.16),'weapon sockets '+JSON.stringify({typeId,state,r:r.distanceTo(grip),l:l.distanceTo(support)}));
    if(state.prone)verify(bodySurface()>-.04&&bodySurface()<.22,'armed prone body contact');
   }
   sample({weapon:true,heldKind:'weapon'},30);
   const center=gun.getObjectByName('FZ_grip').getWorldPosition(P());
   const inv=probeActor.gunMount.getWorldQuaternion(new THREE.Quaternion()).invert();
   const rel=pt=>pt.sub(center).applyQuaternion(inv).toArray().map(n=>Math.round(n*1000));
   const names=['hand_r','middle_01_r','middle_02_r','middle_03_r','pinky_01_r','index_01_r','index_02_r','index_03_r','thumb_01_r','thumb_03_r','lowerarm_r','upperarm_r','lowerarm_l','upperarm_l','hand_l'];
   const middle=['middle_01_r','middle_02_r','middle_03_r'].map(n=>rel(boneAt(n)));
   verify(middle[0][0]<-8&&middle[1][0]>4&&middle[2][0]>4&&middle[2][2]<middle[1][2],'finger wrap '+JSON.stringify(middle));
   console.log('CHECK local '+typeId+' '+JSON.stringify(Object.fromEntries(names.filter(n=>probeActor.model.getObjectByName(n)).map(n=>[n,rel(boneAt(n))]))));
   let prevStock=null,maxStep=0,minForward=10,maxRight=0,maxLeft=0;
   let minFlex=180,maxSlip=0,refPalm,loYaw=10,hiYaw=-10;
   for(const pace of [0,1.6,3,5.8,7,3,1.6,0]){
    for(let frame=0;frame<30;frame++){
     sample({weapon:true,heldKind:'weapon',moving:pace>0,running:pace>4},1,pace);
     if(typeId==='fuzil'&&frame>=12&&frame<22&&frame%3===0&&(pace===1.6||pace===7)&&!frames[pace+'-'+frame]){
       const view=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1.62,1.62,1.114,-1.114,.05,8);
       view.background=new THREE.Color(0x859ba8);
       const key=new THREE.DirectionalLight(0xfff6eb,1.5);key.position.set(-4,6,3);
       view.add(new THREE.HemisphereLight(0xffffff,0xd4d2dc,1.6),key,probeActor.group);
       const target=probeActor.group.getWorldPosition(P()).add(new THREE.Vector3(0,1,0));
       cam.position.copy(target).add(new THREE.Vector3(-2,.05,.42));cam.lookAt(target);
       renderer.setPixelRatio(1);renderer.render(view,cam);
       frames[pace+"-"+frame]=renderer.domElement.toDataURL('image/png').split(',')[1];
       view.remove(probeActor.group);renderer.setPixelRatio(.5);
     }
     const get=n=>gun.getObjectByName('FZ_'+n).getWorldPosition(P());
     const q=probeActor.gunMount.getWorldQuaternion(new THREE.Quaternion()).invert();
     const palm=boneAt('hand_r').lerp(boneAt('middle_01_r'),.58).sub(get('grip')).applyQuaternion(q);
     refPalm??=palm.clone();
     maxSlip=Math.max(maxSlip,palm.distanceTo(refPalm));
     const e=boneAt('lowerarm_l'),u=boneAt('upperarm_l'),w=boneAt('hand_l');
     const flex=180-e.clone().sub(u).angleTo(e.clone().sub(w))*180/Math.PI;
     minFlex=Math.min(minFlex,flex);
     if(pace===7&&frame>8){
       const span=u.sub(boneAt('upperarm_r')),angle=Math.atan2(span.z,Math.abs(span.x));
       loYaw=Math.min(loYaw,angle);hiYaw=Math.max(hiYaw,angle);
     }
     const delta=get('butt').sub(boneAt('upperarm_r'));
     minForward=Math.min(minForward,delta.z);
     if(prevStock)maxStep=Math.max(maxStep,prevStock.distanceTo(delta));
     prevStock=delta;
     maxRight=Math.max(maxRight,boneAt('hand_r').lerp(boneAt('middle_01_r'),.58).distanceTo(get('grip')));
     maxLeft=Math.max(maxLeft,boneAt('hand_l').lerp(boneAt('middle_01_l'),.58).distanceTo(get('support')));
    }
   }
   const cycle=JSON.stringify({typeId,minForward,maxStep,maxRight,maxLeft,minFlex,maxSlip,loYaw,hiYaw});
   console.log('CHECK shoulder '+cycle);
   verify(maxSlip<.002&&hiYaw-loYaw>.025&&minFlex>12,'hand stability, shoulders, support '+cycle);
   verify(minForward>=.011&&maxStep<.065&&maxRight<.035&&maxLeft<.16,'stride '+cycle);
   probeActor.gunMount.remove(gun);
   const root=new THREE.Group(),hands=FortzoneModels.viewHands(root,gun,item,p.cosmetics,'anime-pilot');
   for(const state of [{},{aim:true},{running:true},{reload:.55}]){
    hands.animate({dt:.04,...state});
    for(const side of ['L','R']){
     const a=hands.actor.rig[side];
     verify(a.upper?.isBone&&a.fore.parent===a.upper,'continuous upper arm');
     root.updateMatrixWorld(true);
     const elbow=a.fore.getWorldPosition(P()),shoulder=a.upper.getWorldPosition(P());
     verify(Math.abs(elbow.distanceTo(shoulder)-a.upperReach)<.035,'upper arm attached '+JSON.stringify({side,actual:elbow.distanceTo(shoulder),expected:a.upperReach}));
     verify(a.hand.getWorldPosition(P()).distanceTo(root.localToWorld(hands.contacts[side].wrist.clone()))<.035,'wrist contact '+JSON.stringify({side,d:a.hand.getWorldPosition(P()).distanceTo(root.localToWorld(hands.contacts[side].wrist.clone()))}));
    }
   }
  }
  console.log('CHECK pose contacts '+JSON.stringify({stand,crouch,crouchGap,prone,hips,chest}));
  return {stats,frames};
 },!!process.env.BASELINE);
 fs.writeFileSync(process.env.BASELINE?'/tmp/original.json':'/tmp/candidate.json',JSON.stringify(stats));
 assert.deepEqual(errors,[]);
 fs.mkdirSync('/tmp/fz-pose',{recursive:true});
 for(const [pace,data] of Object.entries(shots))fs.writeFileSync('/tmp/fz-pose/pose-'+pace+'.png',Buffer.from(data,'base64'));
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
