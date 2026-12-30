// Shared layout for display furniture, item support and navigation.
const CAMP_NORTH=-3100,CAMP_SOUTH=-2980;
function campClear(x,z){return Math.abs(x)<128&&Math.min(Math.abs(z-CAMP_NORTH),Math.abs(z-CAMP_SOUTH))<86}
function rangeHit(dy,dz,damage){
 // Match the canvas bullseye and the visible rings on the 1.06 by 1.70 m board.
 if(Math.abs(dy)>.85||Math.abs(dz)>.53)return null;
 const r=Math.hypot(dz*320/1.06/19,(256-dy*512/1.7-295)/26);
 const tier=r<=1?0:r<=3?1:r<=5?2:3;
 return {name:['Centro','Anel interno','Anel externo','Lateral'][tier],damage:Math.max(1,Math.round(damage*[1,.85,.65,.4][tier]))};
}
function campStations(place){
 const visit=(x,z,h,type)=>place(x,CAMP_SOUTH+z,h,type);
 for(const s of [-1,1]){
  for(let j=0;j<25;j++)visit(s*(6+5*(j%5)),14+4*Math.floor(j/5),.88,'crate');
  for(let j=0;j<5;j++)visit(s*(6+5*j),34,.82,'ammo');
  for(const x of [5])visit(s*x,6,.78,'bench');
 }
}
function buildCostaCamp(env,buildings,shutter){
 const {piece,solid,oak,slate,trim,mats,wall}=env,y=terrainHeight(0,CAMP_SOUTH);
 function block(m,x,b,z,w,h,d){
  piece(m,x,y+b+h/2,z,w,h,d);solid(x,y+b,z,w,h,d);
 }
 const roof=mats[4].clone();roof.color.setHex(0x924633);roof.vertexColors=false;
 const light=new THREE.MeshBasicMaterial({color:0xffedc1});
 for(const side of [-1,1])for(const garage of [true,false]){
  const x=side*(garage?27:16),z=garage?CAMP_NORTH-23:CAMP_SOUTH+24,f=garage?1:-1,n=garage?7:4,w=n*7,d=garage?16:26;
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
    if(!garage)shutter(X+3.5,y,front,6.54,4.65,true);
    piece(light,X+3.5,y+5.08,z,3,.08,.25);
   }
  }
 }
 campStations((x,z,h,type)=>{
  const bench=type==='bench',w=bench?3.1:2.35;
  solid(x,y,z,w,h,1.04,{counter:true});
  for(let i=-2;i<=2;i++)piece(oak,x,y+h-.044,z+i*.21,w,.088,.2);
  for(const s of [-1,1]){
   if(bench){
    for(const f of [-1,1])piece(oak,x+s*1.13,y+.36,z+f*.22,.14,.82,.12,f*.5);
    piece(oak,x,y+.32,z,w-.16,.09,.09);
   }else{
    piece(oak,x,y+h/2,z+s*.49,w,h-.18,.075);
    piece(oak,x+s*(w/2-.06),y+h/2,z,.12,h-.15,1);
    piece(slate,x+s*.85,y+h/2,z,.066,h-.09,1.082);
    piece(type==='ammo'?0xe7ad38:0x487470,x,y+h*.47,z+s*.54,.66,.17,.026);
   }
  }
 });
 // Three firing lanes, cover, backstop and slalom west of the garages.
 block(wall,105,0,CAMP_SOUTH,.5,4.1,23);
 for(const s of [-1,1])block(wall,81,0,CAMP_SOUTH+s*11,48,2,.22);
 for(const [i,x] of [26,50,95].entries()){
  piece(slate,x,y+.06,CAMP_SOUTH+7*(i-1),.28,.12,6.5);
  block(oak,15,0,CAMP_SOUTH+7*(i-1),.48,.91,3.2);
 }
 for(let j=-5;j<=5;j++){
  const z=CAMP_NORTH+j*11,x=-84+10*Math.sin(j*1.3);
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
  if(type!=='ammo'&&ids.length)display(x,makeWeapon(ids.shift(),RARITIES[2]),g.rangeWeapons);
  if(type==='ammo')for(const dx of [-.68,0,.68])display(x+dx,makeAmmo(ammo[a++%ammo.length]),g.rangeAmmo);
  
 });
 const cv=document.createElement('canvas');cv.width=320;cv.height=512;
 const c=cv.getContext('2d');c.fillStyle='#f2ead8';c.fillRect(0,0,320,512);
 c.fillStyle='#292a26';c.beginPath();c.ellipse(160,92,47,66,0,0,Math.PI*2);c.fill();
 c.beginPath();c.moveTo(57,471);c.lineTo(38,191);c.quadraticCurveTo(160,90,282,191);c.lineTo(263,471);c.fill();
 for(let i=5;i>0;i--){c.fillStyle=i%2?'#e44126':'#fef7e1';c.beginPath();c.ellipse(160,295,19*i,26*i,0,0,Math.PI*2);c.fill();}
 const map=new THREE.CanvasTexture(cv);map.encoding=THREE.sRGBEncoding;
 for(const [i,x] of [26,50,95].entries()){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(.09,1.7,1.06),new THREE.MeshStandardMaterial({map}));
  const center=CAMP_SOUTH+7*(i-1);mesh.position.set(x,terrainHeight(x,center)+1.27,center);
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.06,.43,.08),new THREE.MeshStandardMaterial({color:0x343936}));
  leg.position.y=-1.06;mesh.add(leg);g.scene.add(mesh);g.rangeTargets.push({mesh,center});
 }
 g.practiceMarks=[['range','ARSENAL SUL · '+g.rangeWeapons.length,16,CAMP_SOUTH+11],['garage','GARAGEM NORTE',-27,CAMP_NORTH-15],['alvos','ALVOS',15,CAMP_SOUTH],['pista','PISTA',-70,CAMP_NORTH]].map(([id,label,x,z])=>({id,label,x,z,y:terrainHeight(x,z)+3,color:'#ffcc63'}));
 if(g.fieldPractice){const p=g.fieldPractice;g.practiceMarks.push({id:'fieldkit',label:'EQUIPAMENTOS · F8',x:p.x,z:p.z,y:p.y+5,color:'#efc884'});for(const v of g.vehicles.filter(v=>v.jet||v.tank))g.practiceMarks.push({id:v.id,label:v.name.toUpperCase(),x:v.group.position.x,z:v.group.position.z,y:v.group.position.y+4,color:'#efc884'});}
}
function costaInteriors({houses,scene,piece,slate,extraLights=[]},urban){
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
 for(const v of extraLights){v.wide=true;const k=cell(v.x,v.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(v);}
 const pool=Array.from({length:3},()=>new THREE.PointLight(0xffce8a,0,6.6,2));scene.add(...pool);
 return {count,update(p){
  const near=[];
  for(const i of [-1,0,1])for(const j of [-1,0,1])for(const v of grid.get(cell(p.x,p.z)+i+512*j)||[]){
   const d=Math.hypot(v.x-p.x,v.z-p.z,(v.y-(p.y||0)-2.45)*2);
   if(d<(v.wide?30:13))near.push({d:v.wide?d*.43:d,v});
  }
  near.sort((a,b)=>a.d-b.d);
  pool.forEach((l,i)=>{const a=near[i];l.intensity=a?(a.v.wide?5.2:2.35)*Math.min(1,(13-a.d)/6):0;if(a){l.position.copy(a.v);l.distance=a.v.wide?19:6.6;}});
 }};
}
