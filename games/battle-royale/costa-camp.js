// Shared layout for display furniture, item support and navigation.
function campStations(visit){
 for(const s of [-1,1]){
  for(let j=0;j<20;j++)visit(s*(6+5*(j%5)),14+4*Math.floor(j/5),.88,'crate');
  for(let j=0;j<5;j++)visit(s*(6+5*j),30,.82,'ammo');
  for(const x of [5,10])visit(s*x,6,.78,'bench');
 }
}
function buildCostaCamp(env,buildings,shutter){
 const {piece,solid,oak,slate,trim,mats,wall}=env,y=terrainHeight(0,0);
 const aged=oak.clone();aged.color.setHex(0xaa8963);aged.roughness=.94;aged.normalScale?.set(1.36,1.36);
 function block(m,x,b,z,w,h,d){
  piece(m,x,y+b+h/2,z,w,h,d);solid(x,y+b,z,w,h,d);
 }
 const roof=mats[4].clone();roof.color.setHex(0x924633);roof.vertexColors=false;
 const light=new THREE.MeshBasicMaterial({color:0xffedc1});
 for(const side of [-1,1])for(const garage of [true,false]){
  const x=side*(garage?27:16),z=garage?-23:22,f=garage?1:-1,n=garage?7:4,w=n*7,d=garage?16:22;
  const front=z+f*d/2,back=z-f*d/2;
  buildings.push({x,y,z,width:w,depth:d,kind:garage?'garagem':'arsenal',storeys:1,training:true});
  piece(mats[6],x,y-.045,z,w+.6,.12,d+.8);
  block(wall,x,0,back,w,5.6,.26);
  block(0xbeb7a8,x,4.65,front,w,.95,.45);
  for(const k of [-1,1]){
   block(wall,x+k*w/2,0,z,.26,5.6,d);
   piece(roof,x,y+6.15,z+k*d/4,w+.9,.15,d/2+.64,k*Math.atan(2.2/d));
  }
  solid(x,y+5.6,z,w,.15,d,{surfaceY:(X,Z)=>y+6.72-2.2*Math.abs(Z-z)/d}).top=y+6.72;
  for(let i=0;i<=n;i++){
   const X=x-w/2+7*i;
   block(0xbeb7a8,X,0,front,.46,4.65,.48);
   piece(slate,X,y+5.24,z,.16,.24,d);
   piece(0xdca034,X,y+.6,front,.47,.42,.49);
   if(garage)piece(0xffca56,X,y+.036,z,.09,.01,d);
   if(i<n){
    shutter(X+3.5,y,front,6.54,4.65,true);
    piece(light,X+3.5,y+5.08,z,3,.08,.25);
   }
  }
 }
 campStations((x,z,h,type)=>{
  const bench=type==='bench',w=bench?3.1:2.35;
  solid(x,y,z,w,h,1.04,{counter:true});
  for(let i=-2;i<=2;i++)piece(aged,x,y+h-.044,z+i*.21,w,.088,.2);
  for(const s of [-1,1]){
   if(bench){
    for(const f of [-1,1])piece(aged,x+s*1.13,y+.36,z+f*.22,.14,.82,.12,f*.5);
    piece(aged,x,y+.32,z,w-.16,.09,.09);
   }else{
    piece(aged,x,y+h/2,z+s*.49,w,h-.18,.075);
    piece(aged,x+s*(w/2-.06),y+h/2,z,.12,h-.15,1);
    piece(slate,x+s*.85,y+h/2,z,.066,h-.09,1.082);
    piece(type==='ammo'?0xe7ad38:0x487470,x,y+h*.47,z+s*.54,.66,.17,.026);
   }
  }
 });
 // Enclosed practice court around the eight existing bot spawns.
 const sheet=(mode)=>{
  const size=256,pixels=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){
   const x=i%size,y=i>>8,phase=x*Math.PI/16,groove=Math.cos(phase),grain=(Math.sin(i*183.17)*228.12)%1;
   const seam=y<3||x<2,bolt=(x%64-8)**2+(y%128-8)**2<6;
   const intensity=(bolt?94:seam?113:183+groove*19)+grain*8;
   const rough=seam?220:165+grain*19;
   pixels.set(mode===1?[128+Math.round(52*Math.sin(phase)),128,244,255]:
    mode===2?[rough,rough,rough,255]:[intensity-16,intensity,intensity+7,255],i*4);
  }
  const t=new THREE.DataTexture(pixels,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipMapLinearFilter;t.generateMipmaps=true;
  if(!mode)t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;return t;
 };
 const steel=new THREE.MeshStandardMaterial({color:0x9eb4c4,map:sheet(0),normalMap:sheet(1),roughnessMap:sheet(2),metalness:.46,roughness:.84});
 const amber=0xe09a32,cyan=0x237586;
 const slab=(x,z,w,d)=>piece(mats[6],x,y-.049,z,w,.12,d);
 const arena=(x,z,w,d,h,m)=>block(m,x,0,z,w,h,d);
 slab(-26,55,46,38);
 for(const k of [-1,1]){
  arena(-26+k*23,55,.34,38,5.3,wall);
  for(const j of [-1,1]){
   const X=-26+j*12.5,Z=55+k*19;
   arena(X,Z,21,.34,5.3,wall);
   piece(k>0?cyan:amber,X,y+3.7,Z,21,.55,.38);
   arena(-26+j*11,55+k*2,6,.45,1.15,steel);
   arena(-26+j*15,55+k*9,.55,5,2.48,wall);
   piece(k>0?cyan:amber,-26+j*15,y+2.33,55+k*9,.59,.29,5.03);
  }
  block(steel,-26,3.6,55+k*19,4,1.7,.36);
  arena(-26+k*4,61,.4,6,2.6,steel);
  arena(-26+k*6,68,4,.55,1.05,wall);
  for(let j=-2;j<=2;j++)piece(amber,-26+k*22.76,y+2.65,55+8*j,.16,5.3,.26);
 }
 buildings.push({x:-26,z:55,y,width:46,depth:38,kind:'arena',training:true,storeys:1});
 // Three indoor lanes, open viewing slots and a common rear gallery.
 slab(58,0,94,22);
 block(steel,58,5,0,94,.2,22.6);
 block(wall,105,4.1,0,.5,1.0,23);
 for(const side of [-1,1]){
  const Z=side*11;
  // Keep both sides open beside garage exits and arsenal entrances.
  block(steel,58.5,3.6,Z,93,1.4,.24);
  for(let i=6;i<=12;i++)block(steel,12+i*7.75,2,Z,.36,1.6,.28);
  block(steel,15,0,side*3.5,6,.98,.19);
  block(steel,15,2.1,side*3.5,6,2.9,.19);
  for(const X of [12,15,18])block(steel,X,.98,side*3.5,.12,1.12,.19);
 }
 for(let i=0;i<12;i++){
  const X=15+i*7.75;
  piece(steel,X,y+4.72,0,.24,.5,22);
  for(const Z of [-7,0,7]){
   piece(light,X,y+4.43,Z,.16,.09,2.7);
   piece(amber,X,y+.022,Z+3.18,7.4,.01,.055);
  }
 }
 buildings.push({x:58,y,z:0,width:94,depth:22,kind:'estande',training:true,storeys:1});
 // Three firing lanes, cover, backstop and slalom west of the garages.
 block(wall,105,0,0,.5,4.1,23);
 for(const s of [-1,1])block(wall,81,0,s*11,48,2,.22);
 for(const [i,x] of [26,50,95].entries()){
  piece(slate,x,y+.06,7*(i-1),.28,.12,6.5);
  block(oak,15,0,7*(i-1),.48,.91,3.2);
 }
 for(let j=-5;j<=5;j++){
  const z=j*11,x=-84+10*Math.sin(j*1.3);
  piece(mats[6],x,y-.049,z,32,.12,11.02);
  for(const s of [-1,1])block(j%2?0xd7d1b6:0xa24830,x+s*15,0,z,.6,.75,5);
  piece(trim,x,y+.016,z,.16,.008,3.5);
 }
}
function stockCostaCamp(g){
 const ids=[...ARMORY.keys()],ammo=[...new Set(supplyTypes.values())].map(t=>[...supplyTypes].find(([,v])=>v===t)[0]);
 let a=0;g.rangeWeapons=[];g.rangeAmmo=[];g.rangeTargets=[];
 campStations((x,z,h,type)=>{
  const display=(X,item,list)=>{
   const pk=spawnPickup(g,X,z,item,terrainHeight(x,z)+h);pk.onDisplay=true;list.push(pk);
  };
  if(type!=='ammo')display(x,makeWeapon(ids.shift(),RARITIES[2]),g.rangeWeapons);
  if(type==='ammo')for(const dx of [-.68,0,.68])display(x+dx,makeAmmo(ammo[a++%ammo.length]),g.rangeAmmo);
  if(type==='bench')display(x+1.16,makeAmmo(a%2?'akm':'scar'),g.rangeAmmo);
 });
 const cv=document.createElement('canvas');cv.width=320;cv.height=512;
 const c=cv.getContext('2d');c.fillStyle='#f2ead8';c.fillRect(0,0,320,512);
 c.fillStyle='#292a26';c.beginPath();c.ellipse(160,92,47,66,0,0,Math.PI*2);c.fill();
 c.beginPath();c.moveTo(57,471);c.lineTo(38,191);c.quadraticCurveTo(160,90,282,191);c.lineTo(263,471);c.fill();
 for(let i=5;i>0;i--){c.fillStyle=i%2?'#e44126':'#fef7e1';c.beginPath();c.ellipse(160,295,19*i,26*i,0,0,Math.PI*2);c.fill();}
 const map=new THREE.CanvasTexture(cv);map.encoding=THREE.sRGBEncoding;
 for(const [i,x] of [26,50,95].entries()){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(.09,1.7,1.06),new THREE.MeshStandardMaterial({map}));
  const center=7*(i-1);mesh.position.set(x,terrainHeight(x,center)+1.27,center);
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.06,.43,.08),new THREE.MeshStandardMaterial({color:0x343936}));
  leg.position.y=-1.06;mesh.add(leg);g.scene.add(mesh);g.rangeTargets.push({mesh,center});
 }
 g.practiceMarks=[['arena','ARENA · COMBATE',-26,36],['range','ARSENAL · 44 ARMAS',16,11],['garage','GARAGENS',-27,-15],['alvos','ALVOS',15,0],['pista','PISTA',-70,0]].map(([id,label,x,z])=>({id,label,x,z,y:terrainHeight(x,z)+3,color:'#ffcc63'}));
}
function costaInteriors({houses,scene,piece,slate},urban){
 const bulb=new THREE.SphereGeometry(1,8,6),lit=new THREE.MeshBasicMaterial({color:0xffedbc}),grid=new Map();
 const cell=(x,z)=>Math.floor(x/32)+512*Math.floor(z/32);
 let count=0;
 for(const b of houses)for(let i=0;i<b.storeys;i++){
  const y=b.y+3.2*i+2.69;
  for(const [x,z] of [[b.x-.8,b.z+1.8*b.f],[b.x+2.86,b.z-2.64*b.f]]){
   const k=cell(x,z);if(!grid.has(k))grid.set(k,[]);
   grid.get(k).push(new THREE.Vector3(x,y,z));count++;
   piece(slate,x,y+.28,z,.029,.48,.029);
   piece(slate,x,y+.081,z,.32,.052,.32);
   piece(lit,x,y,z,.072,.105,.072,0,0,0,bulb);
  }
 }
 for(const b of urban.buildings){
  if(!['warehouse','factory','estande','arena'].includes(b.kind))continue;
  for(const dx of b.kind==='estande'?[-43,-35,-20,0,20,38]:[0]){
   const X=b.x+dx,Y=b.y+4.2,k=cell(X,b.z);
   if(!grid.has(k))grid.set(k,[]);
   grid.get(k).push(new THREE.Vector3(X,Y,b.z));
   piece(lit,X,Y,b.z,1.9,.08,.15);
  }
 }
 const pool=Array.from({length:3},()=>new THREE.PointLight(0xffdfb0,0,8.6,2));scene.add(...pool);
 return {count,update(p){
  const near=[];
  for(const i of [-1,0,1])for(const j of [-1,0,1])for(const v of grid.get(cell(p.x,p.z)+i+512*j)||[]){
   const d=Math.hypot(v.x-p.x,v.z-p.z,(v.y-(p.y||0)-2.45)*2);
   if(d<13)near.push({d,v});
  }
  near.sort((a,b)=>a.d-b.d);
  pool.forEach((l,i)=>{const a=near[i];l.intensity=a?3.4*Math.min(1,(13-a.d)/6):0;if(a)l.position.copy(a.v);});
 }};
}
