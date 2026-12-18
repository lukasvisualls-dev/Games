/* MakeHuman CC0 continuous surfaces, transferred onto the existing FORTZONE skeleton.
   Garment regions are clipped at continuous anatomical boundaries; underwear is permanent. */
const FortzoneHuman=(()=>{
 const modelData={},geometryCache={};
 const pixels=new Uint8Array(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,c=(x%4===0||y%4===0)?198:230;pixels.set([c,c,c,255],i);}
 const fabric=new THREE.DataTexture(pixels,32,32,THREE.RGBAFormat);fabric.wrapS=fabric.wrapT=THREE.RepeatWrapping;fabric.repeat.set(2,6);fabric.needsUpdate=true;
 // Shared deterministic micro-surface textures, allocated once for all operators.
 const micro=(cloth)=>{const n=128,p=new Uint8Array(n*n*4);let seed=731;for(let y=0;y<n;y++)for(let x=0;x<n;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const grain=(seed>>>24)/255-.5;const weave=cloth?Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2)*22:0;const c=Math.round(128+grain*(cloth?32:19)+weave);p.set([c,c,c,255],(y*n+x)*4);}const t=new THREE.DataTexture(p,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.repeat.set(8,8);t.needsUpdate=true;return t;};
 const skinMicro=micro(false),clothMicro=micro(true);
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
   const radial= /(?:upper|fore|thigh|calf)$/.test(k)?(sex==='male'?1.075:1.045):k.endsWith('hand')?1.065:1;
   const axis=child?src[child].clone().sub(src[k]).normalize():parent?src[k].clone().sub(src[parent]).normalize():null;
   transforms[k]={q,scale:lengthScale,apply:p=>{const delta=p.clone().sub(src[k]);if(axis&&radial!==1){const axial=axis.clone().multiplyScalar(delta.dot(axis));delta.sub(axial).multiplyScalar(radial).add(axial);}return delta.multiplyScalar(lengthScale).applyQuaternion(q).add(dest[k]);}};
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
     boneMap[key]=b;
     // Preserve each phalanx length and joint center while refining its cross section.
     const center=src[key],longitudinal=src[side+'finger'+digit+'-'+(seg+1)].clone().sub(center).normalize();
     const thickness=digit===1?1.045:1.055;
     transforms[key]={apply:a=>{const delta=a.clone().sub(center),axial=longitudinal.clone().multiplyScalar(delta.dot(longitudinal));return hand.apply(center.clone().add(axial).add(delta.sub(axial).multiplyScalar(thickness)));}};
     chain.push({bone:b,axis:localAxis});parent=b;
    }
    fingers[side].push(chain);
   }
  }
  // Additional deformation joints use the original continuous mesh. The GLB
  // locomotion rig remains intact; these joints refine skin, cloth and gloves.
  const bones=d.bones.map(k=>boneMap[k]),aux=[],byCore={},curl={L:Array(5).fill(0),R:Array(5).fill(0)};
  const joint=(key,child,t)=>src[key].clone().lerp(src[child],t);
  const auxJoint=(name,key,point,kind,side='',digit=-1)=>{
   const parent=boneMap[key],b=new THREE.Bone();b.name='FZ_'+name;
   b.position.copy(parent.worldToLocal(group.localToWorld(transforms[key].apply(point))));parent.add(b);group.updateMatrixWorld(true);
   const localAxis=V(1,0,0).transformDirection(group.matrixWorld).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
   const j={bone:b,index:bones.length,point:point.clone(),axis:localAxis,kind,side,digit};
   bones.push(b);aux.push(j);(byCore[d.bones.indexOf(key)]??=[]).push(j);
  };
  for(const side of ['L','R']){
   const sign=side==='L'?1:-1;
   for(let digit=2;digit<=5;digit++)auxJoint(side+'palm'+digit,side+'hand',joint(side+'hand',side+'finger'+digit+'-1',.67),'palm',side,digit-1);
   for(const [part,next,label] of [['upper','fore','arm'],['fore','hand','forearm'],['thigh','calf','thigh'],['calf','foot','shin']]){
    const key=side+part;for(let n=0;n<4;n++)auxJoint(side+label+'Support'+n,key,joint(key,side+next,[.12,.36,.64,.88][n]),label,side);
   }
   const foot=src[side+'foot'],front=V(0,-.025,.07),toeSpan=.025;
   for(let n=0;n<5;n++)for(let k=0;k<2;k++)auxJoint(side+'toe'+(n+1)+'_'+(k+1),side+'foot',foot.clone().add(front).add(V(sign*(n-2)*toeSpan,-.018,.052+k*.038-n*.009)),'toe',side,n);
   for(const [name,offset] of [['heel',V(0,-.04,-.035)],['arch',V(0,-.025,.038)],['ankle',V(0,.027,0)]])auxJoint(side+name,side+'foot',foot.clone().add(offset),name,side);
  }
  for(const side of [-1,1])auxJoint('pelvis'+side,'hips',src.hips.clone().add(V(side*.07,0,0)),'hips');
  for(let n=0;n<4;n++)auxJoint('spineSupport'+n,'spine',joint('spine','neck',[.12,.32,.55,.78][n]),'spine');
  for(let n=0;n<2;n++)auxJoint('neckSupport'+n,'neck',joint('neck','head',[.25,.7][n]),'neck');
  if(bones.length!==120)throw Error('Rig anatômico incompleto');
  let priorDetail=true;
  function setBodyPose(p={},dt=0,detail=true){
   if(!detail&&!priorDetail)return;priorDetail=detail;
   const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*18):1;
   for(const j of aux){let angle=0;const leg=p[j.side]||{},stride=p.stride||0;
    if(detail){switch(j.kind){
     case 'palm':angle=curl[j.side][j.digit]*.09;break;
     case 'toe':angle=(leg.foot||0)*.19*Math.max(0,1-j.digit*.10);break;
     case 'arch':case 'heel':case 'ankle':angle=(leg.foot||0)*.08;break;
     case 'thigh':case 'shin':angle=(leg.knee||0)*.035;break;
     case 'arm':case 'forearm':angle=(j.side==='L'?1:-1)*stride*.045;break;
     case 'spine':case 'hips':angle=(p.spine||0)*.06;break;
     case 'neck':angle=(p.head||0)*.06;break;
    }}
    j.angle=detail?(j.angle||0)+(angle-(j.angle||0))*alpha:0;
    j.bone.quaternion.setFromAxisAngle(j.axis,j.angle);
   }
  }
  function setHandPose(left=0,right=0,dt=0){
   const alpha=dt>0?1-Math.exp(-Math.min(dt,.1)*22):1;
   for(const [side,input] of [['L',left],['R',right]])for(let digit=0;digit<5;digit++){
    const v=Array.isArray(input)?input[digit]:input,target=Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
    curl[side][digit]+=(target-curl[side][digit])*alpha;
    fingers[side][digit].forEach(({bone,axis},i)=>bone.quaternion.setFromAxisAngle(axis,curl[side][digit]*(digit===0?[.55,.85,.65][i]:[1.05,1.55,.95][i])));
   }
  }
  const material=(c,props={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.87,...props});mats.push(m);return m;};
  const skin=material(0xffffff,{vertexColors:true,roughness:.72,bumpMap:skinMicro,bumpScale:.0015}),plainSkin=material(sex==='female'?0xc79c80:0xbe9378),hair=material(0x3e2b23),underwear=material(0x46574f),eye=material(0xe2d5c0,{roughness:.45}),iris=material(0x453a2e),pupil=material(0x232425);
  const clothing=Object.fromEntries(FORTZONE_CLOTHES.map(k=>[k,material(fortzoneSkin(k,'original').colors[0],{map:fabric,bumpMap:clothMicro,bumpScale:k==='gloves'?.002:.0015})]));
  const layers=[],skeleton=new THREE.Skeleton(bones),surface=new THREE.Group();group.add(surface);
  const cacheKey=id+":"+core.map(k=>dest[k].toArray().map(x=>x.toFixed(4)).join(",")).join(";");let cached=geometryCache[cacheKey];if(!cached)cached=geometryCache[cacheKey]={};
  for(const [name,data] of Object.entries(d.layers)){
   const [type,part,mask]=name.split(':'),mat=type==='garment'?clothing[part]:type==='eye'?eye:part==='scalp'?hair:part==='skin'?skin:underwear;
   let geometry=cached[name];
   if(!geometry){
    const p=new Int16Array(bytes(data.p).buffer),i=new Uint16Array(bytes(data.i).buffer),b=bytes(data.b),w=bytes(data.w),pos=new Float32Array(p.length),weights=new Float32Array(w.length),indices=new Uint8Array(b);
    for(let j=0;j<p.length/3;j++){
     const a=V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000),out=V(),sum=w[j*4]+w[j*4+1]+w[j*4+2]+w[j*4+3]||1;
     for(let k=0;k<4;k++){const at=j*4+k,f=w[at]/sum;weights[at]=f;if(f)out.addScaledVector(transforms[d.bones[b[at]]].apply(a),f);}
     pos.set(out.toArray(),3*j);
     const off=j*4;let dominant=0;for(let k=1;k<4;k++)if(weights[off+k]>weights[off+dominant])dominant=k;
     const coreIndex=b[off+dominant],candidates=byCore[coreIndex];
     if(candidates&&weights[off+dominant]>.50){
      let nearest=null,best=Infinity;for(const x of candidates){const dist=x.point.distanceToSquared(a);if(dist<best){nearest=x;best=dist;}}
      let free=-1;for(let k=0;k<4;k++)if(k!==dominant&&(free<0||weights[off+k]<weights[off+free]))free=k;
      if(nearest&&free>=0&&weights[off+free]<.12&&best<.12){
       const prior=weights[off+free],share=weights[off+dominant]*.24;
       weights[off+dominant]-=share;weights[off+free]=share+prior;indices[off+free]=nearest.index;
      }
     }
    }
    geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));const uv=new Float32Array(p.length/3*2);for(let j=0;j<p.length/3;j++){uv[j*2]=Math.atan2(p[j*3],p[j*3+2])/(2*Math.PI)+.5;uv[j*2+1]=p[j*3+1]/10000;}geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));if(data.c)geometry.setAttribute('color',new THREE.Uint8BufferAttribute(bytes(data.c),3,true));geometry.setIndex(new THREE.BufferAttribute(i,1));geometry.computeVertexNormals();geometry.computeBoundingSphere();cached[name]=geometry;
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
  return {helmetMount,vestMount,packMount,gearFit:{helmet:[hs*1.04*scale,hs*scale,hs*1.30*scale],vest:[scale*(sex==='female'?.84:1),scale,scale],backpack:[scale*(sex==='female'?.84:1),scale,scale]},setCosmetics,setHelmet,setHandPose,setBodyPose,auxiliaryBones:aux,deformationBones:bones,fingerBones:fingers,anatomical:true};
 }
 return {load,create};
})();
