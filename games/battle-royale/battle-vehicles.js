// Original 5.2 m coastal launch. A shared hull, helm and outboard are built
// once for the match. Each boat keeps its own transform and steering state.
const CostaBoats=(()=>{
 const berths=[
  [1,-2921,-2166,3.8615],[2,-1935,-2822,3.7306],[3,-321,-3289,3.3379],
  [5,2712,-2335,2.4871],[6,3465,-780,1.5708],[7,2994,662,1.0472],
  [8,2019,1379,.7854],[9,384,1330,4.3197],[10,-892,1880,6.0214],
  [11,-2278,1313,5.6287],[12,-3301,248,5.236],[23,1636,2204,2.618]
 ];
 function craft(){
  const V=THREE.Vector3;
  const boat=new THREE.Group(),positions=[],colors=[],normals=[];
  const navy=0x16405a,orange=0xdc6329,leather=0x293239,metal=0x95a9a7,deck=0xc1c0a6,black=0x10181a;
  // Bake fixed parts into one colour mesh. Keep separate normals at the chines.
  function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
   const a=g.attributes.position,n=g.attributes.normal,tint=new THREE.Color(typeof c==='function'?0:c);
   for(let k=0;k<(g.index?.count||a.count);k++){
    const i=g.index?g.index.getX(k):k;
    if(typeof c==='function'&&k%3===0){
     const u=g.attributes.uv;
     tint.setHex(c((u.getX(i)+u.getX(g.index.getX(k+1))+u.getX(g.index.getX(k+2)))/3));
    }
    positions.push(a.getX(i),a.getY(i),a.getZ(i));
    normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(tint.r,tint.g,tint.b);
   }
   g.dispose();
  }
  function finish(name){
   const g=new THREE.BufferGeometry();
   for(const [k,values] of [['position',positions],['color',colors],['normal',normals]]){
    g.setAttribute(k,new THREE.Float32BufferAttribute(values,3));values.length=0;
   }
   const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.59,metalness:.16,side:THREE.DoubleSide}));
   mesh.name=name;mesh.receiveShadow=mesh.castShadow=true;return mesh;
  }
  const pipe=(pts,r,c,loop=false)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)),loop),Math.max(8,pts.length*3),r,8,loop),c);
  const round=(x,y,z,w,h,d,c)=>add(new THREE.SphereGeometry(1,16,10).scale(w,h,d),c,x,y,z);
  // Transverse sections from transom to stem. Keel, chine and deck follow
  // independent curves, so the bow rises while the waterline tapers.
  const sections=[[-2.14,.84,.19,-.36],[-1.3,.89,.2,-.43],[.2,.89,.2,-.42],[1,.84,.23,-.29],[1.53,.72,.29,-.13],[1.94,.5,.38,.08],[2.18,.25,.44,.27],[2.26,.025,.46,.39]];
  const rings=sections.map(([z,w,y,k])=>[[-w,y,z],[-w*.89,.5*(k+y),z],[0,k,z],[w*.89,.5*(k+y),z],[w,y,z]]);
  function panel(a,b,c,d,tint){
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.computeVertexNormals();add(g,tint);
  }
  for(let j=1;j<rings.length;j++){
   const a=rings[j-1],b=rings[j];
   for(let i=0;i<5;i++)panel(a[i],a[(i+1)%5],b[(i+1)%5],b[i],i===4?deck:navy);
  }
  const rear=rings[0];panel(rear[0],rear[1],rear[3],rear[4],navy);
  panel(rear[1],rear[2],rear[3],rear[1],navy);
  const tube=sections.map(([z,w,y])=>[w,y+.1,z]);
  const collar=tube.slice(0,-1).map(([x,y,z])=>[-x,y,z]).concat(tube.slice(-1),tube.slice(0,-1).reverse());
  // Colour uninterrupted spans of the actual mesh. A second intersecting
  // cylinder causes broken stripes whenever the buoyancy tube curves.
  const float=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(collar.map(p=>new V(...p))),144,.25,14,false);
  add(float,u=>{
   const cell=Math.floor(Math.min(u,1-u)*144);
   return [3,4,15,42,43,50,59].includes(cell)?orange:navy;
  });
  pipe(collar.map(([x,y,z])=>[x*1.225,y+.02,z*1.015+Math.max(0,z-1)*.138]),.036,black);
  for(const side of [-1,1]){
   round(.84*side,.29,-2.14,.247,.247,.27,navy);
   pipe([[-1.84,.55],[-1.18,.59],[-.48,.54],[.38,.58],[1,.56],[1.62,.63]].map(([z,y])=>[side*(z>1?.67:.88),y,z]),.018,metal);
   for(const z of [-1.79,-1.52,-1.25,.64,.84,1.04,1.24])pipe([[side*.05,.214,z],[side*.63,.214,z]],.009,leather);
   round(side*.42,.44,-.52,.31,.22,.32,leather);
   round(side*.42,.71,-.78,.31,.31,.085,navy);
   round(side*.42,.71,-.765,.275,.28,.08,leather);
   pipe([[side*.57,.35,-1.2],[side*.57,.97,-1.44],[side*.51,1.15,-1.45],[0,1.16,-1.45]],.028,metal);
  }
  // Helm, steering rim, windscreen frame, bow handle and fairlead.
  add(new THREE.CylinderGeometry(.24,.34,.66,8),deck,-.41,.54,.3);
  pipe([[-.68,.74,.29],[-.67,1.12,.38],[-.41,1.16,.4],[-.16,1.12,.38],[-.15,.74,.29]],.024,metal);
  add(new THREE.TorusGeometry(.176,.022,8,28),black,-.41,.83,-.066,.37);
  round(-.41,.83,-.066,.046,.046,.063,metal);
  pipe([[-.41,.83,-.084],[-.41,.765,.186]],.032,leather);
  for(const X of [-.505,-.349]){
   add(new THREE.CylinderGeometry(.057,.059,.026,16),metal,X,.881,.15);
   add(new THREE.CylinderGeometry(.047,.047,.026,16),black,X,.887,.15);
   pipe([[X,.904,.15],[X+.024,.904,.175]],.004,orange);
  }
  for(let a=0;a<6.25;a+=Math.PI*2/3)pipe([[-.41,.83,-.066],[-.41+.17*Math.cos(a),.83+.16*Math.sin(a),-.066+.062*Math.sin(a)]],.012,metal);
  pipe([[-.33,.67,2.07],[0,.82,2.22],[.33,.67,2.07]],.033,black);
  for(const x of [-.46,.46])round(x,.51,.79,.31,.095,.32,leather);
  round(0,.56,1.53,.34,.094,.32,leather);
  boat.add(finish('Maré 520 · casco'));
  const shield=new THREE.Mesh(new THREE.PlaneGeometry(.47,.31),new THREE.MeshStandardMaterial({color:0x59969e,roughness:.14,transparent:true,opacity:.49,side:THREE.DoubleSide,depthWrite:false}));
  shield.rotation.x=.25;shield.position.set(-.41,.945,.365);shield.name='glass';boat.add(shield);
  const shell=new THREE.LatheGeometry([[.08,.22],[.21,.26],[.24,.42],[.255,.61],[.252,.666],[.25,.71],[.228,.849],[.17,.898],[0,.92]].map(p=>new THREE.Vector2(...p)),24);
  shell.scale(1,1,1.34);
  add(shell,leather);
  add(new THREE.CylinderGeometry(.26,.262,.055,24,true).scale(1,1,1.34),orange,0,.635,0);
  for(let i=0;i<3;i++)round(0,.807-i*.035,-.306,.123,.009,.025,black);
  add(new THREE.CylinderGeometry(.12,.068,.89,12),black,0,.025,0);
  round(0,-.36,-.055,.09,.1,.21,metal);
  const motor=finish('motor');motor.position.set(0,0,-2.29);boat.add(motor);
  for(let k=0;k<3;k++){
   const a=k*2*Math.PI/3;
   add(new THREE.SphereGeometry(1,8,6).scale(.052,.114,.013),metal,.1*Math.sin(a),.1*Math.cos(a),0,0,.46,-a);
  }
  const prop=finish('hélice');prop.position.set(0,-.36,-.27);motor.add(prop);
  return boat;
 }
 // Water depth is measured from the game's interpolated seabed. In particular
 // a road bridge is a solid crossing, not a tunnel tall enough for a vessel.
 function fit(x,z,yaw,speed,steer){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  for(const f of [-2.57,-1.3,0,1.3,2.5])for(const r of [-1.05,0,1.05]){
   const u=x+s*f+c*r,v=z+c*f-s*r;
   if(Math.abs(u)>HALF_WORLD-2||Math.abs(v)>HALF_WORLD-2||arenaGroundBase(u,v)>-.68||FortzoneCoast.roadDistance(u,v)<6.3)return null;
  }
  const planing=Math.min(1,Math.abs(speed)/14);
  return {y:.036+planing*.084,pitch:-.06*planing,roll:steer*.125*planing};
 }
 // The surface and wake use the same 20 m grid interpolation. Evaluating a
 // smooth sine only at the vessel can leave the foam hovering in rough seas.
 function wave(x,z,t,rain){
  const a=Math.floor(x/20)*20,b=Math.floor(z/20)*20;
  const f=u=>Math.sin(.11*u+t),g=u=>Math.sin(.079*u-t*.83);
  return (.075+.05*rain)*(f(a)+(x-a)/20*(f(a+20)-f(a))+g(b)+(z-b)/20*(g(b+20)-g(b)));
 }
 function wake(){
  const foam=new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.DoubleSide,
   uniforms:{clock:{value:0},storm:{value:0},thrust:{value:0}},
   vertexShader:`uniform float clock,storm;varying vec2 waterPos;
    void main(){
     vec4 wp=modelMatrix*vec4(position,1.);
     vec2 a=floor(wp.xz/20.)*20.;
     vec2 freq=vec2(.11,.079),phase=vec2(clock,-clock*.83);
     vec2 rise=mix(sin(a*freq+phase),sin((a+20.)*freq+phase),(wp.xz-a)/20.);
     wp.y=(.075+.05*storm)*(rise.x+rise.y)+.017;
     waterPos=position.xz;
     gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
   fragmentShader:`uniform float clock,thrust;varying vec2 waterPos;
    float grit(vec2 p){
     return fract(sin(dot(p,vec2(21.3,41.9)))*15789.31);
    }
    void main(){
     float x=abs(waterPos.x),z=waterPos.y;
     float s=abs(thrust),back=thrust<0.?z:-z;
     float edge=length(vec2(x,max(0.,abs(z+.21)-1.41)))-1.08;
     float shade=1.-smoothstep(-.30,.59,edge);
     float grain=grit(floor(vec2(x*38.,(z+clock*thrust*6.)*25.)));
     float ring=1.-smoothstep(.015,.22,abs(edge+.067*sin(z*7.-clock*2.4)+.08*grain));
     float drift=back-1.5;
     float trail=smoothstep(-.9,.6,drift)*(1.-smoothstep(.9,2.1+8.8*s,drift));
     float crest=x-1.07-.31*drift+.105*sin(3.7*drift-clock*4.);
     float curl=1.-smoothstep(.01,.56+.046*max(drift,0.),abs(crest));
     float churn=1.-smoothstep(.04,.64+.16*max(drift,0.),x);
     float bubbles=clamp(ring*(.26+.36*s)+trail*(curl+.57*churn)*s,0.,1.)*(.32+.68*grain);
     float alpha=shade*.17+bubbles*.42;
     if(alpha<.01)discard;
     gl_FragColor=vec4(mix(vec3(.013,.074,.087),vec3(.79,.95,.94),min(1.,bubbles*1.74)),min(.48,alpha));
    }`
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(11.5,27,6,24).rotateX(-Math.PI/2),foam);
  mesh.name='Maré 520 · esteira';mesh.renderOrder=1;return mesh;
 }
 function spawn(gameRef,vehicles,pose,register){
  const template=craft();
  const list=ACTIVE_MAP.world?CITIES.filter(c=>c.berth).map(c=>[c.id,...c.berth]):berths;
  for(let [city,x,z,yaw] of list){
   const index=vehicles.length,group=new THREE.Group(),model=template.clone(true);
   group.add(model);
   const v={id:'mare520',name:'Lancha Maré 520',watercraft:true,index,city,group,model,
    collider:{vehicleId:index},wheels:[],motor:model.getObjectByName('motor'),prop:model.getObjectByName('hélice'),
    width:2.3,length:5.2,height:1.46,seats:5,hz:56,layout:[[-.42,.54,-.52],[.42,.54,-.52],[-.46,.52,.79],[.46,.52,.79],[0,.58,1.53]],open:true,speed:0,steer:0,fuel:100,driver:null,passenger:null,
    home:{x,z}};
   v.wake=wake();group.add(v.wake);
   let support=fit(x,z,yaw,0,0);
   if(!support&&ACTIVE_MAP.world)for(let i=1;i<90&&!support;i++){const a=i*2.4,r=i*1.1,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;support=fit(X,Z,yaw,0,0);if(support){x=X;z=Z;v.home={x,z};}}
   if(!support&&ACTIVE_MAP.world)continue;
   if(!support&&activeMapId==='costa'){
    // Shoreline moved. Find a tested berth near the closest river bank or natural lake.
    const sites=Costa32.lakes.map(l=>({x:l.x,z:l.z-l.d*.60}));
    for(let i=-13500;i<=13500;i+=410){
     sites.push({x:i,z:Costa32.streamZ(i)+55},{x:i,z:Costa32.streamZ(i)-55});
     if(i>-3600)sites.push({x:Costa32.forkX(i)+46,z:i})
    }
    const d=a=>Math.hypot(a.x-x,a.z-z);
    for(const q of sites.sort((a,b)=>d(a)-d(b))){
     if(Costa32.distance(q.x,q.z)<25||vehicles.some(u=>u.watercraft&&Math.hypot(u.home.x-q.x,u.home.z-q.z)<65))continue;
     const floor=fit(q.x,q.z,yaw,0,0);if(!floor)continue;
     if(nearbyColliders(gameRef.worldColliders,q.x,q.z,6).some(b=>!b.removed&&q.x>b.minX-4&&q.x<b.maxX+4&&q.z>b.minZ-4&&q.z<b.maxZ+4&&b.top>-.65))continue;
     support=floor;x=q.x;z=q.z;v.home={x,z};break
    }
   }
   if(!support)throw Error('Fundeio sem profundidade em Costa Boreal · '+city);
   pose(v,x,z,yaw,support);gameRef.scene.add(group);gameRef.worldColliders.push(v.collider);vehicles.push(v);register(v);
  }
 }
 return {spawn,fit,wave};
})();

// Original JARVIS driving integration. Vehicle meshes: Kenney Car Kit (CC0).
const BattleVehicles=(()=>{
 const roster=[...FleetArt.imports.map(([id,name])=>[id,name,5.3]),['field-tank','Tanque de guerra',9],['field-jet','Jato de combate',15],['field-helicopter','Helicóptero de guerra',15],['field-airplane','Avião de transporte',15]];
 const templates=new Map();
 // Se um modelo do pacote nao carregar, entra outro que tenha carregado.
 const have=id=>templates.has(id)?id:templates.keys().next().value;
 // Cores de rua. O carro de cada vaga e sempre o mesmo em todos os aparelhos.
 const CORES=[0xe9eae6,0x9da3a8,0x23272b,0x23415f,0x9c2620,0x3e5a45,0xc9b48c,0x6f7c86,0x7d3b22,0xd9a62e,0x4c7f93,0xf3f1ea];
 let ready;
 function preload(){
  if(ready)return ready;
  ready=(async()=>{
   await FleetArt.load();
   for(const t of await FleetArt.imported())templates.set(t.id,t);
   return templates;
  })().catch(e=>{ready=null;templates.clear();throw e;});
  return ready;
 }
 const ground=(x,z,y=Infinity)=>groundAt(x,z,y);
 const baseGround=(x,z)=>activeMapId==='classic'?terrainHeight(x,z):arenaGroundBase(x,z);
 function samples(v,x,z,yaw){
  const fX=Math.sin(yaw),fZ=Math.cos(yaw),rX=Math.cos(yaw),rZ=-Math.sin(yaw),l=v.length*.34,w=v.width*.35;
  return [[0,0],[l,w],[l,-w],[-l,w],[-l,-w]].map(([a,b])=>({x:x+fX*a+rX*b,z:z+fZ*a+rZ*b}));
 }
 function steerLoad(v){return (v.steer||0)*Math.min(.068,v.speed*v.speed*.00017);}
 function tyreStep(v){return Math.min(.56,Math.max(.26,(v.wheels?.[0]?.radius||.35)*1.14));}
 function rockBlocks(v,a,x,z,yaw,y,fit){
  const c=Math.cos(yaw),s=Math.sin(yaw),w=v.width*.485,l=v.length*.49;
  // Query an oriented hull instead of the empty corners of the rock bounds.
  for(let i=-3;i<=3;i++)for(let j=-6;j<=6;j++){
   const u=i*w/3,t=j*l/6,X=x+c*u+s*t,Z=z-s*u+c*t;
   if(X<a.minX||X>a.maxX||Z<a.minZ||Z>a.maxZ)continue;
   const feet=y-Math.tan(fit?.pitch||0)*t+Math.tan(fit?.roll||0)*u;
   if(a.bottom>feet+v.height)continue;
   const h=a.surfaceY(X,Z);
   if(h>feet+.12&&h>baseGround(X,Z)+tyreStep(v))return true;
  }
  return false;
 }
 function footprint(v,x,z,yaw,y,colliders,fit=null){
  const r=Math.max(.55,v.width*.49),fX=Math.sin(yaw),fZ=Math.cos(yaw);
  if(Math.abs(x)+v.length/2>HALF_WORLD-1||Math.abs(z)+v.length/2>HALF_WORLD-1)return false;
  const checked=new Set();
  for(const d of [-v.length*.36,0,v.length*.36]){
   const sx=x+fX*d,sz=z+fZ*d;
   const feet=y-(fit?Math.tan(fit.pitch)*d:0);
   if(activeMapId==='serra'&&BattleAssets.walkContacts(sx,sz,feet,r,v.height).size)return false;
   for(const a of nearbyColliders(colliders,sx,sz,r)){if(a.coastRock||a.mineRoof){
    if(!checked.has(a)&&circleRectOverlapXZ(sx,sz,r,a)){checked.add(a);if(rockBlocks(v,a,x,z,yaw,y,fit))return false;}
    continue;
   }
   if(a===v.collider||a.removed||a.supportOnly||feet>=a.top-.08||Number.isFinite(a.bottom)&&feet+v.height<a.bottom)continue;if(circleRectOverlapXZ(sx,sz,r,a))return false;}
  }
  return true;
 }
 // Axle-relative support. Do not compare every wheel with the old chassis center.
 function fitTerrain(v,h,prior,spawn=false){
  if(h.some(y=>!Number.isFinite(y)||(spawn&&y<.45)))return null;
  const wet=!spawn&&Math.min(...h)<.06&&Math.max(...h)<1.45;
  // A flooded land car uses a slow recovery mode instead of a hard depth wall.
  if(wet)h=h.map(y=>Math.max(-.82,y));
  const [center,fr,fl,br,bl]=h;
  const front=(fr+fl)/2,back=(br+bl)/2,right=(fr+br)/2,left=(fl+bl)/2;
  const longitudinal=(front-back)/(v.length*.68),lateral=(right-left)/(v.width*.7);
  const pitch=clamp(-Math.atan(longitudinal),wet?-.72:-1.57,wet?.72:1.57),roll=clamp(Math.atan(lateral),wet?-.64:-1.57,wet?.64:1.57);
  if(Math.abs(pitch)>(spawn?.30:.95)||Math.abs(roll)>(spawn?.30:.87))return null;
  const tolerance=spawn?.65:.85;
  if(!wet&&(Math.abs((front+back)/2-center)>tolerance||Math.abs((right+left)/2-center)>tolerance))return null;
  if(!spawn&&!wet&&(center>prior+.65||center<prior-1.1))return null;
  // Keep the bottom of the chassis above the sampled ground at each axle.
  const y=Math.max(center,(front+back)/2,(right+left)/2)+.045;
  const travel=Math.min(.23,v.width*.11);
  const deflection=[fr,fl,br,bl].map((h,i)=>clamp(h-y+.045+(i<2?1:-1)*Math.tan(pitch)*v.length*.34-(i%2?-1:1)*Math.tan(roll)*v.width*.35,-travel,travel));
  return {y,pitch,roll,deflection,wet};
 }
 function groundFit(v,x,z,yaw,prior,spawn=false){
  if(v.watercraft)return CostaBoats.fit(x,z,yaw,v.speed,v.steer);
  const points=samples(v,x,z,yaw),pitch=spawn?0:v.model.rotation.x,roll=spawn?0:v.model.rotation.z;
  const dz=-Math.tan(pitch)*v.length*.34,dx=Math.tan(roll)*v.width*.35;
  const offsets=[0,dz+dx,dz-dx,-dz+dx,-dz-dx];
  const heights=points.map((p,i)=>{
   let y=!spawn&&activeMapId!=='classic'?arenaActorGround(p.x,p.z,prior):baseGround(p.x,p.z);
   if(!spawn&&activeMapId==='serra')for(const scan of BattleAssets.scans){
    if(scan.decorative)continue;
    y=Math.max(y,BattleAssets.walkSurface(scan,p.x,p.z,prior+offsets[i]+.35));
   }
   if(!spawn)for(const a of nearbyColliders(game.worldColliders,p.x,p.z)){
    if((!a.supportOnly&&!a.coastRock&&!a.mineRoof)||a===v.collider||p.x<a.minX||p.x>a.maxX||p.z<a.minZ||p.z>a.maxZ)continue;
    const top=coastContact(a,p.x,p.z);
    if(a.bridgeDeck)continue;if(a.coastRock&&top-y>tyreStep(v))continue;
    if(top<=prior+offsets[i]+.85)y=Math.max(y,top);
   }
   return y;
  });
  return fitTerrain(v,heights,prior,spawn);
 }
 function updateCollider(v){
  const hX=Math.abs(Math.cos(v.yaw))*v.width/2+Math.abs(Math.sin(v.yaw))*v.length/2,hZ=Math.abs(Math.sin(v.yaw))*v.width/2+Math.abs(Math.cos(v.yaw))*v.length/2;
  Object.assign(v.collider,{minX:v.group.position.x-hX,maxX:v.group.position.x+hX,minZ:v.group.position.z-hZ,maxZ:v.group.position.z+hZ,bottom:v.group.position.y-(v.watercraft?.52:0),top:v.group.position.y+v.height});
 }
 function setPose(v,x,z,yaw,fit,distance=0,steer=0){
  const turn=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw));if(v.tank)Expedition.motion(v,0,distance,turn);v.group.position.set(x,fit.y,z);if(v.harvest)v.harvest.cy=fit.y+v.height*.5;v.yaw=yaw;v.group.rotation.y=yaw;v.contact=fit;
  if(!distance||v.watercraft||v.airborne){v.model.rotation.x=fit.pitch;v.model.rotation.z=fit.roll;}v.steer=steer;if(v.lodModel)v.lodModel.rotation.copy(v.model.rotation);
  if(v.watercraft){
   v.motor.rotation.y=-steer*.46;v.prop.rotation.z=(v.prop.rotation.z-distance*6)%(2*Math.PI);
  }
  for(const w of v.wheels){w.spin-=distance/w.radius;const turn=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),w.front?steer*.42:0);const spin=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),w.spin);w.node.quaternion.copy(turn).multiply(w.rest).multiply(spin);}
  updateCollider(v);
 }
 function instantiate(id,index,city){
  const t=templates.get(id);if(!t)throw Error('Veículo não carregado: '+id);
  const group=new THREE.Group(),model=t.model.clone(true);group.add(model);model.updateMatrixWorld(true);
  const cor=CORES[(Math.imul(index+3,0x9E3779B1)>>>16)%CORES.length];model.traverse(o=>{if(o.isMesh)o.material=FleetArt.pinta(o.material,cor)||o.material;});
  const wheels=[];model.traverse(node=>{if(node.name.includes('_')&&node.userData.sharedBattleGeometry&&t.layout||!/^wheel/i.test(node.name)||/wheel-back$/.test(node.name))return;const b=new THREE.Box3().setFromObject(node),s=b.getSize(new THREE.Vector3());wheels.push({node,baseY:node.position.y,rest:node.quaternion.clone(),front:/front/i.test(node.name),radius:node.userData.r||Math.max(.15,Math.max(s.y,s.z)/2),spin:0});});
  const collider={vehicleId:index};return {...t,id,index,city,group,model,wheels,collider,yaw:0,speed:0,steer:0,fuel:100,driver:null,passenger:null};
 }
 // Service areas are placed beside the road, with an open driveway leading to the pumps.
 function buildFuelStations(g){
  if(true&&g.world?.urban){
   g.fuelStations.push(...g.world.urban.stations);
   return;
  }
  const roads=g.world?.roads?.length?g.world.roads:CITIES.flatMap((a,i)=>i+1<CITIES.length?[{a,b:CITIES[i+1]}]:[]);
  const groundHeight=(x,z)=>baseGround(x,z),stations=g.fuelStations;
  const material=new Map(),geometry=new THREE.BoxGeometry(1,1,1);
  const mat=color=>{if(!material.has(color))material.set(color,new THREE.MeshLambertMaterial({color}));return material.get(color);};
  const distance=(x,z,r)=>{const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=Math.max(0,Math.min(1,((x-r.a.x)*dx+(z-r.a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-r.a.x-t*dx,z-r.a.z-t*dz);};
  function site(x,z,angle,road,offset){
   const y=groundHeight(x,z);
   if(!Number.isFinite(y)||y<1||Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-25||stations.some(s=>Math.hypot(s.x-x,s.z-z)<50))return null;
   if(true&&g.world.houses.some(h=>Math.hypot(h.x-x,h.z-z)<36))return null;
   if(roads.some(r=>distance(x,z,r)<15))return null;
   // The forecourt must fit without swallowing a building, vehicle, or tree.
   if(g.worldColliders.some(a=>!a.removed&&a.minX<x+12&&a.maxX>x-12&&a.minZ<z+12&&a.maxZ>z-12&&a.top>y+.35))return null;
   for(const dx of [-10,0,10])for(const dz of [-10,0,10]){
    const sx=x+dx,sz=z+dz;if(Math.abs(groundHeight(sx,sz)-y)>.9)return null;
    if(activeMapId==='serra'&&BattleAssets.walkContacts(sx,sz,groundHeight(sx,sz),2.5,4).size)return null;
   }
   return {x,z,y,angle,road,offset};
  }
  for(const city of CITIES){
   const candidates=[];
   for(const r of roads){
    const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,len=Math.hypot(dx,dz);if(len<45)continue;
    const cx=dx/len,cz=dz/len,projection=((city.x-r.a.x)*cx+(city.z-r.a.z)*cz);
    for(const delta of [45,-45,65,-65,85,-85,105,-105,125,-125,160,-160,210,-210,280,-280,350,-350,450,-450,600,-600,750,-750]){
     const t=Math.max(20,Math.min(len-20,projection+delta)),rx=r.a.x+cx*t,rz=r.a.z+cz*t;
     for(const side of [-1,1]){const x=rx-cz*side*22,z=rz+cx*side*22;candidates.push({x,z,angle:Math.atan2(-cz*side,cx*side),road:{x:rx,z:rz},offset:22,score:Math.hypot(x-city.x,z-city.z)});}
    }
   }
   candidates.sort((a,b)=>a.score-b.score);
   let s=null;for(const c of candidates){s=site(c.x,c.z,c.angle,c.road,c.offset);if(s)break;}
   if(!s){
    // Classic has no generated intercity pavement. A short paved access joins the nearest open route.
    for(let radius=24;radius<=180&&!s;radius+=8)for(let i=0;i<24&&!s;i++){
     const angle=i*Math.PI/12,x=city.x+Math.sin(angle)*radius,z=city.z+Math.cos(angle)*radius;
     s=site(x,z,angle,{x:x-Math.sin(angle)*22,z:z-Math.cos(angle)*22},22);
    }
   }
   if(!s)throw Error('Sem terreno livre para posto de combustível: '+city.name);
   const {x,z,y,angle,offset}=s,group=new THREE.Group();group.name='battle-fuel-station-model';group.position.set(x,y,z);group.rotation.y=angle;g.scene.add(group);
   const world=(lx,lz)=>({x:x+Math.cos(angle)*lx+Math.sin(angle)*lz,z:z-Math.sin(angle)*lx+Math.cos(angle)*lz});
   function box(lx,ly,lz,w,h,d,color,solid=false){
    const mesh=new THREE.Mesh(geometry,mat(color));mesh.position.set(lx,ly,lz);mesh.scale.set(w,h,d);group.add(mesh);
    if(solid){const p=world(lx,lz),hx=(Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*d)/2,hz=(Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*d)/2;g.worldColliders.push({minX:p.x-hx,maxX:p.x+hx,minZ:p.z-hz,maxZ:p.z+hz,bottom:y+ly-h/2,top:y+ly+h/2,station:true});}
   }
   // Thin pavement follows the terrain, so no raised slab traps a car.
   function pavement(lx,lz,w,d,color){
    const geo=new THREE.PlaneGeometry(w,d,Math.ceil(w),Math.ceil(d));geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position;for(let i=0;i<p.count;i++){const q=world(lx+p.getX(i),lz+p.getZ(i));p.setY(i,groundHeight(q.x,q.z)-y+.045);}
    geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat(color));m.position.set(lx,0,lz);group.add(m);
   }
   pavement(0,0,20,18,0x51565a);pavement(0,-(offset+8)/2,8,offset-8,0x51565a);
   box(0,4.8,-1,14,.4,10,0xb63235,true);box(0,4.52,-1,13.7,.12,9.7,0xf0eee6);
   for(const lx of [-6,6])for(const lz of [-5,3])box(lx,2.2,lz,.35,4.4,.35,0xe0dfd6,true);
   s.pumps=[];
   for(const lx of [-3,3]){box(lx,.12,0,1.8,.24,1.6,0xc2bfb1);box(lx,1,0,.75,1.8,.65,0xe6e5dc,true);box(lx,1.65,0,.79,.5,.69,0xbd3438);box(lx,1.35,-.34,.48,.28,.035,0x233f50);box(lx+.48,.95,0,.08,1.25,.1,0x25282a);s.pumps.push(world(lx,0));}
   box(0,1.6,6.8,7,3.2,3.2,0xd6cfb8,true);box(0,3.25,6.8,7.4,.25,3.6,0x833a35);box(-2,1.7,5.17,1.6,1.1,.06,0x4d8298);box(2,1.2,5.17,1.1,2.2,.06,0x3b545b);
   stations.push(s);const sign=addBattleLocationLabel(g.scene,'Posto de combustível',x,z,5.5);sign.name='battle-fuel-station';sign.scale.set(15,2.8,1);
  }
 }
 // Metros livres a frente do carro nesta direcao. Um carro que nasce de cara
 // para a parede parece quebrado: o jogador entra, acelera e ele nao anda.
 function folga(v,x,z,yaw,y,colliders,ate=15){
  let prior=y;
  for(let d=2.5;d<=ate;d+=2.5){
   const X=x+Math.sin(yaw)*d,Z=z+Math.cos(yaw)*d,s=groundFit(v,X,Z,yaw,prior,true);
   if(!s||Math.abs(s.y-prior)>1.1||!footprint(v,X,Z,yaw,s.y,colliders,s))return d-2.5;
   prior=s.y;
  }
  return ate;
 }
 // Seed-independent parking. Keep the town pairs and locate the backcountry
 // fleet using actual tree colliders. A glider needs a clear takeoff corridor.
 function outskirts(g,vehicles,register){
  const themed=!!ACTIVE_MAP.world,k8=WORLD_SIZE/8000,extra=themed?(WORLD_SIZE>2500?13:0):20,spread=themed?55:85;
  // Na floresta, o que passa entre arvore: os altos e os compactos.
  const trees=g.worldColliders.filter(a=>a.tree),catalog=['offroad25','suv25','hatch25','offroad25','sedan25','suv25','van25'].map(have);
  let cursor=0;
  for(let k=0;k<extra;k++){
   if(!trees.length)return;
   const v=instantiate(catalog[k%catalog.length],vehicles.length,-1);
   let found=false;
   for(let j=0;j<(themed?900:6000)&&!found;j++){
    const tree=trees[(k*1511+j*29)%trees.length],yaw=(k*9+j)*2.39996;
    const x=(tree.minX+tree.maxX)*.5+Math.sin(yaw)*5;
    const z=(tree.minZ+tree.maxZ)*.5+Math.cos(yaw)*5;
    if(CITIES.some(c=>Math.hypot(c.x-x,c.z-z)<(themed?115:190))||vehicles.some(o=>Math.hypot(x-o.group.position.x,z-o.group.position.z)<spread))continue;
    const fit=groundFit(v,x,z,yaw,0,true);
    if(!fit||!footprint(v,x,z,yaw,fit.y,g.worldColliders,fit))continue;
    let safe=true,prior=fit.y;
    for(let d=1;d<=9;d++){
     const X=x+Math.sin(yaw)*d,Z=z+Math.cos(yaw)*d,s=groundFit(v,X,Z,yaw,prior,true);
     if(!s||Math.abs(s.y-prior)>.58||!footprint(v,X,Z,yaw,s.y,g.worldColliders,s)){safe=false;break;}
     prior=s.y;
    }
    if(!safe)continue;
    v.site='floresta';setPose(v,x,z,yaw,fit);g.scene.add(v.group);g.worldColliders.push(v.collider);vehicles.push(v);register(v);found=true;
   }
   if(!found&&!themed)throw Error('Sem clareira para '+v.id+' '+k);
  }
 }
 function spawnAll(gameRef){
  const vehicles=[];gameRef.fuelStations=[];
  function register(v){
   v.occupants=Array(v.seats).fill(null);v.hz??=55;v.tyres=0;v.lamps=false;v.events=0;
   v.doors=v.model.children.filter(o=>/^door/.test(o.name));
   v.rotors=v.model.children.filter(o=>o.name.startsWith('propeller'));
   v.harvest={kind:'car',aabb:v.collider,collider:v.collider,meshes:[v.group],hp:v.maxHp||(v.amphibious?650:250),material:'metal',yield:10,cy:v.group.position.y+v.height*.5,onDestroy(){
    if(friendBattle?.role!=='guest')for(const item of v.cargo253||[])if(item)spawnPickup(game,v.group.position.x,v.group.position.z,item,v.group.position.y+.2);
    if(v.jet||v.tank||v.helicopter){const q=v.group.position;FZ2FX.explosion(q.x,q.y+1,q.z,8);AudioSys.play('grenadeBlast',q);}v.cargo253=[];FZ2Destroy.burn(v);FZ2Modes.wreck(v);
    for(const person of [...v.occupants])if(person)leave(person,true);
    v.destroyed=true;v.speed=0;v.group.visible=false;v.filling=v.boost=false;
   }};
   gameRef.harvestables.push(v.harvest);
  }
  if(FZ311War.isActive(gameRef)){FieldKit.spawnSpecial(gameRef,vehicles,{register,setPose,groundFit,footprint});return vehicles;}
  const byRegion={
   town:['sedan25','hatch25','coupe25','suv25'],
   village:['hatch25','offroad25','sedan25','van25'],
   military:['offroad25','suv25','van25'],
   harbor:['van25','suv25','sedan25'],
   dockyard:['van25','offroad25','hatch25'],
   mill:['offroad25','van25','suv25'],
   observatory:['suv25','offroad25','coupe25'],
   factory:['van25','suv25','hatch25'],
   shipyard:['sedan25','van25','offroad25']};
  for(const k in byRegion)byRegion[k]=byRegion[k].map(have);
  const first=['sedan25','hatch25','suv25','van25','coupe25','offroad25'].map(have);
  for(const [cityIndex,city]of CITIES.entries()){
   const pair=[];for(let j=0;j<(cityIndex>=26?2:4);j++){
    let wanted;{
     const options=byRegion[city.type]||first;
     wanted=!j&&first[cityIndex]?first[cityIndex]:options[(cityIndex+j)%options.length];
     if(pair.includes(wanted))wanted=options.find(id=>!pair.includes(id))||first.find(id=>!pair.includes(id))||wanted;
    }
    pair.push(wanted);
    const v=instantiate(wanted,vehicles.length,cityIndex);let found=false,melhor=null;
    for(let radius=ACTIVE_MAP.world?6:8;radius<=Math.max(ACTIVE_MAP.world?115:70,city.r+35)&&!found;radius+=4){
     for(let i=0;i<36&&!found;i++){
      const angle=(i+j*13+cityIndex*3)*Math.PI/18,x=city.x+Math.cos(angle)*radius,z=city.z+Math.sin(angle)*radius,yaw=angle+Math.PI/2;
      // Colados, um carro prende o outro.
      if(gameRef.mapId==='industrial'&&x>219&&z>-265&&z<10)continue; // preserve the runway
      if(vehicles.some(o=>Math.hypot(x-o.group.position.x,z-o.group.position.z)<14))continue;
      const fit=groundFit(v,x,z,yaw,0,true);
      if(!fit||!footprint(v,x,z,yaw,fit.y,gameRef.worldColliders,fit))continue;
      // Os dois sentidos da vaga: fica o que tiver saida.
      for(const lado of [yaw,yaw+Math.PI]){
       const f2=lado===yaw?fit:groundFit(v,x,z,lado,0,true);if(!f2)continue;
       const livre=folga(v,x,z,lado,f2.y,gameRef.worldColliders);
       if(livre>(melhor?.livre??0))melhor={x,z,yaw:lado,fit:f2,livre};
       if(livre>=15){found=true;break;}
      }
     }
    }
    if(melhor){setPose(v,melhor.x,melhor.z,melhor.yaw,melhor.fit);gameRef.scene.add(v.group);gameRef.worldColliders.push(v.collider);vehicles.push(v);}
    else{if(!ACTIVE_MAP.world&&cityIndex<26)throw Error('Sem vaga segura para veículo na cidade '+cityIndex);disposeScene(v.group);continue;}
    register(v);
   }
  }
  if(gameRef.training){
   // One bay per road model, facing the central apron.
   for(const [i,id] of first.entries()){
    const v=instantiate(id,vehicles.length,0);
    {
     const x=-27+(i-2.5)*7,z=CAMP_NORTH-23;
     const fit=groundFit(v,x,z,0,0,true);
     if(!fit||!footprint(v,x,z,0,fit.y,gameRef.worldColliders,fit))continue;
     setPose(v,x,z,0,fit);gameRef.scene.add(v.group);gameRef.worldColliders.push(v.collider);
     vehicles.push(v);register(v);(gameRef.trainingCars??=[]).push(v);
    }
   }
  }
  buildFuelStations(gameRef);
  if(true){outskirts(gameRef,vehicles,register);CostaBoats.spawn(gameRef,vehicles,setPose,register);}
  FieldKit.spawnSpecial(gameRef,vehicles,{register,setPose,groundFit,footprint});
  gameRef.spawnCar=(x,z)=>{const v=instantiate(first[0],vehicles.length,0),fit=groundFit(v,x,z,0,0,true);if(!fit||!footprint(v,x,z,0,fit.y,gameRef.worldColliders,fit))return;setPose(v,x,z,0,fit);gameRef.scene.add(v.group);gameRef.worldColliders.push(v.collider);vehicles.push(v);register(v);prepareWorldCollisionIndex(gameRef.worldColliders);return v;};return vehicles;
 }
 function current(p){const v=Number.isInteger(p.vehicleId)&&p.vehicleId>=0?game?.vehicles?.[p.vehicleId]:null;return v&&!v.destroyed?v:null;}
 function nearby(p,availableOnly=false){
  if((p.vehicleExitUntil||0)>performance.now())return null;
  let best=null,bestD=Infinity;
  for(const v of game?.vehicles||[]){if(v.destroyed||v.warTeam!=null&&p.team!==v.warTeam||availableOnly&&(Math.abs(v.speed)>2.5||!v.occupants.includes(null)))continue;const d=Math.hypot(v.group.position.x-p.pos.x,v.group.position.z-p.pos.z);if(d<Math.max(v.length/2,v.width/2)+1.9&&d<bestD&&Math.abs(v.group.position.y-p.pos.y)<2){best=v;bestD=d;}}
  return best;
 }
 function seatPosition(v,p){
  if(v.layout)return v.model.localToWorld(new THREE.Vector3(...v.layout[p.vehicleSeat]).add(new THREE.Vector3(0,-.74,0)));
  if(v.watercraft)return v.model.localToWorld(new THREE.Vector3(p.vehicleSeat===0?-.42:.42,-.1,-.52));
  const driver=p.vehicleSeat===0,x=(v.seats===1?0:(driver?-.19:.19)*v.width),z=v.heavy?v.length*.24:v.open?-v.length*.10:v.length*.08;
  const seatY=v.open?Math.max(.42,v.height*.35):Math.max(.55,v.height*.38);
  return v.group.localToWorld(new THREE.Vector3(x,seatY-.74,z));
 }
 function sync(p,v){
  if(v.jet||v.tank||v.helicopter)p.mesh.visible=false;
  p.pos.copy(seatPosition(v,p));p.vy=0;p.onGround=true;p.crouching=false;
  p.prone=false;p.radius=.5;p.mesh.position.copy(p.pos);p.mesh.rotation.set(0,v.yaw,0);p.mesh.scale.setScalar(.82);p.height=1.38;
  const cast=p.visualItem()?.kind==='heal';p.char.gunMount.visible=cast;p.shadow.visible=false;
  if(p.char.seatPose)p.char.seatPose(v.steer);
  else if(p.char.legL){p.char.legL.rotation.x=-1.3;p.char.legR.rotation.x=-1.3;p.char.armL.rotation.x=-1.0;p.char.armR.rotation.x=-1.0;p.char.animate?.({seated:true,steer:v.steer,phase:'playing',heldKind:cast?'heal':null,passenger:p.vehicleSeat>0});}
 }
 function engage(v,p,seat){
  if(v.warTeam!=null&&p.team!==v.warTeam)return false;
  if(!Number.isInteger(seat)||seat<0||seat>=v.seats||v.occupants[seat]||v.destroyed||!p.alive||p.phase!=='playing')return false;
  const old=current(p);
  if(old&&old!==v||!old&&Math.abs(v.speed)>2.5)return false;
  if(old&&p.vehicleSeat===0&&(Math.abs(v.speed)>2.5||v.airborne))return false;
  if(old)release(v,p);
  else p.vehicleFirstPerson=false;
  p.vehicleId=v.index;p.vehicleSeat=seat;v.occupants[seat]=p;
  v.driver=v.occupants[0];v.passenger=v.occupants[1]||null;
  if(p===game.player){game.camYaw=v.yaw;input.boostOn=false;}v.heading=v.yaw;
  if(!old)door(v,seat);
  if(seat===0)signal(v,'start');
  sync(p,v);return true;
 }
 function release(v,p){
  if(p.vehicleSeat===0){v.draining=false;v.filling=false;v.boost=false;v.speed=0;v.driver=null;signal(v,'stop');}
  if(v.occupants[p.vehicleSeat]===p)v.occupants[p.vehicleSeat]=null;
  v.passenger=v.occupants[1]||null;
 }
 function enter(p,v,mode='auto'){
  if(current(p)||v.destroyed)return false;
  if(mode==='auto')return engage(v,p,v.occupants.indexOf(null));
  if(mode==='driver')return engage(v,p,0);
  let best=-1,d=Infinity;
  for(let i=1;i<v.seats;i++)if(!v.occupants[i]){
   const d2=seatPosition(v,{vehicleSeat:i}).distanceToSquared(p.pos);
   if(d2<d){best=i;d=d2;}
  }
  return engage(v,p,best);
 }
 function door(v,index){
  const t=performance.now();v.doorAt=t;v.doorSeat=index;
  const pos=v.layout?.[index];
  if(!pos||!v.doors.length)return;
  const wing=v.doors.filter(o=>o.userData.side===Math.sign(pos[0])).sort((a,b)=>Math.abs(a.position.z-pos[2]-.5)-Math.abs(b.position.z-pos[2]-.5))[0];
  if(wing)wing.userData.start=t;
  AudioSys.fleet('door',v.group.position);
 }
 // The vehicle collider is world-aligned: a rotated long car may extend
 // well beyond its local half-width. Exit beyond the actual collision box.
 function exitPoint(p,v,force=false){
  const center=v.group.position,a=v.collider,r=p.radius,clearance=r+.35;
  const colliders=frameCollisionList(game.worldColliders);
  const free=(x,z,y)=>Number.isFinite(y)&&y>=(v.watercraft?-1.12:-1.12)&&Math.abs(x)<HALF_WORLD-r-1&&Math.abs(z)<HALF_WORLD-r-1&&
   !BattleAssets.blockedAt(x,z,y,r+.06,2)&&
   !nearbyColliders(colliders,x,z,r+.06).some(b=>!b.supportOnly&&y<b.top-.2&&(!Number.isFinite(b.bottom)||y+2>=b.bottom)&&circleRectOverlapXZ(x,z,r+.06,b));
  const directions=[-1,1].map(side=>v.yaw+side*Math.PI/2).concat([v.yaw+Math.PI,v.yaw]);
  for(let i=0;i<16;i++)directions.push(v.yaw+i*Math.PI/8);
  for(const extra of (force?[0,.5,1,2,4,7,12]:[0,.5,1,2,3.5])){
   for(const angle of directions){
    const dx=Math.sin(angle),dz=Math.cos(angle);
    const tx=Math.abs(dx)<1e-8?Infinity:((dx>0?a.maxX-center.x:center.x-a.minX)+clearance)/Math.abs(dx);
    const tz=Math.abs(dz)<1e-8?Infinity:((dz>0?a.maxZ-center.z:center.z-a.minZ)+clearance)/Math.abs(dz);
    const d=Math.min(tx,tz)+extra,x=center.x+dx*d,z=center.z+dz*d,y=ground(x,z,center.y+.6);
    if(Math.abs(y-center.y)>(force?3:1.6)||!free(x,z,y))continue;
    // The complete character capsule must be outside the car even if it is
    // currently below or above a portion of the vehicle collider.
    if(circleRectOverlapXZ(x,z,r+.15,a))continue;
    // Reject enclosed pockets: verify a short walking path away from the car.
    let escape=true;
    for(const step of [.25,.5,.75]){
     const nx=x+dx*step,nz=z+dz*step,ny=ground(nx,nz,y);
     if(Math.abs(ny-y)>.6||!free(nx,nz,ny)){escape=false;break;}
    }
    if(escape)return {x,y,z};
   }
  }
  return null;
 }
 function restoreOnFoot(p){
  p.vehicleId=-1;p.vehicleSeat=-1;p.vehicleFirstPerson=false;
  p.vy=0;p.onGround=true;p.running=false;p.walking=false;p.crouching=false;p.moveBlend=0;
  p.mesh.scale.setScalar(1);p.mesh.rotation.x=0;p.mesh.rotation.z=0;p.height=2;p.mesh.visible=p.alive;
  p.char.resetSeatPose?.();p.char.gunMount.visible=true;p.shadow.visible=p.alive;
  p.mesh.position.copy(p.pos);
 }
 function leave(p,force=false){
  const v=current(p);if(!v)return false;
  if((v.jet||v.helicopter)&&v.airborne){
   const x=v.group.position.x-Math.sin(v.yaw)*(v.length*.65+3),z=v.group.position.z-Math.cos(v.yaw)*(v.length*.65+3),y=v.group.position.y+v.height+1;
   const momentum=v.speed;release(v,p);v.speed=momentum;p.pos.set(x,y,z);restoreOnFoot(p);p.onGround=false;p.startFreefall();if(y-baseGround(x,z)<45)p.deployGlider();p.vehicleExitUntil=performance.now()+900;return true;
  }
  if(!force&&(Math.abs(v.speed)>2.5||v.airborne))return false;
  const target=exitPoint(p,v,force);
  if(!target&&!force)return false;
  door(v,p.vehicleSeat);release(v,p);
  if(target)p.pos.set(target.x,target.y,target.z);
  restoreOnFoot(p);
  p.vehicleExitUntil=performance.now()+450;
  if(!p.friendRemote&&game.player===p){game.camPitch=clamp(game.camPitch,-.65,.65);}
  return true;
 }
 function fuelStation(v){return (game.fuelStations||[]).some(s=>(s.pumps||[s]).some(p=>Math.hypot(v.group.position.x-p.x,v.group.position.z-p.z)<4.5)&&Math.abs(v.group.position.y-s.y)<3);}
 function fuelAfter(value,distance,dt,refill){return Math.max(0,Math.min(100,value-Math.abs(distance)*.002+(refill?Math.max(0,dt)*25:0)));}
 function canFill(v){
  return v.watercraft?game.vehicles.some(b=>b.home&&Math.hypot(v.group.position.x-b.home.x,v.group.position.z-b.home.z)<5):fuelStation(v);
 }
 function drive(p,dt,predictionOnly=false){
  const v=current(p);if(!v)return false;
  if(predictionOnly||p.vehicleSeat!==0){sync(p,v);return true;}
  const c=p.aiDrive||(p.friendRemote?input.driveKeys||{}:FleetControls.sample());
  if(v.tank){Expedition.aim(v,dt,p);if(Math.abs(v.speed)<2)v.yaw+=(Number(!!c.left)-Number(!!c.right))*dt*.75;}
  if(v.helicopter)return flyHelicopter(p,v,c,dt);
  if(v.jet)return flyJet(p,v,c,dt);
  const throttle=Number(!!c.throttle)-Number(!!c.reverse),brake=c.brake||p===game.player&&invOpen,ice=!v.watercraft&&!v.airborne&&!!FortzoneCoast.iced?.(v.group.position.x,v.group.position.z);
  const steering=Number(!!c.left)-Number(!!c.right);
  const steer=Math.max(-1,Math.min(1,steering*(c.sensitivity||1)));
  v.boost=!!(c.boost&&throttle>0&&!brake&&v.fuel>0);
  const hp=v.harvest.hp,flatCount=v.wheels.reduce((n,w,i)=>n+Number(!!(v.tyres&(1<<i))),0),limp=Math.max(.32,1-flatCount*.21)*(hp<75?.67:1),swim=v.amphibious&&true&&baseGround(v.group.position.x,v.group.position.z)<.3;
  const wetDepth=v.watercraft||v.glider?0:Math.max(0,-Math.min(...samples(v,v.group.position.x,v.group.position.z,v.yaw).map(q=>activeMapId==='classic'?baseGround(q.x,q.z):arenaActorGround(q.x,q.z,v.group.position.y))));const resistance=clamp(wetDepth/.90,0,1);const landMax=(swim?7:v.max||(v.watercraft?24:v.heavy?21:32))*limp*(v.boost?1.22:1);const max=landMax*(1-resistance)+Math.min(2.5,landMax)*resistance;
  const accel=(v.accel||(v.watercraft?6.8:v.heavy?7:12))*(v.boost?1.46:1)*limp*(1-.45*resistance);
  if(brake&&!v.watercraft&&!v.airborne&&Math.abs(v.speed)>10&&performance.now()>(v.skidAt||0)){
   AudioSys.fleet('skid',v.group.position);v.skidAt=performance.now()+970;
  }
  if(brake)v.speed*=Math.exp(-dt*(v.watercraft?2.65:ice?1.1:8));
  else if(throttle&&v.fuel>0){
   if(v.speed>max)v.speed=Math.max(max,v.speed-dt*(9+12*resistance));
   else v.speed=Math.max(-Math.max(max*.34,resistance*1.35),Math.min(max,v.speed+(throttle*accel+(v.contact?.deflection?Math.sin(v.contact.pitch)*7*(1-resistance):0))*dt));
  }else v.speed*=Math.exp(-dt*(v.watercraft?.58:v.glider?.37:ice?.28:1.6+resistance*2.1));
  if(Math.abs(v.speed)<.08)v.speed=0;
  const turn=steer*Math.min(1,Math.abs(v.speed)/4)*(v.watercraft?.76:v.glider?.6:ice?.72:1.2)*(brake&&Math.abs(v.speed)>7&&!v.watercraft?1.45:1)*dt*Math.sign(v.speed||1),yaw=v.yaw+turn,dist=v.speed*dt;
  // Derrapagem: a traseira abre com freio de mão ou gelo e volta com aderência.
  if(!v.watercraft&&!v.airborne){const goal=clamp(turn/dt*(ice?.42:brake?.34:.035)*Math.min(1,Math.abs(v.speed)/12),-.62,.62);v.drift=(v.drift||0)+(goal-(v.drift||0))*Math.min(1,dt*(ice?2.4:5));v.model.rotation.y=v.drift;v.heading=(v.heading??yaw)+(yaw-(v.heading??yaw))*Math.min(1,dt*(ice?1.7:brake?4.2:16));}else v.heading=yaw;
  const n=Math.max(1,Math.ceil(Math.abs(dist)/.22));let moved=0;
  for(let i=0;i<n;i++){
   const x=v.group.position.x+Math.sin(v.heading)*dist/n,z=v.group.position.z+Math.cos(v.heading)*dist/n;
   let fit=v.watercraft?CostaBoats.fit(x,z,yaw,v.speed,steer):groundFit(v,x,z,yaw,v.group.position.y);
   if(v.amphibious&&true&&baseGround(x,z)<.7)fit={y:Math.max(-.34,baseGround(x,z)+.05),pitch:0,roll:0};
   if(v.glider){
    const dy=v.speed<12||!v.fuel?-8:c.down?-6:c.up?8:-.4,groundY=Math.max(.08,baseGround(x,z)+.05);
    const y=Math.min(265,v.group.position.y+dy*dt/n);
    if(y>groundY+.009||v.airborne){
     v.airborne=y>groundY+.009;
     fit={y:Math.max(y,groundY),pitch:v.airborne?-dy*.024:0,roll:v.airborne?steer*.28:0};
    }
   }
   if(!fit&&!v.watercraft){v.speed=0;break;}
   if(!fit||!footprint(v,x,z,yaw,fit.y,game.frameColliders,fit)){
    if(Math.abs(v.speed)>5){const force=Math.abs(v.speed);signal(v,'crash');if(p===game.player)FZ2Combat.shake(Math.min(1,force/22));if(friendBattle||!FZ2Modes.crash(v,force,yaw))damage(v,Math.round(force*1.5));if(!v.destroyed)v.speed*=-.18;}else v.speed=0;break;
   }
   setPose(v,x,z,yaw,fit,dist/n,steer);moved+=dist/n;
  }
  if(v.destroyed)return true;
  if(v.watercraft&&!v.speed)setPose(v,v.group.position.x,v.group.position.z,v.yaw,{y:.036,pitch:0,roll:0});
  const refuel=!v.airborne&&v.fuel<100&&Math.abs(v.speed)<1.5&&canFill(v);
  if(refuel&&!v.filling)signal(v,'pump');
  v.filling=refuel;
  v.fuel=fuelAfter(v.fuel,moved*(v.boost?1.72:1),dt,v.filling);
  if(v.filling&&v.fuel>=100){v.filling=false;signal(v,'full');}
  if(moved!==0&&p===game.player)game.camYaw+=turn;
  for(const occupant of v.occupants)if(occupant)sync(occupant,v);
  if(v.tank&&attackPressed(p,v))fireTank(p,v);
  if(p===game.player){input.jumpQueued=false;input.slotQueued=-1;}
  return true;
 }
 function attackPressed(p,v){
  if(p===game.player)return !!input.mouseDown&&!invOpen&&!bigMapOpen;
  return !!p.target?.alive&&!FZ2Bots.same(p,p.target)&&p.pos.distanceToSquared(p.target.pos)<(v.jet?155:120)**2&&botLineClear(p.pos,p.target.pos,v.index)&&(!v.jet||Math.abs(Math.atan2(Math.sin(Math.atan2(p.target.pos.x-v.group.position.x,p.target.pos.z-v.group.position.z)-v.yaw),Math.cos(Math.atan2(p.target.pos.x-v.group.position.x,p.target.pos.z-v.group.position.z)-v.yaw)))<.35);
 }
 function airAttack(p,v,bomb){
  if(v.airplane||friendBattle||!attackPressed(p,v)||performance.now()<(v.nextCannon||0))return;
  v.nextCannon=performance.now()+(bomb?2100:850);
  const q=v.group.position.clone().add(new THREE.Vector3(Math.sin(v.yaw)*(bomb?0:v.length*.45),bomb?-1:1.4,Math.cos(v.yaw)*(bomb?0:v.length*.45)));
  const dir=bomb?new THREE.Vector3(Math.sin(v.yaw)*v.speed,-15,Math.cos(v.yaw)*v.speed):forwardVec(v.yaw,-.12).multiplyScalar(65);
  const mesh=new THREE.Mesh(projectileShape,projectileFinish);mesh.position.copy(q);mesh.scale.setScalar(bomb?7:3);game.scene.add(mesh);
  game.projectiles.push({mesh,vel:dir,damage:bomb?125:65,owner:p,weaponId:'other',origin:q.clone(),life:8,vehicleShot:true,bomb});AudioSys.play('tankShot',q);
 }
 function flyHelicopter(p,v,c,dt){
  const f=Number(!!c.throttle)-Number(!!c.reverse),strafe=c.boost?(Number(!!c.left)-Number(!!c.right)):0,turn=c.boost?0:(Number(!!c.left)-Number(!!c.right))*dt*1.5;
  const yaw=v.yaw+turn,old=v.group.position,target=v.fuel>0?f*32:0;
  v.speed+=(target-v.speed)*(1-Math.exp(-dt*1.6));
  const x=clamp(old.x+(Math.sin(yaw)*v.speed+Math.cos(yaw)*strafe*12)*dt,-HALF_WORLD+15,HALF_WORLD-15),z=clamp(old.z+(Math.cos(yaw)*v.speed-Math.sin(yaw)*strafe*12)*dt,-HALF_WORLD+15,HALF_WORLD-15);
  const floor=Math.max(.06,baseGround(x,z)+.08),dy=v.fuel<=0?-8:c.up?10:c.down?-7:0,y=Math.min(125,Math.max(floor,old.y+dy*dt));
  const fit={y,pitch:-v.speed*.008,roll:turn*3};v.airborne=y>floor+.22;
  if(footprint(v,x,z,yaw,y,game.frameColliders,fit)){
   setPose(v,x,z,yaw,fit,v.speed*dt,turn);v.fuel=fuelAfter(v.fuel,Math.abs(v.speed)*dt+Math.abs(dy)*dt,dt,false);
  }else if(Math.abs(v.speed)>8||v.airborne){damage(v,Math.min(50,Math.abs(v.speed)*.7+8));v.speed=0;}
  if(v.destroyed)return true;
  if(v.airborne)airAttack(p,v,false);
  for(const occupant of v.occupants)if(occupant)sync(occupant,v);
  if(p===game.player){game.camYaw+=turn;input.jumpQueued=false;input.slotQueued=-1;}
  return true;
 }
 function fireTank(p,v){
  if(performance.now()<(v.nextCannon||0))return;
  v.nextCannon=performance.now()+1350;
  const yaw=v.yaw+v.turret.rotation.y,pitch=-v.gun.rotation.x,dir=forwardVec(yaw,pitch),muzzle=v.group.position.clone().add(new THREE.Vector3(0,v.height*.77,0)).addScaledVector(dir,Math.max(v.length,v.width)*.72);
  muzzle.copy(v.tip.getWorldPosition(new THREE.Vector3()));FZ2FX.explosion(muzzle.x,muzzle.y,muzzle.z,1.4);FZ2FX.smoke(muzzle.x,muzzle.y,muzzle.z,1);v.recoil=.22;
  const mesh=new THREE.Mesh(projectileShape,projectileFinish);mesh.position.copy(muzzle);tracer(mesh,dir,125);mesh.scale.setScalar(2.4);game.scene.add(mesh);
  game.projectiles.push({mesh,vel:dir.multiplyScalar(125),damage:92,stats:null,owner:p,weaponId:'other',origin:muzzle.clone(),life:3,vehicleShot:true});
  AudioSys.play('tankShot',muzzle);FZ2Combat.shake?.(.5);
 }
 function flyJet(p,v,c,dt){
  const throttle=Number(!!c.throttle)-Number(!!c.reverse),steer=Number(!!c.left)-Number(!!c.right),brake=!!c.brake||invOpen,prev=v.speed;
  if(v.fuel>0&&throttle)v.speed=clamp(v.speed+throttle*(v.accel||15)*dt,v.airborne?0:-8,v.max||75);
  else v.speed*=Math.exp(-dt*(v.airborne?.055:1.35));
  if(brake)v.speed*=Math.exp(-dt*(v.airborne?.14:3.8));
  if(Math.abs(v.speed)<.08)v.speed=0;
  const turn=steer*Math.min(1,Math.abs(v.speed)/7)*(v.airborne?.63:1.1)*dt,yaw=v.yaw+turn,d=v.speed*dt,old=v.group.position;
  const x=clamp(old.x+Math.sin(yaw)*d,-HALF_WORLD+12,HALF_WORLD-12),z=clamp(old.z+Math.cos(yaw)*d,-HALF_WORLD+12,HALF_WORLD-12),floor=Math.max(.06,baseGround(x,z)+.08);
  let dy=0;
  if(v.airborne){const target=v.speed<18||!v.fuel?-13:c.down?-10:c.up?15:v.climb>0&&old.y-floor<12?6:0;v.climb+=(target-v.climb)*(1-Math.exp(-2*dt));dy=v.climb;}
  else if(c.up&&v.speed>21){v.airborne=true;dy=v.climb=9;}
  v.bank=(v.bank||0)+(steer*.64-(v.bank||0))*(1-Math.exp(-3*dt));
  let y=v.airborne?Math.min(460,old.y+dy*dt):floor;
  if(v.airborne&&y<=floor+.08){if(v.speed>35)damage(v,Math.min(100,(v.speed-35)*3));v.airborne=false;v.speed=Math.min(v.speed,30);y=floor;}
  const fit=v.airborne?{y,pitch:-dy*.028,roll:v.bank}:groundFit(v,x,z,yaw,old.y)||{y:floor,pitch:0,roll:0};
  if(!v.destroyed){
   if(footprint(v,x,z,yaw,fit.y,game.frameColliders,fit)){setPose(v,x,z,yaw,fit,d,steer);v.fuel=fuelAfter(v.fuel,d,dt,false);if(p===game.player)game.camYaw+=turn;}
   else{if(v.airborne){damage(v,999);return true;}if(Math.abs(prev)>9)damage(v,Math.min(120,Math.abs(prev)*1.2));v.speed=0;}
  }
  if(!v.destroyed){for(const occupant of v.occupants)if(occupant)sync(occupant,v);if(v.airborne)airAttack(p,v,true);}
  if(p===game.player){input.jumpQueued=false;input.slotQueued=-1;}return true;
 }
 function advance(dt){
  
  for(const v of game.vehicles||[]){if(!(v.jet||v.helicopter)||!v.airborne||v.driver||v.destroyed)continue;
   const prev=v.group.position,dist=v.speed*dt,x=clamp(prev.x+Math.sin(v.yaw)*dist,-HALF_WORLD+12,HALF_WORLD-12),z=clamp(prev.z+Math.cos(v.yaw)*dist,-HALF_WORLD+12,HALF_WORLD-12),groundY=Math.max(.06,baseGround(x,z)+.08),y=prev.y-(v.fallSpeed=Math.min(80,(v.fallSpeed||2)+9.81*dt))*dt;
   v.speed*=Math.exp(-dt*.2);
   if(y<=groundY+.1){v.airborne=false;v.speed=0;setPose(v,x,z,v.yaw,{y:groundY,pitch:0,roll:0});damage(v,999);}
   else if(footprint(v,x,z,v.yaw,y,game.frameColliders,{pitch:.15,roll:0})){setPose(v,x,z,v.yaw,{y,pitch:.15,roll:0},dist);}
   else {setPose(v,prev.x,prev.z,v.yaw,{y:Math.max(baseGround(prev.x,prev.z)+.08,y),pitch:.15,roll:0});damage(v,999);}
  }
 }
 function interact(p){const v=current(p);if(v)return leave(p);const n=nearby(p,true);return n?enter(p,n):false;}
 function command(p,a){
  if(!p.alive||p.phase!=='playing'||invOpen||game.matchEnded)return false;
  const v=current(p);
  if(!v){const n=nearby(p);return !!n&&(a==='drive'||a==='ride')&&enter(p,n,a==='drive'?'driver':'rider');}
  if(a==='drive')return leave(p);
  if(/^seat[1-6]$/.test(a))return engage(v,p,Number(a.slice(4))-1);
  if(v.driver!==p)return false;
  if(a==='horn'&&performance.now()-(v.lastHorn??-1000)>430){v.lastHorn=performance.now();signal(v,'horn');return true;}
  if(a==='lights'){v.lamps=!v.lamps;return true;}
  return false;
 }
 function prompt(p){
  const v=current(p),key=k=>'['+FleetControls.label(k)+'] ';
  if(v){
   if(v.helicopter)return key('up')+'Subir · '+key('down')+'Descer · '+key('boost')+'+ direção lateral · Mouse 1 atacar';
   if(v.jet)return v.airborne?key('up')+'Subir · '+key('down')+'Descer · '+key('drive')+'Ejetar e abrir paraquedas':key('throttle')+'Acelerar · '+key('up')+'Decolar após ganhar velocidade · '+key('drive')+'Sair';
   if(v.tank&&v.driver===p)return '[Mouse 1] Disparar canhão · '+key('drive')+'Sair quando parado';
   if(v.filling)return 'Abastecendo '+Math.floor(v.fuel)+'%';
   if(v.fullUntil>performance.now())return 'Tanque cheio';
   if(v.driver!==p&&!v.driver)return key('seat1')+'Assumir direção · '+key('drive')+'Sair';
   if(v.glider&&v.driver===p)return key('up')+'Subir · '+key('down')+'Descer · '+key('drive')+'Sair em solo';
   if(Math.abs(v.speed)>2.5)return 'Reduza a velocidade para sair';
   const slots=v.occupants.map((o,i)=>o?'':FleetControls.label('seat'+(i+1))).filter(Boolean);
   return key('drive')+'Sair de '+v.name+(slots.length?' · Trocar de lugar '+slots.join(' / '):'');
  }
  const n=nearby(p);if(!n||Math.abs(n.speed)>2.5)return null;
  const lines=[];
  if(!n.driver)lines.push(key('drive')+'Dirigir');
  if(n.occupants.slice(1).includes(null))lines.push(key('ride')+'Entrar como passageiro');
  return lines.join('\n')||'Veículo lotado';
 }
 const effects=['start','stop','pump','full','horn','glass','metal','tyre','crash','door'];
 function signal(v,type,receive=false){
  if(!receive){v.events=(v.events+1)%65536;v.effect=effects.indexOf(type);}
  if(type==='full')v.fullUntil=performance.now()+2400;
  AudioSys.fleet(type,v.group.position,v.hz);
 }
 function damage(v,d){
  if(!Number.isFinite(d)||d<=0||v.destroyed)return;
  v.harvest.hp=Math.max(0,v.harvest.hp-d);
  if(!v.harvest.hp)destroyHarvestable(v.harvest);
 }
 function hit(v,d,x,y,z,by){
  if(!v||v.destroyed)return;if(by)v.fzHit={by,at:game.events.time};
  const point=v.group.worldToLocal(new THREE.Vector3(x,y,z));
  const tyre=v.wheels.findIndex(w=>w.node.position.distanceTo(point)<w.radius+.26);
  if(tyre>=0&&tyre<8&&!(v.tyres&(1<<tyre))){
   v.tyres|=1<<tyre;signal(v,'tyre');
  }else if(!v.broken&&v.layout&&!v.open&&point.y>v.height*.58&&point.y<v.height*.93){
   v.broken=true;signal(v,'glass');
  }else signal(v,'metal');
  damage(v,d);
 }
 function state(){
  return game.vehicles.map(v=>[v.group.position.x,v.group.position.y,v.group.position.z,v.yaw,v.speed,v.steer,v.model.rotation.x,v.model.rotation.z,v.fuel,
   (v.boost?1:0)|(v.lamps?2:0)|(v.filling?4:0)|(v.broken?8:0)|(v.airborne?16:0),v.tyres,Math.max(0,v.harvest.hp),v.events*16+(v.effect||0),v.turret?.rotation.y||0,v.gun?.rotation.x||0,v.gearState||0]);
 }
 function animateBoat(v,t,rain){
  // Match the phase and amplitude of the two swells in the sea shader.
  const {x,z}=v.group.position;
  v.model.position.y=CostaBoats.wave(x,z,t,rain);
  const u=v.wake.material.uniforms;
  u.clock.value=t;u.storm.value=rain;u.thrust.value=v.speed/24;
 }
 function receiveState(values){
  if(!Array.isArray(values)||values.length!==game.vehicles.length||!values.every(a=>Array.isArray(a)&&a.length===16&&a.every(Number.isFinite)&&Math.abs(a[13])<1e7&&Math.abs(a[14])<1.6&&a[15]>=0&&a[15]<=1&&a[8]>=0&&a[8]<=100&&Math.abs(a[0])<HALF_WORLD+10&&Math.abs(a[2])<HALF_WORLD+10&&Math.abs(a[1])<1000&&Math.abs(a[3])<1e7&&Math.abs(a[4])<100&&Math.abs(a[5])<=1&&Math.abs(a[6])<1.6&&Math.abs(a[7])<1.6&&Number.isInteger(a[9])&&a[9]>=0&&a[9]<32&&Number.isInteger(a[10])&&a[10]>=0&&a[10]<256&&a[11]>=0&&a[11]<=650&&Number.isInteger(a[12])&&a[12]>=0&&a[12]<1048576&&a[12]%16<effects.length))return false;
  values.forEach((a,i)=>{
   const v=game.vehicles[i],d=Math.hypot(a[0]-v.group.position.x,a[2]-v.group.position.z)*Math.sign(a[4]);
   v.speed=a[4];v.fuel=a[8];v.boost=!!(a[9]&1);v.lamps=!!(a[9]&2);v.filling=!!(a[9]&4);v.broken=!!(a[9]&8);v.airborne=!!(a[9]&16);v.tyres=a[10];v.harvest.hp=a[11];
   setPose(v,a[0],a[2],a[3],{y:a[1],pitch:a[6],roll:a[7]},d,a[5]);
   if(v.turret){v.turret.rotation.y=a[13];v.gun.rotation.x=a[14]}if(v.jet){v.gearState=a[15];Expedition.motion(v,0)}v.driver=v.passenger=null;v.occupants.fill(null);
   if((a[12]>>4)!==v.events){v.events=a[12]>>4;signal(v,effects[a[12]%16],true);}
   if(!a[11]&&!v.destroyed)destroyHarvestable(v.harvest);
  });return true;
 }
 function assign(p,id,seat){
  const v=Number.isInteger(id)&&id>=0&&game.vehicles[id];
  if(v&&!v.destroyed&&Number.isInteger(seat)&&seat>=0&&seat<v.seats&&!v.occupants[seat]){
   if(p.vehicleId!==id){p.vehicleFirstPerson=false;door(v,seat);if(!p.friendRemote)game.camYaw=v.yaw;}
   p.vehicleId=id;p.vehicleSeat=seat;v.occupants[seat]=p;v.driver=v.occupants[0];v.passenger=v.occupants[1]||null;sync(p,v);
  }else if(p.vehicleId>=0){const old=current(p);if(old)door(old,p.vehicleSeat);restoreOnFoot(p);p.vehicleExitUntil=performance.now()+450;}
 }
 function animate(t,p){
  const now=performance.now();
  FleetArt.fly(game.bus.group,game.bus.t||t,true);
  for(const f of game.events?.flights||[])FleetArt.fly(f.plane,t,false);
  const stationRenderRange=sniperAiming()?480:215;
  for(const s of game.fuelStations||[]){
   if(!s.art)continue;
   s.art.matrixWorldAutoUpdate=s.art.visible=(s.x-p.x)**2+(s.z-p.z)**2<stationRenderRange**2;
   if(!s.art.visible)continue;
   for(const o of s.nozzles)o.rotation.z=0;
   for(const v of game.vehicles)if(v.filling&&Math.abs(v.group.position.x-s.x)<9&&Math.abs(v.group.position.z-s.z)<5){
    let nearest=null,min=26;
    for(const o of s.nozzles){
     const distance=v.group.position.distanceToSquared(o.getWorldPosition(new THREE.Vector3()));
     if(distance<min){nearest=o;min=distance;}
    }
    if(nearest)nearest.rotation.z=1.03;
   }
  }
  Expedition.engines(game,p);
  farol(p);
  for(const v of game.vehicles){
   if(v.destroyed||v.group.position.distanceToSquared(p)>250*250)continue;
   if(v.helicopter&&v.rotorRig){const dt=Math.min(.1,Math.max(0,(now-(v.rotorClock||now))/1000));v.rotorClock=now;for(const r of v.rotorRig)r.node.rotateOnAxis(r.axis,dt*(v.driver||v.airborne?29:0));}
   for(const o of v.doors)if(o.userData.start!=null){
    const a=(now-o.userData.start)/820;
    o.rotation.y=a>=1?0:-o.userData.side*1.08*Math.sin(Math.PI*a);
    if(a>=1){delete o.userData.start;AudioSys.fleet('door',v.group.position);}
   }
   if(v.rotors.length&&v.driver)v.rotors[0].rotation.z=t*(12+Math.abs(v.speed));
   FZ253.body(v);if(v.broken&&!v.hiddenGlass){v.model.traverse(o=>{if(o.material?.name==='glass')o.visible=false;});v.hiddenGlass=true;}
   if(v.driver&&v.filling&&now>(v.nextPump||0)){AudioSys.fleet('flow',v.group.position);v.nextPump=now+260;}
   if(v.contact?.deflection){
    const dt=clamp((now-(v.suspensionTime||now-16))*.001,.001,.05);v.suspensionTime=now;
    for(const [axis,target] of [['x',v.contact.pitch],['z',v.contact.roll-steerLoad(v)]]){
     const key='spring'+axis;
     v[key]=((v[key]||0)+260*(target-v.model.rotation[axis])*dt)*Math.exp(-19*dt);
     v.model.rotation[axis]+=v[key]*dt;
    }
   }
   for(const [i,w] of v.wheels.entries())if(w.node.userData.r){
    const flat=!!(v.tyres&(1<<i));
    const idx=(w.front?0:2)+(w.node.position.x<0?1:0);
    const bump=v.contact?.deflection?.[idx]||0;
    w.node.position.y+=(w.baseY-(flat?w.radius*.26:0)+bump-w.node.position.y)*.42;
    w.node.scale.set(1,flat?.74:1,flat?.74:1);
   }
  }
 }
 /* 2.5: cada carro criava o proprio farol ao acender, e apagar escondia a luz.
    O numero de luzes entra na montagem de todos os shaders, entao ligar um
    farol recompilava o mapa inteiro no meio da partida. Agora ha um farol so,
    sempre em cena, que vai para o carro do jogador ou o aceso mais perto. */
 let farolCena=null,farolLuz=null;
 function farol(p){
  if(farolCena!==game.scene){
   farolCena=game.scene;farolLuz=new THREE.SpotLight(0xfff4c8,0,53,.56,.5,1);farolLuz.name='farol';
   game.scene.add(farolLuz,farolLuz.target);
  }
  let v=current(game.player),perto=120*120;
  if(!v?.lamps){v=null;for(const o of game.vehicles)if(o.lamps&&!o.destroyed){const d=o.group.position.distanceToSquared(p);if(d<perto){perto=d;v=o;}}}
  farolLuz.intensity=v?3:0;if(!v)return;
  v.group.updateWorldMatrix(true,false);
  farolLuz.position.set(0,v.height*.58,v.length*.48).applyMatrix4(v.group.matrixWorld);
  farolLuz.target.position.set(0,0,12).applyMatrix4(v.group.matrixWorld);farolLuz.target.updateMatrixWorld();
 }
 let paintGame=null;const activePaint=new Map();
 function paintModel(model,id){const changes=[],palette=BATTLE_COSMETIC_PALETTES[battleCosmeticId(id)];if(id==='original')return changes;model.traverse(o=>{if(!o.isMesh||o.userData.paint===false||/wheel|tire|tyre|glass|window|windshield/i.test(o.name))return;const old=o.material,shared=o.userData.sharedBattleMaterial;const lata=FleetArt.pinta(old,palette.vehicle);if(!lata)return;o.material=lata;o.userData.sharedBattleMaterial=true;changes.push({o,old,shared});});return changes;}
 function clearPaint(changes){for(const {o,old,shared} of changes){o.material=old;o.userData.sharedBattleMaterial=shared;}}
 function updatePaint(players){if(paintGame!==game){activePaint.clear();paintGame=game;}const wanted=new Map();for(const p of players){const v=p?.alive&&p.vehicleSeat===0?current(p):null,id=battleCosmeticId(p?.cosmetics?.vehicleSkin);if(v&&id!=='original')wanted.set(v,id);}for(const [v,entry] of activePaint)if(wanted.get(v)!==entry.id){clearPaint(entry.changes);activePaint.delete(v);}for(const [v,id] of wanted)if(!activePaint.has(v))activePaint.set(v,{id,changes:paintModel(v.model,id)});}
 async function previewVehicle(id,skin){await preload();const t=templates.get(id)||templates.get(have('sedan25'));const kind=id.startsWith('field-')?id.slice(6):null;const model=kind?(['helicopter','airplane'].includes(kind)?FZ311Assets.model(kind):FieldKit.model(kind)):t.model.clone(true);if(!model)throw Error('Modelo de veículo indisponível: '+id);paintModel(model,skin);return model;}
 return {advance,farol,setPose,enter,signal,damage,animate,command,hit,canFill,animateBoat,buildFuelStations,fuelStation,fuelAfter,roster,preload,paintModel,clearPaint,updatePaint,previewVehicle,spawnAll,current,nearby,drive,interact,prompt,leave,exitPoint,sync,state,receiveState,assign,fitTerrain,groundFit,footprint};
})();



