const graphics300={level:2,shake:true,fov:true};
function installFX300(){
 const a=document.querySelector('#battlePerformanceToggle').parentElement;
 a.insertAdjacentHTML('afterend','<label class="lobbyCamera">Detalhes do ambiente <select id="quality300"><option>Baixo</option><option>Médio</option><option>Alto</option><option>Ultra</option></select></label><label class="volRow">Tremor de câmera<input type="checkbox" id="shake300"></label><label class="volRow">Campo de visão dinâmico<input type="checkbox" id="fov300"></label>');
 const q=document.querySelector('#quality300'),s=document.querySelector('#shake300'),f=document.querySelector('#fov300');
 s.checked=f.checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;q.selectedIndex=2;
 try{const x=JSON.parse(localStorage.getItem('fortzone.graphics300'));if([0,1,2,3].includes(x?.level)){q.selectedIndex=x.level;s.checked=x.shake;f.checked=x.fov}}catch{}
 function read(){Object.assign(graphics300,{level:q.selectedIndex,shake:s.checked,fov:f.checked});try{localStorage.setItem('fortzone.graphics300',JSON.stringify(graphics300))}catch{}}
 q.onchange=f.onchange=s.onchange=read;read()
}
function speedFov300(p){
 if(!graphics300.fov||!p.alive||p.phase!=='playing')return 0;
 return Math.min(10,Math.abs(BattleVehicles.current(p)?.speed||0)*.22+(p.running?6:0))
}
function field300(g){
 const T=THREE,V=T.Vector3,p=g.player,root=new T.Group();
 g.scene.add(root);
 const plane=new T.PlaneGeometry(.105,.33,4,10),verts=plane.attributes.position;
 const pts=Array.from({length:verts.count},(_,i)=>new V().fromBufferAttribute(verts,i)),prev=pts.map(a=>a.clone()),edges=[];
 pts.forEach((v,i)=>{for(const d of [1,5,6,4])if(i>=d&&((d===5)||(d===4?i%5!==4:i%5!==0)))edges.push([i,i-d,v.distanceTo(pts[i-d])])});
 const map=new T.DataTexture(new Uint8Array(Array.from({length:16},(_,i)=>[2,4,13].includes(i)?[255,155,30,255]:[0,0,0,255]).flat()),1,16);map.needsUpdate=true;
 const scarf=new T.Mesh(plane,new T.MeshStandardMaterial({side:T.DoubleSide,color:0x32505b,emissive:0xffbb55,emissiveMap:map}));
 scarf.frustumCulled=false;root.add(scarf);
 const turf=new T.InstancedMesh(new T.PlaneGeometry(2.01,2.01).rotateX(-Math.PI/2),new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{layers:{value:6},time:{value:0}},
 vertexShader:`
 varying vec3 pos;varying float level;uniform float layers;
 void main(){vec4 p=instanceMatrix*vec4(position,1.);level=mod(float(gl_InstanceID),layers)/layers;pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`
 varying vec3 pos;varying float level;uniform float time;
 void main(){vec2 cell=(pos.xz+level*vec2(.035*sin(pos.z*.6+time*2.),.016))*26.;
 float h=fract(sin(dot(mod(floor(cell),281.),vec2(7.13,11.82)))*313.31);
 if(h<.48+level*.45||length(fract(cell)-.5)>.45-level*.31)discard;
 gl_FragColor=vec4(mix(vec3(.077,.105,.025),vec3(.32,.41,.087),level)*(.65+.38*h),1.);
 #include <tonemapping_fragment>
 ${T.ShaderChunk.colorspace_fragment||T.ShaderChunk.encodings_fragment||''}
 }`
 }),17*17*10);
 turf.frustumCulled=false;turf.count=0;root.add(turf);
 const haze=new T.Mesh(new T.BoxGeometry(260,14,260),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.BackSide,uniforms:{time:{value:0},steps:{value:8}},
 vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 wp;uniform float time,steps;
 void main(){vec3 ray=wp-cameraPosition;float len=min(length(ray),125.);vec3 d=normalize(ray);float fog=0.;
 for(int i=0;i<16;i++){if(float(i)>=steps)break;vec3 p=cameraPosition+d*len*(float(i)+.5)/steps;
 float n=sin(p.x*.065+time*.16)*cos(p.z*.09-time*.11)+.35*sin(p.z*.21+p.x*.11);
 fog+=smoothstep(-.32,1.2,n)*exp(-abs(p.y-cameraPosition.y+1.2-n)*.5);}
 gl_FragColor=vec4(.74,.84,.94,1.-exp(-fog*len*.005/steps));}`
 }));root.add(haze);
 const heights=new Map();let gx,gz,quality,hp=p.hp,seq=p.shotSeq,ground=p.onGround,kick=0,acc=0;
 const m=new T.Matrix4(),v=new V(),old=new V();
 function cloth(dt,t){
  scarf.position.copy(p.pos);scarf.rotation.y=p.mesh.rotation.y;scarf.translateY(p.crouching?.92:1.29);scarf.translateZ(.31);scarf.translateX(.13);
  acc+=Math.min(.055,dt);
  while(acc>=1/60){
   acc-=1/60;
   for(let i=5;i<pts.length;i++){
    let a=pts[i];old.copy(a);a.addScaledVector(v.subVectors(a,prev[i]),.963);prev[i].copy(old);
    a.x+=.0012*Math.sin(6*t+i*.07);a.y-=.0027;a.z+=p.running?.004:.00048
   }
   for(let k=0;k<5;k++)for(const [i,j,l] of edges){
    v.subVectors(pts[i],pts[j]);v.multiplyScalar((1-l/Math.max(1e-6,v.length()))*(j<5?1:.5));pts[i].sub(v);if(j>=5)pts[j].add(v)
   }
  }
  pts.forEach((a,i)=>verts.setXYZ(i,a.x,a.y,a.z));verts.needsUpdate=true;plane.computeVertexNormals()
 }
 return {root,turf,haze,scarf,step(dt,t){
  const q=graphics300.level,x=Math.floor(p.pos.x/2),z=Math.floor(p.pos.z/2);
  root.visible=p.phase==='playing'&&p.alive;if(!root.visible)return;
  scarf.visible=q>0&&!p.prone&&!p.firstPerson&&p.mesh.visible&&!BattleVehicles.current(p);
  if(scarf.visible)cloth(dt,t);
  haze.visible=q>=2;haze.position.copy(camera.position);haze.material.uniforms.time.value=t;haze.material.uniforms.steps.value=q===3?16:8;
  turf.visible=q>0;turf.material.uniforms.time.value=t;
  if(q&&(x!==gx||z!==gz||quality!==q)){
   gx=x;gz=z;const r=[0,3,5,8][q],n=[0,3,6,10][q];turf.material.uniforms.layers.value=n;
   let count=0;
   for(let i=x-r;i<=x+r;i++)for(let j=z-r;j<=z+r;j++){
    const a=i*2,b=j*2,key=i*100000+j;
    if(heights.size>1300)heights.clear();
    if(heights.has(key)){
     const y=heights.get(key);if(y!==null)for(let k=0;k<n;k++)turf.setMatrixAt(count++,m.makeTranslation(a,y+.006+.105*k/n,b));continue
    }
    heights.set(key,null);
    const y=arenaMeshHeight(a,b);
    if(typeof Costa32!=='undefined'&&!FortzoneCoast.theme){const [red,green,blue]=Costa32.mapColor(a,b,y);if(green<red||blue>green)continue}
    if(!Number.isFinite(y)||y<.1||Math.abs(arenaMeshHeight(a+1,b+1)-y)>.12||Math.abs(arenaMeshHeight(a-1,b-1)-y)>.12)continue;
    if(g.world?.urban?.occupied?.(a,b)||typeof Costa32!=='undefined'&&FortzoneCoast.roadDistance(a,b)<8)continue;
    heights.set(key,y);for(let k=0;k<n;k++)turf.setMatrixAt(count++,m.makeTranslation(a,y+.006+.105*k/n,b))
   }
   turf.count=count;turf.instanceMatrix.needsUpdate=true
  }
  quality=q;
  kick=Math.max(kick*Math.exp(-dt*13),hp>p.hp?.014:0,seq!==p.shotSeq?.006:0,!ground&&p.onGround?.004:0);
  hp=p.hp;seq=p.shotSeq;ground=p.onGround;
  if(graphics300.shake&&!scopeHeld&&kick>.00005){camera.rotateZ(kick*Math.sin(t*93));camera.position.y+=kick*Math.cos(t*71);camera.updateMatrixWorld()}
 }}
}
function FX300(g,dt,t){if(g?.player?.phase==='playing')(g.detail300??=field300(g)).step(dt,performance.now()/1000);else if(g?.detail300)g.detail300.root.visible=false}
