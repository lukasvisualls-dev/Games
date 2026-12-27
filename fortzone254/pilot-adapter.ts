// Integration layer; model, animation clips, brushes and springs are upstream Anime Pilot.
import * as T from 'three';
import {GAITS} from './upstream/models/gaits';
import {Knees} from './upstream/src/player/knees';
import {paintPilot} from './upstream/src/player/look';
import {Springs} from './upstream/src/player/springs';
import {updateToon} from './upstream/src/player/toon';
import {TURNED} from './upstream/src/player/face';
import {light} from './upstream/src/world/light';
const id='anime-pilot', asset='assets/anime-pilot/pilot.glb';
const required=['Idle_Loop',...GAITS.map(g=>g.name),'Jump_Start','Jump_Loop','Jump_Land','Dash','Shot','Run_Shot','Guard','Helm_Loop','Helm_Left','Helm_Right','Idle_Glove','Idle_Look','Lean_None','Lean_Ahead','Lean_Back','Bank_None','Bank_Left','Bank_Right','Drift','Shot_Next','Run_Next','Run_Guard'];
let source:any, error:string|undefined;
const load=async()=>{
 try{
  const gltf=await new (window as any).BattleGLTF.GLTFLoader().loadAsync(asset);
  const root=gltf.scene, clips=new Set(gltf.animations.map((a:any)=>a.name));
  const meshes=['Torso','Legs','Coat','Face','Hair','Pistol'];
  if(!required.every(c=>clips.has(c))||!meshes.every(n=>root.getObjectByName(n)?.isSkinnedMesh)||!['Head','pelvis','spine_03','hand_l','hand_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'].every(n=>root.getObjectByName(n)?.isBone))throw new Error('Anime Pilot: rig, mesh ou clipes originais ausentes');
  for(const n of meshes){const m=root.getObjectByName(n);if(m.geometry.attributes.color?.itemSize!==4||!m.geometry.attributes.uv)throw new Error('Anime Pilot: atributos originais de pintura ausentes');}
  source=gltf;return true;
 }catch(e){error=String(e);return false;}
};
function create(){
 if(!source)throw new Error('Anime Pilot ainda não foi instalado: '+error);
 const group=new T.Group(),model=(window as any).BattleGLTF.clone(source.scene);
 group.add(model);
 const bone=(n:string)=>{const b=model.getObjectByName(n);if(!b)throw new Error('Anime Pilot: '+n);return b;};
 const limb=(a:string,b:string,r:number,tip:number)=>({a:bone(a),b:bone(b),r,tip});
 const chains=(prefix:string)=>{let out:string[]=[];model.traverse((o:any)=>{if(o.isBone&&o.name.startsWith(prefix)&&o.name.endsWith('_0'))out.push(o.name.slice(0,-2));});return out;};
 model.traverse((o:any)=>{if(o.geometry)o.userData.sharedBattleGeometry=true;});
 const {face,meshes}=paintPilot(model),knees=new Knees(model),locks=['hair7','hair8'];
 const springs=new Springs(model,[
  {chains:chains('coat'),stiff:15,loose:9,damping:.50,air:1.15,inertia:.29,weight:5,limit:.19,clear:.026,open:true,inside:[limb('thigh_l','calf_l',.080,.062),limb('thigh_r','calf_r',.080,.062),limb('calf_l','foot_l',.066,.059),limb('calf_r','foot_r',.066,.059)]},
  {chains:chains('hair').filter(n=>!locks.includes(n)),stiff:17,loose:9,damping:.60,air:1.35,inertia:.32,weight:18,limit:.26,guide:{depth:[-.142,-.196,-.176,-.148]}},
  {chains:locks,stiff:25,loose:15,damping:.68,air:.78,inertia:.15,weight:6,limit:.19,lies:{on:bone('Torso'),hold:[.15,.70,1,1],loose:[.014,.008,.006,.006],aside:[.030,.022,.018,.018]}}
 ],bone('spine_03'));
 const mixer=new T.AnimationMixer(model);
 const actions=new Map(source.animations.map((c:any)=>[c.name,mixer.clipAction(c)])) as Map<string,any>;
 const oneShot=new Set(['Jump_Start','Jump_Land','Dash','Shot','Shot_Next','Guard','Idle_Glove','Idle_Look','Run_Shot','Run_Guard']);
 let current='',clock=0, airborne=false,wasRecoil=false,wasGuard=false,seat=false;
 const speed=new T.Vector3(),prev=new T.Vector3(),feet=new T.Vector3(),head=bone('Head');
 const mats:any[]=[];model.traverse((m:any)=>{if(!m.isMesh)return;m.userData.sharedBattleGeometry=true;const a=m.material;if(!mats.includes(a))mats.push(a);});
 // Attach only inventory props to the original skeleton.
 // Grip frame measured from the authored Shot pose at 250 ms.
 const gunMount=new T.Group();gunMount.name='AnimePilotInventorySocket';bone('hand_l').add(gunMount);
 gunMount.visible=false;
 const grip=new T.Quaternion(0,Math.SQRT1_2,Math.SQRT1_2,0);
 gunMount.quaternion.copy(grip);gunMount.position.set(-.018,.065,.064).applyQuaternion(grip);
 // The author's running shot only keys the upper body. Leave the legs on their own gait.
 const upper=new T.AnimationMixer(model),raise=upper.clipAction(source.animations.find((a:any)=>a.name==='Run_Shot'));
 const spine=bone('spine_01'), hand=bone('hand_l');
 const qParent=new T.Quaternion(),qAim=new T.Quaternion(),qOffset=new T.Quaternion(),qHand=new T.Quaternion();
 const axisX=new T.Vector3(1,0,0);
 function align(pitch:number){
  // In Run_Shot the pelvis belongs to the current gait, not Shot. Restore
  // the authored forward axis in that moving frame, retaining the shot kick.
  group.updateMatrixWorld(true);
  spine.parent.getWorldQuaternion(qParent);
  hand.getWorldQuaternion(qHand).multiply(grip);
  group.getWorldQuaternion(qAim).multiply(qOffset.setFromAxisAngle(axisX,-pitch));
  const local=qParent.clone().invert().multiply(qAim).multiply(qHand.invert()).multiply(qParent);
  spine.quaternion.premultiply(local);
 }
 let shotTime=.2,raised=false;
 function play(n:string){if(current===n)return;const a=actions.get(n);if(!a)return;actions.get(current)?.fadeOut(.13);current=n;a.reset().setLoop(oneShot.has(n)?T.LoopOnce:T.LoopRepeat,oneShot.has(n)?1:Infinity);a.clampWhenFinished=oneShot.has(n);a.setEffectiveWeight(1).fadeIn(.13).play();}
 function animate(o:any={}){
  const dt=Math.max(0,Math.min(.1,Number(o.dt)||.016));clock+=dt;
  const air=o.grounded===false, recoil=Number(o.recoil)>0, guard=!!o.guard;
  const running=!!o.running,moving=!!o.moving;
  const vel=o.preview?(moving?(running?5.7:1.45):0):Math.hypot(group.position.x-prev.x,group.position.z-prev.z)/Math.max(dt,.001);
  let next='Idle_Loop';
  if(moving){const gait=GAITS.reduce((a,b)=>Math.abs(b.speed-vel)<Math.abs(a.speed-vel)?b:a);next=gait.name;}
  if(o.previewClip&&actions.has(o.previewClip))next=o.previewClip;
  else if(seat)next=o.steer<-.12?'Helm_Left':o.steer>.12?'Helm_Right':'Helm_Loop';
  else if(air&&!airborne)next='Jump_Start';
  else if(air)next=current==='Jump_Start'&&actions.get(current).isRunning()?current:'Jump_Loop';
  else if(!air&&airborne)next='Jump_Land';
  else if(recoil&&!wasRecoil&&!o.weapon)next='Shot';
  else if(guard&&!wasGuard)next='Guard';
  else if(o.rollT>0)next='Dash';
  else if(oneShot.has(current)&&actions.get(current)?.isRunning())next=current;
  airborne=air;wasGuard=guard;
  if(o.previewClip&&oneShot.has(next)&&current===next&&!actions.get(next)?.isRunning())current='';play(next);
  if(raised)raise.stop();
  mixer.update(dt);
  raised=!!o.weapon&&!seat&&!o.preview&&o.phase==='playing'&&!o.swimming&&!o.rollT&&!o.ledge;
  if(raised){
   shotTime=(recoil&&!wasRecoil) ? .25 : (shotTime>=.25&&shotTime<.43 ? shotTime+dt : .20);
   raise.play();raise.paused=true;raise.time=.2;upper.update(0);
   const saved=spine.quaternion.clone();align(Math.max(-1.2,Math.min(1.25,(o.pitch||0)-(o.aim?0:.19))));
   if(shotTime!==.2){
    const adjust=spine.quaternion.clone().multiply(saved.invert());
    raise.time=shotTime;upper.update(0);spine.quaternion.premultiply(adjust);
   }
  }
  wasRecoil=recoil;
  group.updateMatrixWorld(true);knees.update();
  speed.set(0,0,moving?Math.max(0,Math.min(7,vel)):0);
  springs.update(bone('pelvis').getWorldPosition(feet),speed,0,clock,dt);
  prev.copy(group.position);
  // Inventory props are separate from her own thigh holster.
  gunMount.visible=!!(raised||(!seat&&o.heldKind&&o.heldKind!=='weapon'&&!o.preview&&o.phase==='playing'));
 }
 function firstPerson(active:boolean){for(const n of ['Face','Hair','Face outline','Hair outline']){const m=model.getObjectByName(n);if(m)m.visible=!active;}}
 // The source eye/outline shader receives the actual render camera (including lobby/inventory).
 let frame=-1;
 model.traverse((m:any)=>{if(!m.isMesh)return;m.onBeforeRender=(r:any,_s:any,c:any)=>{const dt=frame!==r.info.render.frame ? .016 : 0;frame=r.info.render.frame;face.update(c,dt);updateToon(c);const u=m.material?.uniforms;if(u){if(u.uSide)u.uSide.value=face.uniforms.uSide.value;if(u.uAhead)u.uAhead.value.copy(face.uniforms.uAhead.value);if(u.uMiddle)u.uMiddle.value.copy(face.uniforms.uMiddle.value);if(u.uTurned)u.uTurned.value=TURNED.value;if(u.uPixel)u.uPixel.value=light.uPixel.value;}};});
 play('Idle_Loop');
 return {group,model,rig:{head},mats,gunMount,pilot:true,source:true,kiq:false,anatomical:true,animate,firstPerson,setCosmetics(){},seatPose(steer=0){seat=true;animate({steer,grounded:true,dt:.016});},resetSeatPose(){seat=false;},get clip(){return current;}};
}
function preference(){try{return localStorage.getItem('fz_anime_pilot_camera')==='third'?'third':'first'}catch{return 'first'}}
function setPreference(v:string){if(v!=='first'&&v!=='third')return;try{localStorage.setItem('fz_anime_pilot_camera',v)}catch{}}
(window as any).AnimePilot={id,load,create,preference,setPreference,required,get ready(){return !!source},get error(){return error}};
