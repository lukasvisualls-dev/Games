/* MakeHuman CC0 continuous surfaces, transferred onto the existing FORTZONE skeleton.
   Garment regions are clipped at continuous anatomical boundaries; underwear is permanent. */
const FortzoneHuman=(()=>{
 const modelData={},geometryCache={};
 // Shared deterministic micro-surfaces: no additional draw calls or per-bot textures.
 function microTexture(kind){
  const size=256,pixels=new Uint8Array(size*size*4);let seed=17321;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=(seed>>>24)/255-.5;
   const weave=Math.sin(x*Math.PI/2)*Math.sin(y*Math.PI/2),grain=Math.sin(x*.47+y*.83)*Math.sin(y*.52-x*.61);
   const c=Math.round(kind==='skin'?128+n*30+grain*13:kind==='leather'?128+n*32+grain*25:kind==='hair'?190+Math.sin(x*1.47+Math.sin(y*.06)*1.1)*22+n*17:205+weave*13+n*11);
   pixels.set([c,c,c,255],(y*size+x)*4);
  }
  const t=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.repeat.set(kind==='skin'?4:2,kind==='skin'?8:6);t.needsUpdate=true;return t;
 }
 const fabric=microTexture('fabric'),pores=microTexture('skin'),leather=microTexture('leather'),hairGrain=microTexture('hair');
 const details=kind=>kind==='skin'?{bumpMap:pores,bumpScale:.0028,roughnessMap:pores,roughness:.82}:kind==='gloves'||kind==='boots'?{bumpMap:leather,bumpScale:.0025,roughnessMap:leather,roughness:.9}:{map:fabric,bumpMap:fabric,bumpScale:.003,roughness:.92};
 // Original first-person glove pattern. Panel seams and stitch detail are
 // drawn in anatomical UV space rather than adding separate floating meshes.
 function viewGloveTexture(){
  const n=256,pixels=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i/(n-1)-.5)*.16,y=(j/(n-1)-.25)*.20;
   const r=Math.sqrt((x/.035)**2+((y-.041)/.027)**2),seam=Math.abs(r-1);
   const band=Math.min(Math.abs(y+.005),Math.abs(y-.006));
   const knuckle=Math.abs(y-.065-.10*x*x/.035),panel=(Math.abs(x)-.028)/.007;
   const fingerSeam=(y>.070&&Math.abs(Math.sin((x+.05)*Math.PI/.021))<.18);
   const strap=y>-.012&&y<.002,strapEdge=Math.abs(Math.abs(x)-.026)<.0015;
   const grain=Math.sin(i*2.2+j*.7)*Math.sin(j*1.9-i*.8)*5;
   const stitching=(seam<.09||band<.0017)&&((i+j)%7<3);
   const c=Math.round(THREE.MathUtils.clamp(196+(r<.94?28:0)+(knuckle<.004?22:0)-((seam<.05||band<.001||fingerSeam)?40:0)+(stitching?38:0)+(strap?12:0)-(strap&&strapEdge?30:0)+grain,100,255));
   pixels.set([c,c,c,255],(j*n+i)*4);
  }
  const t=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
 }
 const viewGloveMap=viewGloveTexture();
 const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
 // Shared anatomical projection: mirrored hands receive the same pattern,
 // without changing the original mesh positions, skeleton or skin weights.
 function handFrame(src,side){
  const wrist=src[side+'hand'],finger=(digit,n)=>src[side+'finger'+digit+'-'+n];
  const y=finger(3,1).clone().sub(wrist).normalize(),x=finger(5,1).clone().sub(finger(2,1));
  x.addScaledVector(y,-x.dot(y)).normalize();
  const z=x.clone().cross(y).normalize();if(z.y>0)z.negate();
  const parity=x.clone().cross(y).dot(z),factor=.060/finger(3,1).distanceTo(wrist);
  const toLocal=p=>{const v=p.clone().sub(wrist);return V(v.dot(x),v.dot(y),v.dot(z)).multiplyScalar(factor);};
  return {wrist,finger,parity,toLocal};
 }
 const gloveUV=q=>[q.x/.16+.5,q.y/.20+.25];
 const gripValue=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 // Radial volume is increased around the anatomical axis, without moving joints
 // or stretching limb length. The same weighted transform is used for clothes.
 function buildVolume(src,sex,view=false){
  const male=sex==='male',axes={};
  for(const side of ['L','R']){
   for(const [k,next,gain] of [['thigh','calf',.21],['calf','foot',.17],['upper','fore',.17],['fore','hand',.25],['hand','finger3-1',.28]])axes[side+k]=[src[side+k],src[side+next],gain];
   for(let d=1;d<=5;d++)for(let n=1;n<=3;n++){const k=side+'finger'+d+'-'+n;axes[k]=[src[k],src[side+'finger'+d+'-'+(n+1)],.24];}
  }
  axes.neck=[src.neck,src.head,.055];axes.spine=[src.spine,src.neck,.12];axes.hips=[src.hips,src.spine,.1];
  return (p,key)=>{
   const a=axes[key];if(!a)return p;
   const line=a[1].clone().sub(a[0]),t=p.clone().sub(a[0]).dot(line)/Math.max(1e-9,line.lengthSq());
   const nearest=a[0].clone().addScaledVector(line,t),profile=Math.sqrt(Math.max(0,Math.sin(Math.PI*Math.max(0,Math.min(1,t)))));
   // First-person mesh has fuller palms, finger pads and wrist, including
   // the transition across the joint. Keep the bone lengths and pivots.
   const extra=view?(key.endsWith('fore')?.24:key.endsWith('hand')?.25:key.includes('finger')?.08:0):0;
   return p.clone().addScaledVector(p.clone().sub(nearest),(a[2]*profile+extra*(.65+.35*profile))*(male?1:.8));
  };
 }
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
  const scale=2.15/d.height,volume=buildVolume(src,sex);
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
   const axis=child?src[child].clone().sub(src[k]).normalize():parent?src[k].clone().sub(src[parent]).normalize():null;
   transforms[k]={q,scale:lengthScale,apply:p=>{const delta=p.clone().sub(src[k]);if(axis){const axial=axis.clone().multiplyScalar(delta.dot(axis));delta.sub(axial).multiplyScalar(scale).addScaledVector(axial,lengthScale);}else delta.multiplyScalar(scale);return delta.applyQuaternion(q).add(dest[k]);}};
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
    const v=Array.isArray(input)?input[digit]:input,target=gripValue(v);
    curl[side][digit]+=(target-curl[side][digit])*alpha;
    fingers[side][digit].forEach(({bone,axis},i)=>bone.quaternion.setFromAxisAngle(axis,curl[side][digit]*(digit===0?[.55,.85,.65][i]:[1.05,1.55,.95][i])));
   }
  }
  const material=(c,props={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.87,...props});mats.push(m);return m;};
  const skin=material(0xffffff,{vertexColors:true,...details('skin')}),plainSkin=material(sex==='female'?0xc79c80:0xbe9378,details('skin')),hair=material(0x3e2b23,{map:hairGrain,bumpMap:hairGrain,bumpScale:.0017,roughness:.88}),underwear=material(0x46574f),eye=material(0xe2d5c0,{roughness:.45}),iris=material(0x453a2e),pupil=material(0x232425);
  const clothing=Object.fromEntries(FORTZONE_CLOTHES.map(k=>[k,material(fortzoneSkin(k,'original').colors[0],{...details(k),vertexColors:true})]));
  // Give the continuous third-person glove the same original panel stitching
  // as the first-person glove. No separate shells or additional draw calls.
  clothing.gloves.map=viewGloveMap;clothing.gloves.bumpScale=.002;
  const gloveFrames=['L','R'].map(side=>handFrame(src,side));
  // Source seam vertices are identical, including their weights. Never move
  // a vertex independently at a material boundary; taper cloth relief inward.
  const seamOwners=new Map(),bodySeams=new Set();
  const rawKey=(p,j)=>p[3*j]+','+p[3*j+1]+','+p[3*j+2];
  for(const [name,data] of Object.entries(d.layers))if(name.startsWith('body:')){
   const raw=new Int16Array(bytes(data.p).buffer);
   for(let i=0;i<raw.length/3;i++){const key=rawKey(raw,i),owner=seamOwners.get(key);if(owner&&owner!==name)bodySeams.add(key);else seamOwners.set(key,name);}
  }
  // Garment variant: a continuous weighted mesh, not floating props or protective equipment.
  function tacticalGeometry(base,part){
   const key='tactical:'+part;if(cached[key])return cached[key];
   const geo=base.clone(),p=geo.attributes.position,n=geo.attributes.normal,c=geo.attributes.color;
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),abs=Math.abs(x);let pad=0,shade=1;
    const band=(v,a,b,edge)=>THREE.MathUtils.smoothstep(v,a-edge,a)*(1-THREE.MathUtils.smoothstep(v,b,b+edge));
    if(part==='shirt'){pad=.017*band(y,1.20,1.49,.065)*band(abs,.025,.19,.04)+.014*band(y,1.47,1.66,.08)*band(abs,.16,.34,.05);shade=1-.24*band(abs,.018,.035,.009)*band(y,1.18,1.48,.05);}
    if(part==='pants'){pad=.027*band(y,.44,.65,.06)*band(abs,.06,.24,.05)*THREE.MathUtils.smoothstep(z,-.015,.045);shade=1-.36*band(y,.46,.62,.035)*THREE.MathUtils.smoothstep(z,-.005,.03);}
    if(part==='gloves'){pad=.004*band(y,1.15,1.80,.1);shade=.94;}
    if(part==='boots'){pad=.008*band(y,.10,.22,.035);shade=.96;}
    p.setXYZ(i,x+n.getX(i)*pad,y+n.getY(i)*pad,z+n.getZ(i)*pad);
    if(c)c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
   }
   p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();cached[key]=geo;return geo;
  }
  const layers=[],skeleton=new THREE.Skeleton(bones),surface=new THREE.Group();group.add(surface);
  const cacheKey=id+":"+core.map(k=>dest[k].toArray().map(x=>x.toFixed(4)).join(",")).join(";");let cached=geometryCache[cacheKey];if(!cached)cached=geometryCache[cacheKey]={};
  for(const [name,data] of Object.entries(d.layers)){
   const [type,part,mask]=name.split(':');if(type==='garment'&&['shirt','gloves','pants'].includes(part))continue;const mat=type==='garment'?clothing[part]:type==='eye'?eye:part==='scalp'?hair:part==='skin'?skin:underwear;
   let geometry=cached[name];
   if(!geometry){
    const p=new Int16Array(bytes(data.p).buffer),i=new Uint16Array(bytes(data.i).buffer),b=bytes(data.b),w=bytes(data.w),pos=new Float32Array(p.length),weights=new Float32Array(w.length),indices=new Uint8Array(b);
    for(let j=0;j<p.length/3;j++){
     const a=V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000),out=V(),sum=w[j*4]+w[j*4+1]+w[j*4+2]+w[j*4+3]||1;
     for(let k=0;k<4;k++){const at=j*4+k,f=w[at]/sum;weights[at]=f;if(f)out.addScaledVector(transforms[d.bones[b[at]]].apply(volume(a,d.bones[b[at]])),f);}
     pos.set(out.toArray(),3*j);
     const off=j*4;
     // The boot toe box follows the foot, not individual articulating toes.
     if(type==='garment'&&part==='boots'){
      const side=a.x>=0?'L':'R',foot=src[side+'foot'],toe=a.z-foot.z;
      if(toe>.065&&a.y<foot.y+.035){const f=THREE.MathUtils.smoothstep(toe,.065,.12);
       const footIndex=d.bones.indexOf(side+'foot');
       // At the stiff toe every source contribution is to the foot joint.
       if(f>.999){indices.set([footIndex,0,0,0],off);weights.set([1,0,0,0],off);continue;}
      }
     }
     let dominant=0;for(let k=1;k<4;k++)if(weights[off+k]>weights[off+dominant])dominant=k;
     const coreIndex=b[off+dominant],candidates=byCore[coreIndex];
     if(candidates&&weights[off+dominant]>.50){
      let nearest=null,best=Infinity;for(const x of candidates){const dist=x.point.distanceToSquared(a);if(dist<best){nearest=x;best=dist;}}
      let free=-1;for(let k=0;k<4;k++)if(k!==dominant&&(free<0||weights[off+k]<weights[off+free]))free=k;
      if(nearest&&free>=0&&weights[off+free]===0&&best<.12){
       const prior=weights[off+free],share=weights[off+dominant]*.14;
       weights[off+dominant]-=share;weights[off+free]=share+prior;indices[off+free]=nearest.index;
      }
     }
    }
    // Relax cloth polygons (not skin or fingers). Boundaries remain pinned so cuffs,
    // neckline and waist stay aligned with the other material layers.
    if(type==='garment'&&(part==='shirt'||part==='pants'||part==='boots')){
     const neighbors=Array.from({length:pos.length/3},()=>new Set()),edgeCount=new Map(),boundary=new Set();
     for(let n=0;n<i.length;n+=3)for(const [a,b] of [[i[n],i[n+1]],[i[n+1],i[n+2]],[i[n+2],i[n]]]){
      neighbors[a].add(b);neighbors[b].add(a);const key=a<b?a+':'+b:b+':'+a;edgeCount.set(key,(edgeCount.get(key)||0)+1);
     }
     for(const [edge,count] of edgeCount)if(count===1)edge.split(':').forEach(x=>boundary.add(+x));
     for(let pass=0;pass<(part==='boots'?5:3);pass++){const next=new Float32Array(pos);for(let j=0;j<neighbors.length;j++){if(boundary.has(j)||neighbors[j].size<3)continue;for(let axis=0;axis<3;axis++){let avg=0;for(const n of neighbors[j])avg+=pos[n*3+axis];next[j*3+axis]=pos[j*3+axis]+(avg/neighbors[j].size-pos[j*3+axis])*.35;}}pos.set(next);}
    }
    let bootColors=null;
    if(type==='garment'&&['shirt','pants','gloves'].includes(part)){bootColors=new Float32Array(pos.length);for(let j=0;j<pos.length/3;j++){const x=pos[3*j],y=pos[3*j+1],z=pos[3*j+2];let c=1; if(part==='pants'){const seam=Math.abs(Math.abs(x)-.16);if(seam<.013)c=.78;if(y>.58&&y<.65&&z>.015)c*=.84;}else if(part==='shirt'){if(Math.abs(x)<.012&&z>.035)c=.72;if(y>1.16&&y<1.19)c*=.78;}else if(part==='gloves'&&Math.sin(y*130)> .75)c=.88;bootColors.fill(c,j*3,j*3+3);}}
    if(part==='boots'&&type==='garment'){
     bootColors=new Float32Array(pos.length);bootColors.fill(1);
     for(const side of ['L','R']){
      const foot=dest[side+'foot'],ids=[];let minY=Infinity;
      for(let j=0;j<pos.length/3;j++)if(Math.abs(pos[3*j]-foot.x)<Math.abs(pos[3*j]-dest[(side==='L'?'R':'L')+'foot'].x)){ids.push(j);minY=Math.min(minY,pos[j*3+1]);}
      for(const j of ids){const k=j*3,y=pos[k+1]-minY,low=1-THREE.MathUtils.smoothstep(y,.045,.19);
       pos[k]=foot.x+(pos[k]-foot.x)*(1+.13*low);pos[k+2]=foot.z+(pos[k+2]-foot.z)*(1+.09*low);
       // Round and raise the entire toe box of the existing boot mesh. This
       // removes the visible depressions between toes rather than painting them.
       const rawX=p[k]/10000-src[side+'foot'].x,rawZ=p[k+2]/10000-src[side+'foot'].z;
       const toe=THREE.MathUtils.smoothstep(rawZ,.08,.17),above=THREE.MathUtils.smoothstep(y,.035,.10);
       const round=Math.sqrt(Math.max(0,1-(rawX/.083)**2));
       pos[k+1]+=toe*above*(.012+.022*round);
       pos[k+2]+=toe*.011*round;
       if(y<.042){pos[k+1]=minY+Math.max(0,y*.38);bootColors.fill(.32,k,k+3);}else if(y<.085)bootColors.fill(.72,k,k+3);
       else{
        // Boot finish follows the ORIGINAL anatomical coordinates: a
        // reinforced toe, darker tongue, eyelets and repeated lace crossings.
        // These are baked vertex shades, not separate floating geometry.
        const ax=Math.abs(p[k]/10000-src[side+'foot'].x),sy=p[k+1]/10000,sz=p[k+2]/10000-src[side+'foot'].z;
        const top=sex==='male'?.235:.215,fy=(sy-.07)/(top-.07),front=THREE.MathUtils.smoothstep(sz,.015,.048);
        let shade=1-.18*THREE.MathUtils.smoothstep(sz,.12,.17)*(1-THREE.MathUtils.smoothstep(sy,.08,.13));
        const tongue=(1-THREE.MathUtils.smoothstep(ax,.025,.039))*front*THREE.MathUtils.smoothstep(fy,0,.15)*(1-THREE.MathUtils.smoothstep(fy,.85,1.04));
        const rung=(1-THREE.MathUtils.smoothstep(Math.abs(Math.sin((fy*5.4+ax*10)*Math.PI)),.23,.65))*tongue;
        const eyelet=front*(1-THREE.MathUtils.smoothstep(Math.abs(ax-.028),.004,.012))*tongue;
        shade=THREE.MathUtils.clamp(shade-.20*tongue-.10*eyelet+.44*rung,.65,1.24);
        bootColors.fill(shade,k,k+3);
       }
      }
     }
    }
    geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));if(bootColors)geometry.setAttribute('color',new THREE.BufferAttribute(bootColors,3));const uv=new Float32Array(p.length/3*2);for(let j=0;j<p.length/3;j++){uv[j*2]=Math.atan2(p[j*3],p[j*3+2])/(2*Math.PI)+.5;uv[j*2+1]=p[j*3+1]/10000;}geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));if(data.c&&!bootColors)geometry.setAttribute('color',new THREE.Uint8BufferAttribute(bytes(data.c),3,true));geometry.setIndex(new THREE.BufferAttribute(i,1));geometry.computeVertexNormals();geometry.computeBoundingSphere();cached[name]=geometry;
   }
   const mesh=new THREE.SkinnedMesh(geometry,mat);mesh.frustumCulled=false;mesh.userData.sharedBattleGeometry=true;mesh.userData.anatomicalLayer=name;surface.add(mesh);mesh.bind(skeleton);layers.push({mesh,type,part,mask:Number(mask),name,mat,baseGeometry:geometry});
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
  function continuousCloth(l,part,variant='original'){
   const key='continuous:'+l.name+':'+part+':'+(variant==='tactical'?'tactical':'regular');if(cached[key])return cached[key];
   const geo=l.baseGeometry.clone(),p=geo.attributes.position,n=geo.attributes.normal,rgb=new Float32Array(p.count*3);
   const raw=new Int16Array(bytes(d.layers[l.name].p).buffer),gloveUVs=part==='gloves'?new Float32Array(p.count*2):null;
   const distance=new Uint8Array(p.count);distance.fill(3);
   for(let i=0;i<p.count;i++)if(bodySeams.has(rawKey(raw,i)))distance[i]=0;
   const ix=geo.index.array;
   for(let pass=0;pass<3;pass++)for(let j=0;j<ix.length;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2],m=Math.min(distance[a],distance[b],distance[c])+1;
    distance[a]=Math.min(distance[a],m);distance[b]=Math.min(distance[b],m);distance[c]=Math.min(distance[c],m);
   }
   const band=(v,center,width)=>Math.max(0,1-Math.abs(v-center)/width);
   const box=(v,min,max,e)=>THREE.MathUtils.smoothstep(v,min-e,min)*(1-THREE.MathUtils.smoothstep(v,max,max+e));
   for(let i=0;i<p.count;i++){
    const a=V(raw[i*3]/10000,raw[i*3+1]/10000,raw[i*3+2]/10000),x=a.x,y=a.y,z=a.z,ax=Math.abs(x);
    let c=1,pad=0;
    const fade=distance[i]/3,hem=1-THREE.MathUtils.smoothstep(distance[i],0,2);
    if(part==='shirt'){
     const waist=src.hips.y,collar=src.neck.y,front=THREE.MathUtils.smoothstep(z,-.015,.07);
     const trunk=1-THREE.MathUtils.smoothstep(ax,.16,.30),wrinkle=Math.sin((y-waist)*57+ax*22+z*11);
     // Thin raised hems, chest seam and folds; no projection outside the original rig.
     const collarBand=band(y,collar-.065,.050)*trunk,waistBand=band(y,waist+.035,.075)*trunk;
     const sleeve=box(ax,.23,.52,.04)*Math.sin(y*49+z*24);
     pad=.004+.006*collarBand+.005*waistBand+.006*wrinkle*waistBand+.003*sleeve;
     const seam=band(ax,.012,.010)*front*trunk;
     c=.98-.13*hem-.13*seam-.09*waistBand*wrinkle+.06*collarBand;
    }else if(part==='pants'){
     const hip=src.hips.y,knee=src.Lcalf.y,ankle=src.Lfoot.y,rel=(y-knee)/(hip-knee);
     const front=THREE.MathUtils.smoothstep(z,-.025,.075);
     const pocket=box(rel,.40,.73,.05)*box(ax,.12,.215,.025)*front;
     const flap=band(rel,.72,.045)*box(ax,.11,.23,.025)*front;
     const rearPocket=box(rel,.75,.91,.035)*box(ax,.07,.16,.022)*(1-THREE.MathUtils.smoothstep(z,-.085,-.015));
     const kneeFold=band(y,knee,.11)*Math.sin(y*70+ax*26);
     const ankleFold=band(y,ankle+.20,.10)*Math.sin(y*83+ax*12);
     pad=.007+.019*pocket+.011*rearPocket+.010*flap+.006*kneeFold+.004*ankleFold;
     c=.99-.13*hem-.18*flap-.10*pocket-.13*rearPocket-.10*kneeFold-.07*ankleFold;
    }else{
     const frame=gloveFrames[0].wrist.distanceToSquared(a)<=gloveFrames[1].wrist.distanceToSquared(a)?gloveFrames[0]:gloveFrames[1];
     const q=frame.toLocal(a);gloveUVs.set(gloveUV(q),i*2);
     const reinforcement=q.z<0?band(q.y,.049,.031)*band(q.x,0,.042):0;
     c=.92+.08*reinforcement-.12*band(q.y,0,.018);
    }
    if(variant==='tactical'&&part!=='gloves')pad*=1.22;
    if(pad&&fade)p.setXYZ(i,p.getX(i)+n.getX(i)*pad*fade,p.getY(i)+n.getY(i)*pad*fade,p.getZ(i)+n.getZ(i)*pad*fade);
    rgb.fill(THREE.MathUtils.clamp(c,.55,1.15),i*3,i*3+3);
   }
   geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));if(gloveUVs)geo.setAttribute('uv',new THREE.BufferAttribute(gloveUVs,2));
   if(part!=='gloves'){geo.computeVertexNormals();geo.computeBoundingSphere();}
   cached[key]=geo;return geo;
  }
  function update(){for(const l of layers){
   l.mesh.userData.anatomicalLayer=l.name;l.mesh.material=l.mat;l.mesh.geometry=l.baseGeometry;
   if(l.type==='body'){
    const covering=l.mask&prefs.clothesMask;
    // The original skin regions carry exactly the same seam vertices. Recolour
    // them as fabric/glove instead of cutting the skin away under detached shells.
    l.mesh.visible=!(covering&8);
    // Pants share the original body's welded material boundary with the shirt.
    // The overlapping briefs region belongs to pants when both are equipped,
    // so no skin, air gap or independent shell can appear at the waist.
    const part=covering&4?'gloves':covering&2?'pants':covering&1?'shirt':null;
    if(part&&l.mesh.visible){l.mesh.material=clothing[part];l.mesh.geometry=continuousCloth(l,part,prefs[part+'Skin']);l.mesh.userData.anatomicalLayer='garment:'+part+':'+l.name;}
   }else if(l.type==='garment'){
    l.mesh.visible=!!(prefs.clothesMask&(1<<FORTZONE_CLOTHES.indexOf(l.part)));
    l.mesh.geometry=prefs[l.part+'Skin']==='tactical'?tacticalGeometry(l.baseGeometry,l.part):l.baseGeometry;
   }else l.mesh.visible=true;
   if(l.part==='scalp')l.mesh.material=helmet?plainSkin:hair;
   }pony.visible=!helmet;
  }
  function setCosmetics(value){prefs=fortzoneCosmetics(value);for(const k of FORTZONE_CLOTHES)clothing[k].color.setHex(fortzoneSkin(k,prefs[k+'Skin']).colors[0]);hair.color.setHex(fortzoneSkin('hair',prefs.hairSkin).colors[0]);update();}
  function setHelmet(level){helmet=level;update();}
  setCosmetics({});
  // Select a bounded set of actual sole vertices once per geometry; skin only those
  // points for contact, rather than traversing every mesh vertex each frame.
  const solePoints=[];
  for(const l of layers){if(l.part!=='boots'&&!(l.type==='body'&&(l.mask&8)))continue;
   const g=l.mesh.geometry,p=g.attributes.position;let ids=g.userData.fzSoleIndices;
   if(!ids){ids=[];for(const sign of [-1,1]){const side=[];for(let i=0;i<p.count;i++)if(p.getX(i)*sign>0)side.push(i);side.sort((a,b)=>p.getY(a)-p.getY(b));ids.push(...side.slice(0,12));}g.userData.fzSoleIndices=ids;}
   for(const index of ids)solePoints.push({mesh:l.mesh,index});
  }
  return {solePoints,helmetMount,vestMount,packMount,gearFit:{helmet:[hs*1.04*scale,hs*scale,hs*1.30*scale],vest:[scale*(sex==='female'?.89:1.06),scale,scale*1.06],backpack:[scale*(sex==='female'?.89:1.06),scale,scale*1.04]},setCosmetics,setHelmet,setHandPose,setBodyPose,auxiliaryBones:aux,deformationBones:bones,fingerBones:fingers,anatomical:true};
 }
 const viewCache={};
 function createViewHand(side,sex,worn,color,shirt=false,shirtColor=color){
  const d=modelData[sex];if(!d)throw Error('Malha da mão não carregada');
  const src=Object.fromEntries(Object.entries(d.joints).map(([k,p])=>[k,V().fromArray(p)]));
  const {wrist,finger,parity,toLocal}=handFrame(src,side);
  const keys=[side+'hand',...d.bones.filter(k=>k.startsWith(side+'finger')),side+'fore'],lookup=new Map(keys.map((k,i)=>[d.bones.indexOf(k),i]));
  const group=new THREE.Group(),bones=[],chains=[],volume=buildVolume(src,sex,true);
  const root=new THREE.Bone();root.name='FZ_viewWrist';group.add(root);bones.push(root);
  for(let digit=1;digit<=5;digit++){
   let parent=root,prior=V();const chain=[];
   for(let n=1;n<=3;n++){
    const b=new THREE.Bone(),point=toLocal(finger(digit,n)),tip=toLocal(finger(digit,n+1)),dir=tip.sub(point).normalize();
    b.name='FZ_viewFinger_'+digit+'_'+n;b.position.copy(point.clone().sub(prior));parent.add(b);bones.push(b);
    const toward=digit===1?toLocal(finger(4,1)).sub(point).normalize().add(V(0,0,.45)):V(0,0,1);
    const axis=dir.cross(toward).normalize();chain.push({bone:b,axis});parent=b;prior=point;
   }chains.push(chain);
  }
  const elbow=toLocal(src[side+'fore']),axis=elbow.clone().normalize();
  // Independent cross-section supports: each rotates about its own center.
  // Blending adjacent small rotations avoids the old two-matrix wrist collapse.
  const sections=[0,.055,.11,.18,.28,.42,.60,.80,1],supports=[root];
  for(let n=1;n<sections.length;n++){
   const b=new THREE.Bone();b.name=n===sections.length-1?'FZ_viewForearm':'FZ_viewForearmSupport'+n;
   b.position.copy(elbow).multiplyScalar(sections[n]);root.add(b);bones.push(b);supports.push(b);
  }
  const cacheKey=[side,sex,worn,shirt].join(':');let geometries=viewCache[cacheKey];
  if(!geometries){
   const slots={skin:{pos:[],uv:[],idx:[],weights:[],indices:[],rgb:[]},gloves:{pos:[],uv:[],idx:[],weights:[],indices:[],rgb:[]},shirt:{pos:[],uv:[],idx:[],weights:[],indices:[],rgb:[]}};
   // Derive every visible first-person surface from the same continuous
   // anatomical body. Separate garment shells ended at incompatible edges
   // around the wrist under bending; no clothing shell is used here.
   const foreIndex=keys.length-1,canonical=new Map();
   for(const [name,m] of Object.entries(d.layers)){
    const parts=name.split(':'),region=+parts[2];
    const kind=parts[0]==='body'&&parts[1]==='skin'?(worn&&(region&4)?'gloves':shirt&&(region&1)?'shirt':'skin'):null;
    if(!kind)continue;
    const {pos,uv,idx,weights,indices,rgb}=slots[kind],p=new Int16Array(bytes(m.p).buffer),tri=new Uint16Array(bytes(m.i).buffer),b=bytes(m.b),w=bytes(m.w),c=m.c?bytes(m.c):null;
    const map=new Map(),valid=new Uint8Array(p.length/3);
    for(let j=0;j<valid.length;j++){
     let total=0;for(let k=0;k<4;k++)if(lookup.has(b[j*4+k]))total+=w[j*4+k];
     const a=toLocal(V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000)),along=a.dot(elbow)/elbow.lengthSq();
     valid[j]=total>=100&&along<.96;
    }
    const vertex=j=>{
     if(map.has(j))return map.get(j);const index=pos.length/3;map.set(j,index);
     const a=V(p[j*3]/10000,p[j*3+1]/10000,p[j*3+2]/10000),key=[p[j*3],p[j*3+1],p[j*3+2]].join(',');
     let sample=canonical.get(key);
     if(!sample){
      const out=V(),sum=w[j*4]+w[j*4+1]+w[j*4+2]+w[j*4+3]||1,ii=[],ww=[];
      for(let k=0;k<4;k++){const at=j*4+k,f=w[at]/sum,bi=lookup.get(b[at])??(a.clone().sub(wrist).dot(src[side+'fore'].clone().sub(wrist))>0?foreIndex:0);ii.push(bi);ww.push(f);if(f)out.addScaledVector(volume(a,keys[bi]),f);}
      const q=toLocal(out),along=q.dot(elbow)/elbow.lengthSq();
      // A continuous, padded wrist cuff, sampled identically at every
      // material seam. Full radial support rather than an open sleeve.
      const axial=axis.clone().multiplyScalar(q.dot(axis)),radial=q.clone().sub(axial);
      const cuff=Math.exp(-Math.pow((along-.055)/.14,2)),sleeve=THREE.MathUtils.smoothstep(along,.04,.24);
      q.addScaledVector(radial,(shirt ? .26*sleeve : 0)+((worn||shirt) ? .40*cuff : .21*cuff));
      // Source forearm weights on the palm must follow the wrist.
      for(let k=0;k<4;k++)if(ii[k]===foreIndex)ii[k]=0;
      if(along>=0){
       const t=Math.min(1,along);let n=1;while(n<sections.length-1&&sections[n]<t)n++;
       const mix=(t-sections[n-1])/(sections[n]-sections[n-1]);
       const a=n===1?0:15+n-1,b=15+n;
       ii.splice(0,4,a,b,0,0);ww.splice(0,4,1-mix,mix,0,0);
      }
      sample={q,along,ii,ww};canonical.set(key,sample);
     }
     const {q,along,ii,ww}=sample;indices.push(...ii);weights.push(...ww);
     pos.push(...q.toArray());uv.push(...(kind==='gloves'?gloveUV(q):[q.x*6+.5,q.y*6]));if(kind==='skin')rgb.push(...(c?[c[j*3],c[j*3+1],c[j*3+2]]:[255,255,255]));
     else{
      const band=(v,center,width)=>Math.max(0,1-Math.abs(v-center)/width);
      const cuff=band(along,kind==='gloves'?.045:.16,.032),edge=band(along,kind==='gloves'?.080:.195,.012),fold=kind==='shirt'?Math.sin(along*70+q.x*120)*band(along,.36,.33):0;
      const dorsal=kind==='gloves'&&q.z<0?band(q.y,.049,.031)*band(q.x,0,.042):0;
      const seam=kind==='gloves'?band(Math.abs(q.x),.027,.0035)*band(q.y,.038,.043):0;
      const shade=Math.round(THREE.MathUtils.clamp(216-36*cuff+27*edge+30*dorsal+30*seam+14*fold,0,255));
      rgb.push(shade,shade,shade);
     }
     return index;
    };
    for(let i=0;i<tri.length;i+=3){const a=tri[i],b=tri[i+1],c=tri[i+2];if(valid[a]&&valid[b]&&valid[c])idx.push(vertex(a),vertex(parity>0?b:c),vertex(parity>0?c:b));}
   }
   geometries={};
   for(const [kind,{pos,uv,idx,weights,indices,rgb}] of Object.entries(slots)){
    if(!idx.length)continue;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));geometry.setAttribute('color',new THREE.Uint8BufferAttribute(rgb,3,true));geometry.setIndex(idx);geometry.computeVertexNormals();geometry.computeBoundingSphere();geometries[kind]=geometry;
   }
   if(!geometries[worn?'gloves':'skin']||geometries[worn?'gloves':'skin'].index.count<300)throw Error('Geometria da mão incompleta');
   viewCache[cacheKey]=geometries;
  }
  group.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);
  for(const [kind,geometry] of Object.entries(geometries)){
   const mat=new THREE.MeshStandardMaterial({color:kind==='skin'?0xffffff:kind==='shirt'?shirtColor:color,vertexColors:true,...details(kind==='skin'?'skin':kind),...(kind==='gloves'?{map:viewGloveMap,bumpScale:.00095,roughness:.96,roughnessMap:null}:{})});
   const mesh=new THREE.SkinnedMesh(geometry,mat);mesh.name='FZ_view_'+kind;mesh.userData.sharedBattleGeometry=true;mesh.frustumCulled=false;group.add(mesh);mesh.bind(skeleton);
  }
  group.setForearm=target=>{
   if(!target||!target.toArray().every(Number.isFinite)||target.lengthSq()<1e-6)return;
   // Curve from the preserved wrist tangent to an off-screen arm endpoint.
   // No axial scale on the bones: radius is never squeezed to accommodate length.
   const ctrl=axis.clone().multiplyScalar(Math.min(elbow.length()*.42,target.length()*.27));
   for(let n=1;n<sections.length;n++){
    const t=sections[n],b=supports[n],tangent=ctrl.clone().multiplyScalar(1-2*t).addScaledVector(target,t);
    b.position.copy(ctrl).multiplyScalar(2*(1-t)*t).addScaledVector(target,t*t);
    if(tangent.lengthSq()>.000001)b.quaternion.setFromUnitVectors(axis,tangent.normalize());
   }
  };
  group.userData.palmParity=parity;group.userData.fingerJointCount=15;group.userData.anatomicalViewHand=true;group.userData.palmPoint=toLocal(finger(3,1)).multiplyScalar(.65).add(V(0,0,.011)).toArray();
  const curl=Array(5).fill(0);
  group.setGrip=(value,dt=0,spread=false)=>{const alpha=Number.isFinite(dt)&&dt>0?1-Math.exp(-Math.min(dt,.1)*24):1;for(let i=0;i<5;i++){const v=Array.isArray(value)?value[i]:value;curl[i]+=(gripValue(v)-curl[i])*alpha;chains[i].forEach(({bone,axis},n)=>{bone.quaternion.setFromAxisAngle(axis,curl[i]*(i===0?[.55,.85,.65][n]:[1.02,1.42,.9][n]));if(spread&&n===0&&i>0)bone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),[0,.15,.045,-.06,-.16][i]*(1-curl[i])));});}};
  return group;
 }
 return {load,create,createViewHand,details};
})();

