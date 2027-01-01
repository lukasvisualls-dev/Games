/* Uploaded CC-BY models. Cache one source per asset; instances share GPU resources. */
const FZ311Assets=(()=>{
 const entries={
  medkit:{file:'soviet_medical_kit.glb',axis:'x',length:.34,yaw:Math.PI/2},
  smoke:{file:'pubg_mobile_smoke_grenade.glb',axis:'y',length:.23,yaw:0},
  rpg:{file:'rpg-7.glb',axis:'z',length:1.10,yaw:Math.PI/2},
  helicopter:{file:'hind_attack_helicopter.glb',axis:'z',length:17.4,yaw:0,ground:true},
  airplane:{path:'assets/costa/fz25aviao.glb',axis:'z',length:19.5,yaw:0,ground:true}
 };
 const sources=new Map(),sizes=new Map();let promise;
 function preload(){
  return promise??=Promise.all(Object.entries(entries).map(async([id,entry])=>{
   const scene=(await new BattleGLTF.GLTFLoader().loadAsync(entry.path||'assets/fortzone311/'+entry.file)).scene;
   const rotated=new THREE.Group();rotated.add(scene);scene.rotation.y+=entry.yaw;
   rotated.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(rotated),size=box.getSize(new THREE.Vector3()),mid=box.getCenter(new THREE.Vector3());
   if(!Number.isFinite(size[entry.axis])||size[entry.axis]<1e-6)throw Error('Modelo sem dimensões válidas: '+id);
   if(entry.ground)mid.y=box.min.y;
   const pivot=new THREE.Group(),root=new THREE.Group(),scale=entry.length/size[entry.axis];
   rotated.position.sub(mid);pivot.scale.setScalar(scale);pivot.add(rotated);root.add(pivot);
   sizes.set(id,size.multiplyScalar(scale));
   root.traverse(o=>{if(o.isMesh){o.userData.sharedBattleGeometry=true;o.userData.sharedBattleMaterial=true;o.castShadow=true;o.receiveShadow=true;}});
   if(id==='rpg'){
    const socket=(name,x,y,z)=>{const o=new THREE.Object3D();o.name=name;o.position.set(x,y,z);root.add(o);};
    socket('FZ_grip',0,-.105,-.05);socket('FZ_support',0,-.065,.22);socket('FZ_butt',0,.0,-.49);socket('FZ_muzzle',0,.02,.57);
   }
   if(id==='airplane')FZ31Aviacao.pinta(root);
   sources.set(id,root);
  })).catch(e=>{promise=null;throw e;});
 }
 const model=id=>sources.get(id)?.clone(true)||null;
 const dimensions=id=>sizes.get(id)?.clone()||null;
 return {preload,model,dimensions};
})();
