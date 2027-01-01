/* FORTZONE 2.9 — player-supplied field assets, cover and transport.
   One cached GLB per asset. Shared geometry/materials are never disposed by pickups. */
const FieldKit=(()=>{
 const dims={frag:[.14,.19,.14],jet:[8.6,4.71,15.23],tank:[3.36,2.75,8.87],house:[8.2,6.75,8.2]};
 for(let i=1;i<=3;i++){dims['helmet-'+i]=[.31,.31,.34];dims['vest-'+i]=[.53,.56,.36];dims['backpack-'+i]=[.40+i*.035,.47+i*.055,.27+i*.035];}
 Object.assign(dims,{chair:[.53,.94,.5],table:[1.3,.77,1.3],counter:[1.5,.92,.62],door:[1.38,2.28,.1],steel:[1.38,2.28,.12],wood:[1.12,1.8,.14],window:[1.12,1.8,.14],garage:[6,2.8,3.8],barrel:[.62,.93,.62],sign:[.85,2.45,.12],bend:[.85,2.45,.12],frame:[1.1,1.45,.13],armchair:[.9,1.08,.9],cabinet:[.8,.82,.42],nightstand:[.85,.65,.42],sideboard:[1.3,.8,.47],wardrobe:[1.65,1.8,.6],sofa:[1.8,.95,.78],factorywest:[1.62,.96,1.27],factorytower:[.6,.95,.5],factorymain:[2.1,1.6,1.7],factoryeast:[1.25,.45,1.21]});
 for(const k of ['tank','jet','house'])dims[k+'lod']=dims[k].slice();
 const cache=new Map(),skinCache=new Map(),keys=Object.keys(dims),shared=(o)=>{o.traverse(m=>{if(m.isMesh){m.userData.sharedBattleGeometry=true;m.userData.sharedBattleMaterial=true;m.castShadow=true;m.receiveShadow=true;}});return o;};
 let ready;
 function preload(){return ready??=(async()=>{const loader=new BattleGLTF.GLTFLoader();for(const k of keys){const gltf=await new Promise((resolve,reject)=>loader.load((k==='jet'||k==='tank'||!['house','frag'].includes(k)&&!k.includes('-')?'assets/expedition/':'assets/field-kit/')+({tank:'tiger-rig',jet:'gripen-rig',house:'house-open'}[k]||k)+'.glb',resolve,undefined,reject));const s=gltf.scene;if(k==='helmet-2')s.traverse(o=>{if(o.isMesh&&o.material?.name==='lambert8'){o.material.color.setHex(0x504a39);o.material.roughness=.85;o.material.metalness=0;}});const rot={'backpack-1':Math.PI,'backpack-2':Math.PI/2,'backpack-3':Math.PI,'vest-1':-Math.PI/2};s.rotation.y=rot[k]||0;const b=new THREE.Box3().setFromObject(s),size=b.getSize(new THREE.Vector3()),mid=b.getCenter(new THREE.Vector3()),d=new THREE.Vector3(...dims[k]);if(!k.includes('-'))mid.y=b.min.y;const wrapper=new THREE.Group(),pivot=new THREE.Group();s.position.sub(mid);pivot.scale.set(d.x/size.x,d.y/size.y,d.z/size.z);pivot.add(s);wrapper.add(pivot);if(k==='house'||k==='houselod')s.traverse(o=>{if(o.isMesh)for(const mat of [].concat(o.material))mat.side=THREE.DoubleSide;});cache.set(k,shared(wrapper));}})();}
 function model(k){return cache.get(k)?.clone(true)||null;}
 // Coast's existing sector/instance renderer can use the same supplied
 // normalized models without cloning thousands of scene nodes.
 const partsCache=new Map();
 function parts(k){if(partsCache.has(k))return partsCache.get(k);const o=cache.get(k);if(!o)return null;o.updateMatrixWorld(true);const parts=[];o.traverse(m=>{if(m.isMesh)parts.push({geometry:m.geometry,material:m.material,transform:m.matrixWorld.clone(),name:m.name});});const v={size:new THREE.Vector3(...dims[k]),parts};partsCache.set(k,v);return v;}

 function gear(kind,level,skin,center){let o=model(kind+'-'+level);if(!o)return null;
  if(skin&&skin!=='original'){const key=kind+'-'+level+'-'+skin,entry=fortzoneSkin(kind,skin);if(!skinCache.has(key)){o.traverse(m=>{if(!m.isMesh)return;const recolor=mat=>{const c=mat.clone();if(c.color&&entry.colors?.[0]!=null)c.color.lerp(new THREE.Color(entry.colors[0]),.52);return c;};m.material=Array.isArray(m.material)?m.material.map(recolor):recolor(m.material);});skinCache.set(key,o);}o=skinCache.get(key).clone(true);}
  if(!center)o.position.y=dims[kind+'-'+level][1]/2;o.userData.equipmentKind=kind;o.userData.equipmentLevel=level;o.userData.equipmentSkin=skin||'original';return o;
 }
 function mounts(group,head,spine){
  group.updateMatrixWorld(true);
  const socket=(bone,x,y,z)=>{const w=bone.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(x,y,z)),s=new THREE.Group(),q=bone.getWorldQuaternion(new THREE.Quaternion()).invert(),scale=bone.getWorldScale(new THREE.Vector3());s.position.copy(bone.worldToLocal(w));s.quaternion.copy(q);s.scale.set(1/scale.x,1/scale.y,1/scale.z);bone.add(s);return s;};
  return {helmetMount:socket(head,0,.14,.017),vestMount:socket(spine,0,-.065,.025),packMount:socket(spine,0,-.10,-.245),gearFit:{helmet:[1.12,1.13,1.12],vest:[.92,.94,1.02],backpack:[.88,.92,.94]}};
 }
 // Reserve each real takeoff / landing corridor for all later scenery
 // generation (including Expedition's post-vehicle factories).
 function airstripFree(g,x,z,r=0){
  return !(g.airfields||[]).some(a=>{const dx=a.endX-a.x,dz=a.endZ-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<r+a.halfWidth;});
 }
 const clear=(g,x,z,r)=>Math.abs(x)<HALF_WORLD-r-10&&Math.abs(z)<HALF_WORLD-r-10&&airstripFree(g,x,z,r)&&!nearbyColliders(g.worldColliders,x,z,r).some(c=>!c.removed&&!c.supportOnly&&circleRectOverlapXZ(x,z,r,c));
 const height=(x,z)=>terrainHeight(x,z);
 const flat=(x,z,r=5)=>{const y=height(x,z);return y>1&&[-1,1].every(a=>[-1,1].every(b=>Math.abs(height(x+a*r,z+b*r)-y)<.65));};
 function find(g,x,z,r,start=0,limit=220){for(let d=start;d<=limit;d+=8)for(let j=0;j<(d===0?1:16);j++){const a=(j+d/8)*Math.PI/8,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(clear(g,X,Z,r)&&flat(X,Z,Math.min(r,6)))return {x:X,z:Z,y:height(X,Z)};}return null;}
 function box(g,parent,x,y,z,w,h,d,mat,collide=false,support=false){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);
  if(collide)g.worldColliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y-h/2,top:y+h/2,supportOnly:support,material:'stone'});return mesh;
 }
 const concrete=new THREE.MeshStandardMaterial({color:0x8b8981,roughness:.95}),metal=new THREE.MeshStandardMaterial({color:0x5f686b,roughness:.65,metalness:.65}),floor=new THREE.MeshStandardMaterial({color:0x77716a,roughness:.94});
 /* 3.1: trilhas de terra e pistas de pouso. Eram caixas soltas com a cor em sRGB
    crua (saiam quase brancas), cortavam o asfalto e o capim nascia por cima.
    Agora sao uma fita so, com textura, borda que some no chao e parada antes da
    estrada. `trilhas` avisa o capim onde nao nascer. */
 const trilhas=new Set(),celula=(x,z)=>Math.floor(x/1.5)+','+Math.floor(z/1.5),tem=(x,z)=>trilhas.has(celula(x,z));
 const matFaixa={};
 function materialFaixa(tipo){
  if(matFaixa[tipo])return matFaixa[tipo];
  const s=FZ2Terrain.surface(tipo==='terra'?'brita':'concreto'),cor=new THREE.Color({terra:0x8d7455,pista:0x6a6c6c,tinta:0xd9d6c8}[tipo]).convertSRGBToLinear();
  const m=new THREE.MeshStandardMaterial({color:cor,map:tipo==='tinta'?null:s.map,normalMap:tipo==='tinta'?null:s.normalMap,roughness:.96,vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:tipo==='tinta'?-5:-3,polygonOffsetUnits:tipo==='tinta'?-5:-3});
  if(m.normalMap)m.normalScale.set(.55,.55);return matFaixa[tipo]=m;
 }
 function faixa(g,route,width,tipo='terra',ruas=[]){
  const P=[];for(let j=0;j<route.length-1;j++){const a=route[j],b=route[j+1],n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/2));for(let i=0;i<n;i++)P.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n});}P.push(route.at(-1));
  const naRua=(x,z)=>{let m=1e9;for(const r of ruas){const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=clamp(((x-r.a.x)*dx+(z-r.a.z)*dz)/(dx*dx+dz*dz||1),0,1);m=Math.min(m,Math.hypot(x-r.a.x-dx*t,z-r.a.z-dz*t));}return m;};
  const lados=tipo==='tinta'?[-1,1]:[-1,-.7,-.25,.25,.7,1],v=[],uv=[],cor=[],ix=[],K=lados.length;
  P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],yaw=Math.atan2(b.x-a.x,b.z-a.z),fim=tipo==='terra'?Math.min(1,Math.min(i,P.length-1-i)/2):1;
   lados.forEach((k,q)=>{const torto=tipo==='terra'?1+.13*Math.sin(p.x*.61+p.z*.47+q*1.7):1,x=p.x+k*width/2*torto*Math.cos(yaw),z=p.z-k*width/2*torto*Math.sin(yaw);
    v.push(x,terrainHeight(x,z)+(tipo==='tinta'?.075:.055),z);uv.push(x/3,z/3);
    const borda=tipo==='terra'?(Math.abs(k)===1?0:Math.abs(k)===.7?.72:.94):1,livre=ruas.length?clamp((naRua(x,z)-5)/1.6,0,1):1,sulco=tipo==='terra'&&Math.abs(k)===.25?.84:1;
    cor.push(sulco,sulco,sulco,borda*fim*livre);if(tipo!=='tinta')trilhas.add(celula(x,z));});
   if(i)for(let q=0;q<K-1;q++){const n=i*K+q;ix.push(n-K,n,n-K+1,n-K+1,n,n+1);}});
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(cor,4));geo.setIndex(ix);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,materialFaixa(tipo));m.userData.sharedBattleMaterial=true;m.receiveShadow=true;m.renderOrder=tipo==='tinta'?3:2;g.scene.add(m);return m;
 }
 // Fachadas de verdade para a casa importada, que era branca em todos os mapas.
 let tintas=null;
 function pintura(i){
  const M=FortzoneCoast.materiais;if(!M?.[9])return null;
  if(!tintas||tintas.base!==M[9]){const f=FZ2Casas.fachadas(M),t=(m,c,n=.8)=>{const q=m.clone();q.vertexColors=false;q.color.setHex(c).convertSRGBToLinear();q.normalScale.set(n,n);return q;};
   tintas={base:M[9],fora:f,dentro:[0xd9d2c2,0xc6cec8,0xd3c3ae,0xbfc6cc].map(c=>t(M[9],c,.3)),laje:[0x6d6a64,0x55595c,0x7b6a58].map(c=>t(M[9],c,.3)),telha:[0x9a4c3a,0x4c5760,0x6a4634,0x3f4d47,0x7c5140].map(c=>t(M[4],c)),pedra:t(M[7],0x8b8579),slate:new THREE.MeshStandardMaterial({color:new THREE.Color(0x3b4144).convertSRGBToLinear(),roughness:.8})};}
  const T=tintas;return {fora:T.fora[(i*5+1)%T.fora.length],dentro:T.dentro[i%4],laje:T.laje[i%3],telha:T.telha[(i*3)%5],pedra:T.pedra,slate:T.slate};
 }
 const cubo=new THREE.BoxGeometry(1,1,1),oitao=new THREE.BufferGeometry();
 oitao.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3));oitao.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,3,0,1.5,1],2));oitao.computeVertexNormals();
 // Shared materials, individual house floors/wall bounds.
 function ownMat(mesh){mesh.userData.sharedBattleMaterial=true;return mesh;}
 function addHouse(g,world,s){
  const {x,y,z}=s,o=model('house');o.position.set(x,y-.04,z);g.scene.add(o);const lod=model('houselod');lod.position.copy(o.position);lod.visible=false;g.scene.add(lod);o.lodModel=lod;
  const serie=g.fieldHouses?.length||0,T=pintura(serie),extra=new THREE.Group();g.scene.add(extra);o.extra=extra;
  if(T){
   for(const raiz of [o,lod])raiz.traverse(m=>{if(!m.isMesh)return;const troca=q=>/side/.test(q.name)?T.dentro:/concrete/.test(q.name)?T.laje:T.fora;m.material=Array.isArray(m.material)?m.material.map(troca):troca(m.material);});
   const poe=(m,X,Y,Z,w,h,d,rx=0,ry=0,forma=cubo)=>{const q=new THREE.Mesh(forma,m);q.position.set(x+X,y+Y,z+Z);q.scale.set(w,h,d);q.rotation.set(rx,ry,0,'YXZ');q.castShadow=q.receiveShadow=true;q.userData.sharedBattleGeometry=q.userData.sharedBattleMaterial=true;extra.add(q);return q;};
   // Alicerce ate o chao mais baixo e degrau na porta: a casa nao flutua mais.
   poe(T.pedra,0,-1.02,0,8.25,2.1,8.25);
   let baixo=0;for(const a of [-1,0,1])baixo=Math.min(baixo,height(x+1.03+a,z+4.9)-y);
   for(let k=0;k<Math.min(4,Math.ceil((.12-baixo)/.24));k++){const topo=.06-k*.24;poe(T.pedra,1.03,topo-.4,4.4+k*.42,2.1,.8,.62);g.worldColliders.push({minX:x-.02,maxX:x+2.08,minZ:z+4.09+k*.42,maxZ:z+4.71+k*.42,bottom:y+topo-.8,top:y+topo,supportOnly:true,material:'stone'});}
   // Duas em cada tres ganham telhado de duas aguas; as outras ficam com terraco.
   if(serie%3!==1){
    const caida=4.35,alt=1.75+.25*(serie%2),ang=Math.atan2(alt,caida),lado=caida/Math.cos(ang)+.25,H=5.98;
    for(const s of [-1,1]){poe(T.telha,0,H+alt/2+.05,s*caida/2,8.95,.16,lado,s*ang);const oit=poe(T.fora,s*3.98,H-.1,0,7.9,alt,1,0,Math.PI/2,oitao);oit.castShadow=false;
     const c={minX:x-4.4,maxX:x+4.4,minZ:z+Math.min(0,s*caida),maxZ:z+Math.max(0,s*caida),bottom:y+H-.1,top:y+H+alt+.2,supportOnly:true,material:'stone'};c.surfaceY=(_,Z)=>y+H+alt+.15-Math.abs(Z-z)*alt/caida;g.worldColliders.push(c);}
    poe(T.slate,0,H+alt+.1,0,9,.14,.26);poe(T.pedra,-2.7,H+alt+.05,1.3,.8,2.3,.8);poe(T.slate,-2.7,H+alt+1.25,1.3,1,.14,1);
   }
  }
  const wall=(X,Y,Z,w,h,d)=>g.worldColliders.push({minX:X-w/2,maxX:X+w/2,minZ:Z-d/2,maxZ:Z+d/2,bottom:Y-h/2,top:Y+h/2,material:'stone'});
  // Front opening cut in source GLB (at x~1, +Z). Wall collision has same gap.
  const base=y+.12;ownMat(box(g,g.scene,x,y+.04,z,7.65,.16,7.65,floor,true,true));
  // Solid perimeter with the same apertures as the amended source GLB.
  const openings=[];
  for(const side of [-1,1])for(const axis of ['x','z']){
   const at=side*3.83,pan=(center,lo,hi,width)=>axis==='x'?wall(x+at,y+(lo+hi)/2,z+center,.23,hi-lo,width):wall(x+center,y+(lo+hi)/2,z+at,width,hi-lo,.23);
   for(const floor of [0,1]){
    const low=floor?2.83:0,high=floor?5.48:2.83,sill=floor?3.55:.70,top=floor?5.34:2.50;
    for(const c of [-2.72,-.91,.91,2.72]){
     const door=axis==='z'&&side===1&&!floor&&c===.91,w=door?1.40:1.14,X=door?1.03:c;
     if(!door){pan(X,low,sill,w);openings.push({axis,side,center:X,y:y+sill,h:top-sill,w})}
     pan(X,door?2.46:top,high,w);
    }
    const bays=[...[-2.72,-.91,.91,2.72].map(c=>({c,w:1.14}))];
    if(axis==='z'&&side===1&&!floor)bays[2]={c:1.03,w:1.40};let from=-3.94;
    for(const q of bays){const left=q.c-q.w/2;if(left>from)pan((from+left)/2,low,high,left-from);from=q.c+q.w/2}if(from<3.94)pan((from+3.94)/2,low,high,3.94-from)
   }
  }
  wall(x,y+5.55,z,8,.18,8);
  // Upstairs bedroom, with a full-height stair opening and walkable treads.
  const ox=x+2.67;ownMat(box(g,g.scene,x-1.0,y+2.77,z,5.64,.16,7.62,floor,true,true));
  ownMat(box(g,g.scene,ox,y+2.77,z-2.70,1.98,.16,2.3,floor,true,true));
  for(let j=0;j<14;j++){const yy=y+(j+1)*.203,Z=z+2.61-j*.325;ownMat(box(g,g.scene,ox,yy-.10,Z,1.78,.20,.36,floor,true,true));}
  const home={x,z,y:base,f:1,width:8,depth:8,fieldKit:true,storeys:2,openings};world.houses.push(home);
  world.lootSpots.push({x:x-.9,z:z-1.1,y:base},{x:x+1.3,z:z-1.3,y:base},{x:x-2,z:z+1.6,y:base},{x:x-.8,z:z-1.1,y:y+2.85});
  (g.fieldHouses??=[]).push(o);prepareWorldCollisionIndex(g.worldColliders);
 }
 function expand(g,world){
  const cities=CITIES.filter(c=>Math.abs(c.x)<HALF_WORLD-15&&Math.abs(c.z)<HALF_WORLD-15),names=['Vila do Vale','Vila Serrana','Residencial do Norte','Vila das Pedras','Bairro do Cedro','Vila do Mirante','Vila do Horizonte','Bairro dos Pinhais','Vila da Colina','Bairro do Sol','Vila do Rio','Bairro do Campo'];
  g.fieldDistricts=[];trilhas.clear();
  if(FZ311War.isActive(g))return;
  if(g.training)for(const x of [-62,-44])addHouse(g,world,{x,y:13,z:CAMP_NORTH+66});
  for(let i=0;i<Math.min(12,cities.length);i++){
   const c=cities[Math.floor(i*cities.length/Math.min(12,cities.length))],a=i*2.39996;const center=find(g,c.x+Math.cos(a)*(c.r+130),c.z+Math.sin(a)*(c.r+130),13,0,240);if(!center)continue;
   let n=0;for(let j=0;j<5;j++){const ang=j*Math.PI*2/5+a,s=find(g,center.x+Math.cos(ang)*22,center.z+Math.sin(ang)*22,7,0,30);if(s&&!(g.mapId==='industrial'&&s.x>216&&s.z>-265&&s.z<10)){addHouse(g,world,s);world.houses.at(-1).district=i;n++;}}
   if(n){const d={district:i,name:names[i],x:center.x,z:center.z,r:50};g.fieldDistricts.push(d);addBattleLocationLabel(g.scene,d.name,d.x,d.z);}
  }
 }
 function seedEquipment(g){
  const spots=g.world.lootSpots;let n=0;
  for(let i=0;i<spots.length;i+=9){const s=spots[i],kind=['vest','helmet','backpack'][n%3],r=((Math.imul(n+17,0x9e3779b1)>>>0)%100),level=r<12?3:r<43?2:1;let x=s.x,z=s.z;const y=Number.isFinite(s.y)?s.y:height(x,z);for(const [dx,dz] of [[.75,0],[-.75,0],[0,.75],[0,-.75]]){const X=x+dx,Z=z+dz;if(Math.abs(groundAt(X,Z,y+.25)-y)<.35&&!nearbyColliders(g.worldColliders,X,Z,.18).some(c=>!c.supportOnly&&c.top>y+.45&&(c.bottom??-Infinity)<y+.45&&circleRectOverlapXZ(X,Z,.18,c))){x=X;z=Z;break;}}spawnPickup(g,x,z,kind==='backpack'?makeBackpack(level):makeArmor(kind,level),y);n++;}
  for(const [i,h] of g.world.houses.filter(h=>h.fieldKit).entries()){const kind=['vest','helmet','backpack'][i%3],level=Math.random()<.13?3:Math.random()<.38?2:1;spawnPickup(g,h.x+2.3,h.z+2.3,kind==='backpack'?makeBackpack(level):makeArmor(kind,level),h.y);}
  if(g.training&&g.fieldPractice){const s=g.fieldPractice;for(let i=0;i<9;i++){const kind=['vest','helmet','backpack'][Math.floor(i/3)],level=i%3+1,x=s.x-5+(i%3)*5,z=s.z-4+Math.floor(i/3)*4;spawnPickup(g,x,z,kind==='backpack'?makeBackpack(level):makeArmor(kind,level),groundAt(x,z,s.y+.45));}}
 }
 function makeVehicle(k,index,city){
  if(k==='helicopter'||k==='airplane'){
   const body=FZ311Assets.model(k),group=new THREE.Group(),dim=FZ311Assets.dimensions(k);if(!body||!dim)throw Error('Helicóptero não carregado');group.add(body);
   const heli=k==='helicopter';return {id:'field-'+k,index,city,name:heli?'Helicóptero de guerra':'Avião militar',group,model:body,wheels:[],collider:{vehicleId:index},width:heli?3.8:dim.x,height:dim.y,length:dim.z,seats:2,layout:[[0,1.85,3.4],[0,1.5,1.8]],yaw:0,speed:0,steer:0,fuel:100,driver:null,passenger:null,helicopter:heli,airplane:!heli,jet:!heli,glider:!heli,heavy:heli,maxHp:heli?550:700,max:heli?32:58,accel:heli?11:10,hz:80};
  }
  const [width,height,length]=dims[k],group=new THREE.Group(),body=model(k),lodModel=model(k+'lod');group.add(body,lodModel);lodModel.visible=false;
  const jet=k==='jet',tank=k==='tank',seats=jet?1:2;
  const layout=Array.from({length:seats},(_,i)=>jet?[0,1.98,2.75]:[(i?1:-1)*.53,1.12,-.7]);
  return {id:'field-'+k,index,city,name:jet?'Jato de combate':'Tiger II',group,model:body,lodModel,wheels:[],collider:{vehicleId:index},width,height,length,seats,layout,yaw:0,speed:0,steer:0,fuel:100,driver:null,passenger:null,jet,tank,glider:jet,heavy:tank,maxHp:tank?900:480,max:jet?75:18,accel:jet?15:6,hz:tank?45:90};
 }
 function spawnSpecial(g,vehicles,api){
  const {register,setPose,groundFit,footprint}=api;
  if(FZ311War.isActive(g)){
   g.spawnMilitarySlot=s=>{
    const old=s.vehicle,index=old?.index??vehicles.length,p=FZ311War.slotPose(s),v=makeVehicle(s.kind,index,s.team);
    const y=height(p.x,p.z),fit=groundFit(v,p.x,p.z,p.yaw,y,true)||{y,pitch:0,roll:0};
    if(!footprint(v,p.x,p.z,p.yaw,fit.y,g.worldColliders,fit))return null;
    v.warTeam=s.team;v.warSlot=s.id;setPose(v,p.x,p.z,p.yaw,fit);Expedition.rig(v);g.scene.add(v.group);
    if(old)vehicles[index]=v;else vehicles.push(v);
    g.worldColliders.push(v.collider);register(v);prepareWorldCollisionIndex(g.worldColliders);return v;
   };return;
  }
  function spawn(k,center,city,limit){
   const v=makeVehicle(k,vehicles.length,city),fixedWing=k==='jet'||k==='airplane',r=fixedWing?14:k==='helicopter'?10:6;let s=null,f,yaw=0;
   function candidate(loc,heading){
    if(!loc||g.mapId==='industrial'&&k!=='airplane'&&loc.x>219&&loc.z>-265&&loc.z<10||!clear(g,loc.x,loc.z,r)||!flat(loc.x,loc.z,Math.min(r,6)))return false;
    const fit=groundFit(v,loc.x,loc.z,heading,loc.y,true);
    if(!fit||!footprint(v,loc.x,loc.z,heading,fit.y,g.worldColliders,fit))return false;
    if(fixedWing){for(let d=8;d<=(g.mapId==='industrial'&&k==='airplane'&&loc.x===245?128:55);d+=8){const x=loc.x+Math.sin(heading)*d,z=loc.z+Math.cos(heading)*d,y=height(x,z);
     if(Math.abs(y-loc.y)>1.5||!airstripFree(g,x,z,v.width*.5)||!footprint(v,x,z,heading,y,g.worldColliders,{pitch:0,roll:0}))return false;}}
    s=loc;f=fit;yaw=heading;return true;
   }
   if(fixedWing&&center.yaw!=null)candidate({...center,y:height(center.x,center.z)},center.yaw);
   for(let attempt=0;attempt<25&&!s;attempt++){
    const a=attempt*2.399,loc=find(g,center.x+Math.sin(a)*attempt*18,center.z+Math.cos(a)*attempt*18,r,0,limit);
    if(!loc)continue;for(const head of fixedWing?[0,Math.PI,Math.PI/2,-Math.PI/2]:[0])if(candidate(loc,head))break;
   }
   if(!s&&k==='airplane'){
    // Deterministic map-local search as a fallback. Never materialize an
    // aircraft inside structures just to satisfy a count.
    const step=Math.max(38,HALF_WORLD/24);
    for(let z=-HALF_WORLD+35;z<HALF_WORLD-35&&!s;z+=step)for(let x=-HALF_WORLD+35;x<HALF_WORLD-35&&!s;x+=step){const loc={x,z,y:height(x,z)};for(const head of [0,Math.PI,Math.PI/2,-Math.PI/2])if(candidate(loc,head))break;}
   }
   if(!s)return null;setPose(v,s.x,s.z,yaw,f);Expedition.rig(v);g.scene.add(v.group);vehicles.push(v);g.worldColliders.push(v.collider);register(v);prepareWorldCollisionIndex(g.worldColliders);
   if(fixedWing&&!(g.mapId==='industrial'&&k==='airplane'&&s.x===245)){let fim=-9;for(let d=-9;d<=62;d+=3){const x=s.x+Math.sin(yaw)*d,z=s.z+Math.cos(yaw)*d;if(d>12&&(Math.abs(height(x,z)-s.y)>1.6||!clear(g,x,z,3)))break;fim=d;}
    const no=(d,u=0)=>({x:s.x+Math.sin(yaw)*d+Math.cos(yaw)*u,z:s.z+Math.cos(yaw)*d-Math.sin(yaw)*u});
    faixa(g,[no(-9),no(fim)],13,'pista');for(let d=-2;d+4<fim;d+=9)faixa(g,[no(d),no(d+4)],.32,'tinta');for(const u of [-5.9,5.9])faixa(g,[no(-8,u),no(fim-1,u)],.22,'tinta');for(const u of [-4,-2.6,-1.2,1.2,2.6,4])faixa(g,[no(-8,u),no(-5,u)],.62,'tinta');addBattleLocationLabel(g.scene,k==='airplane'?'PISTA DO AVIÃO':'PISTA DO JATO',s.x,s.z,7);}
   if(fixedWing){
    const length=g.mapId==='industrial'&&k==='airplane'&&s.x===245?165:105;
    (g.airfields??=[]).push({x:s.x-Math.sin(yaw)*10,z:s.z-Math.cos(yaw)*10,endX:s.x+Math.sin(yaw)*length,endZ:s.z+Math.cos(yaw)*length,halfWidth:Math.max(12,v.width*.6)});
   }
   return v;
  }
  if(g.training){
   const s=find(g,64,CAMP_NORTH+33,15,0,70)||{x:65,z:CAMP_NORTH+30,y:height(65,CAMP_NORTH+30)};g.fieldPractice=s;
   // Covered open-sided field equipment bay beside the vehicle testing apron.
   ownMat(box(g,g.scene,s.x,s.y+.03,s.z,16,.12,13,concrete,true,true));
   for(const x of [-7.5,7.5])for(const z of [-6,6])ownMat(box(g,g.scene,s.x+x,s.y+2.1,s.z+z,.28,4.2,.28,metal,true));
   ownMat(box(g,g.scene,s.x,s.y+4.25,s.z,16.5,.24,13.5,metal,true));
   addBattleLocationLabel(g.scene,'EQUIPAMENTOS NÍVEIS 1–3',s.x,s.z,5.5);
   const t=spawn('tank',{x:s.x+24,z:s.z},0,70),j=spawn('jet',{x:s.x+42,z:s.z-20},0,110);
   if(t)addBattleLocationLabel(g.scene,'TESTE · TANQUE',t.group.position.x,t.group.position.z,5);
   if(j)addBattleLocationLabel(g.scene,'TESTE · JATO',j.group.position.x,j.group.position.z,8);
   spawn('helicopter',{x:s.x-42,z:s.z-30},0,130);spawn('airplane',{x:s.x-55,z:s.z+35},0,160);
  }else{
   const cities=CITIES.filter(c=>Math.abs(c.x)<HALF_WORLD-15&&Math.abs(c.z)<HALF_WORLD-15);
   if(g.mapId==='industrial')spawn('airplane',{x:245,z:-210,yaw:0},0,80);
   for(let i=0;i<Math.min(3,cities.length);i++){
    const c=cities[Math.floor(i*cities.length/3)];spawn('tank',{x:c.x+c.r+80,z:c.z},i,220);
    const j=cities[Math.floor((i+.5)*cities.length/3)];spawn('jet',{x:j.x-j.r-120,z:j.z+80},i,320);if(i===0)spawn('helicopter',{x:c.x+c.r+100,z:c.z+95},i,320);
   }
   if(!vehicles.some(v=>v.airplane)){const c=cities[Math.floor(cities.length/2)]||{x:0,z:0,r:45};spawn('airplane',{x:c.x+c.r+95,z:c.z-100},0,400);}
  }
  g.spawnField=(k,x,z)=>spawn(k,{x,z},0,70);
 }
 return {faixa,trilhaEm:tem,preload,model,parts,find,airstripFree,gear,mounts,expand,seedEquipment,spawnSpecial,dims};
})();
