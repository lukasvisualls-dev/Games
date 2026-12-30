// Use the same skinned garment, glove shader and skeleton as the world character.
function pilotArms(prefs){
 const T=THREE,V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 const actor=AnimePilot.create(), root=actor.group, rig={};
 actor.setCosmetics(prefs);
 const bone=name=>actor.model.getObjectByName(name);
 root.updateMatrixWorld(true);
 root.traverse(m=>{
  if(!m.isMesh)return;
  if(!/^(Torso|Coat)( outline)?$/.test(m.name)||!m.isSkinnedMesh){m.visible=false;return}
  const g=m.geometry,idx=g.attributes.skinIndex,weights=g.attributes.skinWeight;
  const arm=m.skeleton.bones.map(b=>/upperarm|lowerarm|hand_|thumb_|index_|middle_|ring_|pinky_|forearm/.test(b.name));
  const keep=new Uint8Array(idx.count);
  for(let i=0;i<idx.count;i++)for(let j=0;j<4;j++){
   const n=i*4+j;
   if(arm[idx.array[n]]&&weights.array[n]>.02)keep[i]=1;
  }
  const faces=[],src=g.index?.array;
  for(let i=0;i<(src?.length||idx.count);i+=3){
   const a=src?src[i]:i,b=src?src[i+1]:i+1,c=src?src[i+2]:i+2;
   if(keep[a]&&keep[b]&&keep[c])faces.push(a,b,c);
  }
  m.geometry=g.clone().setIndex(faces);
  const w=m.geometry.attributes.skinWeight;
  for(let i=0;i<idx.count;i++)for(let j=0;j<4;j++){
   if(!arm[idx.array[i*4+j]])w.array[i*4+j]=0;
  }
  m.normalizeSkinWeights();
  m.userData.sharedBattleGeometry=false;m.frustumCulled=false;
 });
 for(const side of ['L','R']){
  const id=side.toLowerCase(),upper=bone('upperarm_'+id),fore=bone('lowerarm_'+id),hand=bone('hand_'+id);
  const fingers=['thumb','index','middle','ring','pinky'].map(n=>[1,2,3].map(i=>bone(n+'_0'+i+'_'+id)).filter(Boolean).map(b=>[b,b.quaternion.clone()]));
  const upperReach=upper.getWorldPosition(V()).distanceTo(fore.getWorldPosition(V()));
  const foreReach=fore.getWorldPosition(V()).distanceTo(hand.getWorldPosition(V()));
  rig[side]={upper,fore,hand,fingers,elbowLocal:fore.position.clone(),upperReach,foreReach};
 }
 return {group:root,rig,viewPose(sockets){
  for(const side of ['L','R']){
   const {upper,fore,hand,fingers,elbowLocal,upperReach,foreReach}=rig[side],s=sockets[side],sign=side==='L'?1:-1;
   const y=s.facing.clone().normalize();
   // Bound wrist flexion around the forearm, preserving the palm roll.
   const bend=y.angleTo(s.axis);
   if(bend>.92)y.applyAxisAngle(V().crossVectors(s.axis,y).normalize(),.92-bend);
   const x=s.normal.clone().projectOnPlane(y).normalize().multiplyScalar(sign);
   const z=V().crossVectors(x,y).normalize();
   const world=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
   const axis=s.axis.clone().normalize(),desired=Q().setFromUnitVectors(hand.position.clone().normalize().applyQuaternion(world),axis).multiply(world);
   // Retain the original upper-arm geometry and build a continuous elbow.
   // The shoulder is directed below/behind the camera instead of ending in
   // an open cut at the forearm (visible when raising the weapon at a wall).
   const elbow=s.wrist.clone().addScaledVector(axis,-foreReach);
   const shoulder=elbow.clone().add(V().set(-sign*.20,-.40,.30).normalize().multiplyScalar(upperReach));
   const upperParent=upper.parent;upperParent.updateWorldMatrix(true,false);
   const upperRelative=root.parent.matrixWorld.clone().invert().multiply(upperParent.matrixWorld);
   const upperWorld=Q().setFromUnitVectors(elbowLocal.clone().normalize(),elbow.clone().sub(shoulder).normalize());
   upper.position.copy(shoulder).applyMatrix4(upperRelative.clone().invert());
   upper.quaternion.copy(Q().setFromRotationMatrix(new T.Matrix4().extractRotation(upperRelative)).invert()).multiply(upperWorld);
   upper.updateWorldMatrix(true,false);
   const parent=fore.parent,relative=root.parent.matrixWorld.clone().invert().multiply(parent.matrixWorld);
   // Preserve the precise wrist socket even on scaled view models.
   fore.position.copy(elbow).applyMatrix4(relative.clone().invert());
   fore.quaternion.copy(Q().setFromRotationMatrix(new T.Matrix4().extractRotation(relative)).invert()).multiply(desired);
   hand.quaternion.copy(desired.invert()).multiply(world);
   fingers.forEach((chain,i)=>chain.forEach(([b,q],j)=>{
    b.quaternion.copy(q);
    const amount=T.MathUtils.clamp(s.curl[i]||0,0,.85);
    if(i)b.rotateZ(-sign*amount*(j===1?1.38:1.04));
    else {b.rotateY(sign*amount*(j===0?.55:.18));b.rotateZ(-sign*amount*.38);}
   }));
  }
 }};
}
