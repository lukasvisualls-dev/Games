// Game-only door state; collision and mesh lifetime use the same state.
function registerDestructibleDoor(d,bounds,spots,marks,invalidate,animations,material,hp){
 d.maxHp=hp;d.hp=hp;d.destroyed=false;d.material=material;
 for(const b of bounds)b.door=d;
 const originalSet=d.set,originalTick=d.tick;
 function refresh(){
  for(const m of marks){
   m.spot.gone=d.destroyed||d.hp>d.maxHp*m.threshold;
   if(!m.spot.gone)m.spot.mat=m.parent.mat.clone().multiply(m.local);
  }
 }
 function destroy(){
  if(d.destroyed)return;
  d.hp=0;d.destroyed=true;d.open=true;
  for(const b of bounds)b.removed=true;
  for(const s of spots)s.gone=true;
  animations?.delete(d);refresh();invalidate();
 }
 d.set=function(value){if(d.destroyed)return;originalSet.call(d,value);refresh();};
 if(originalTick)d.tick=function(dt){if(d.destroyed)return;originalTick.call(d,dt);refresh();};
 d.damage=function(amount){
  if(d.destroyed||!Number.isFinite(amount)||amount<=0)return false;
  d.hp=Math.max(0,d.hp-Math.max(1,Math.round(amount)));
  if(!d.hp)destroy();else{refresh();invalidate();}
  return true;
 };
 d.applyDoorState=function(value){
  if(!Number.isInteger(value)||Math.abs(value)>d.maxHp||d.destroyed)return;
  if(value===0){destroy();return;}
  const hp=Math.abs(value);if(hp!==d.hp){d.hp=hp;refresh();invalidate();}
  if(d.open!==(value<0))d.set(value<0);
 };
 refresh();
 return d;
}
function doorDamageMarks(piece,mtx,x,y,z,parents){
 const marks=[];
 for(let i=0;i<2;i++)for(const side of [-1,1]){
  const spot=piece(0x332e2b,x,y,z,.01,.01,.01);
  const local=mtx(i?-.17:.13,i?-.17:.14,side*.53,i?.29:.18,i?.019:.025,.09,0,0,i?-.22:.28);
  marks.push({spot,parent:parents[i],local,threshold:i?.35:.75});spot.gone=true;
 }
 return marks;
}
// Abstract arcade game balancing, not real-world material ballistics.
function arcadeSurface(a){return a.door?.material||a.arcadeMaterial||(a.tree||a.fragile?.kind==='caixa'?'wood':Number.isInteger(a.vehicleId)||a.pump?'metal':'stone');}
function arcadePenetrate(p,a,kind){
 if(!p.stats||!a.door&&!a.fragile&&!a.arcadeMaterial||kind==='stone')return false;
 const seen=p.arcadeSurfaces??=new Set();
 if(seen.has(a))return true;
 const cost=kind==='wood'?12:34;
 if(p.damage<=cost||seen.size>=2)return false;
 seen.add(a);p.damage=(p.damage-cost)*.55;return true;
}

/* Costa Boreal. Metres, east +X, south +Z. All peers generate the same coast
 * regardless of how long decoding took or which sector is currently visible. */
window.FortzoneCoast=(()=>{
 // 2.4.4: a casa tradicional deixa de ter um tamanho so. Largura, profundidade,
 // pe-direito e caimento do telhado saem da variante, entao duas casas vizinhas
 // mudam de planta, e nao so de cor. Os limites vem do loteamento: os terrenos
 // ficam a 20 m um do outro em X e reservam 9,1 x 9,8 de meia medida, por isso
 // a meia-largura para em 7,4 e a meia-profundidade em 6,2.
 // [meia-largura, meia-profundidade, pe-direito, caimento do telhado]
 const PLANTAS=[
  [6.00,5.00,3.20,.40],[7.10,4.70,3.05,.52],[5.40,5.90,3.42,.33],[6.60,5.50,3.14,.46],
  [5.60,4.60,3.50,.58],[7.40,5.20,2.98,.36],[6.20,6.20,3.28,.30],[5.80,5.30,3.36,.49]
 ];
 let towns=[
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
 let roads=routes.flatMap(ids=>ids.slice(1).map((id,i)=>({a:towns[ids[i]],b:towns[id]})));
 let mountains=[[-2100,-1750,740,76],[590,-1960,790,92],[1750,400,685,58],[-1240,720,670,52],[820,2750,470,42]].map(([x,z,r,h])=>({x,z,r,h}));
 const sat=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=sat(v);return v*v*(3-2*v);};
 const bucket=(x,z)=>Math.floor(x/400)+1024*Math.floor(z/400);
 const district=new Map(),roadIndex=new Map();
 let theme=null,themeId='costa';const base={};
 function index(map,thing,x0,z0,x1,z1){
  for(let x=Math.floor(x0/400);x<=Math.floor(x1/400);x++)for(let z=Math.floor(z0/400);z<=Math.floor(z1/400);z++){
   const k=x+1024*z;if(!map.has(k))map.set(k,[]);map.get(k).push(thing);
  }
 }
 function reindex(){
 district.clear();roadIndex.clear();prepared=null;
 for(const c of towns)index(district,c,c.x-300,c.z-300,c.x+300,c.z+300);
 roads=FZ311.uniqueRoads(roads);
 for(const r of roads){
  const {a,b}=r;r.dx=b.x-a.x;r.dz=b.z-a.z;r.len=Math.hypot(r.dx,r.dz);
  index(roadIndex,r,Math.min(a.x,b.x)-160,Math.min(a.z,b.z)-160,Math.max(a.x,b.x)+160,Math.max(a.z,b.z)+160);
 }
 }
 let prepared;
 /* 3.1: a malha antiga era de retas de vila a vila, que se atravessavam e
    subiam o morro de frente. O tracado novo sai de fz31-estradas.js. */
 let assentar=null,linhas=[],terrenos=[];
 {const agua=(a,b)=>{let n=0;for(let i=1;i<20;i++)if(terrain(a.x+(b.x-a.x)*i/20,a.z+(b.z-a.z)*i/20)<1.4)n++;return n/19;};
  roads=[];reindex();
  const m=FZ31Estradas.malha(towns,{seed:31,max:1750,desvia:mountains.map(m=>({x:m.x,z:m.z,r:m.r*.5})),pode:(a,b)=>agua(a,b)<.34});roads=m.roads;linhas=m.linhas;reindex();
  terrenos=FZ31Estradas.lotes(linhas,{passo:120,seed:19,vilas:towns.map(t=>({x:t.x,z:t.z,flat:140})),raio:15,recuo:25,max:230,serve:(x,z)=>terrain(x,z)>4&&Math.max(Math.abs(x),Math.abs(z))<3300&&Costa32.distance(x,z)>40&&[-14,14].every(d=>Math.abs(terrain(x+d,z)-terrain(x,z))<4&&Math.abs(terrain(x,z+d)-terrain(x,z))<4)});
  for(const l of terrenos)l.y=Math.round(terrain(l.x,l.z)*10)/10;assentar=FZ31Estradas.assenta(terrenos,24);prepared=null;
 }
 Object.assign(base,{towns,roads,mountains});reindex();
 // Troca o conjunto de cidades, estradas e relevo sem recarregar os modelos.
 function use(id){
  const next=BATTLE_MAPS[id]?.world||null;if(id===themeId&&next===theme&&(!theme||theme.layout_))return;
  theme=next;themeId=id;prepared=null;
  if(theme){const l=theme.layout_??=theme.layout();({towns,roads,mountains}=l);}else ({towns,roads,mountains}=base);
  reindex();
 }
 // Assenta cada localidade em um platô suave.
 function pads(x,z,y){
  for(const t of district.get(bucket(x,z))||[]){
   const d=Math.hypot(t.x-x,t.z-z),a=t.flat??142,f=t.fade??143;
   if(d<a+f)y=(t.y??7)+(y-(t.y??7))*smooth((d-a)/f);
  }
  return y;
 }
 function roadDistance(x,z){let best=theme?1e12:Costa32.distance(x,z)**2;
  for(const {a,dx,dz,len} of roadIndex.get(bucket(x,z))||[]){
   const u=x-a.x,v=z-a.z,t=sat((u*dx+v*dz)/(len*len));
   best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2);
  }
  return Math.sqrt(best);
 }
  function terrain(x,z){
  if(theme)return theme.terrain(x,z,{pads,smooth,roadDistance,towns,mountains});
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
  return assentar?assentar(x,z,y):y;
 }
 // Carve a drivable grade into the terrain grid beneath roads. Two passes
 // limit neighbour differences without moving building pads or bridge beds.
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
    if(theme)return island(x,z);
    if(Math.max(Math.abs(x),Math.abs(z))>4000)return Costa32.height(x,z);
    return Costa32.interior(x,z,island(x,z))
   }
   function island(x,z){
  const y=rampado(x,z),L=theme?theme.layout_:null,lotes=theme?theme.grade&&L?.lotes:terrenos;
  if(!lotes?.length)return y;
  const n=theme?(L.nivela??=FZ31Estradas.nivela(lotes,rampado)):(nivelaBase??=FZ31Estradas.nivela(lotes,rampado));
  return n(x,z,y);
 }
 let nivelaBase=null;
 function rampado(x,z){
  let y=terrain(x,z);
  if(theme&&!theme.grade)return y;
  if(!theme&&x<-2000&&x>-2200&&z<-1650&&z>-1850){
   const fade=smooth((Math.max(Math.abs(x+2100),Math.abs(z+1750))-45)/55);
   y=93+(y-93)*fade;
  }
  const pond=Math.hypot((x+1300)/97,(z+300)/68);
  if(!theme&&pond<1.9)y=-4.6+(y+4.6)*smooth((pond-.56)/1.34);
  if(y<=1.45||Math.abs(x)>4000||Math.abs(z)>4000)return y;
  const d=roadDistance(x,z);
  if(d>=160)return y;
  prepared??=gradeGrid();
  const i=x/20+200,j=z/20+200,a=Math.min(399,Math.floor(i)),b=Math.min(399,Math.floor(j));
  const k=b*401+a,u=i-a,v=j-b;
  const grade=(prepared[k]*(1-u)+prepared[k+1]*u)*(1-v)+(prepared[k+401]*(1-u)+prepared[k+402]*u)*v;
  return y-(1-smooth((d-34)/126))*Math.max(0,y-grade);
 }
 const thumbs={};
 function thumbnail(id='costa'){
  if(thumbs[id])return thumbs[id];
  const prior=themeId;use(id);
  const W=BATTLE_MAPS[id].size,cv=document.createElement('canvas');cv.width=cv.height=320;
  const ctx=cv.getContext('2d'),at=v=>160+v/W*320;
  for(let i=0;i<320;i++)for(let j=0;j<320;j++){
   const X=(i-160)*W/320,Z=(j-160)*W/320,y=height(X,Z),h=theme?.shade?null:0;
   if(theme){const c=theme.mapColor(y,X,Z),s=Math.max(-26,Math.min(26,(height(X-W/320,Z)-y)*(theme.relief??2.4)));ctx.fillStyle='rgb('+c.map(v=>Math.max(0,Math.min(255,v-s))).join()+')';}
   else ctx.fillStyle='rgb('+Costa32.mapColor(X,Z,y).join()+')';ctx.fillRect(i,j,1,1);
  }
  ctx.strokeStyle='#d8cab0';ctx.lineWidth=.8;
  for(const {a,b} of FZ311.uniqueRoads(roads.concat(theme?[]:Costa32.roads))){ctx.beginPath();ctx.moveTo(at(a.x),at(a.z));ctx.lineTo(at(b.x),at(b.z));ctx.stroke();}
  ctx.fillStyle='#fce8bf';for(const t of towns.concat(Costa32.towns))ctx.fillRect(at(t.x)-2,at(t.z)-2,4,4);
  use(prior);
  return thumbs[id]=cv.toDataURL();
 }
 const files=['sofa_02','wooden_crate_01','modern_arm_chair_01','WoodenTable_01','WoodenChair_01','GothicBed_01','Shelf_01','drawer_cabinet','electric_stove','Barrel_02','grass_medium_01','fz22boards','fz22cache'];const cena31='fz31cena';
 const surfaces=['grass_path_3','coast_sand_01','rocky_terrain','brick_wall_001','roof_tiles_14','wood_floor_worn','asphalt_02','mossy_rock','aerial_rocks_02','rough_plaster_brick'];
 const models={},mats=[];
 let ready;
 // Cada tufo da folha vira um modelo proprio, centrado e apoiado no chao, para
 // geometria, contato e colisao baterem em todos os aparelhos.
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
   const m=o.material;m.transparent=false;m.opacity=1;m.alphaTest=.37;
   m.depthWrite=m.depthTest=true;m.side=THREE.DoubleSide;m.needsUpdate=true;
   if(m.map)m.map.anisotropy=8;
   m.alphaToCoverage=true;m.envMapIntensity=.55;
   FZ2Render.windy(m,.15);
  }
  tuftNames.forEach((n,i)=>{const o=root.getObjectByName('grass_medium_01_'+n+'_LOD0');specimen('tuft'+i,o,o.geometry,new THREE.Box3().setFromObject(o));});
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
   let root=(await loader.loadAsync(path+id+'.glb')).scene;
   if(id==='grass_medium_01')return plants(id,root);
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
  }),async()=>{
   if(models.fz31garagem1)return;
   const raiz=(await loader.loadAsync(path+cena31+'.glb')).scene;raiz.updateMatrixWorld(true);
   for(const no of [...raiz.children]){const box=new THREE.Box3().setFromObject(no),size=box.getSize(new THREE.Vector3()),parts=[];no.traverse(o=>{if(o.isMesh)parts.push({geometry:o.geometry,material:o.material,transform:o.matrixWorld.clone(),name:o.name});});models[no.name]={size,parts};}
  },async()=>{
   /* 2.4.9: as arvores do mapa eram quatro modelos de 100 kB mais duas
      variacoes de tree.glb, e sete em cada dez eram essas duas. Dai a
      floresta de recorte repetido que o jogador reclamou. Entram 27 arvores
      de verdade (fz25arvores.glb, 11,9 MB): o pacote vinha com as mesmas 27
      em tres estacoes, 36 MB, e so o bloco de verao foi guardado -- as
      outras duas nao tem uso num mapa de costa verde.
      Cada arvore do arquivo e um no 'arvNN' com tronco e folhagem. Aqui
      cada uma vira um modelo proprio, com o mesmo tratamento de folha das
      plantas antigas: recorte pelo alfa em vez de mistura, dos dois lados,
      e balanco de vento. */
   if(models.fz25arv01)return;
   const raiz=(await loader.loadAsync('assets/costa/fz25arvores.glb')).scene;
   for(const [num,name] of [[28,'woodland_oak'],[29,'coastal_pine']]){
    const extra=(await loader.loadAsync('assets/boreal/'+name+'.glb')).scene;
    extra.traverse(o=>{
     if(!o.isMesh||o.geometry.attributes.color)return;
     const rgb=new Float32Array(3*o.geometry.attributes.position.count).fill(1);
     o.geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    });
    extra.name='arv'+num;raiz.add(extra);
   }
   raiz.updateMatrixWorld(true);
   for(const no of raiz.children){
    if(!/^arv\d+$/.test(no.name))continue;
    const caixa=new THREE.Box3().setFromObject(no);
    const centro=caixa.getCenter(new THREE.Vector3()),tam=caixa.getSize(new THREE.Vector3());
    if(!(tam.y>.05))continue;
    const partes=[];
    no.traverse(o=>{if(!o.isMesh)return;
     /* A cor por vertice do pacote e vec4 com o alfa em ZERO em todas as
        folhas. O three multiplica o alfa da textura pelo do vertice, entao
        o recorte por alfa via tudo como transparente e apagava a folhagem
        inteira: as arvores de folha ficavam so com o tronco e os galhos
        brancos, de inverno, no meio do verde. O canal nao quer dizer nada
        aqui -- o que a cor carrega e o tom da estacao, no RGB -- e sai. */
     const cor=o.geometry.attributes.color;
     if(cor&&cor.itemSize===4){
      const n=cor.count,rgb=new Float32Array(n*3);
      for(let i=0;i<n;i++){rgb[i*3]=cor.getX(i);rgb[i*3+1]=cor.getY(i);rgb[i*3+2]=cor.getZ(i);}
      o.geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
     }
     const m=o.material,folha=/leaves|needle/i.test(m.name||'');
     m.transparent=false;m.opacity=1;m.alphaTest=folha?.32:0;
     m.depthWrite=m.depthTest=true;m.side=THREE.DoubleSide;
     m.alphaToCoverage=folha;m.envMapIntensity=.55;
     m.roughness=folha?.86:.74;m.metalness=.02;
     if(m.map)m.map.anisotropy=8;
     m.needsUpdate=true;
     if(folha&&window.FZ2Render&&FZ2Render.windy)FZ2Render.windy(m,.075);
     const transform=new THREE.Matrix4().makeTranslation(-centro.x,-caixa.min.y,-centro.z).multiply(o.matrixWorld);
     partes.push({geometry:o.geometry,material:m,transform,name:o.name});
    });
    if(partes.length)models['fz25'+no.name]={size:tam,parts:partes};
   }
  }];
  async function next(){while(tasks.length)await tasks.shift()();}
  return ready=Promise.all([next(),next(),next(),next()]).catch(e=>{ready=null;throw e;});
 }
 const shared=o=>{o.userData.sharedBattleMaterial=true;return o;};
 const landscape=scene=>FZ2Terrain.landscape(scene,{mats,shared,theme});
 function build(scene){
  if(!models.fz25arv01||!mats[6])throw Error('Carregue a Costa Boreal antes de entrar.');
  let seed=theme?.seed??0xba596a1;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  // A single sun shadow atlas follows the current viewing sector. No extra
  // passes on the other maps and no full 64 km² shadow texture.
  const sun=scene.children.find(o=>o.isDirectionalLight);
  const shading=FortzoneSettings.get('shadows');
  if(sun&&shading!=='off'){
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
   sun.castShadow=true;sun.shadow.mapSize.setScalar({ultra:2048,normal:1024}[shading]||512);
   const cam=sun.shadow.camera;
   Object.assign(cam,{left:-42,right:42,top:42,bottom:-42,near:1,far:235});
   cam.updateProjectionMatrix();sun.shadow.bias=-.00024;sun.shadow.normalBias=.019;
   sun.shadow.autoUpdate=false;scene.add(sun.target);
   sun.intensity=1.16;
   const sky=scene.children.find(o=>o.isHemisphereLight);
   if(sky){sky.intensity=.57;sky.groundColor.setHex(0x9a8e7a);}
  }
  let dirty=true;
  const water=landscape(scene),doors=[],houses=[],colliders=[],harvestables=[],chestSpots=[],lootSpots=[];
  const classicDoors=new Set();const details={grass:0,shrubs:0,trees:0,bridges:0,farms:0},batches=new Map(),assets=new Map(),streams=[],visibility=[];
  // 10 rebocos para as casas tradicionais. Eram 2, e por isso elas se repetiam.
  // Declarado aqui, e nao junto das casas: color() le a lista e roda antes.
  const rebocos=[0xbbac91,0x8e9c97,0xbeb7a8,0xc7bda2,0x9aa89f,0xb0a088,0x8d9aa4,0xc4b49b,0xa2ab9c,0xb6a894];
  const paint=new Map(),color=hex=>{
   if(!paint.has(hex)){
    const plaster=rebocos.includes(hex);
    const surface=new THREE.MeshStandardMaterial({color:hex,roughness:.86,side:THREE.DoubleSide});
    // Sem isto a tinta saia lavada, quase branca, sob a luz do dia.
    for(const k of 'rgb')surface.color[k]=Math.pow(surface.color[k],1.6);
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
  // Sucata de rua: os carros do pacote, queimados (fleet-models.js).
  for(let i=0;i<4;i++){
   const c=FleetArt.carcaca?.(i);if(!c)continue;
   models['carcaca'+i]={size:c.size,parts:[{geometry:c.geometry,material:FleetArt.ferrugem(),transform:new THREE.Matrix4(),name:'carcaca'}]};
  }
  const mtx=(x,y,z,w,h,d,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(w,h,d));
  function solid(x,y,z,w,h,d,extra){
   const bound={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,coastStatic:true,...extra};colliders.push(bound);return bound;
  }
  // Degrau: quem pisa sobe em rampa continua (sem tranco de 20 cm); bala e
  // lateral continuam batendo na caixa de verdade. `dir` aponta para o pe da escada.
  function degrau(a,dir=1,alto=.2,ultimo=false){
   a.stair=true;const teto=a.top;
   a.surfaceY=(_,Z)=>{const t=Math.max(0,Math.min(1,(dir>0?a.maxZ-Z:Z-a.minZ)/(a.maxZ-a.minZ))),h=teto+alto*(t-.5);return ultimo?Math.min(teto,h):h;};
   return a;
  }
  // Vidraca que aparece de longe: a janela detalhada so e desenhada perto.
  const vidro=new THREE.MeshStandardMaterial({color:0x182a36,roughness:.16,metalness:.25,transparent:true,opacity:.5,depthWrite:false});
  const unit=new THREE.BoxGeometry(),wedge=new THREE.BufferGeometry();
  wedge.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3));
  wedge.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,4,0,2,1],2));wedge.computeVertexNormals();
  const rainPane=BorealFX.surface(new THREE.MeshStandardMaterial({color:0xb3d9ea,roughness:.12,transparent:true,opacity:.075,depthWrite:false}),true);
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
     surface.customProgramCacheKey=()=>mat.userData.fachada?'coast-fachada':mat.userData.paintedSteel?'coast-steel':mat.map?'coast-wall':'coast-trim';
    }
    batches.set(key,{mat:surface,geo:shape,spots:[]});
   }
   const spot={x,z,range:Math.max(w,d,h)<1.1?64:Math.max(w,d,h)<2.76&&Math.min(w,d,h)<.10?96:1150,mat:mtx(x,y,z,w,h,d,rx,ry,rz)};batches.get(key).spots.push(spot);return spot;
  }
  // All imported props use the original sector-instancing system. Scale the
  // replacement to the original collision footprint so stairs and doors stay clear.
  const furniture={sofa_02:['sofa','armchair'],modern_arm_chair_01:['armchair'],WoodenChair_01:['chair'],WoodenTable_01:['table'],drawer_cabinet:['cabinet','nightstand','sideboard'],Shelf_01:['wardrobe','sideboard'],electric_stove:['counter'],Barrel_02:['barrel']};
  const pick=(x,z,n)=>((Math.imul(Math.floor(x*19),73856093)^Math.imul(Math.floor(z*19),19349663))>>>0)%n;
  function art(k,x,y,z,w,h,d,yaw=0){
   const id=k.startsWith('fz31')?k:'field:'+k;
   const {size}=models[id]??=FieldKit.parts(k);
   const spot={x,z,bounds:new THREE.Sphere(new THREE.Vector3(x,y+h/2,z),Math.hypot(w,h,d)*.65+.5),mat:mtx(x,y,z,w/size.x,h/size.y,d/size.z,0,yaw)};
   if(!assets.has(id))assets.set(id,[]);assets.get(id).push(spot);return spot;
  }
  function windowArt(x,y,z,w,h,yaw=0){
   const lado=Math.abs(Math.sin(yaw))>.5;piece(vidro,x,y+h/2,z,lado?.11:w,h,lado?w:.11);
   art(['wood','window','frame'][pick(x,z,3)],x,y,z,w,h,.15,yaw);
  }
  function doorArt(x,y,z,w,h,yaw=0){const k=pick(x,z,2)?'door':'steel';const spot=art(k,x,y,z,w,h,.12,yaw);return {spot,move(X,Z,a){const size=FieldKit.dims[k];spot.mat=mtx(X,y,Z,w/size[0],h/size[1],.12/size[2],0,a);dirty=true}}}
  function prop(id,x,y,z,h,yaw=0,collision=true){
   if(id==='wooden_crate_01'&&h>.64)h=.62; // caixote de municao: 1,5 m de comprido, nao 3 m
   const source=models[id]??=id.startsWith('field:')?FieldKit.parts(id.slice(6)):undefined;if(!source)return null;const size=source.size,s=h/size.y,W=size.x*s,D=size.z*s;
   const choices=furniture[id],variant=choices&&((pick(x,z,5)!==0)||id==='Barrel_02')?choices[pick(x,z,choices.length)]:null;
   const spot=variant?art(variant,x,y,z,W,h,D,yaw):{x,z,bounds:new THREE.Sphere(new THREE.Vector3(x,y+h/2,z),.5*s*size.length()+.3),mat:mtx(x,y,z,s,s,s,0,yaw)};
   if(!variant){if(!assets.has(id))assets.set(id,[]);assets.get(id).push(spot);}
   if(collision){
    const a=Math.abs(Math.cos(yaw)),b=Math.abs(Math.sin(yaw));
    spot.bound=solid(x,y,z,(a*W+b*D)*.92,h,(a*D+b*W)*.92);
    if(id==='Barrel_02'||id==='wooden_crate_01')spot.bound.fragile={kind:id==='Barrel_02'?'barril':'caixa',hp:id==='Barrel_02'?55:110,spot,refresh:()=>{dirty=true;}};
   }
   return spot;
  }
  // r149 uses one instance count for both the depth pass and the main pass.
  // Pack local casters first. Restore the full count before the colour pass.
  const shadowBatches=[];
  const before=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
   before.apply(this,args);
   if(sun?.castShadow&&sun.shadow.needsUpdate&&renderer.shadowMap.enabled)
    for(const m of shadowBatches)if(m.visible&&m.castShadow)m.count=m.userData.casters;
  };
  function fullBatch(){this.count=this.userData.total;}
  function finishBatch(m,n,casters,changed){
   m.userData.total=m.count=n;m.visible=n>0;
   m.userData.casters=casters;m.castShadow=casters>0;
   if(changed&&n){m.instanceMatrix.updateRange.count=n*16;m.instanceMatrix.needsUpdate=true;}
  }
  const spotCells=new WeakMap();
  function stream(geometry,material,spots,range,limit,transform,nearOnly=false,labId=""){
   const mesh=new THREE.InstancedMesh(geometry,material,Math.min(spots.length,limit));
   mesh.matrixAutoUpdate=false;
   mesh.onBeforeRender=fullBatch;shadowBatches.push(mesh);
   mesh.count=0;mesh.castShadow=false;mesh.frustumCulled=false;mesh.receiveShadow=true;
   if(transform){mesh.userData.sharedBattleGeometry=true;shared(mesh);}
   if(mats.includes(material))shared(mesh);
   mesh.name='Costa · '+(transform?'modelo':'arquitetura');scene.add(mesh);
   const tmp=new THREE.Matrix4();
   if(nearOnly){
    // Keep the complete surroundings in the simulation. Only upload the
    // instances inside the current camera frustum, nearest first.
    const furniture=/^field:(chair|table|armchair|sideboard|nightstand|cabinet|wardrobe|sofa|counter)$|bed|chair|drawer|shelf|table|stove|sofa/i.test(labId);
    const trim=/^field:(wood|window|frame)$/.test(labId);
    const candidates=[],shown=[];
    let cells=spotCells.get(spots);if(!cells){cells=new Map();for(const s of spots){const k=Math.floor(s.x/128)+1024*Math.floor(s.z/128);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}spotCells.set(spots,cells)}
    streams.push(p=>{
     candidates.length=0;
     const radius=Math.min(range,furniture?42:trim?64:p.scoped?range:range>200?260:84);
     if(!p.high&&(!furniture||p.height<36))for(let i=Math.floor((p.x-radius)/128);i<=Math.floor((p.x+radius)/128);i++)for(let j=Math.floor((p.z-radius)/128);j<=Math.floor((p.z+radius)/128);j++)for(const s of cells.get(i+1024*j)||[]){
      const d=(p.x-s.x)**2+(p.z-s.z)**2;
      if(!s.gone&&d+p.height*p.height<=Math.min(radius,s.range||radius)**2){s.distance=d;candidates.push(s);}
     }
     candidates.sort((a,b)=>a.distance-b.distance);
    });
    visibility.push(frustum=>{
     let n=0,changed=false,casters=0;
     for(const s of candidates){
      if(frustum&&!frustum.intersectsSphere(s.bounds))continue;
      if(!trim&&s.distance<24*24)casters++;
      if(shown[n]!==s.mat){
       shown[n]=s.mat;changed=true;
       mesh.setMatrixAt(n,tmp.multiplyMatrices(s.mat,transform));
      }
      if(++n===limit)break;
     }
     finishBatch(mesh,n,casters,changed);
    });
    return;
   }
   const byArea=new Map(),active=[],shown=[],local=[];
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   const sphere=new THREE.Sphere(),bounds=new THREE.Box3();
   for(const spot of spots){
    const key=Math.floor(spot.x/80)+2048*Math.floor(spot.z/80);
    let cell=byArea.get(key);
    if(!cell)byArea.set(key,cell={all:[],near:[],box:new THREE.Box3()});
    cell.all.push(spot);
   }
   streams.push(p=>{
    active.length=local.length=0;
    const radius=Math.min(range,p.range);
    for(let i=Math.floor((p.x-radius)/80);i<=Math.floor((p.x+radius)/80);i++)
    for(let j=Math.floor((p.z-radius)/80);j<=Math.floor((p.z+radius)/80);j++){
     const cell=byArea.get(i+2048*j);if(!cell)continue;
     cell.near.length=0;cell.box.makeEmpty();
     for(const spot of cell.all){
      const d=(p.x-spot.x)**2+(p.z-spot.z)**2;
      if(spot.gone||d>radius*radius||d+Math.min(p.height,120)**2>spot.range**2)continue;
      sphere.copy(geometry.boundingSphere).applyMatrix4(spot.mat);
      if(p.height<60&&d<(42+sphere.radius)**2){local.push(spot);continue;}
      cell.near.push(spot);cell.box.union(sphere.getBoundingBox(bounds));
     }
     if(cell.near.length)active.push(cell);
    }
   });
   visibility.push(frustum=>{
    let n=0,changed=false;
    for(const spot of local){
     if(shown[n]!==spot.mat){mesh.setMatrixAt(n,spot.mat);shown[n]=spot.mat;changed=true;}
     n++;
    }
    for(const cell of active){
     if(frustum&&!frustum.intersectsBox(cell.box))continue;
     for(const spot of cell.near){
      if(shown[n]!==spot.mat){mesh.setMatrixAt(n,spot.mat);shown[n]=spot.mat;changed=true;}
      n++;
     }
    }
    finishBatch(mesh,n,local.length,changed);
   });
  }
  // The asphalt shares the same sampled height and lane width as the driving surface.
  const xyz=[],uv=[],markings=[],spans=[];let roadId=0;
  for(const {a,dx,dz,len,n0,n1,kind:roadKind} of FZ311.uniqueRoads(roads.concat(theme?[]:Costa32.roads))){
   const n=Math.max(1,Math.ceil(len/5)),nx=dz/len,nz=-dx/len;const road=roadId++;
   let over=false;
   for(let i=0;i<=n;i++){
    const x=a.x+i*dx/n,z=a.z+i*dz/n,k=xyz.length/3,deck=arenaMeshHeight(x,z)<1.4;
    if(deck&&!over)details.bridges++;
    over=deck;
    for(const off of [-5,0,5]){
     const normal=i===0?n0:i===n?n1:null;
     const xx=x+(normal?normal[0]:nx)*off,zz=z+(normal?normal[1]:nz)*off;
     markings.push(n0?1:smooth((Math.min(i,n-i)*len/n-17)/14));
     xyz.push(xx,arenaRoadHeight(xx,zz),zz);uv.push(off/5,i*len/n/5);
    }
    if(i){
     const point=j=>[xyz[j*3],xyz[j*3+1],xyz[j*3+2],uv[j*2],uv[j*2+1],markings[j]];
     const a=point(k-3),b=point(k-2),c=point(k-1),d=point(k),e=point(k+1),f=point(k+2);
     spans.push({road,order:spans.length,poly:[a,d,f,c],centerA:b,centerB:e,triangles:[[a,d,b],[d,e,b],[b,e,c],[e,f,c]]});
    }
    if(deck&&(!n1||i<n)){
     const yaw=Math.atan2(dx,dz);
     piece(0x5b6160,x,1.16,z,10,.50,len/n+.05,0,yaw);
     const c=Math.cos(yaw),s=Math.sin(yaw),l=(len/n+.05)/2;solid(x,.91,z,2*(Math.abs(c)*5+Math.abs(s)*l),.50,2*(Math.abs(s)*5+Math.abs(c)*l),{bridgeDeck:true,supportOnly:true,bridgeBox:{x,z,c,s,w:5,l}});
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
     if(i%5===0){piece(0x66685e,x,-3,z,7.8,8.6,1.6,0,yaw);solid(x,-7.3,z,2*(Math.abs(c)*3.9+Math.abs(s)*.8),8.6,2*(Math.abs(s)*3.9+Math.abs(c)*.8),{bridgePier:true,bridgeBox:{x,z,c,s,w:3.9,l:.8}});}
    }
   }
  }
  const asphalt=new THREE.BufferGeometry(),surface=FZ311.roadSurface(spans);
  asphalt.setAttribute('position',new THREE.Float32BufferAttribute(surface.position,3));
  asphalt.setAttribute('uv',new THREE.Float32BufferAttribute(surface.uv,2));asphalt.setIndex(surface.index);asphalt.computeVertexNormals();
  // Road paint follows the original road UVs so it cannot hover above
  // grades. Fade the paint before junctions and filter it at distance.
  asphalt.setAttribute('marking',new THREE.Float32BufferAttribute(surface.marking,1));
  // Longe, o chao e desenhado com menos pontos e passa por cima da pista, que
  // aparecia picotada. A pista sobe um pouco conforme a distancia.
  asphalt.setAttribute('pista',new THREE.Float32BufferAttribute(new Float32Array(surface.marking.length).fill(1),1));
  mats[6].onBeforeCompile=shader=>{
   shader.vertexShader='attribute float marking,pista; varying float laneFade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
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
  mats[6].polygonOffset=true;mats[6].polygonOffsetFactor=-1;mats[6].polygonOffsetUnits=-FZ311.CONFIG.roadDepthBias;
  // Index-only chunks reuse the original surface attributes, including seams and UVs.
  FZ2Terrain.sectors(scene,shared,asphalt,mats[6],'Costa · estradas',false,320);
  const nearbyTiles=[];
  streams.push(p=>{
   for(const tile of nearbyTiles)tile.visible=false;
   nearbyTiles.length=0;
   for(const tile of scene.localTiles){
    const b=tile.geometry.boundingBox;
    const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);
    const radius=tile.name==='Costa · estradas'?p.range+96:p.far+80;
    if(dx*dx+dz*dz<=radius*radius)nearbyTiles.push(tile);
    else tile.visible=false;
   }
  });
  visibility.push(f=>{for(const tile of nearbyTiles)tile.visible=!f||f.intersectsBox(tile.geometry.boundingBox);});
  const wall=mats[3],tile=mats[4],oak=mats[5],trim=0xded7bb,slate=0x323f42;
  // Terrain has vertex tints. Pavers use the same photographed rock
  // surface without the terrain colour channel.
  const paver=mats[2].clone();paver.vertexColors=false;paver.color.setHex(0xb6a88d);
  const shutters=[0x365354,0x4a5946,0x743e32,0x2f4a57,0x6b5436,0x55403a,0x3d5742,0x7a6a4e].map(tint=>{
   const mat=oak.clone();mat.color.setHex(tint);return mat;
  });
  const gutter=new THREE.CylinderGeometry(1,1,1,8),fachadas=FZ2Casas.fachadas(mats),casa={piece,solid,wedge,trim,slate,color};
  function cottage(x,z,upper,variant,level=7,telha=tile){
   const [W,D,S,P]=PLANTAS[variant%PLANTAS.length],fx=W/6,fz=D/5;
   const y=level+.19,h=upper?S*2:S,G=P*D,front=z+D,style=variant%3;
   // Medidas derivadas da planta. A meia-parede frontal vai do vao da porta
   // (0,7 do eixo) ate a quina, e as janelas se espalham dentro dela.
   const meiaParede=W-.7,centroParede=(W+.7)/2,vaoJanela=meiaParede/2-.77;
   const beiral=.48,caida=D+beiral,anguloTelhado=Math.atan(P),agua=caida/Math.cos(anguloTelhado);
   // Fachada e venezianas deixam de seguir o estilo da geometria: assim duas
   // casas com a mesma planta ainda saem diferentes.
   const facade=fachadas[(variant*7+(variant>>3))%fachadas.length];
   const house={x,z,y,width:W*2,depth:D*2,height:h+G,variant:upper?'sobrado':'casa',door:{x,z:front},storeys:upper?2:1};
   houses.push(house);
   // Wood shutters flank open windows. Rainwater drains to either side
   // of the entrance. Keep the doorway, sight lines and steps unobstructed.
   for(const side of [-1,1]){
    piece(slate,x+side*(W-.12),y+h*.5,front+.25,.073,h+.07,.073,0,0,0,gutter);
    piece(slate,x+side*(W-.12),y+.17,front+.33,.08,.34,.08,-.96,0,0,gutter);
    for(let k=1;k<h;k+=2)piece(0x8c8571,x+side*(W-.12),y+k,front+.25,.092,.049,.092,0,0,0,gutter);
    piece(wall,x+side*(W+.8)*.5,y+.07,front,meiaParede+.04,.43,.31);
    piece(slate,x+side*(W+.8)*.5,y+.31,front,meiaParede+.06,.06,.36);
    if(!style)piece(slate,x+side*1.09,y+2.32,front+.47,.08,.96,.085,.89);
    const finish=shutters[(variant>>2)%shutters.length];
    for(let floor=0;floor<house.storeys;floor++){
     const X=x+side*centroParede,Y=y+floor*S+1.73;
     for(const edge of [-1,1]){
      const xx=X+edge*vaoJanela*.87;
      piece(finish,xx,Y,front+.148,.84,1.5,.068);
      for(const k of [-1,1])piece(slate,xx-edge*.23,Y+k*.51,front+.195,.48,.054,.04);
      for(let j=-3;j<=3;j++)piece(finish,xx,Y+j*.18,front+.192,.77,.156,.035,-.21);
     }
    }
   }
   // A recessed entrance, threshold and flagstones lead to the yard.
   piece(slate,x,y-.112,front+.35,1.78,.204,.72);
   // O caminho de lajes termina sempre a 9,6 m do centro do lote, qualquer que
   // seja a profundidade da casa, senao numa casa funda ele invadia a rua.
   const passo=(9.6-D-1.14)/5;
   for(let k=0;k<6;k++)piece(paver,x+(k%2?.024:-.024),level+.01,front+1.14+k*passo,1.43,.034,.65*passo/.692,0,.027*Math.sin(k));

   function panel(mat,X,Y,Z,w,H,d,extra){
    piece(mat,x+X,y+Y+H/2,z+Z,w,H,d);
    const part=solid(x+X,y+Y,z+Z,w,H,d,extra);part.botDoor={x,z:front,y};return part;
   }
   panel(oak,0,-.45,0,W*2+.32,.45,D*2+.3,{supportOnly:true});
   for(const s of [-1,1]){
    panel(facade,s*W,0,0,.24,h,D*2+.1);
    piece(facade,x+s*W,y+h,z,D*2,G,1,0,Math.PI/2,0,wedge);
    const gable=solid(x+s*W,y+h,z,.18,G,D*2);
    gable.surfaceY=(_,Z)=>y+h+G-P*Math.abs(Z-z);
    piece(telha,x,y+h+G-P*caida*.5+.04,z+s*caida*.5,W*2+.98,.2,agua,s*anguloTelhado);
    piece(slate,x,y+h+G-P*caida+.02,z+s*caida,W*2+1,.18,.18);
    piece(trim,x+s*(W-.09),y+h*.5,front+.12,.27,h,.17);
    const roof=solid(x,y+h-.28,z+s*caida*.5,W*2+1,G+.4,caida,{supportOnly:true});
    roof.surfaceY=(_,Z)=>y+h+G+.14-P*Math.abs(Z-z);
   }
   piece(slate,x,y+h+G+.1,z,W*2+1,.22,.27);
   // A chaminé nasce na agua do telhado e passa da cumeeira, qualquer que
   // seja o caimento.
   const chamine=G+.68,chX=x-3.84*fx;
   piece(wall,chX,y+h+.02+chamine*.5,z+.9,.82,chamine,.78);
   piece(slate,chX,y+h+chamine+.08,z+.9,1,.16,1);
   for(let floor=0;floor<house.storeys;floor++){
    const b=floor*S;
    for(const side of [-1,1]){
     const Z=side*D;
     for(const sign of [-1,1]){
      const X=sign*centroParede;
      panel(facade,X,b,Z,meiaParede,1,.22);
      panel(facade,X,b+S-.75,Z,meiaParede,.75,.22);
      for(const t of [-1,1]){
       panel(facade,X+t*vaoJanela,b+1,Z,1.54,1.45,.22);
       piece(trim,x+X+t*(vaoJanela-.78),y+b+1.73,z+Z,.1,1.5,.28);
       piece(trim,x+X,y+b+1.725+t*.715,z+Z,meiaParede-2.86,.105,.38);
      }
      windowArt(x+X,y+b+1.01,z+Z,meiaParede-3.08,1.43,side<0?Math.PI:0);
     }
     const gap=side===1&&floor===0?2.42:0;
     panel(facade,0,b+gap,Z,1.4,S-gap,.22);
    }
   }
   for(const s of [-1,1])piece(trim,x+s*.75,y+1.21,front,.12,2.5,.35);
   piece(trim,x,y+2.47,front,1.65,.12,.35);
   // Half-width tiled porticoes and long timber verandas share the
   // factory-cut joinery. Nothing crosses the approach to the hinged door.
   house.porch=style===2?'varanda':style===1?'alpendre':'marquise';
   if(style===0){
    piece(telha,x,y+2.7,front+.6,2.76,.15,1.56,.19);
   }else{
    const wide=style===2,span=wide?W-.77:2.12,out=wide?2.56:2.05,under=y+2.48;
    const beam=wide?shutters[0]:shutters[2],pitch=.195;
    const roofLength=out+.67,fall=roofLength*Math.tan(pitch);
    piece(telha,x,under+.24+fall*.5,front+roofLength*.5,span*2+.88,.115,roofLength/Math.cos(pitch),pitch);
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
      for(let j=0;j<10;j++)piece(beam,x+side*(1.52+j*(span-1.72)/9),y+.51,front+out,.051,.29,.059);
      solid(middle,y-.19,front+out,span-1.5,.91,.217);
     }
    }
    for(let j=-4;j<=4;j++){
     piece(beam,x+j*span/4,under+.168+fall*.5,front+roofLength*.5,.097,.125,roofLength/Math.cos(pitch),pitch);
    }
   }

   FZ2Casas.enfeita(casa,{x,y,z,f:1,w:W,d:D,H:h,h:S,up:house.storeys,rise:G,pitch:anguloTelhado,semente:variant*3+(variant>>2),parede:facade,telha,moldura:oak,
    janela:{x:centroParede,larg:meiaParede-.6,alto:2.52,baixo:1.0}});
   const visual=doorArt(x,y,front,1.39,2.4);
   const gate=solid(x,y,front,1.4,2.4,.14);
   const swung=solid(x-.7,y,front+.7,.14,2.4,1.4,{removed:true});
   const door={x,y,z:front,f:1,open:false,angle:0,set(value){
    if(this.open===value)return;AudioSys.play(value?'doorOpen':'doorShut',this);this.open=value;classicDoors.add(this);dirty=true;
   },tick(dt){this.angle=clamp(this.angle+(this.open?1:-1)*dt*4.4,0,1);
    const a=-Math.PI*.5*this.angle;visual.move(x-.7+.7*Math.cos(a),front-.7*Math.sin(a),a);
    gate.removed=this.angle>.88;swung.removed=this.angle<.12;
    if(this.angle===+this.open)classicDoors.delete(this);
   }};registerDestructibleDoor(door,[gate,swung],[visual.spot],[],()=>{dirty=true},classicDoors,"wood",100);doors.push(door);house.door=door;
   for(const s of [-1,1]){
    piece(oak,x+s*(W-.155),y+.083,z,.09,.16,D*2-.15);
    piece(oak,x+s*centroParede,y+.083,z+(D-.16),meiaParede-.31,.16,.09);
    piece(oak,x+s*centroParede,y+.083,z-(D-.16),meiaParede-.31,.16,.09);
    piece(trim,x+s*(W-.17),y+S-.14,z,.11,.14,D*2-.17);
   }
   piece(oak,x-3.46*fx,y+.08,z-.71,4.8*fx,.16,.09);
   panel(color(0xbeb7a8),-3.5*fx,0,-.84,5*fx,S-.06,.13);
   // 2.4.7: esta divisoria terminava em 3.6*fx e a escada comecava em
   // 4.06*fx -- folga de 0.46*fx. O jogador tem raio 0.5, entao em quase toda
   // planta a capsula raspava a quina da parede e ele travava no meio da
   // escada, encostado no corrimao. Encurta so o quanto precisa.
   const divDir=upper?Math.min(3.6*fx,4.95*fx-1.78*fx/2-.56):3.6*fx,divEsq=fx;
   panel(color(0xbeb7a8),(divDir+divEsq)/2,0,-.84,divDir-divEsq,S-.06,.13);
   if(upper){
    // 2.4.7: a laje principal tinha largura fixa W*2-2 enquanto as lajes do
    // vao da escada ficavam em 4*fx. Nas plantas estreitas (W abaixo de 6) as
    // duas nao se encontravam e sobrava um vao de ate 10 cm bem na beira da
    // escada -- era onde o jogador travava ao subir encostado na parede.
    // A conta abaixo faz a laje principal terminar exatamente em 4*fx; para a
    // planta original (W=6, fx=1) ela da os mesmos 10 m de antes.
    const lajeDir=4*fx,lajeEsq=-fx-W+1;
    panel(oak,(lajeDir+lajeEsq)/2,S-.17,0,lajeDir-lajeEsq,.17,D*2,{supportOnly:true});
    panel(oak,5*fx,S-.17,-3.65*fz,2*fx,.17,2.7*fz,{supportOnly:true});
    panel(oak,5*fx,S-.17,3.9*fz,2*fx,.17,2.2*fz,{supportOnly:true});
    // Os 16 degraus somam exatamente o pe-direito, senao o ultimo nao
    // alcanca o piso de cima. A largura tambem acompanha a planta: fixa em
    // 1,88 ela passava da parede nas casas estreitas.
    const largEscada=1.78*fx;
    for(let j=0;j<16;j++)degrau(panel(oak,4.95*fx,0,(2.64-j*.32)*fz,largEscada,S/16*(j+1),.32*fz,{stair:true}),1,S/16,j===15);
    piece(slate,x+4*fx,y+S-.63,z+.2*fz,.08,.09,6.05*fz,Math.atan(S/(5.12*fz)));
    prop('GothicBed_01',x-3.55*fx,y+S,z-2*fz,1.42);
    prop('drawer_cabinet',x+2*fx,y+S,z-4*fz,.92);
    lootSpots.push({x:x+1*fx,z:z+2*fz,y:y+S+.03});
   }
   prop('sofa_02',x-3.14*fx,y,z+.18*fz,1.01);
   prop('WoodenTable_01',x-3*fx,y,z+2.1*fz,.58);
   prop('WoodenChair_01',x-4.64*fx,y,z+2.08*fz,.95,Math.PI/2);
   prop('modern_arm_chair_01',x+2.46*fx,y,z+3.72*fz,.99,Math.PI);
   prop('electric_stove',x-4.58*fx,y,z-4.18*fz,.96);
   prop('Shelf_01',x+2.68*fx,y,z-4.37*fz,1.88);
   prop('wooden_crate_01',x-4.87*fx,y,z-1.91*fz,.86);
   prop('Barrel_02',x+W+1,y-.18,z+3*fz,.96);
   chestSpots.push({x:x-1.45*fx,z:z-3*fz,y:y+.03});
   lootSpots.push({x:x+.24*fx,z:z+2.28*fz,y:y+.03},{x:x+1.88*fx,z:z-2.39*fz,y:y+.03});
  }
  function tree(x,z,urban=false){
   if(game?.training&&campClear(x,z))return;
   const y=arenaMeshHeight(x,z);
   if(y<3.4||roadDistance(x,z)<8)return;
   const old=random()<(y>54?.62:.27),h=(old?9.4:5.2)+random()*(urban?4.2:9.1);
   // A especie sai da lista do bioma, na altura que ja foi sorteada: o modelo
   // so e esticado perto do tamanho em que foi desenhado.
   const L=theme?.arvores,lista=!urban&&details.trees%23===0?'rara':h>=10?L?.alta||(y>54?'conifera':'copaAlta'):h>=7?L?.media||'copa':L?.baixa||'baixa';
   const wide=(old?.98:.86)+random()*.3;
   const spot=bosque.planta(bosque.escolhe(lista,x,z,h),x,y-.17,z,h,{largo:wide,yaw:random()*6.28,inclina:.05});random();random();
   if(!spot)return;
   spot.width=wide;spot.height=h;spot.base=y;
   details.trees++;
   // O mato nascia so em volta das casas; no meio do mapa o chao era pelado.
   // Cada arvore passa a ter samambaia ou moita no pe, que e onde se anda.
   if(random()<.6){
    const a=random()*6.2832,r=1.7+random()*3.6;
    const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,Y=arenaMeshHeight(X,Z);
    if(Y>3.4&&roadDistance(X,Z)>6){mato(X,Y,Z,.5+random()*.8,random()*6.2832);details.shrubs++;}
   }
   const size=Math.min(1.32,h*.042*wide);
   const trunk=solid(x,y-.26,z,size,h*.64,size,{tree:true});
   if(harvestables.length<1800)harvestables.push({kind:'tree',x,z,r:1.18,collider:trunk,meshes:[],hp:150,material:'wood',yield:10,cy:y+2.5,onDestroy(){bosque.some(spot);dirty=true;}});
   return spot;
  }
  // Mato de pe de arvore e de quintal: arbusto do pacote ou touceira de capim.
  // As duas folhagens antigas eram de cor chapada e pareciam plantas de plastico.
  function mato(X,Y,Z,h,yaw){
   const lista=theme?.arvores?.moita||'moita';
   if(theme?.arvores?.neve||random()<.6)bosque.planta(bosque.escolhe(lista,X,Z),X,Y-.03,Z,h,{yaw,moita:true});
   else prop('tuft'+Math.floor(random()*6),X,Y-.03,Z,h*.8,yaw,false);
  }
  const bosque=FZ2Bosque.cria({scene,models,renderer});
  if(theme?.arvores?.neve)bosque.nevar(theme.arvores.neve);
  const env={art,degrau,vidro,doorArt,windowArt,mato,scene,bosque,towns,mountains,roads,random,roadDistance,piece,solid,prop,cottage,tree,wall,oak,tile,trim,slate,
   mats,wedge,mtx,doors,houses,details,lootSpots,chestSpots,streams,assets,models,water,visibility,colliders,harvestables,color,fachadas,casa,theme,invalidate:()=>{dirty=true;}};
  const urban=buildCoastDistricts(env),wild=populateCoast(env,urban);
  const lighting=costaInteriors(env,urban);
  // Add furnishings after walls/stairs/existing furniture have been registered.
  // One spatial index per build; no per-frame cost.
  const furnitureGrid=new Map(),fcell=12;
  function furnitureCells(a){const k=[];for(let i=Math.floor(a.minX/fcell);i<=Math.floor(a.maxX/fcell);i++)for(let j=Math.floor(a.minZ/fcell);j<=Math.floor(a.maxZ/fcell);j++)k.push(i+':'+j);return k;}
  function insertFurniture(c){for(const k of furnitureCells(c)){if(!furnitureGrid.has(k))furnitureGrid.set(k,[]);furnitureGrid.get(k).push(c);}}
  for(const c of colliders)if(!c.removed&&!c.supportOnly&&!c.tree&&!c.coastRock&&!c.mineRoof)insertFurniture(c);
  const homes=[...new Set([...houses,...urban.buildings.filter(h=>/casa|resid|chale|chalé|vila|cottage|cabana/i.test(h.kind||''))])];
  // Appliances and sanitary fixtures are original modular meshes in the same
  // sector renderer as the surrounding furniture. All share materials/batches.
  const decorDims={fridge:[.72,1.72,.73],tv:[1.12,.72,.42],toilet:[.49,.78,.72],sink:[.78,.94,.56],lamp:[.46,1.42,.46],stove:[.72,.92,.65],bed:[1.55,.94,2.01],rug:[1.7,.025,1.1]};
  function decorate(p){
   const parts=[],c=Math.cos(p.yaw),n=Math.sin(p.yaw),put=(m,X,Y,Z,W,H,D)=>parts.push(piece(m,p.x+X*c+Z*n,p.y+Y,p.z-X*n+Z*c,W,H,D,0,p.yaw));
   const ivory=0xe4e4db,steel=0x9d9e9c,dark=0x25282e,wood=0x846145;
   switch(p.kind){
    case 'fridge':put(ivory,0,.86,0,.68,1.7,.65);put(0xeff0e7,0,.96,.345,.66,1.44,.07);put(dark,0,.26,.38,.64,.022,.025);put(steel,.25,1.03,.4,.045,.32,.06);break;
    case 'tv':put(wood,0,.18,0,1.1,.34,.39);put(dark,0,.52,0,1.08,.6,.10);put(0x35434d,0,.52,.058,1.00,.52,.018);put(steel,0,.22,.14,.2,.05,.16);break;
    case 'toilet':put(ivory,0,.20,.1,.36,.4,.42);put(ivory,0,.43,.09,.47,.12,.56);put(0x929b9a,0,.495,.10,.30,.02,.34);put(ivory,0,.61,-.24,.43,.33,.22);put(steel,.13,.79,-.24,.04,.025,.04);break;
    case 'sink':put(wood,0,.39,0,.70,.78,.49);put(ivory,0,.84,0,.76,.12,.54);put(0xb7c6cb,0,.91,.02,.51,.018,.36);put(steel,0,.99,-.19,.055,.21,.055);put(steel,0,1.08,-.10,.055,.045,.20);break;
    case 'lamp':put(steel,0,.035,0,.42,.07,.42);put(dark,0,.63,0,.045,1.2,.045);put(0xc6ad7d,0,1.28,0,.40,.28,.40);put(0xf5e2b5,0,1.13,0,.27,.025,.27);break;
    case 'stove':put(steel,0,.44,0,.69,.88,.60);put(dark,0,.41,.315,.58,.48,.04);put(0x59646a,0,.42,.345,.47,.35,.016);put(steel,0,.71,.355,.49,.033,.055);put(dark,0,.887,0,.70,.055,.62);for(const x of [-.16,.16])for(const z of [-.14,.14])put(0x353635,x,.92,z,.22,.022,.22);break;
    case 'bed':put(wood,0,.23,0,1.51,.34,1.98);put(0xeee8df,0,.50,0,1.46,.22,1.94);put(0x738489,0,.625,.28,1.45,.055,1.24);put(0xe5e1d6,-.37,.65,-.64,.62,.14,.46);put(0xe5e1d6,.37,.65,-.64,.62,.14,.46);put(wood,0,.68,-.95,1.55,.52,.13);break;
    case 'rug':put(0x78665b,0,.015,0,1.65,.028,1.05);for(const z of [-.46,.46])put(0xc9b89c,0,.034,z,1.55,.009,.04);break;
   }
   return parts;
  }
  const choices=['nightstand','chair','cabinet','sideboard','armchair','table','wardrobe','fridge','tv','toilet','sink','lamp','stove','bed','rug','fz31movel0','fz31movel1','fz31movel3','fz31movel4','fz31movel5'];
  const medida=k=>FieldKit.dims[k]||decorDims[k]||(models[k]?.size?models[k].size.toArray():null);
  for(const home of homes){
   if(!home.width||!home.depth||home.fieldKit)continue;
   const w=home.width/2,d=home.depth/2,h=3.2;
   for(let floor=0;floor<Math.min(home.storeys||1,3);floor++){
    const y=home.y+floor*h,seed=Math.abs(Math.imul(Math.round(home.x),73856093)^Math.imul(Math.round(home.z),19349663)^floor*71),specific=floor===0?['fridge','stove','sink','tv','lamp','toilet']:['bed','lamp','wardrobe','nightstand','rug','tv'];
    const rest=choices.filter(k=>!specific.includes(k));const shift=seed%rest.length;const rotation=seed%specific.length;const ids=[...specific.slice(rotation),...specific.slice(0,rotation),...rest.slice(shift),...rest.slice(0,shift)];
    const items=ids.slice(0,Math.max(4,Math.min(8,Math.floor(w*d/4)))).map(k=>{const dim=medida(k);return dim&&{kind:k,width:dim[0],height:dim[1],depth:dim[2]};}).filter(Boolean);
    const plan=FZ311.furnish({x:home.x,z:home.z,y,w,d,f:home.f||1,seed:home.model||0,floor,items,blocked(a,Y,H){
     return furnitureCells(a).some(k=>(furnitureGrid.get(k)||[]).some(c=>!c.removed&&!c.supportOnly&&c.top>Y+.12&&(c.bottom??-Infinity)<Y+H+.12&&a.minX<c.maxX&&a.maxX>c.minX&&a.minZ<c.maxZ&&a.maxZ>c.minZ));
    }});
    for(const p of plan){
     const spots=decorDims[p.kind]?decorate(p):[art(p.kind,p.x,p.y+.025,p.z,p.width,p.height,p.depth,p.yaw)];
     for(const spot of spots)spot.range=42;
     if(p.kind==='rug')continue;const r=Math.abs(Math.sin(p.yaw))>.5,c=solid(p.x,p.y,p.z,r?p.depth:p.width,p.height,r?p.width:p.depth);insertFurniture(c);
     if(themeId==='territorial')c.warStructure={hp:45,maxHp:45,spots,colliders:[c],color:0x9b8e7a,invalidate:()=>{dirty=true;}};
    }
   }
  }
  // Cenario 2.4: o sub-bosque nasce junto das casas. Espalhar pelos 49 km2 do
  // mapa daria menos de uma peca dentro do alcance de desenho, ou seja, nada.
  if(houses.length){
   const naRua=(X,Z)=>urban.lanes.some(l=>Math.abs(Z-l.z)<4.6&&X>l.a-1&&X<l.b+1);
   for(const h of houses){
    const base=Math.max(h.width||10,h.depth||10)*.5+2.4;
    for(let k=0;k<6;k++){
     const a=random()*6.2832,r=base+random()*9.5;
     const X=h.x+Math.cos(a)*r,Z=h.z+Math.sin(a)*r,Y=arenaMeshHeight(X,Z);
     if(!(Y>3.4)||roadDistance(X,Z)<6||naRua(X,Z)||theme&&urban.occupied(X,Z)&&random()<.5)continue;
     mato(X,Y,Z,.5+random()*.6,random()*6.2832);
     details.shrubs++;
    }
   }
  }
  for(const {mat,geo,spots} of batches.values()){
   const small=geo===gutter;
   stream(geo,mat,spots,small?175:Math.min(1400,(theme?.drawRange??850)*1.30),spots.length);
  }
  for(const [id,spots] of assets){
   // 2.4.5: o mato existia mas quase nao aparecia -- 4 arbustos e 33 tufos
   // visiveis de cada vez, a 43 e 35 m. Agora o sub-bosque cobre o chao.
   const [range,limit]=id.startsWith('tuft')?[92,390]:id.startsWith('carcaca')?[380,40]:id.startsWith('fz31garagem')?[420,46]:id.startsWith('fz31placa')?[210,40]:id.startsWith('fz31movel')?[42,60]:id.startsWith('field:')?[155,160]:[95,28];
   for(const part of models[id].parts)stream(part.geometry,part.material,spots,range,limit,part.transform,true,id);
  }
  bosque.fecha();streams.push(bosque.anda);visibility.push(bosque.olha);
  let lastTick=0;const dt2=t=>Math.max(0,Math.min(.1,t-lastTick));
  let lx=Infinity,lz=Infinity,lastSurf=-10,above=false;
  function stepSound(pos){
   if(pos.y<.06)return 'stepWater';
   if(theme?.stepSound){const s=theme.stepSound(pos,roadDistance);if(s)return s;}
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
  let lastRange=0,lastFar=0,lastBand=-1;
  function update(p,t,training=false,view=null,range=480,scoped=false){for(const d of classicDoors)d.tick(dt2(t));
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
   Costa32.update(env,p,t);const rain=training?0:BattleEvents.weatherAt(t).rain;
   urban.animate(Math.max(0,Math.min(.08,t-lastTick)));lastTick=t;
   wild.update?.(p,t,rain);lighting.update(p);nature?.update(p,t);fauna?.update(p,t);
   water.uniforms.clock.value=t;water.uniforms.storm.value=rain;
   mats[6].roughness=.98-rain*.80;mats[4].roughness=.93-rain*.6;FZ2Terrain.update(t,rain,dt2(t));
   const ground=arenaMeshHeight(p.x,p.z),height=Number.isFinite(p.y)?Math.max(0,p.y-ground):0,high=height>85;
   const far=view?.far||672,band=Math.floor(Math.min(height,130)/5);
   if(!dirty&&high===above&&lastBand===band&&lastRange===range&&lastFar===far&&(p.x-lx)**2+(p.z-lz)**2<(high?900:16))return cull(view);
   above=high;lastRange=range;lastFar=far;lastBand=band;
   const eye={x:p.x,z:p.z,high,height,range,far,scoped};for(const fn of streams)fn(eye);
   lx=p.x;lz=p.z;dirty=false;cull(view);
  }
  if(theme?.lootCap&&lootSpots.length>theme.lootCap){const keep=lootSpots.filter((_,i)=>(i*0.61803398875)%1<theme.lootCap/lootSpots.length);lootSpots.splice(0,lootSpots.length,...keep);}
  if(theme?.finish)theme.finish(env,urban,wild);
  const nature=themeId==='costa'&&!game?.training?CostaNature.install(env,urban):null;
  const fauna=game?.training?null:CostaNature.fauna({...env,towns},urban,themeId);
  update(towns[0],0);
  return {urban,wild,nature,fauna,lighting,stepSound,dispose(){if(sun?.castShadow){sun.shadow.dispose();renderer.shadowMap.enabled=false;}},houses,doors,colliders,harvestables,chestSpots,lootSpots,roads:FZ311.uniqueRoads(roads.concat(theme?[]:Costa32.roads)),details,update,models,mats};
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
 return {get iced(){return theme?.iced||null},get modelos(){return models},get materiais(){return mats},crate,height,roadDistance,build,load,thumbnail,use,plantas:PLANTAS,get theme(){return theme},layout:()=>({towns,roads,mountains}),get beira(){return {linhas,terrenos}}};
})();

