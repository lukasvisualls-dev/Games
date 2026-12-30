/* Skin the user-supplied quadrupeds once, retain their textures and mesh
 * topology. Each instance owns a skeleton, not a mutable vertex buffer. */
const WildlifeRig=(()=>{
 const V=THREE.Vector3,cache=new Map();
 function template(k){
  if(cache.has(k))return cache.get(k);
  const o=FieldKit.model(k);o.updateMatrixWorld(true);
  const parts=[];o.traverse(m=>{if(m.isMesh){const geometry=m.geometry.clone().applyMatrix4(m.matrixWorld);parts.push({geometry,material:m.material})}});
  const [w,h,l]=FieldKit.dims[k],low=[];
  for(const {geometry} of parts){const p=geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<h*.17)low.push([p.getX(i),p.getZ(i)])}
  // Infer the front/rear paw locations from the actual original feet.
  const average=(arr,i,fallback)=>arr.length?arr.reduce((s,p)=>s+p[i],0)/arr.length:fallback;
  let front=average(low.filter(p=>p[1]>0),1,l*.24),rear=average(low.filter(p=>p[1]<=0),1,-l*.24);
  if(front-rear<l*.19){front=l*.23;rear=-l*.25}
  const x=Math.max(w*.16,average(low,0,0)+average(low.map(p=>[Math.abs(p[0]),p[1]]),0,w*.23));
  const desc=[['root',-1,[0,0,0]],['chest',0,[0,h*.55,0]],['head',1,[0,h*.65,front+l*.09]],['tail',1,[0,h*.52,rear-l*.08]]];
  for(const side of [-1,1])for(const f of [false,true]){
   const z=f?front:rear,i=desc.length;desc.push(['leg'+i,1,[side*x,h*.53,z]],['knee'+i,i,[side*x,h*.26,z+(f?-.02:.035)*l]])
  }
  const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
  for(const {geometry} of parts){const p=geometry.attributes.position,indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
   for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),fore=Math.abs(Z-front)<Math.abs(Z-rear),leg=4+(X>0?4:0)+(fore?2:0),
     height=Y/h,legWeight=(1-smooth(.39,.62,height))*Math.max(0,1-Math.abs(Z-(fore?front:rear))/(l*.27)),lower=1-smooth(.19,.39,height),
     headW=smooth(front+l*.035,front+l*.22,Z)*smooth(.38,.66,height),tailW=(1-smooth(rear-l*.30,rear-l*.035,Z))*smooth(.35,.7,height);
    const a=[[1,Math.max(.001,(1-legWeight)*(1-headW)*(1-tailW))],[leg,legWeight*(1-lower)],[leg+1,legWeight*lower],[2,(1-legWeight)*headW],[3,(1-legWeight)*tailW]].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=a.reduce((n,v)=>n+v[1],0);
    a.forEach((v,j)=>{indices[i*4+j]=v[0];weights[i*4+j]=v[1]/sum})
   }
   geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));geometry.computeBoundingSphere()
  }
  const t={parts,desc,h,l};cache.set(k,t);return t
 }
 function create(k){
  const t=template(k),o=new THREE.Group(),bones=t.desc.map(([name])=>{const b=new THREE.Bone();b.name=name;return b});
  t.desc.forEach(([name,parent,p],i)=>{const b=bones[i];b.position.fromArray(p);if(parent>=0){b.position.sub(new V(...t.desc[parent][2]));bones[parent].add(b)}else o.add(b)});
  o.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);
  for(const {geometry,material} of t.parts){const m=new THREE.SkinnedMesh(geometry,material);m.userData.sharedBattleGeometry=m.userData.sharedBattleMaterial=true;m.castShadow=m.receiveShadow=true;o.add(m);m.bind(skeleton);m.frustumCulled=false}
  const pose=(phase,speed,feeding,dt)=>{
   const run=clamp(speed/4,0,1),move=clamp(speed/.8,0,1),amp=(.27+run*.47)*move;
   bones[1].rotation.x=Math.sin(phase*2)*.035*move; bones[1].position.y=t.h*.55+Math.sin(phase*2)*t.h*.019*move;
   bones[2].rotation.x=feeding?.42+.13*Math.sin(phase*.7):-.025+.07*Math.sin(phase*.62);bones[2].rotation.y=Math.sin(phase*.34)*.11;
   bones[3].rotation.y=Math.sin(phase*.75)*(.18+run*.22);bones[3].rotation.x=.03*Math.sin(phase*1.2);
   for(let i=0;i<4;i++){
    const a=phase+(i===0||i===3?0:Math.PI)+(run<.35?(i%2)*.55:0),s=Math.sin(a),b=bones[4+i*2],knee=bones[5+i*2];
    b.rotation.x=s*amp;knee.rotation.x=-Math.max(0,s)*(.44+run*.48)*move;
   }
  };
  return {o,bones,pose}
 }
 return {create}
})();
