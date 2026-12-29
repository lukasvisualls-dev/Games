const fs=require('fs');
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r\n','\n');
function patch(f,...rules){let s=read(f);for(const [a,b] of rules){const n=typeof a==='string'?s.replace(a,()=>b):s.replace(a,b);if(n===s)throw Error(f+' missing '+a);s=n}fs.writeFileSync(f,s)}
patch('index.html',[/class="lobbyVersion">FORTZONE [\d.]+/,'class="lobbyVersion">FORTZONE 2.8.3'],
 [/<svg class="sniperReticle"[\s\S]*?<\/svg>(?=<span class="sniperCaption")/,'']);
patch('style.css',[/\.sniperReticle\{[^}]+\}/,'']);
patch('game.js',
 ['function updateFirstPersonView(dt=.016){',`// Fit the optical image to the real rear glass rather than a floating HUD circle.
function mountOpticalGlass(held,it){
 if(sightPower(it)<=1)return null;
 const glass=held.children.find(o=>o.name==='Vidro'&&o.userData.fzAcessorio);
 if(!glass?.geometry)return null;
 const pos=glass.geometry.attributes.position;glass.geometry.computeBoundingBox();
 const rear=glass.geometry.boundingBox.min.z,box=new THREE.Box3(),v=new THREE.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);if(v.z<=rear+.004)box.expandByPoint(v);}
 if(box.isEmpty())return null;
 const radius=Math.min(box.max.x-box.min.x,box.max.y-box.min.y)*.5;
 if(!(radius>.005))return null;
 const center=box.getCenter(v);center.z=rear-.0016;
 const lens=new THREE.Mesh(new THREE.CircleGeometry(radius*.99,64),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:true,depthWrite:true}));
 lens.name='FZ_opticalGlass';lens.position.copy(center);lens.rotation.y=Math.PI;lens.visible=false;glass.add(lens);
 const cv=document.createElement('canvas');cv.width=cv.height=512;const ctx=cv.getContext('2d');
 ctx.clearRect(0,0,512,512);ctx.strokeStyle='#10191d';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(14,256);ctx.lineTo(250,256);ctx.moveTo(262,256);ctx.lineTo(498,256);ctx.moveTo(256,14);ctx.lineTo(256,250);ctx.moveTo(256,262);ctx.lineTo(256,498);ctx.stroke();
 ctx.beginPath();for(let i=-4;i<=4;i++)if(i){const x=256+i*30;ctx.moveTo(x,250);ctx.lineTo(x,262);if(i>0){const y=256+i*30;ctx.moveTo(250,y);ctx.lineTo(262,y);}}ctx.stroke();
 ctx.fillStyle='#ec5656';ctx.beginPath();ctx.arc(256,256,2.8,0,Math.PI*2);ctx.fill();
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const reticle=new THREE.Mesh(new THREE.CircleGeometry(radius*.99,64),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
 reticle.name='FZ_opticalReticle';reticle.position.z=.0005;lens.add(reticle);reticle.renderOrder=1020;lens.renderOrder=1015;
 return {lens,radius,glass,reticle};
}
function updateFirstPersonView(dt=.016){`],
 ['(p.firstPerson||(standardAiming()&&!p.shoulderView))&&!sniperAiming()','(p.firstPerson||sniperAiming()||(standardAiming()&&!p.shoulderView))'],
 ['game.fpView={group,held,hands,flash,key:viewKey,motion:{ads:standardAiming()?1:0,saca:0}};','game.fpView={group,held,hands,flash,optical:mountOpticalGlass(held,it),key:viewKey,motion:{ads:standardAiming()||sniperAiming()?1:0,saca:0}};'],
 ['const {group,hands,motion}=game.fpView;','const {group,hands,motion,optical}=game.fpView;\n const scoped=sniperAiming()&&!!optical;\n if(optical)optical.lens.visible=scoped;'],
 ['aim:standardAiming(),moving:p.walking','aim:standardAiming()||scoped,moving:p.walking'],
 ['if(p.char.pilot)group.rotateZ((p.lean||0)*.16);','if(p.char.pilot)group.rotateZ((p.lean||0)*.16);\n // A dedicated near-plane pass renders the weapon close to the eye without changing world depth precision.\n if(scoped){\n  group.scale.set(1.32,1.32,1);group.updateMatrixWorld(true);camera.updateMatrixWorld(true);\n  const point=optical.lens.getWorldPosition(new THREE.Vector3()),depth=optical.radius*game.fpView.held.scale.x*1.32/(Math.tan(camera.fov*Math.PI/360)*.53);\n  const target=new THREE.Vector3(0,0,-Math.max(.024,depth)).applyMatrix4(camera.matrixWorld);\n  group.position.add(target.sub(point));group.updateMatrixWorld(true);\n }'],
 ['group.quaternion.copy(rotation);group.rotateX(-i*.105);','group.quaternion.copy(rotation);group.rotateX(i*.105);'],
 ['group.visible=fit;','group.visible=fit;\n  if(scoped&&fit){const center=optical.lens.getWorldPosition(new THREE.Vector3()).project(camera);if(Math.abs(center.x)>.12||Math.abs(center.y)>.12){optical.lens.visible=false;}}'],
 ['FZ2Render.render(game.scene,camera,elapsed);if(sniperAiming())FZ2Render.opticalLens(game.scene,camera,scopeZoom);','if(sniperAiming()&&game.fpView?.group.visible&&game.fpView.optical?.lens.visible)FZ2Render.scopedFrame(game.scene,camera,elapsed,scopeZoom,game.fpView);else FZ2Render.render(game.scene,camera,elapsed);']);
patch('fz2-render.js',
 [/ \/\/ Independent optical camera\.[\s\S]*?(?= const smooth=v=>)/,` // Render the independent optical projection directly into the physical rear glass.
 let opticalTarget=null,opticalCamera=null,weaponCamera=null,weaponScene=null,viewLights=null;
 function opticalLens(scene,cam,zoom,view){
  if(!view?.optical?.lens)return;
  const size=renderer.getSize(new THREE.Vector2()),side=Math.min(size.x,size.y)*.53;
  const resolution=Math.max(256,Math.min(768,Math.ceil(side*renderer.getPixelRatio())));
  if(!opticalTarget){opticalCamera=new THREE.PerspectiveCamera();opticalTarget=new THREE.WebGLRenderTarget(resolution,resolution,{type:THREE.HalfFloatType,depthBuffer:true});}
  if(Math.abs(opticalTarget.width-resolution)>64)opticalTarget.setSize(resolution,resolution);
  opticalCamera.copy(cam);opticalCamera.aspect=1;
  const glass=view.optical.lens,center=glass.getWorldPosition(new V3()),edge=glass.localToWorld(new V3(view.optical.radius,0,0));
  const distance=Math.max(.02,center.distanceTo(cam.position)),shown=Math.min(.8,Math.max(.2,center.distanceTo(edge)/distance/Math.tan(cam.fov*Math.PI/360)));
  opticalCamera.fov=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*shown/Math.max(1,zoom))*180/Math.PI;opticalCamera.updateProjectionMatrix();opticalCamera.updateMatrixWorld(true);
  const auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate,tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,visible=view.group.visible;
  try{
   view.group.visible=false;renderer.shadowMap.autoUpdate=false;renderer.autoClear=true;renderer.toneMapping=THREE.NoToneMapping;
   renderer.setRenderTarget(opticalTarget);renderer.render(scene,opticalCamera);
   if(glass.material.map!==opticalTarget.texture){glass.material.map=opticalTarget.texture;glass.material.needsUpdate=true;}
  }finally{view.group.visible=visible;renderer.setRenderTarget(null);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadow;renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;}
 }
 function scopedFrame(scene,cam,ms,zoom,view){
  opticalLens(scene,cam,zoom,view);
  if(!weaponScene){
   weaponScene=new THREE.Scene();weaponCamera=new THREE.PerspectiveCamera();
   viewLights=[new THREE.HemisphereLight(0xdceaff,0x6b675e,1.35),new THREE.DirectionalLight(0xfff2d4,2.0),new THREE.DirectionalLight(0xb8d8ff,.63)];
   viewLights[1].position.set(3,7,-4);viewLights[2].position.set(-3,2,4);weaponScene.add(...viewLights);
  }
  // The world keeps its original near/far range and all scene effects.
  const group=view.group,parent=group.parent,auto=renderer.autoClear,tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,shadow=renderer.shadowMap.autoUpdate;
  group.visible=false;
  try{render(scene,cam,ms);}finally{group.visible=true;}
  weaponScene.environment=scene.environment;weaponCamera.copy(cam);weaponCamera.near=.012;weaponCamera.far=12;weaponCamera.updateProjectionMatrix();weaponCamera.updateMatrixWorld(true);
  try{
   weaponScene.add(group);renderer.setRenderTarget(null);renderer.clearDepth();renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=sky.exposure*.86;
   renderer.render(weaponScene,weaponCamera);
  }finally{parent.add(group);renderer.autoClear=auto;renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;renderer.shadowMap.autoUpdate=shadow;}
 }
`],
 ['render,opticalLens,get opticalCamera()','render,opticalLens,scopedFrame,get opticalCamera()']);
patch('game.js',["reticle.name='FZ_opticalReticle';","reticle.name='FZ_opticalReticle';reticle.userData.ownedLocationTexture=true;"]);
patch('anime-pilot.js',
 ["const speed = new Vector3(), prev = new Vector3(), feet = new Vector3(), head = bone(\"Head\");","const speed = new Vector3(), prev = new Vector3(), feet = new Vector3(), head = bone(\"Head\");\n        let gaitSpeed=0,gaitRate=1,gaitInit=false;"],
 ['function fitArm([a,b,h,f],target,along,pole){','function fitArm([a,b,h,f],target,along,pole,torso){'],
 ['const elbow=start.clone().addScaledVector(dir,x).addScaledVector(pole,Math.sqrt(Math.max(0,len*len-x*x)));',`const bend=Math.sqrt(Math.max(0,len*len-x*x)),mid=start.clone().addScaledVector(dir,x);
          let elbow=mid.clone().addScaledVector(pole,bend);
          if(torso){
            const v=new Vector3(),cost=pt=>{
              v.copy(pt).sub(torso.center);
              const a=v.dot(torso.side)/torso.width,b=v.dot(torso.up)/.235,c=v.dot(torso.front)/.145;
              return Math.max(0,1.16-Math.sqrt(a*a+b*b+c*c));
            };
            const probe=new Vector3(),candidate=new Vector3();
            const score=(e,theta)=>{let n=Math.abs(theta)*.025;for(const t of [.34,.58,.82,1])n+=cost(probe.copy(start).lerp(e,t))*1.8;for(const t of [.22,.45,.68,.90])n+=cost(probe.copy(e).lerp(wrist,t))*2.7;return n;};
            let best=score(elbow,0);
            if(best>.025)for(const theta of [.38,-.38,.78,-.78,1.19,-1.19,1.65,-1.65,2.2,-2.2,Math.PI]){
              candidate.copy(pole).applyAxisAngle(dir,theta).multiplyScalar(bend).add(mid);
              const n=score(candidate,theta);if(n<best){best=n;elbow.copy(candidate);}if(best<.04)break;
            }
          }`],
 ['const origin=R.clone().lerp(L,.23).add(local(0,o.aim?.025:-.045,.015-.028*(o.recoil||0)));',`const side=R.clone().sub(L).normalize(),bodyQ=wq(group),up=new Vector3(0,1,0).applyQuaternion(bodyQ),ahead=new Vector3(0,0,1).applyQuaternion(bodyQ);
          const torso=o.prone?null:{center:R.clone().lerp(L,.5).addScaledVector(up,-.115),side,up,front:ahead,width:R.distanceTo(L)*.5+.035};
          // The stock and support wrist stay in front of the torso, not inside the chest.
          const origin=R.clone().lerp(L,.17).add(local(0,o.aim?.025:-.048,(o.prone?.022:.105)-.028*(o.recoil||0))); `],
 ['          const side=R.clone().sub(L).normalize();\n          fitArm(arms[0],hand,local(0,.45,1).normalize(),local(0,-1,0).addScaledVector(side,.55));','          fitArm(arms[0],hand,local(0,.45,1).normalize(),local(0,-1,.18).addScaledVector(side,.82),torso);'],
 ['fitArm(arms[1],front,along,local(0,-1,0).addScaledVector(side,-.35));','fitArm(arms[1],front,along,local(0,-1,.22).addScaledVector(side,-.82),torso);'],
 ['          actions.get(current)?.fadeOut(fade);\n          current = n;\n          a.reset().setLoop(oneShot.has(n) ? LoopOnce : LoopRepeat, oneShot.has(n) ? 1 : Infinity);','          const old=actions.get(current),phase=GAITS.some(g=>g.name===current)&&GAITS.some(g=>g.name===n)&&old?((old.time/old.getClip().duration)%1+1)%1:null;\n          old?.fadeOut(fade);\n          current = n;\n          a.reset().setLoop(oneShot.has(n) ? LoopOnce : LoopRepeat, oneShot.has(n) ? 1 : Infinity);\n          if(phase!==null)a.time=phase*a.getClip().duration;'],
 ['const vel = o.preview ? moving ? running ? 5.7 : 1.45 : 0 : Math.hypot(group.position.x - prev.x, group.position.z - prev.z) / Math.max(dt, 1e-3);',`const measured=o.preview?(moving?(running?5.7:1.45):0):gaitInit?Math.hypot(group.position.x-prev.x,group.position.z-prev.z)/Math.max(dt,1e-3):0;
          gaitInit=true;
          const vel=measured>18?0:Math.min(12,measured);
          gaitSpeed+=( (moving?vel:0)-gaitSpeed)*(1-Math.exp(-dt*(moving?12:17)));
          if(moving&&gaitSpeed<.55)gaitSpeed=.55;
          o.locomotionSpeed=gaitSpeed;`],
 ['const gait = GAITS.reduce((a, b) => Math.abs(b.speed - vel) < Math.abs(a.speed - vel) ? b : a);\n            next = gait.name;',`const allowed=running?GAITS:GAITS.filter(g=>g.name!=='Sprint_Loop');
            const candidate=allowed.reduce((a,b)=>Math.abs(b.speed-gaitSpeed)<Math.abs(a.speed-gaitSpeed)?b:a);
            const prior=allowed.find(g=>g.name===current);
            const gait=prior&&Math.abs(prior.speed-gaitSpeed)<=Math.abs(candidate.speed-gaitSpeed)+.42?prior:candidate;
            next=gait.name;`],
 ['play(next,resumed?.065:.13);\n          if(gait)actions.get(next).setEffectiveTimeScale(Math.max(.65,Math.min(1.55,(vel||gait.speed)/gait.speed)));\n          else actions.get(next)?.setEffectiveTimeScale(1);',`play(next,resumed?.065:gait?.name?.includes('Sprint')?.19:.17);
          const rate=gait?MathUtils.clamp(gaitSpeed/gait.speed,.64,1.65):1;
          gaitRate+=(rate-gaitRate)*(1-Math.exp(-dt*13));
          if(gait)actions.get(next).setEffectiveTimeScale(gaitRate);
          else actions.get(next)?.setEffectiveTimeScale(1);`]);
patch('pilot-motion.js',
 ["else if(o.moving&&!o.running&&o.weapon)key='Reference_swat_walk';","else if(o.moving&&!o.running&&o.weapon&&(o.locomotionSpeed??0)<3.2)key='Reference_swat_walk';"],
 ['if(phase<0)phase=(elapsed*30/(clip.length-1))%1;','if(phase<0){const pacing=key===\'Reference_swat_walk\'||key===\'Reference_walk_back\'?clamp((o.locomotionSpeed||2)/2.25,.55,1.65):1;phase=(elapsed*30*pacing/(clip.length-1))%1;}']);
