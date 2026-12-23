/* Costa Boreal. Metres, east +X, south +Z. All peers generate the same coast
 * regardless of how long decoding took or which sector is currently visible. */
window.FortzoneCoast=(()=>{
 const towns=[
  ['Ribeira',-700,-580,'town'],['Porto Cinza',-2670,-1880,'harbor'],['Salinas',-1720,-2500,'village'],
  ['Vigia',-240,-2880,'observatory'],['Cedral',1140,-2500,'mill'],['Enseada',2440,-1980,'harbor'],
  ['Estaleiro',2850,-780,'shipyard'],['Penhasco',2680,480,'military'],['Campo Leste',1820,1180,'village'],
  ['Cais Velho',600,1420,'dockyard'],['Vila Nova',-790,1500,'town'],['Pedreira',-2130,1120,'factory'],
  ['Farol Oeste',-3010,80,'observatory'],['Lavras',-1980,-780,'mill'],['Mirante',-1340,-1520,'village'],
  ['Oficinas',-80,-1740,'factory'],['Castanhal',1150,-1310,'village'],['Terminal',1920,-520,'town'],
  ['Colinas',930,160,'village'],['Campina',-520,580,'mill'],['Horizonte',-1680,180,'town'],
  ['Quartel Sul',-970,2770,'military'],['Lagoa',180,2920,'village'],['Arsenal',1390,2630,'factory'],
  ['Foz',710,-660,'dockyard'],['Vila da Mata',-2380,-280,'village']
 ].map(([name,x,z,type],id)=>({name,x,z,type,id,r:110}));
 const routes=[[1,2,3,4,5,6,7,8,9,10,11,12,25,1],[1,13,14,2],[13,0,24,17,6],
  [3,15,14,0,19,10,21,22,23,8],[15,16,4],[5,17,18,19,20,11],[16,24,18,9],[20,13,25],[7,17],[10,22]];
 const roads=routes.flatMap(ids=>ids.slice(1).map((id,i)=>({a:towns[ids[i]],b:towns[id]})));
 const mountains=[[-2100,-1750,740,192],[590,-1960,790,258],[1750,400,685,145],[-1240,720,670,126],[820,2750,470,94]].map(([x,z,r,h])=>({x,z,r,h}));
 const sat=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=sat(v);return v*v*(3-2*v);};
 const bucket=(x,z)=>Math.floor(x/400)+64*Math.floor(z/400);
 const district=new Map(),roadIndex=new Map();
 function index(map,thing,x0,z0,x1,z1){
  for(let x=Math.floor(x0/400);x<=Math.floor(x1/400);x++)for(let z=Math.floor(z0/400);z<=Math.floor(z1/400);z++){
   const k=x+64*z;if(!map.has(k))map.set(k,[]);map.get(k).push(thing);
  }
 }
 for(const c of towns)index(district,c,c.x-300,c.z-300,c.x+300,c.z+300);
 for(const r of roads){
  const {a,b}=r;r.dx=b.x-a.x;r.dz=b.z-a.z;r.len=Math.hypot(r.dx,r.dz);
  index(roadIndex,r,Math.min(a.x,b.x)-160,Math.min(a.z,b.z)-160,Math.max(a.x,b.x)+160,Math.max(a.z,b.z)+160);
 }
 function roadDistance(x,z){
  let best=1e12;
  for(const {a,dx,dz,len} of roadIndex.get(bucket(x,z))||[]){
   const u=x-a.x,v=z-a.z,t=sat((u*dx+v*dz)/(len*len));
   best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2);
  }
  return Math.sqrt(best);
 }
 function terrain(x,z){
  const s=Math.sin,c=Math.cos;
  const edge=1-Math.min(Math.hypot(x/3550,(z+670)/2640),Math.hypot((x-200)/2080,(z-2760)/780),Math.hypot((x+3020)/490,(z-2330)/560),Math.hypot((x-3070)/520,(z-1830)/620));
  const cove=edge*2100+69*s(x*.007+z*.002)*c(z*.009)+28*c(x*.018-z*.02);
  const river=Math.abs(x-240-267*s(z*.0016)-105*s(z*.0034))-46;
  const shore=Math.min(cove,river+Math.max(0,z-1610));
  let relief=15+5*s(x*.005)*c(z*.004)+2.8*s(x*.017+z*.009)+1.6*c(x*.015-z*.009);
  for(const m of mountains)relief+=m.h*Math.exp(-((x-m.x)**2+(z-m.z)**2)/(.46*m.r*m.r));
  let y=-7+10*smooth((shore+37)/62)+smooth((shore-20)/280)*relief;
  for(const t of district.get(bucket(x,z))||[]){
   const d=Math.hypot(t.x-x,t.z-z);
   if(d<285)y=7+(y-7)*smooth((d-142)/143);
  }
  return y;
 }
 // Carve a drivable grade into the terrain grid beneath roads. Two passes
 // limit neighbour differences without moving building pads or bridge beds.
 let prepared;
 function gradeGrid(){
  const g=new Float32Array(401*401);
  for(let j=0;j<=400;j++)for(let i=0;i<=400;i++)g[j*401+i]=Math.max(1.45,terrain(i*20-4000,j*20-4000));
  for(let pass=0;pass<2;pass++){
   const dir=pass?-1:1,first=pass?400:0;
   for(let j=first;j>=0&&j<=400;j+=dir)for(let i=first;i>=0&&i<=400;i+=dir){
    const k=j*401+i;
    if(i!==first)g[k]=Math.min(g[k],g[k-dir]+2.6);
    if(j!==first)g[k]=Math.min(g[k],g[k-dir*401]+2.6);
   }
  }
  return g;
 }
 function height(x,z){
  let y=terrain(x,z);
  if(x<-2000&&x>-2200&&z<-1650&&z>-1850){
   const fade=smooth((Math.max(Math.abs(x+2100),Math.abs(z+1750))-45)/55);
   y=209+(y-209)*fade;
  }
  const pond=Math.hypot((x+1300)/97,(z+300)/68);
  if(pond<1.9)y=-4.6+(y+4.6)*smooth((pond-.56)/1.34);
  if(y<=1.45||Math.abs(x)>4000||Math.abs(z)>4000)return y;
  const d=roadDistance(x,z);
  if(d>=160)return y;
  prepared??=gradeGrid();
  const i=x/20+200,j=z/20+200,a=Math.min(399,Math.floor(i)),b=Math.min(399,Math.floor(j));
  const k=b*401+a,u=i-a,v=j-b;
  const grade=(prepared[k]*(1-u)+prepared[k+1]*u)*(1-v)+(prepared[k+401]*(1-u)+prepared[k+402]*u)*v;
  return y-(1-smooth((d-34)/126))*Math.max(0,y-grade);
 }
 let thumb;
 function thumbnail(){
  if(thumb)return thumb;
  const cv=document.createElement('canvas');cv.width=cv.height=320;
  const ctx=cv.getContext('2d'),at=v=>160+v/25;
  for(let i=0;i<320;i++)for(let j=0;j<320;j++){
   const y=height((i-160)*25,(j-160)*25);
   ctx.fillStyle=y<0?'#1f5164':y<4?'#c9b68d':y>85?'#706f59':y>30?'#57744c':'#426348';ctx.fillRect(i,j,1,1);
  }
  ctx.strokeStyle='#d8cab0';ctx.lineWidth=.8;
  for(const {a,b} of roads){ctx.beginPath();ctx.moveTo(at(a.x),at(a.z));ctx.lineTo(at(b.x),at(b.z));ctx.stroke();}
  ctx.fillStyle='#fce8bf';for(const t of towns)ctx.fillRect(at(t.x)-2,at(t.z)-2,4,4);
  return thumb=cv.toDataURL();
 }
 const files=['sofa_02','wooden_crate_01','modern_arm_chair_01','WoodenTable_01','WoodenChair_01','GothicBed_01','Shelf_01','drawer_cabinet','electric_stove','Barrel_02','shrub_01','grass_medium_01','tree'];
 const surfaces=['grass_path_3','coast_sand_01','rocky_terrain','brick_wall_001','roof_tiles_14','wood_floor_worn','asphalt_02','mossy_rock','aerial_rocks_02','rough_plaster_brick'];
 const models={},mats=[];
 let ready;
 // The two source trees stand side by side. The shrub is a sheet of
 // nine disconnected specimens. Normalise each root independently so
 // geometry, contact with the ground and collision agree on every peer.
 function specimen(id,o,geometry,box){
  const c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  if(!(size.y>0&&Number.isFinite(size.y)))throw Error('Vegetação inválida · '+id);
  const transform=new THREE.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z).multiply(o.matrixWorld);
  models[id]={size,parts:[{geometry,material:o.material,transform,name:id}]};
 }
 const tuftNames=['large_b','mid_b','small_a','tall_a','tall_b','tall_c'];
 function plants(id,root){
  root.updateMatrixWorld(true);
  const nodes=[];root.traverse(o=>{if(o.isMesh)nodes.push(o);});
  // BLEND on the original atlas also faded solid bark and wrote no depth.
  // Coverage comes from the texture alone, including in the shadow pass.
  for(const o of nodes){
   const m=o.material;m.transparent=false;m.opacity=1;m.alphaTest=id==='tree'?.28:.37;
   m.depthWrite=m.depthTest=true;m.side=THREE.DoubleSide;m.needsUpdate=true;
   if(m.map)m.map.anisotropy=4;
  }
  if(id==='shrub_01'){
   if(nodes.length!==1)throw Error('Conjunto de arbustos desconhecido');
   const o=nodes[0],g=o.geometry,a=g.attributes.position,idx=g.index;
   // Midpoints of empty gaps on the source X axis, in metres.
   const cuts=[-2.19,-1.76,-1.44,-1.2,-1,-.74,-.44,-.146];
   const groups=Array.from({length:9},()=>({indices:[],bounds:new THREE.Box3()}));
   const part=new Uint8Array(a.count),v=new THREE.Vector3();
   for(let i=0;i<a.count;i++){
    const x=a.getX(i);let n=0;
    while(n<cuts.length&&x>cuts[n])n++;
    part[i]=n;groups[n].bounds.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
   }
   for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
    if(part[a]!==part[b]||part[b]!==part[c])throw Error('Triângulo entre arbustos');
    groups[part[a]].indices.push(a,b,c);
   }
   groups.forEach(({indices,bounds},i)=>{
    const geo=new THREE.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))geo.setAttribute(name,attr);
    geo.setIndex(indices);specimen('bush'+i,o,geo,bounds);
   });
  }else{
   const list=id==='tree'?nodes:tuftNames.map(n=>root.getObjectByName('grass_medium_01_'+n+'_LOD0'));
   if(id==='tree'&&list.length!==2)throw Error('Variações de árvore incompatíveis');
   list.forEach((o,i)=>specimen((id==='tree'?'tree':'tuft')+i,o,o.geometry,new THREE.Box3().setFromObject(o)));
  }
  models[id]={loaded:true};
 }
 function load(){
  if(ready)return ready;
  const loader=new BattleGLTF.GLTFLoader(),images=new THREE.TextureLoader(),path='assets/costa/';
  async function texture(id,kind){
   const suffix=surfaces.indexOf(id)<7?kind:({Diffuse:'diff',Rough:'rough'})[kind]||kind;
   const t=await images.loadAsync(path+id+'-'+suffix+'.jpg');
   if(kind==='Diffuse')t.encoding=THREE.sRGBEncoding;
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
  }
  const tasks=[...surfaces.map((id,i)=>async()=>{
   if(mats[i])return;
   const [map,normalMap,roughnessMap]=await Promise.all(['Diffuse','nor_gl','Rough'].map(k=>texture(id,k)));
   mats[i]=new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,normalScale:new THREE.Vector2(...(i===7||i===8?[1.05,1.05]:[.79,.79])),side:THREE.DoubleSide});
  }),...files.map(id=>async()=>{
   if(models[id])return;
   let root=(await loader.loadAsync((id==='tree'?'assets/':path)+id+'.glb')).scene;
   if(['tree','shrub_01','grass_medium_01'].includes(id))return plants(id,root);
   root.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
   if(!(size.y>.0001))throw Error('Modelo sem altura em Costa Boreal · '+id);
   const parts=[];
   root.traverse(o=>{if(o.isMesh){
    const transform=new THREE.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z).multiply(o.matrixWorld);
    if(o.material?.isMeshStandardMaterial){
     const metal=/stove|Barrel/.test(id);
     o.material.roughness=metal?.46:/Bed|sofa|chair/.test(id)?.89:.68;
     o.material.metalness=metal?.41:.025;
    }
    parts.push({geometry:o.geometry,material:o.material,transform,name:o.name});
   }});
   models[id]={size,parts};
  })];
  async function next(){while(tasks.length)await tasks.shift()();}
  return ready=Promise.all([next(),next(),next(),next()]).catch(e=>{ready=null;throw e;});
 }
 const shared=o=>{o.userData.sharedBattleMaterial=true;return o;};
 // Index the continuous mesh in 1 km sectors. Boundary vertices, normals and
 // UVs are shared. Three can reject whole sectors outside the camera frustum.
 function sectors(scene,source,materials,name,water=false){
  const pos=source.attributes.position,depth=source.attributes.depthM,ids=source.index.array;
  const buckets=new Map();
  for(let i=0;i<ids.length;i+=3){
   const a=ids[i],b=ids[i+1],c=ids[i+2];
   // The ocean and land share a 20 m triangulation. Reject only triangles
   // fully above wave crests (25 cm maximum displacement plus a margin).
   if(water&&Math.max(depth.getX(a),depth.getX(b),depth.getX(c))<-.32)continue;
   const x=Math.floor((pos.getX(a)+pos.getX(b)+pos.getX(c))/3000);
   const z=Math.floor((pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3000);
   const id=x+32*z;
   if(!buckets.has(id))buckets.set(id,{groups:[[],[],[]],bounds:new THREE.Box3()});
   const {groups,bounds}=buckets.get(id),y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3;
   groups[water?0:y<4?1:y>69?2:0].push(a,b,c);
   for(const j of [a,b,c]){
    const X=pos.getX(j),Y=pos.getY(j),Z=pos.getZ(j);
    bounds.min.set(Math.min(X,bounds.min.x),Math.min(Y,bounds.min.y),Math.min(Z,bounds.min.z));
    bounds.max.set(Math.max(X,bounds.max.x),Math.max(Y,bounds.max.y),Math.max(Z,bounds.max.z));
   }
  }
  for(const {groups,bounds} of buckets.values()){
   const g=new THREE.BufferGeometry(),index=[];
   for(const [key,attr] of Object.entries(source.attributes))g.setAttribute(key,attr);
   groups.forEach((part,i)=>{if(part.length){g.addGroup(index.length,part.length,i);index.push(...part);}});
   g.setIndex(index);g.boundingBox=bounds.expandByScalar(water?.32:.01);
   g.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
   const mesh=new THREE.Mesh(g,materials);
   if(!water){shared(mesh);mesh.receiveShadow=true;}
   mesh.name=name;scene.add(mesh);
  }
 }
 function landscape(scene){
  const ground=new THREE.PlaneGeometry(8000,8000,400,400).rotateX(-Math.PI/2);
  const pos=ground.attributes.position,uv=ground.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);
   pos.setY(i,arenaMeshHeight(x,z));uv.setXY(i,x/5,z/5);
  }
  ground.computeVertexNormals();
  // Fade between differently scaled UVs on broad expanses so hilltops do
  // not repeat the same prominent path at five metre intervals.
  mats[0].onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 macroUV=mat2(.8,.6,-.6,.8)*vUv*.158;
    vec2 drift=vec2(sin(macroUV.y*.7+macroUV.x*.56),cos(macroUV.x*.91-macroUV.y*.39));
    float mixMask=smoothstep(-.49,.55,sin(macroUV.y*1.3+drift.x)+.68*cos(macroUV.x*1.73+drift.y));
    vec4 turf=mix(texture2D(map,vUv),texture2D(map,mat2(-.6,.8,-.8,-.6)*vUv*.7+drift*.2),mixMask);
    diffuseColor*=mix(turf,texture2D(map,macroUV+drift*.25),.33);
   `);
  };
  const colors=new Float32Array(pos.count*3);
  function meadow(x,z){
   const i=Math.floor(x),j=Math.floor(z),a=smooth(x-i),b=smooth(z-j);
   function tint(u,v){
    let k=Math.imul(u,0x9347f3b)^Math.imul(v,0x37af5e1);
    k=Math.imul(k^(k>>>13),0x5bd1e995);
    return ((k^(k>>>15))>>>0)/4294967296;
   }
   return (1-b)*((1-a)*tint(i,j)+a*tint(i+1,j))+b*((1-a)*tint(i,j+1)+a*tint(i+1,j+1));
  }
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
   const patch=.51*meadow((x+.44*z)/183,(z-.44*x)/183)+.32*meadow(x/69,z/69)+.17*meadow((x+z)/44,(x-z)/44);
   colors.set(y>4&&y<69?[.23+.61*patch,.53+.4*patch,.27+.255*patch]:[1,1,1],i*3);
  }
  ground.setAttribute('color',new THREE.BufferAttribute(colors,3));
  for(const mat of mats.slice(0,3))mat.vertexColors=true;
  const cliff=mats[8];cliff.vertexColors=true;
  cliff.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vUv=mat2(.8,.6,-.6,.8)*position.xz/37.+position.y*.021;
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 bend=vec2(sin(vUv.y*4.3),cos(vUv.x*5.6))*.075;
    vec4 large=texture2D(map, vUv*.41+bend);
    vec4 fine=texture2D(map,mat2(.6,-.8,.8,.6)*vUv*2.72+bend);
    diffuseColor*=mix(large,fine,.47+.23*sin(vUv.y*2.+vUv.x));
   `);
  };
  sectors(scene,ground,[mats[0],mats[1],cliff],'Costa · relevo');
  const sea=new THREE.PlaneGeometry(8080,8080,404,404).rotateX(-Math.PI/2);
  const p=sea.attributes.position,depth=new Float32Array(p.count);
  for(let i=0;i<p.count;i++)depth[i]=-arenaMeshHeight(p.getX(i),p.getZ(i));
  sea.setAttribute('depthM',new THREE.BufferAttribute(depth,1));
  const water=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{clock:{value:0},storm:{value:0}},
   vertexShader:`uniform float clock,storm;attribute float depthM;varying vec3 w;varying float d;
   void main(){w=position;d=depthM;w.y+=(.075+.05*storm)*(sin(.11*w.x+clock)+sin(.079*w.z-clock*.83));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`uniform float clock,storm;varying vec3 w;varying float d;
   void main(){vec3 v=normalize(cameraPosition-w);float n=sin(w.x*.71+w.z*1.81+clock*1.4)+sin(w.x*2.17+clock*1.3)+cos(w.z*.68-w.x*.41-clock);
    float ripple=1.-smoothstep(52.,390.,distance(cameraPosition,w));
    float swell=sin(w.x*.069+w.z*.101+clock)+cos(w.z*.05-w.x*.13-clock*.8);
    vec3 norm=normalize(vec3(.048*n*ripple+.035*swell,1.,.063*sin(w.z*1.91+n+clock)*ripple+.02*swell));
    float f=pow(1.-clamp(dot(v,norm),0.,1.),3.);
    float sun=pow(max(dot(reflect(-v,norm),normalize(vec3(.47,.69,.56))),0.),115.);
    vec3 col=mix(vec3(.14,.46,.46),vec3(.026,.17,.24),smoothstep(.1,5.,d));
    col=mix(col,vec3(.56,.78,.92),f*.81)+sun*.66;
    float foam=1.-smoothstep(.025,.55,d+.09*n*ripple+.15*swell);col=mix(col,vec3(.9,.98,1.),foam*.86);
    if(cameraPosition.y<-.12){col=mix(vec3(.09,.34,.38),col,.30);gl_FragColor=vec4(col,.42);}
    else gl_FragColor=vec4(col*(1.-.25*storm),.55+smoothstep(.1,4.,d)*.27);
   }`});
  sectors(scene,sea,water,'Costa · oceano',true);
  return water;
 }
 function build(scene){
  if(!models.tree||!mats[6])throw Error('Carregue a Costa Boreal antes de entrar.');
  let seed=0xba596a1;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  // A single sun shadow atlas follows the current viewing sector. No extra
  // passes on the other maps and no full 64 km² shadow texture.
  const sun=scene.children.find(o=>o.isDirectionalLight);
  const shading=FortzoneSettings.get('shadows');
  if(sun&&shading!=='off'){
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
   sun.castShadow=true;sun.shadow.mapSize.setScalar(shading==='normal'?2048:1024);
   const cam=sun.shadow.camera;
   Object.assign(cam,{left:-42,right:42,top:42,bottom:-42,near:1,far:235});
   cam.updateProjectionMatrix();sun.shadow.bias=-.00024;sun.shadow.normalBias=.019;
   sun.shadow.autoUpdate=false;scene.add(sun.target);
   sun.intensity=1.16;
   const sky=scene.children.find(o=>o.isHemisphereLight);
   if(sky){sky.intensity=.57;sky.groundColor.setHex(0x9a8e7a);}
  }
  const water=landscape(scene),doors=[],houses=[],colliders=[],harvestables=[],chestSpots=[],lootSpots=[];
  const details={grass:0,shrubs:0,trees:0,bridges:0,farms:0},batches=new Map(),assets=new Map(),streams=[],visibility=[];
  const paint=new Map(),color=hex=>{
   if(!paint.has(hex)){
    const plaster=[0xbbac91,0x8e9c97,0xbeb7a8].includes(hex);
    const surface=new THREE.MeshStandardMaterial({color:hex,roughness:.86,side:THREE.DoubleSide});
    if(plaster){
     surface.normalMap=mats[2].normalMap;surface.normalScale.set(.15,.15);
     surface.roughnessMap=mats[2].roughnessMap;
     surface.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float mottling=texture2D(roughnessMap,vUv*1.72).r;
       diffuseColor.rgb*=.73+.38*mottling;
      `);
     };
    }
    paint.set(hex,surface);
   }
   return paint.get(hex);
  };
  const mtx=(x,y,z,w,h,d,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(w,h,d));
  function solid(x,y,z,w,h,d,extra){
   const bound={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,coastStatic:true,...extra};colliders.push(bound);return bound;
  }
  const unit=new THREE.BoxGeometry(),wedge=new THREE.BufferGeometry();
  wedge.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3));
  wedge.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,4,0,2,1],2));wedge.computeVertexNormals();
  function piece(material,x,y,z,w,h,d,rx=0,ry=0,rz=0,shape=unit){
   const mat=typeof material==='number'?color(material):material;
   // Instance UV scale comes from the transform, so different wall lengths
   // and roof pitches can share a single draw call and keep their texel scale.
   const key=mat.id+'/'+shape.id;
   if(!batches.has(key)){
    let surface=mat;
    if((mat.map||mat.normalMap)&&shape===unit){
     surface=mat.clone();surface.vertexColors=false;
     const configure=mat.onBeforeCompile;
     surface.onBeforeCompile=shader=>{
      if(!mats.includes(mat))configure.call(surface,shader);
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       vec3 scaleM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       vUv*=vec2(abs(normal.x)>.5?scaleM.z:scaleM.x,abs(normal.y)>.5?scaleM.z:scaleM.y)/2.7;
      `);
     };
     surface.customProgramCacheKey=()=>mat.userData.paintedSteel?'coast-steel':mat.map?'coast-wall':'coast-trim';
    }
    batches.set(key,{mat:surface,geo:shape,spots:[]});
   }
   const spot={x,z,range:Math.max(w,d,h)<2.76&&Math.min(w,d,h)<.10?115:850,mat:mtx(x,y,z,w,h,d,rx,ry,rz)};batches.get(key).spots.push(spot);return spot;
  }
  function prop(id,x,y,z,h,yaw=0,collision=true){
   const size=models[id].size,s=h/size.y;
   const radius=.5*s*size.length()+.3;
   const spot={x,z,bounds:new THREE.Sphere(new THREE.Vector3(x,y+h/2,z),radius),mat:mtx(x,y,z,s,s,s,0,yaw)};
   if(!assets.has(id))assets.set(id,[]);assets.get(id).push(spot);
   if(collision){
    const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw));
    spot.bound=solid(x,y,z,(a*size.x+b*size.z)*s*.92,h,(a*size.z+b*size.x)*s*.92);
   }
   return spot;
  }
  function stream(geometry,material,spots,range,limit,transform,nearOnly=false){
   const mesh=new THREE.InstancedMesh(geometry,material,Math.min(spots.length,limit));
   mesh.count=0;mesh.castShadow=range>26;mesh.frustumCulled=false;mesh.receiveShadow=true;
   if(transform){mesh.userData.sharedBattleGeometry=true;shared(mesh);}
   if(mats.includes(material))shared(mesh);
   mesh.name='Costa · '+(transform?'modelo':'arquitetura');scene.add(mesh);
   const tmp=new THREE.Matrix4();
   if(nearOnly){
    // Keep the complete surroundings in the simulation. Only upload the
    // instances inside the current camera frustum, nearest first.
    const candidates=[],shown=[];
    streams.push(p=>{
     candidates.length=0;shown.length=0;
     if(!p.high)for(const s of spots){
      const d=(p.x-s.x)**2+(p.z-s.z)**2;
      if(!s.gone&&!s.bound?.removed&&d<=range*range){s.distance=d;candidates.push(s);}
     }
     candidates.sort((a,b)=>a.distance-b.distance);
    });
    visibility.push(frustum=>{
     let n=0,changed=false;
     for(const s of candidates){
      if(frustum&&!frustum.intersectsSphere(s.bounds))continue;
      if(shown[n]!==s){
       shown[n]=s;changed=true;
       mesh.setMatrixAt(n,tmp.multiplyMatrices(s.mat,transform));
      }
      if(++n===limit)break;
     }
     mesh.count=n;mesh.visible=n>0;
     if(changed)mesh.instanceMatrix.needsUpdate=true;
    });
    return;
   }
   const byArea=new Map();
   for(const s of spots){
    const k=Math.floor(s.x/160)+64*Math.floor(s.z/160);
    if(!byArea.has(k))byArea.set(k,[]);
    byArea.get(k).push(s);
   }
   streams.push(p=>{
    let n=0;
    for(let i=Math.floor((p.x-range)/160);i<=Math.floor((p.x+range)/160);i++)
    for(let j=Math.floor((p.z-range)/160);j<=Math.floor((p.z+range)/160);j++){
     const block=byArea.get(i+64*j);if(!block)continue;
     for(const s of block){
      if(s.gone||(p.x-s.x)**2+(p.z-s.z)**2>Math.min(range,s.range||range)**2)continue;
      mesh.setMatrixAt(n++,s.mat);
     }
    }
    mesh.count=n;mesh.visible=n>0;
    if(n){mesh.instanceMatrix.updateRange.count=n*16;mesh.instanceMatrix.needsUpdate=true;}
   });
  }
  // The asphalt shares the same sampled height and lane width as the driving surface.
  const xyz=[],uv=[],idx=[],markings=[];
  for(const {a,dx,dz,len} of roads){
   const n=Math.ceil(len/5),nx=dz/len,nz=-dx/len;
   let over=false;
   for(let i=0;i<=n;i++){
    const x=a.x+i*dx/n,z=a.z+i*dz/n,k=xyz.length/3,deck=arenaMeshHeight(x,z)<1.4;
    if(deck&&!over)details.bridges++;
    over=deck;
    for(const off of [-5,0,5]){
     const xx=x+nx*off,zz=z+nz*off;
     markings.push(smooth((Math.min(i,n-i)*len/n-17)/14));
     xyz.push(xx,arenaRoadHeight(xx,zz),zz);uv.push(off/5,i*len/n/5);
    }
    if(i)for(const j of [k,k+1])idx.push(j-3,j,j-2,j,j+1,j-2);
    if(deck){
     const yaw=Math.atan2(dx,dz);
     piece(0x5b6160,x,1.16,z,10,.50,len/n+.05,0,yaw);
     for(const side of [-1,1]){
      const xx=x+nx*4.94*side,zz=z+nz*4.94*side;
      piece(0x9b9f98,xx,2.17,zz,.115,.14,len/n+.11,0,yaw);
      piece(0x525956,xx,1.81,zz,.14,.82,.17,0,yaw);
      // Keep the rail continuous between posts, including diagonals.
      const spacing=len/n/6;
      for(let j=0;j<6;j++){
       const offset=(j-2.5)*spacing;
       solid(xx+dx/len*offset,1.38,zz+dz/len*offset,.18+Math.abs(dx/len)*spacing,.9,.18+Math.abs(dz/len)*spacing,{rail:true});
      }
     }
     if(i%5===0)piece(0x66685e,x,-3,z,7.8,8.6,1.6,0,yaw);
    }
   }
  }
  const asphalt=new THREE.BufferGeometry();
  asphalt.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  asphalt.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));asphalt.setIndex(idx);asphalt.computeVertexNormals();
  // Road paint follows the original road UVs so it cannot hover above
  // grades. Fade the paint before junctions and filter it at distance.
  asphalt.setAttribute('marking',new THREE.Float32BufferAttribute(markings,1));
  mats[6].onBeforeCompile=shader=>{
   shader.vertexShader='attribute float marking; varying float laneFade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    laneFade=marking;
   `);
   shader.fragmentShader='varying float laneFade;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float x=abs(vUv.x),width=max(.002,fwidth(vUv.x)*.58);
    float wear=clamp(.8+.45*(texture2D(map,vUv*5.6).g-.37),.35,.91);
    float sideStripe=1.-smoothstep(.014-width,.014+width,abs(x-.905));
    float median=(1.-smoothstep(.014-width,.014+width,x))*(1.-smoothstep(.162,.184,abs(fract(vUv.y*.4166667)-.5)));
    float coverage=min(1.,.023/width)*wear*laneFade;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.85,.73),sideStripe*coverage);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.63,.18),median*coverage);
   `);
  };
  const road=shared(new THREE.Mesh(asphalt,mats[6]));road.receiveShadow=true;road.name='Costa · estradas';scene.add(road);
  let dirty=true;
  const wall=mats[3],tile=mats[4],oak=mats[5],trim=0xded7bb,slate=0x323f42;
  // Terrain has vertex tints. Pavers use the same photographed rock
  // surface without the terrain colour channel.
  const paver=mats[2].clone();paver.vertexColors=false;paver.color.setHex(0xb6a88d);
  const shutters=[0x365354,0x4a5946,0x743e32].map(tint=>{
   const mat=oak.clone();mat.color.setHex(tint);return mat;
  });
  const gutter=new THREE.CylinderGeometry(1,1,1,8);
  function cottage(x,z,upper,variant){
   const y=7.19,h=upper?6.4:3.2,front=z+5,style=variant%3,facade=style===0?wall:color(style===1?0xbbac91:0x8e9c97);
   const house={x,z,y,width:12,depth:10,height:h+2,variant:upper?'sobrado':'casa',door:{x,z:front},storeys:upper?2:1};
   houses.push(house);
   // Wood shutters flank open windows. Rainwater drains to either side
   // of the entrance. Keep the doorway, sight lines and steps unobstructed.
   for(const side of [-1,1]){
    piece(slate,x+side*5.88,y+h*.5,front+.25,.073,h+.07,.073,0,0,0,gutter);
    piece(slate,x+side*5.88,y+.17,front+.33,.08,.34,.08,-.96,0,0,gutter);
    for(let k=1;k<h;k+=2)piece(0x8c8571,x+side*5.88,y+k,front+.25,.092,.049,.092,0,0,0,gutter);
    piece(wall,x+side*3.47,y+.07,front,5.34,.43,.31);
    piece(slate,x+side*3.47,y+.31,front,5.36,.06,.36);
    if(!style)piece(slate,x+side*1.09,y+2.32,front+.47,.08,.96,.085,.89);
    const finish=shutters[style];
    for(let floor=0;floor<house.storeys;floor++){
     const X=x+side*3.35,Y=y+floor*3.2+1.73;
     for(const edge of [-1,1]){
      const xx=X+edge*1.63;
      piece(finish,xx,Y,front+.148,.84,1.5,.068);
      for(const k of [-1,1])piece(slate,xx-edge*.23,Y+k*.51,front+.195,.48,.054,.04);
      for(let j=-3;j<=3;j++)piece(finish,xx,Y+j*.18,front+.192,.77,.156,.035,-.21);
     }
    }
   }
   // A recessed entrance, threshold and flagstones lead to the yard.
   piece(slate,x,y-.112,front+.35,1.78,.204,.72);
   for(let k=0;k<6;k++)piece(paver,x+(k%2?.024:-.024),7.01,front+1.14+k*.72,1.43,.034,.65,0,.027*Math.sin(k));

   function panel(mat,X,Y,Z,w,H,d,extra){
    piece(mat,x+X,y+Y+H/2,z+Z,w,H,d);
    const part=solid(x+X,y+Y,z+Z,w,H,d,extra);part.botDoor={x,z:front,y};return part;
   }
   panel(oak,0,-.45,0,12.32,.45,10.3,{supportOnly:true});
   for(const s of [-1,1]){
    panel(facade,s*6,0,0,.24,h,10.1);
    piece(facade,x+s*6,y+h,z,10,2,1,0,Math.PI/2,0,wedge);
    const gable=solid(x+s*6,y+h,z,.18,2,10);
    gable.surfaceY=(_,Z)=>y+h+2-.4*Math.abs(Z-z);
    piece(tile,x,y+h+.94,z+s*2.7,12.98,.2,5.94,s*.381);
    piece(slate,x,y+h-.17,z+s*5.48,13,.18,.18);
    piece(trim,x+s*5.91,y+h*.5,front+.12,.27,h,.17);
    const roof=solid(x,y+h-.28,z+2.72*s,13,2.4,5.44,{supportOnly:true});
    roof.surfaceY=(_,Z)=>y+h+2.14-.4*Math.abs(Z-z);
   }
   piece(slate,x,y+h+2.1,z,13,.22,.27);
   piece(wall,x-3.84,y+h+1.35,z+.9,.82,2.66,.78);
   piece(slate,x-3.84,y+h+2.72,z+.9,1,.16,1);
   for(let floor=0;floor<house.storeys;floor++){
    const b=floor*3.2;
    for(const side of [-1,1]){
     const Z=side*5;
     for(const sign of [-1,1]){
      const X=sign*3.35;
      panel(facade,X,b,Z,5.3,1,.22);
      panel(facade,X,b+2.45,Z,5.3,.75,.22);
      for(const t of [-1,1]){
       panel(facade,X+t*1.88,b+1,Z,1.54,1.45,.22);
       piece(trim,x+X+t*1.10,y+b+1.73,z+Z,.1,1.5,.28);
       piece(trim,x+X,y+b+1.725+t*.715,z+Z,2.44,.105,.38);
      }
      piece(slate,x+X,y+b+1.73,z+Z,.05,1.45,.064);
      piece(slate,x+X,y+b+2,z+Z,2.15,.05,.07);
     }
     const gap=side===1&&floor===0?2.42:0;
     panel(facade,0,b+gap,Z,1.4,3.2-gap,.22);
    }
   }
   for(const s of [-1,1])piece(trim,x+s*.75,y+1.21,front,.12,2.5,.35);
   piece(trim,x,y+2.47,front,1.65,.12,.35);
   // Half-width tiled porticoes and long timber verandas share the
   // factory-cut joinery. Nothing crosses the approach to the hinged door.
   house.porch=style===2?'varanda':style===1?'alpendre':'marquise';
   if(style===0){
    piece(tile,x,y+2.7,front+.6,2.76,.15,1.56,.19);
   }else{
    const wide=style===2,span=wide?5.23:2.12,out=wide?2.56:2.05,under=y+2.48;
    const beam=wide?shutters[0]:shutters[2],pitch=.195;
    const roofLength=out+.67,fall=roofLength*Math.tan(pitch);
    piece(tile,x,under+.24+fall*.5,front+roofLength*.5,span*2+.88,.115,roofLength/Math.cos(pitch),pitch);
    const canopy=solid(x,under+.09,front+roofLength*.5,span*2+.88,fall+.24,roofLength,{supportOnly:true});
    canopy.surfaceY=(_,Z)=>under+.30+Math.max(0,front+roofLength-Z)*Math.tan(pitch);
    piece(beam,x,under+.156,front+out,span*2+.46,.19,.21);
    piece(slate,x,under+.185,front+roofLength,span*2+.94,.159,.1);
    for(const side of [-1,1]){
     const X=x+side*span;
     piece(beam,X,y+1.19,front+out,.171,2.73,.171);
     piece(wall,X,y+.21,front+out,.41,.81,.41);
     piece(trim,X,y+.64,front+out,.471,.095,.471);
     piece(beam,X-side*.34,y+2.23,front+out,.11,.98,.12,0,0,-side*.78);
     piece(beam,X,y+2.25,front+out-.35,.12,1.03,.12,-.78);
     solid(X,y-.19,front+out,.39,2.76,.39);
     if(wide){
      const middle=x+side*(span+1.48)*.5;
      piece(wall,middle,y+.11,front+out,span-1.5,.56,.226);
      piece(beam,middle,y+.65,front+out,span-1.52,.097,.23);
      for(let j=0;j<10;j++)piece(beam,x+side*(1.52+j*.39),y+.51,front+out,.051,.29,.059);
      solid(middle,y-.19,front+out,span-1.5,.91,.217);
     }
    }
    for(let j=-4;j<=4;j++){
     piece(beam,x+j*span/4,under+.168+fall*.5,front+roofLength*.5,.097,.125,roofLength/Math.cos(pitch),pitch);
    }
   }

   const leaf=piece(oak,x,y+1.2,front,1.39,2.4,.11);
   const knob=piece(0xbfa468,x+.54,y+1.1,front+.09,.19,.078,.09);
   const gate=solid(x,y,front,1.4,2.4,.14);
   const swung=solid(x-.7,y,front+.7,.14,2.4,1.4,{removed:true});
   const door={x,y,z:front,open:false,set(value){
    if(this.open===value)return;
    if(typeof AudioSys!=='undefined')AudioSys.play(value?'doorOpen':'doorShut',this);
    this.open=value;gate.removed=value;swung.removed=!value;dirty=true;
    leaf.mat=value?mtx(x-.70,y+1.2,front+.7,1.39,2.4,.11,0,-Math.PI/2):mtx(x,y+1.2,front,1.39,2.4,.11);
    knob.mat=value?mtx(x-.8,y+1.1,front+1.25,.19,.078,.09,0,-Math.PI/2):mtx(x+.54,y+1.1,front+.09,.19,.078,.09);
   }};doors.push(door);
   for(const s of [-1,1]){
    piece(oak,x+s*5.845,y+.083,z,.09,.16,9.85);
    piece(oak,x+s*3.36,y+.083,z+4.84,4.99,.16,.09);
    piece(oak,x+s*3.36,y+.083,z-4.84,4.99,.16,.09);
    piece(trim,x+s*5.83,y+3.06,z,.11,.14,9.83);
   }
   piece(oak,x-3.46,y+.08,z-.71,4.8,.16,.09);
   panel(color(0xbeb7a8),-3.5,0,-.84,5,3.14,.13);
   panel(color(0xbeb7a8),2.3,0,-.84,2.6,3.14,.13);
   if(upper){
    panel(oak,-1,3.03,0,10,.17,10,{supportOnly:true});
    panel(oak,5,3.03,-3.65,2,.17,2.7,{supportOnly:true});
    panel(oak,5,3.03,3.9,2,.17,2.2,{supportOnly:true});
    for(let j=0;j<16;j++)panel(oak,4.95,0,2.64-j*.32,1.88,.2*(j+1),.32,{stair:true});
    piece(slate,x+4,y+2.57,z+.2,.08,.09,6.05,.56);
    prop('GothicBed_01',x-3.55,y+3.2,z-2,1.42);
    prop('drawer_cabinet',x+2,y+3.2,z-4,.92);
    lootSpots.push({x:x+1,z:z+2,y:y+3.23});
   }
   prop('sofa_02',x-3.14,y,z+.18,1.01);
   prop('WoodenTable_01',x-3,y,z+2.1,.58);
   prop('WoodenChair_01',x-4.64,y,z+2.08,.95,Math.PI/2);
   prop('modern_arm_chair_01',x+2.46,y,z+3.72,.99,Math.PI);
   prop('electric_stove',x-4.58,y,z-4.18,.96);
   prop('Shelf_01',x+2.68,y,z-4.37,1.88);
   prop('wooden_crate_01',x-4.87,y,z-1.91,.86);
   prop('Barrel_02',x+7,y-.18,z+3,.96);
   chestSpots.push({x:x-1.45,z:z-3,y:y+.03});
   lootSpots.push({x:x+.24,z:z+2.28,y:y+.03},{x:x+1.88,z:z-2.39,y:y+.03});
  }
  function tree(x,z,urban=false){
   const y=arenaMeshHeight(x,z);
   if(y<3.4||roadDistance(x,z)<8)return;
   const old=random()<(y>54?.62:.27),h=(old?10:5.9)+random()*(urban?3.1:6.8);
   const spot=prop('tree'+(details.trees%2),x,y-.17,z,h,random()*6.28,false);
   const wide=(old?1.29:.88)+random()*.32;
   spot.mat.scale(new THREE.Vector3(wide,1,wide));spot.bounds.radius*=Math.max(wide,1);
   spot.width=wide;spot.height=h;spot.base=y;
   details.trees++;
   const size=Math.min(1.32,h*.042*wide);
   const trunk=solid(x,y-.26,z,size,h*.64,size,{tree:true});
   if(harvestables.length<1800)harvestables.push({kind:'tree',x,z,r:1.18,collider:trunk,meshes:[],hp:150,material:'wood',yield:10,cy:y+2.5,onDestroy(){spot.gone=true;if(spot.cell)spot.cell.changed=true;dirty=true;}});
   return spot;
  }
  const env={scene,towns,mountains,roads,random,roadDistance,piece,solid,prop,cottage,tree,wall,oak,tile,trim,slate,
   mats,wedge,mtx,doors,houses,details,lootSpots,streams,assets,models,water,visibility,invalidate:()=>{dirty=true;}};
  const urban=buildCoastDistricts(env),wild=populateCoast(env,urban);
  const lighting=costaInteriors(env,urban);
  for(const {mat,geo,spots} of batches.values()){
   const small=geo===gutter;
   stream(geo,mat,spots,small?115:850,spots.length);
  }
  for(const [id,spots] of assets){
   const [range,limit]=id.startsWith('bush')?[43,4]:id.startsWith('tuft')?[35,33]:[59,16];
   if(id.startsWith('tree')){
    // One immutable batch per 160 m cell. Update visibility at sector
    // boundaries, rebuilding only a cell whose trunk has been harvested.
    const cells=new Map();
    const far=models[id].far??=wild.crown(models[id]);
    for(const s of spots){
     const cx=Math.floor(s.x/160),cz=Math.floor(s.z/160),key=cx+64*cz;
     if(!cells.has(key))cells.set(key,{x:(cx+.5)*160,z:(cz+.5)*160,spots:[],meshes:[],changed:true});
     const cell=cells.get(key);cell.spots.push(s);s.cell=cell;
    }
    const tmp=new THREE.Matrix4();
    const active=[];
    for(const cell of cells.values()){
     cell.bounds=new THREE.Box3();
     for(const s of cell.spots)cell.bounds.union(s.bounds.getBoundingBox(new THREE.Box3()));
     for(const part of models[id].parts){
      const mesh=shared(new THREE.InstancedMesh(part.geometry,part.material,cell.spots.length));
      mesh.name='Costa · bosque';mesh.userData.sharedBattleGeometry=true;
      mesh.visible=false;mesh.receiveShadow=true;mesh.frustumCulled=false;
      scene.add(mesh);cell.meshes.push([mesh,part.transform,part.geometry]);
     }
    }
    visibility.push(frustum=>{
     for(const cell of active){
      const show=!frustum||cell.casts||frustum.intersectsBox(cell.bounds);
      for(const [mesh] of cell.meshes)mesh.visible=show;
     }
    });
    streams.push(p=>{
     active.length=0;
     for(const cell of cells.values()){
      const d=(cell.x-p.x)**2+(cell.z-p.z)**2;
      if(d<560*560)active.push(cell);
      cell.casts=d<182*182;
      for(const [mesh,transform,full] of cell.meshes){
       mesh.geometry=d<286*286?full:far;
       mesh.visible=d<560*560;
       if(!mesh.visible)continue;
       mesh.castShadow=d<182*182;
       if(!cell.changed)continue;
       let j=0;for(const s of cell.spots)if(!s.gone){
        mesh.setColorAt(j,new THREE.Color(s.tint||0xb6c58c));
        mesh.setMatrixAt(j++,tmp.multiplyMatrices(s.mat,transform));
       }
       if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
       mesh.count=j;mesh.instanceMatrix.needsUpdate=true;
      }
      if(d<560*560)cell.changed=false;
     }
    });
   }else for(const part of models[id].parts)stream(part.geometry,part.material,spots,range,spots.some(s=>s.bound)?spots.length:limit,part.transform,true);
  }
  let lastTick=0;
  let lx=Infinity,lz=Infinity,lastSurf=-10,above=false;
  function stepSound(pos){
   if(pos.y<.06)return 'stepWater';
   if(urban.containers.some(b=>Math.abs(pos.x-b.x)<1.4&&Math.abs(pos.z-b.z)<3.14))return 'stepSteel';
   if(wild.mines.some(b=>Math.abs(pos.x-b.x)<2.96&&Math.abs(pos.z-b.z)<b.half))return 'stepMine';
   if(roadDistance(pos.x,pos.z)<5)return 'stepRoad';
   if(urban.buildings.some(h=>Math.abs(h.x-pos.x)<h.width/2&&Math.abs(h.z-pos.z)<h.depth/2&&pos.y>=h.y-.05))return 'stepWood';
   return wild.inBrush(pos.x,pos.z)?'stepBrush':'stepGrass';
  }
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
  function cull(view){
   if(view){
    view.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
   }
   for(const check of visibility)check(view?frustum:null);
  }
  function update(p,t,training=false,view=null){
   if(t-lastSurf>1.14&&p.y<9){
    lastSurf=t;
    for(let r=2;r<=42;r+=8){
     let shore;
     for(let i=0;i<10;i++){
      const x=p.x+Math.cos(i*.6283)*r,z=p.z+Math.sin(i*.6283)*r;
      if(arenaMeshHeight(x,z)<0){shore={x,y:0,z};break;}
     }
     if(shore){AudioSys.play('surf',shore);break;}
    }
   }
   const rain=training?0:BattleEvents.weatherAt(t).rain;
   urban.animate(Math.max(0,Math.min(.08,t-lastTick)));lastTick=t;
   wild.update?.(p,t,rain);lighting.update(p);
   water.uniforms.clock.value=t;water.uniforms.storm.value=rain;
   mats[6].roughness=.98-rain*.64;mats[4].roughness=.93-rain*.5;
   const ground=arenaMeshHeight(p.x,p.z),high=Number.isFinite(p.y)&&p.y>ground+85;
   if(!dirty&&high===above&&(p.x-lx)**2+(p.z-lz)**2<(high?900:16))return cull(view);
   above=high;
   if(sun&&shading!=='off'){
    const y=ground;
    sun.target.position.set(p.x,y,p.z);sun.position.set(p.x+59,y+80,p.z+47);
    sun.shadow.needsUpdate=true;
   }
   const eye={x:p.x,z:p.z,high};for(const fn of streams)fn(eye);
   lx=p.x;lz=p.z;dirty=false;cull(view);
  }
  update(towns[0],0);
  return {urban,wild,lighting,stepSound,dispose(){if(sun?.castShadow){sun.shadow.dispose();renderer.shadowMap.enabled=false;}},houses,doors,colliders,harvestables,chestSpots,lootSpots,roads,details,update};
 }
 // The original hinged Poly Haven crate replaces the bright placeholder
 // for local chests. Keep the game's opening state and interaction bounds.
 function crate(chest){
  const asset=models.wooden_crate_01;
  const scale=1.26/asset.size.x;
  const lid=new THREE.Group();lid.position.set(0,.81*asset.size.y*scale,-asset.size.z*scale*.5);
  chest.group.add(lid);
  for(const part of asset.parts){
   const isLid=part.name.toLowerCase().includes('lid');
   const piece=shared(new THREE.Mesh(part.geometry,part.material));
   piece.userData.sharedBattleGeometry=true;
   const matrix=new THREE.Matrix4().makeScale(scale,scale,scale).multiply(part.transform);
   matrix.decompose(piece.position,piece.quaternion,piece.scale);
   if(isLid)piece.position.sub(lid.position);
   piece.castShadow=true;piece.receiveShadow=true;
   (isLid?lid:chest.group).add(piece);
  }
  // The metal seal retains the game's colour signal for vaults and drops.
  const seal=new THREE.Mesh(new THREE.BoxGeometry(.21,.063,.025),chest.mat);
  seal.position.set(.25,.61*asset.size.y*scale,asset.size.z*scale*.5);chest.group.add(seal);
  chest.lid=lid;chest.coastal=true;
 }
 return {crate,height,roadDistance,build,load,thumbnail,layout:()=>({towns,roads,mountains})};
})();
