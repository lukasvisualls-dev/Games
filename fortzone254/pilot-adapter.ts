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
const required=['Idle_Loop',...GAITS.map(g=>g.name),'Jump_Start','Jump_Loop','Jump_Land','Dash','Shot','Guard','Helm_Loop','Helm_Left','Helm_Right','Idle_Glove','Idle_Look'];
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
 // No Rockebox/KinemIQ/FORTZONE hands, rig or motion. A socket remains only for game inventory props.
 const gunMount=new T.Group();gunMount.name='AnimePilotInventorySocket';bone('hand_l').add(gunMount);
 gunMount.visible=false;
 function play(n:string){if(current===n)return;const a=actions.get(n);if(!a)return;actions.get(current)?.fadeOut(.13);current=n;a.reset().setLoop(oneShot.has(n)?T.LoopOnce:T.LoopRepeat,oneShot.has(n)?1:Infinity);a.clampWhenFinished=oneShot.has(n);a.setEffectiveWeight(1).fadeIn(.13).play();}
 function animate(o:any={}){
  const dt=Math.max(0,Math.min(.1,Number(o.dt)||.016));clock+=dt;
  const air=o.grounded===false, recoil=Number(o.recoil)>0, guard=!!o.guard;
  const running=!!o.running,moving=!!o.moving;
  const vel=o.preview?(moving?(running?5.7:1.45):0):Math.hypot(group.position.x-prev.x,group.position.z-prev.z)/Math.max(dt,.001);
  let next='Idle_Loop';
  if(moving){const gait=GAITS.reduce((a,b)=>Math.abs(b.speed-vel)<Math.abs(a.speed-vel)?b:a);next=gait.name;}
  if(o.previewClip&&actions.has(o.previewClip))next=o.previewClip;
  else if(seat)next='Helm_Loop';
  else if(air&&!airborne)next='Jump_Start';
  else if(air)next=current==='Jump_Start'&&actions.get(current).isRunning()?current:'Jump_Loop';
  else if(!air&&airborne)next='Jump_Land';
  else if(recoil&&!wasRecoil)next='Shot';
  else if(guard&&!wasGuard)next='Guard';
  else if(o.rollT>0)next='Dash';
  else if(oneShot.has(current)&&actions.get(current)?.isRunning())next=current;
  airborne=air;wasRecoil=recoil;wasGuard=guard;
  if(o.previewClip&&oneShot.has(next)&&current===next&&!actions.get(next)?.isRunning())current='';play(next);mixer.update(dt);model.updateMatrixWorld(true);knees.update();
  speed.set(0,0,moving?Math.max(0,Math.min(7,vel)):0);
  springs.update(bone('pelvis').getWorldPosition(feet),speed,0,clock,dt);
  prev.copy(group.position);
  // Original authored pistol remains holstered except during its draw animation.
  const holstered=!['Shot','Shot_Next','Run_Shot','Run_Next'].includes(current);
  const pistol=bone('Pistol');pistol.visible=holstered;
  const outline=model.getObjectByName('Pistol outline');if(outline)outline.visible=holstered;
  gunMount.visible=false;
 }
 function firstPerson(active:boolean){for(const n of ['Face','Hair','Face outline','Hair outline']){const m=model.getObjectByName(n);if(m)m.visible=!active;}}
 // The source eye/outline shader receives the actual render camera (including lobby/inventory).
 let frame=-1;
 model.traverse((m:any)=>{if(!m.isMesh)return;m.onBeforeRender=(r:any,_s:any,c:any)=>{const dt=frame!==r.info.render.frame ? .016 : 0;frame=r.info.render.frame;face.update(c,dt);updateToon(c);const u=m.material?.uniforms;if(u){if(u.uSide)u.uSide.value=face.uniforms.uSide.value;if(u.uAhead)u.uAhead.value.copy(face.uniforms.uAhead.value);if(u.uMiddle)u.uMiddle.value.copy(face.uniforms.uMiddle.value);if(u.uTurned)u.uTurned.value=TURNED.value;if(u.uPixel)u.uPixel.value=light.uPixel.value;}};});
 play('Idle_Loop');
 return {group,model,rig:{head},mats,gunMount,pilot:true,source:true,kiq:false,anatomical:true,animate,firstPerson,setCosmetics(){},seatPose(){seat=true;animate({grounded:true,dt:.016});},resetSeatPose(){seat=false;},get clip(){return current;}};
}
function preference(){try{return localStorage.getItem('fz_anime_pilot_camera')==='third'?'third':'first'}catch{return 'first'}}
function setPreference(v:string){if(v!=='first'&&v!=='third')return;try{localStorage.setItem('fz_anime_pilot_camera',v)}catch{}}
(window as any).AnimePilot={id,load,create,preference,setPreference,required,get ready(){return !!source},get error(){return error}};
