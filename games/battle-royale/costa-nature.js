// Original integration over the distributed Costa Boreal (not the older repository world).
const CostaNature=(()=>{
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const region=(x,z)=>{const noise=70*Math.sin(x*.005+z*.003);const snow=smooth((-z-1450+noise)/600),lava=smooth((-x-1700+noise)/620)*(1-snow),forest=smooth((x-1200-noise)/650)*(1-snow)*(1-lava);return Costa32.climate(x,z,{snow,lava,forest})};
 const motionCache={};
 function bytes(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
 function rig(key,geometry,material){
  const source=CostaMotion[key];let cache=motionCache[key];
  if(!cache){cache=motionCache[key]={};for(const [name,clip] of Object.entries(source.clips))cache[name]={...clip,matrices:new Int16Array(bytes(clip.data).buffer)};}
  if(!geometry.getAttribute('skinIndex')){
   geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Uint16Array.from(bytes(source.index)),4));
   geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(bytes(source.weights),v=>v/255),4));
  }
  // Detached bind, as in animaJS skin.js; source matrices are local to each animal.
  const bones=Array.from({length:source.bones},()=>new THREE.Bone()),skeleton=new THREE.Skeleton(bones);
  const mesh=new THREE.SkinnedMesh(geometry,material);mesh.bindMode='detached';mesh.bind(skeleton,new THREE.Matrix4());mesh.normalizeSkinWeights();mesh.frustumCulled=false;
  const matrix=new THREE.Matrix4();
  return {mesh,pose(name,elapsed){const clip=cache[name]||cache.idle,phase=((elapsed/clip.duration)%1+1)%1*clip.frames,i=Math.floor(phase),j=(i+1)%clip.frames,f=phase-i;
   for(let k=0;k<bones.length;k++){const a=(i*bones.length+k)*16,b=(j*bones.length+k)*16;for(let q=0;q<16;q++)matrix.elements[q]=(clip.matrices[a+q]*(1-f)+clip.matrices[b+q]*f)/4096;bones[k].matrixWorld.copy(matrix);}skeleton.update();
  }};
 }
 const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 function decode(a){const b=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),p=new Int16Array(b(a.p).buffer),c=b(a.c),i=new (a.wide?Uint32Array:Uint16Array)(b(a.i).buffer),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(p,x=>x/1000),3));g.setAttribute('color',new THREE.BufferAttribute(Float32Array.from(c,x=>x/255),3));g.setIndex(new THREE.BufferAttribute(i,1));g.computeVertexNormals();g.computeBoundingSphere();return g}

 function install(env,urban){
  const {scene,roadDistance,colliders,solid}=env,ground=arenaMeshHeight,random=rng(65482),h=HALF_WORLD,root=new THREE.Group();root.name='Costa · biomas e fauna 2.6';scene.add(root);
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),cache={},animals=[],chunks=[],cells=new Map();
  const geo=(group,key)=>cache[group+key]??(cache[group+key]=decode(CostaAssets[group][key]));
  for(const b of colliders){if(b.removed)continue;for(let ix=Math.floor(b.minX/80);ix<=Math.floor(b.maxX/80);ix++)for(let iz=Math.floor(b.minZ/80);iz<=Math.floor(b.maxZ/80);iz++){let id=ix+1024*iz;if(!cells.has(id))cells.set(id,[]);cells.get(id).push(b)}}
  const clear=(x,z,r=.35)=>!urban.occupied(x,z)&&roadDistance(x,z)>9&&!(cells.get(Math.floor(x/80)+1024*Math.floor(z/80))||[]).some(b=>!b.removed&&x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ);
  const land=(x,z)=>Math.abs(x)<h-30&&Math.abs(z)<h-30&&ground(x,z)>2.5&&region(x,z).snow<.6&&region(x,z).lava<.6&&clear(x,z);
  const river=z=>240+267*Math.sin(z*.0016)+105*Math.sin(z*.0034);
  const farm=new Set(['horse','cow','sheep','goat','pig','border-collie','domestic-cat','hen']),wet=new Set(['mallard','common-frog','fire-salamander']),fine=new Set(['small-white','common-frog','fire-salamander']);
  const valid=(key,x,z)=>{if(!wet.has(key))return land(x,z);const y=ground(x,z);return clear(x,z)&&region(x,z).snow<.6&&(key==='mallard'?y<-.3:y>0&&y<3.5)};
  const height=(key,x,z)=>key==='mallard'?0:ground(x,z)+(key==='small-white'?.75:0);
  for(const key of Object.keys(CostaMotion)){let total=0;for(let i=0;i<350&&total<5;i++){
   let z=400+random()*1850,x=-1100+random()*2200;if(!farm.has(key)){z=-1100+random()*3100;x=500+random()*2200;}
   if(wet.has(key)){z=-1250+random()*2800;x=river(z)+(random()<.5?-1:1)*(key==='mallard'?random()*24:35+random()*55);}
   if(!valid(key,x,z))continue;const r=rig(key,geo('animals',key),material),m=r.mesh;m.position.set(x,height(key,x,z),z);m.visible=false;root.add(m);animals.push({key,r,m,x,z,phase:random()*6.28,clock:0,mode:'idle'});total++;
  }}
  
  // Grazing groups stay within the two paddocks on each farm.
  for(const p of env.ranches||[])for(const key of ['sheep','horse']){
   if(!CostaMotion[key]||!CostaAssets.animals[key])throw Error('animal '+key);
   for(let j=0;j<5;j++){
    const r=rig(key,geo('animals',key),material),m=r.mesh,x=p.x-25,z=p.z-(key==='sheep'?40:14);
    m.position.set(x-14+j*7,ground(x,z),z+3*Math.sin(j*5));m.visible=false;root.add(m);
    animals.push({key,r,m,x,z,phase:random()*6.28,clock:0,mode:'idle',pen:true})
   }
  }
  const dummy=new THREE.Object3D();
  for(let x=-2500;x<=2500;x+=240)for(let z=-1600;z<2600;z+=240){if(!land(x,z))continue;const group=new THREE.Group();group.position.set(x,0,z);group.visible=false;root.add(group);const keys=region(x,z).forest>.55?['ostrichFern','bramble','meadow']:['meadow','poppy','lavender'];if(z>600&&Math.abs(x)<1000)keys.push('maize','wheat','sunflower');
   for(const key of keys){const spots=[];for(let i=0;i<30;i++){const X=x+(random()-.5)*210,Z=z+(random()-.5)*210;if(land(X,Z))spots.push([X,Z]);}if(!spots.length)continue;const m=new THREE.InstancedMesh(geo('plants',key),material,spots.length);for(let i=0;i<spots.length;i++){const [X,Z]=spots[i];dummy.position.set(X-x,ground(X,Z),Z-z);dummy.rotation.y=random()*6.28;dummy.scale.setScalar(.8+random()*.6);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;group.add(m);}chunks.push(group);
  }
  // Water-edge flora is placed only where the existing coast height field permits it.
  for(let z=-1300;z<1550;z+=140){const x=river(z),group=new THREE.Group();group.position.set(x,0,z);group.visible=false;root.add(group);
   for(const key of ['reeds','whiteWaterLily']){const spots=[];for(let i=0;i<30;i++){const Z=z+(random()-.5)*100,X=river(Z)+(random()<.5?-1:1)*(key==='reeds'?35+random()*45:random()*30),y=ground(X,Z);if(clear(X,Z)&&(key==='reeds'?y>=0&&y<3:y<-.2))spots.push([X,Z]);}if(!spots.length)continue;const m=new THREE.InstancedMesh(geo('plants',key),material,spots.length);spots.forEach(([X,Z],i)=>{dummy.position.set(X-x,key==='reeds'?ground(X,Z):.07,Z-z);dummy.scale.setScalar(1);dummy.rotation.y=random()*6.28;dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;group.add(m);}chunks.push(group);
  }
  // Keep structures out of existing roads, locations and steep ground.
  for(const t of env.towns){for(const key of ['ranch','bench']){const x=t.x+240,z=t.z+240+(key==='bench'?9:0),y=ground(x,z);if(!land(x,z)||Math.abs(ground(x+3,z)-y)>.3)continue;const mesh=new THREE.Mesh(geo('structures',key),material);mesh.position.set(x,y,z);root.add(mesh);const b=new THREE.Box3().setFromObject(mesh);solid((b.min.x+b.max.x)/2,b.min.y,(b.min.z+b.max.z)/2,b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z,{natureStructure:true});}}
  // Volcanic fissures follow existing terrain; no change to road or terrain collision.
  const lava=CostaEffects.lava(),fire=CostaEffects.fire(),vents=[];
  const ventsAt=[];for(let z=-3800;z<3800;z+=155)ventsAt.push({x:-9770+135*Math.sin(z*.004),z});for(let z=-1050;z<1250;z+=110)ventsAt.push({x:-2500+115*Math.sin(z*.004),z});

 for(const {x,z} of ventsAt){const y=ground(x,z);if(y<4||region(x,z).lava<.65||!clear(x,z,8))continue;const positions=[];for(let k=0;k<12;k++){const a=k*Math.PI/6,b=(k+1)*Math.PI/6;for(const [X,Z] of [[x,z],[x+9*Math.cos(a),z+5*Math.sin(a)],[x+9*Math.cos(b),z+5*Math.sin(b)]])positions.push(X,ground(X,Z)+.15,Z);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));const m=new THREE.Mesh(g,lava);root.add(m);vents.push({x,z,y});}
  root.add(fire.root);fire.root.visible=false;
  const weather=BorealWeather({scene:root,quality:'medium',seed:290,groundAt:(x,z)=>Math.max(0,ground(x,z)),
   roofAt(x,z){
    let roof=null;
    for(const b of (cells.get(Math.floor(x/80)+1024*Math.floor(z/80))||[]))if(!b.removed&&b.maxX-b.minX>2&&b.maxZ-b.minZ>2&&x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&(roof===null||b.top>roof))roof=b.top;
    return roof
   }});
  weather.group.visible=false;
  // Keep immutable plant transforms. Each refresh compacts only nearby plants.
  for(const group of chunks){
   group.matrixWorldAutoUpdate=false;
   for(const m of group.children)m.localPlants=m.instanceMatrix.array.slice();
  }
  let next=0,last=0;return {weather,animals,chunks,vents,update(p,t){const dt=Math.min(.1,Math.max(0,t-last));last=t;const altitude=p.y-ground(p.x,p.z),low=altitude<100,lowPlants=altitude<120;lava.uniforms.clock.value=t;if(t>=next){next=t+.3;for(const g of chunks){
    const dx=g.position.x-p.x,dz=g.position.z-p.z;
    g.matrixWorldAutoUpdate=g.visible=lowPlants&&altitude<60&&dx*dx+dz*dz<225*225;
    if(!g.visible)continue;
    for(const m of g.children){
     const a=m.localPlants;let n=0,changed=false;
     for(let i=0;i<a.length;i+=16){
      if((dx+a[i+12])**2+(dz+a[i+14])**2>65*65)continue;
      const b=m.instanceMatrix.array,j=16*n++;
      if(b[j+12]!==a[i+12]||b[j+14]!==a[i+14]){b.set(a.subarray(i,i+16),j);changed=true;}
     }
     m.count=n;m.visible=n>0;if(changed)m.instanceMatrix.needsUpdate=true;
    }
   }}
   for(const a of animals){const {m,key}=a,range=fine.has(key)?24:90;
    const d2=(m.position.x-p.x)**2+(m.position.z-p.z)**2;
    m.matrixWorldAutoUpdate=m.visible=low&&d2<range*range;if(!m.visible)continue;
    const near=Math.sqrt(d2);
    const phase=(t+a.phase*6)%35,mode=near<12?'run':phase<14?'walk':phase<22?'feed':phase<27?'idle':'rest',speed=(mode==='run'?2.8:mode==='walk'?1:0)*(fine.has(key)?.15:key==='hen'?.35:1);
    if(speed){let ang=near<12?Math.atan2(m.position.z-p.z,m.position.x-p.x):t*.06+a.phase;if(a.pen?(Math.abs(m.position.x-a.x)>16||Math.abs(m.position.z-a.z)>6.6):Math.hypot(m.position.x-a.x,m.position.z-a.z)>45)ang=Math.atan2(a.z-m.position.z,a.x-m.position.x);const x=m.position.x+dt*speed*Math.cos(ang),z=m.position.z+dt*speed*Math.sin(ang);if(a.pen?Math.abs(x-a.x)<17.8&&Math.abs(z-a.z)<7.9:valid(key,x,z)){m.position.set(x,height(key,x,z),z);m.rotation.y=-ang;}else a.phase+=.5;}
    if(a.mode!==mode){a.mode=mode;a.clock=0;}a.clock+=dt;a.r.pose(mode,a.clock);}
   const vent=vents.find(v=>Math.hypot(v.x-p.x,v.z-p.z)<65);fire.root.visible=!!vent&&low;if(fire.root.visible){fire.root.position.set(vent.x,vent.y,vent.z);fire.update(t);}
   const strength=low?Math.max(0,(region(p.x,p.z).snow-.39)/.61):0;
   weather.group.visible=strength>0;
   if(strength)weather.update(camera,{time:t,season:'winter',snow:strength,wind:.34,windX:1.1+.45*Math.sin(t*.22),windZ:.41*Math.cos(t*.16)},dt);
  }};
 }
 return {region,install,rig,decode};
})();
