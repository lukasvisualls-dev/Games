/* MakeHuman CC0 continuous surfaces, transferred onto the existing FORTZONE skeleton.
   Garment regions are clipped at continuous anatomical boundaries; underwear is permanent. */
const FortzoneHuman=(()=>{
 const modelData={},geometryCache={};
 const pixels=new Uint8Array(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,c=(x%4===0||y%4===0)?198:230;pixels.set([c,c,c,255],i);}
 const fabric=new THREE.DataTexture(pixels,32,32,THREE.RGBAFormat);fabric.wrapS=fabric.wrapT=THREE.RepeatWrapping;fabric.repeat.set(2,6);fabric.needsUpdate=true;
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 async function load(){
  const base='assets/fortzone-human/',r=await fetch(base+'manifest.json');if(!r.ok)throw Error('Malhas anatômicas ausentes');
  const manifest=await r.json();
  await Promise.all(['male','female'].map(async sex=>{
   if(!Array.isArray(manifest[sex])||manifest[sex].some(n=>!new RegExp('^'+sex+'-[0-9]+\\.bin$').test(n)))throw Error('Manifesto inválido');
   const parts=await Promise.all(manifest[sex].map(async n=>{const a=await fetch(base+n);if(!a.ok)throw Error('Malha ausente: '+n);return a.arrayBuffer();}));
   const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
   const d=JSON.parse(await new Response(stream).text());if(d.bones.length!==46||!d.layers['garment:shirt'])throw Error('Modelo inválido');modelData[sex]=d;
  }));
 }
 function create(group,model,rig,by,id,mats){
  const sex=id==='soldier-female'?'female':'male',d=modelData[sex];if(!d)throw Error('Modelo anatômico não carregado');
  const boneMap={hips:by('Hips'),spine:rig.spine,neck:by('neck'),head:rig.head};
  for(const side of ['L','R'])for(const part of ['thigh','calf','foot','upper','fore','hand'])boneMap[side+part]=rig[side][part];
  const core=d.bones.slice(0,16);if(core.some(k=>!boneMap[k]))throw Error('Rig incompleto');
  group.updateMatrixWorld(true);const at=b=>group.worldToLocal(b.getWorldPosition(V())),dest=Object.fromEntries(core.map(k=>[k,at(boneMap[k])]));
  const src=Object.fromEntries(Object.entries(d.joints).map(([k,p])=>[k,V().fromArray(p)]));
  const scale=2.15/d.height;
  // One continuous anatomical upper torso, neck and skull; no artificial head lift.
  const origin=src.Lupper.clone().lerp(src.Rupper,.5),anchor=dest.Lupper.clone().lerp(dest.Rupper,.5);
  const upperPoint=p=>p.clone().sub(origin).multiplyScalar(scale).add(anchor);
  // Move the actual neck/head pivots as well so their rotations cannot orbit an
  // offset skull. Only the cloned character is modified, never the source GLB.
  for(const k of ['neck','head']){
   const b=boneMap[k];b.position.copy(b.parent.worldToLocal(group.localToWorld(upperPoint(src[k]))));group.updateMatrixWorld(true);dest[k]=at(b);
  }
  const transforms={};
  for(const k of core){
   if(['spine','neck','head'].includes(k)){transforms[k]={scale,apply:upperPoint};continue;}
   const next={thigh:'calf',calf:'foot',upper:'fore',fore:'hand'}[k.slice(1)];
   const parent=k.endsWith('hand')?k[0]+'fore':null,child=next?k[0]+next:null;
   let q=new THREE.Quaternion(),ratio=scale;
   if(child||parent){const a=child?src[child].clone().sub(src[k]):src[k].clone().sub(src[parent]),b=child?dest[child].clone().sub(dest[k]):dest[k].clone().sub(dest[parent]);if(a.length()>.001&&b.length()>.001){ratio=b.length()/a.length();q.setFromUnitVectors(a.normalize(),b.normalize());}}
   const lengthScale=Math.max(scale*.70,Math.min(scale*1.35,ratio));
   transforms[k]={q,scale:lengthScale,apply:p=>p.clone().sub(src[k]).multiplyScalar(lengthScale).applyQuaternion(q).add(dest[k])};
  }
  const fingers={L:[],R:[]};
  for(const side of ['L','R']){
   const hand=transforms[side+'hand'],p=(digit,seg)=>hand.apply(src[side+'finger'+digit+'-'+seg]);
   const palm=p(3,1).clone().lerp(hand.apply(src[side+'hand']),.35);
   const across=p(5,1).sub(p(2,1)),along=p(3,1).sub(hand.apply(src[side+'hand']));
   // MakeHuman palms face the ground in the bind pose. Orient the normal using
   // the transferred anatomical down vector, independently for each hand.
   const down=V(0,-1,0).applyQuaternion(hand.q),normal=across.cross(along).normalize();if(normal.dot(down)<0)normal.negate();
   for(let digit=1;digit<=5;digit++){
    let parent=boneMap[side+'hand'];const chain=[];
    for(let seg=1;seg<=3;seg++){
     const key=side+'finger'+digit+'-'+seg,b=new THREE.Bone();b.name='FZ_'+key;
     b.position.copy(parent.worldToLocal(group.localToWorld(p(digit,seg))));parent.add(b);group.updateMatrixWorld(true);
     const dir=p(digit,seg+1).sub(p(digit,seg)).normalize();
     const toward=digit===1?palm.clone().sub(p(digit,seg)).normalize().addScaledVector(normal,.45):normal;
     const localAxis=dir.cross(toward).normalize().transformDirection(group.matrixWorld).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
     if(localAxis.lengthSq()<.5)localAxis.set(1,0,0);
     boneMap[key]=b;transforms[key]=hand;chain.push({bone:b,axis:localAxis});parent=b;
    }
    fingers[side].push(chain);
   }
  }
  const bones=d.bones.map(k=>boneMap[k]),curl={L:Array(5).fill(0),R:Array(5).fill(0)};
  function setHandPose(left=0,right=0,dt=0){
   const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*22):1;
   for(const [side,input] of [['L',left],['R',right]])for(let digit=0;digit<5;digit++){
    const v=Array.isArray(input)?input[digit]:input,target=Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
    curl[side][digit]+=(target-curl[side][digit])*alpha;
    fingers[side][digit].forEach(({bone,axis},i)=>bone.quaternion.setFromAxisAngle(axis,curl[side][digit]*(digit===0?[.55,.85,.65][i]:[1.05,1.55,.95][i])));
   }
  }
  const material=(c,props={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.87,...props});mats.push(m);return m;};
  const skin=material(0xffffff,{vertexColors:true}),plainSkin=material(sex==='female'?0xc79c80:0xbe9378),hair=material(0x3e2b23),underwear=material(0x46574f),eye=material(0xe2d5c0,{roughness:.45}),iris=material(0x453a2e),pupil=material(0x232425);
  const clothing=Object.fromEntries(FORTZONE_CLOTHES.map(k=>[k,material(fortzoneSkin(k,'original').colors[0],{map:fabric})]));
  const layers=[],skeleton=new THREE.Skeleton(bones),surface=new THREE.Group();group.add(surface);
  const cacheKey=id+":"+core.map(k=>dest[k].toArray().map(x=>x.toFixed(4)).join(",")).join(";");let cached=geometryCache[cacheKey];if(!cached)cached=geometryCache[cacheKey]={};
  for(const [name,data] of Object.entries(d.layers)){
   const [type,part,mask]=name.split(':'),mat=type==='garment'?clothing[part]:type==='eye'?eye:part==='scalp'?hair:part==='skin'?skin:underwear;
   let geometry=cached[name];
   if(!geometry){
    const p=new Int16Array(bytes(data.p).buffer),i=new Uint16Array(bytes(data.i).buffer),b=bytes(data.b),w=bytes(data.w),pos=new Float32Array(p.length),weights=new Float32Array(w.length);
    for(let j=0;j<p.length/3;j++){
     const a=V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000),out=V(),sum=w[j*4]+w[j*4+1]+w[j*4+2]+w[j*4+3]||1;
     for(let k=0;k<4;k++){const at=j*4+k,f=w[at]/sum;weights[at]=f;if(f)out.addScaledVector(transforms[d.bones[b[at]]].apply(a),f);}
     pos.set(out.toArray(),3*j);
    }
    geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));const uv=new Float32Array(p.length/3*2);for(let j=0;j<p.length/3;j++){uv[j*2]=Math.atan2(p[j*3],p[j*3+2])/(2*Math.PI)+.5;uv[j*2+1]=p[j*3+1]/10000;}geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(b,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));if(data.c)geometry.setAttribute('color',new THREE.Uint8BufferAttribute(bytes(data.c),3,true));geometry.setIndex(new THREE.BufferAttribute(i,1));geometry.computeVertexNormals();geometry.computeBoundingSphere();cached[name]=geometry;
   }
   const mesh=new THREE.SkinnedMesh(geometry,mat);mesh.frustumCulled=false;mesh.userData.sharedBattleGeometry=true;mesh.userData.anatomicalLayer=name;surface.add(mesh);mesh.bind(skeleton);layers.push({mesh,type,part,mask:Number(mask)});
  }
  const attach=(o,bone)=>{group.add(o);group.updateMatrixWorld(true);bone.attach(o);return o;};
  const headPoint=p=>transforms.head.apply(p);
  for(const a of d.eyes){const e=V().fromArray(a);for(const [m,r,z]of [[iris,.007,.0155],[pupil,.0035,.018]]){const o=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),m);o.position.copy(headPoint(e.clone().add(V(0,0,z))));o.scale.set(r*scale,r*scale,r*.45*scale);attach(o,rig.head);}}
  const pony=new THREE.Group();if(sex==='female'){const h=d.height;for(let j=0;j<9;j++){const a=j*Math.PI*2/9,x=Math.cos(a)*.025,z=-.105+Math.sin(a)*.019,points=[[x*.55,h-.09,z+.036],[x,h-.15,z],[x*.7,h-.23,z-.015],[x*.4,h-.28,z+.005]].map(a=>headPoint(V().fromArray(a)));pony.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.009*scale,7,false),hair));}attach(pony,rig.head);}
  model.traverse(o=>{if(o.isSkinnedMesh)o.visible=false;});
  const helmetMount=new THREE.Group(),vestMount=new THREE.Group(),packMount=new THREE.Group();
  const hs=sex==='female'?.84:.88,ey=V().fromArray(d.eyes[0]);helmetMount.position.copy(headPoint(V(0,ey.y-.055*hs,ey.z-.103*hs+.012)));
  vestMount.position.copy(transforms.spine.apply(V(0,1.292,0)));packMount.position.copy(transforms.spine.apply(V(0,1.34,0)));
  attach(helmetMount,rig.head);attach(vestMount,rig.spine);attach(packMount,rig.spine);
  let prefs=fortzoneCosmetics({}),helmet=0;
  function update(){for(const l of layers){l.mesh.visible=l.type==='garment'?!!(prefs.clothesMask&(1<<FORTZONE_CLOTHES.indexOf(l.part))):l.type==='body'?!(l.mask&prefs.clothesMask):true;if(l.part==='scalp')l.mesh.material=helmet?plainSkin:hair;}pony.visible=!helmet;}
  function setCosmetics(value){prefs=fortzoneCosmetics(value);for(const k of FORTZONE_CLOTHES)clothing[k].color.setHex(fortzoneSkin(k,prefs[k+'Skin']).colors[0]);hair.color.setHex(fortzoneSkin('hair',prefs.hairSkin).colors[0]);update();}
  function setHelmet(level){helmet=level;update();}
  setCosmetics({});
  return {helmetMount,vestMount,packMount,gearFit:{helmet:[hs*1.04*scale,hs*scale,hs*1.30*scale],vest:[scale*(sex==='female'?.84:1),scale,scale],backpack:[scale*(sex==='female'?.84:1),scale,scale]},setCosmetics,setHelmet,setHandPose,deformationBones:bones,fingerBones:fingers,anatomical:true};
 }
 return {load,create};
})();
