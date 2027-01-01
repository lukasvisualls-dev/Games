/* Original geological formations and vegetation for Costa Boreal. No network
 * requests. The spatial seed is independent of resolution, time and camera. */
function populateCoast(env,urban){
 const {scene,solid,tree,random,roadDistance,prop,piece,mats,models,assets,streams,mtx,details,lootSpots,mountains,oak,slate,visibility,bosque}=env;
 const g=arenaMeshHeight,{occupied,reserve}=urban,TAU=2*Math.PI,clock={value:0},wet={value:0};
 const mines=[],boulders=[],coast=[],patches=[],S=[-1,1];
 const free=(x,z,r)=>!occupied(x,z)&&roadDistance(x,z)>7+r&&S.every(a=>S.every(b=>!occupied(x+r*a,z+r*b)));
 const stone=(i,color)=>{
  const m=mats[i].clone();m.vertexColors=false;m.color.setHex(color);
  m.onBeforeCompile=shader=>{
   shader.uniforms.wet=wet;
   shader.fragmentShader='uniform float wet;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb*=1.-.32*wet;
    #ifdef USE_MAP
     vec3 detail=texture2D(map,vec2(vUv.y*2.71,-vUv.x*2.71)).rgb;
     diffuseColor.rgb*=.82+.42*dot(detail,vec3(.29,.58,.13));
    #endif
   `);
  };
  return m;
 };
 const moss=stone(7,0x998f82),granite=stone(8,0x85868a),brine=stone(7,0x424e4c);
 const groups=[];
 // The world grid lasts for the match. Only instances close to the viewer
 // are uploaded. Large objects retain collision regardless of camera distance.
 function scatter(geo,material,range,shadow=true){
  const cells=new Map(),batch={geo,material,range,shadow,cells,count:0};groups.push(batch);
  return (x,y,z,rx,ry,rz,angle=0,tint=0xffffff)=>{
   const key=Math.floor(x/80)+1024*Math.floor(z/80);
   if(!cells.has(key))cells.set(key,[]);
   const s={x,z,mat:mtx(x,y,z,rx,ry,rz,0,angle),tint};cells.get(key).push(s);batch.count++;return s;
  };
 }
 // Irregular rings with a flatter crown. Sample this very mesh for footholds.
 // Triangles are shared by the instances of a shape instead of copied per rock.
 function outcrop(seed,n){
  const vertices=[],uv=[],ids=[];
  const rings=[[-.45,.81],[.08,1],[.62,.91],[.88,.72],[1,.43],[1,0]];
  for(let j=0;j<rings.length;j++)for(let i=0;i<=n;i++){
   const a=i*TAU/n,[y,r]=rings[j],w=r*(.89+.07*Math.sin(3*a+seed*2)+.038*Math.cos(5*a+j+seed));
   vertices.push(Math.cos(a)*w+.08*y, y+.07*r*Math.sin(2*a+j+seed),Math.sin(a)*w);
   uv.push(i*2/n,(y+1)*.48+.078*j);
   const k=j*(n+1)+i;if(i&&j)ids.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(ids);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  return geo;
 }
 const rockTypes=Array.from({length:10},(_,i)=>{
  const geo=outcrop(i,9+i%5),surface=rockSurfaceCollider(geo,new THREE.Matrix4());
  return {surface,add:scatter(geo,i===9?brine:i%3?granite:moss,i===9?580:540)};
 });
 function rock(x,z,w,h,d,id,base=g(x,z)){
  const type=rockTypes[id],a=random()*TAU,c=Math.cos(a),s=Math.sin(a);
  type.add(x,base,z,w,h,d,a);
  const spanX=Math.abs(c)*w+Math.abs(s)*d,spanZ=Math.abs(s)*w+Math.abs(c)*d;
  const bound=solid(x,base-.52*h,z,2*spanX,1.62*h,2*spanZ,{rock:true,coastRock:true});
  bound.surfaceY=(X,Z)=>{
   const px=X-x,pz=Z-z;
   return base+h*type.surface.surfaceY((px*c-pz*s)/w,(pz*c+px*s)/d);
  };
  bound.cx=x;bound.cz=z;boulders.push(bound);return bound;
 }
 // Build continuous vaulted ridges over the same triangle height field that
 // actors walk on. The ceiling and outer roof share a height sampler.
 function tunnel(x,z,length,kind,index){
  const mine=kind==='mine',arch=kind==='arch',half=length/2;
  const radius=arch?3.1:2.86,thick=arch?4:9,segments=Math.ceil(length/2);
  const v=[],uv=[],ix=[],strips=[];
  for(let j=0;j<=segments;j++){
   const Z=z-half+length*j/segments,Y=g(x,Z),s=Math.sin(Math.PI*j/segments);
   const height=(arch?6:7)+s*(arch?1.7:6)+.43*Math.sin(j*1.6+index);
   const width=thick+radius;
   const cross=[[-width,-2],[-.76*width,height*.61],[-.38*width,height*.92],[0,height],[.38*width,height*.9],[.73*width,height*.68],[width,-2],
     [radius+.15,-2],[radius+.15,2.55],[radius*.72,3.54],[0,4.36],[-radius*.72,3.54],[-radius-.15,2.55],[-radius-.15,-2],[-width,-2]];
   const start=v.length/3;
   strips.push(cross.map(([u,b])=>[x+u,Y+b,Z]));
   let distance=0;
   for(let i=0;i<cross.length;i++){
    const [u,b]=cross[i];
    if(i)distance+=Math.hypot(u-cross[i-1][0],b-cross[i-1][1]);
    v.push(x+u,Y+b,Z);uv.push(distance/4.65,Z/4.65);
    // End caps add vertices between strips, so indices must use the true ring offset.
    const k=start+i,prev=j===1?i:k-cross.length;
    if(i&&j)ix.push(prev-1,prev,k,prev-1,k,k-1);
   }
   if(!j||j===segments){
    // Close the rock faces around (but never across) the arched opening.
    for(const [a,b,c] of [[0,1,13],[1,12,13],[1,2,12],[2,11,12],[2,3,11],[3,10,11],[3,4,10],[4,9,10],[4,5,9],[5,8,9],[5,6,8],[6,7,8]]){
     const k=v.length/3;
     for(const id of [a,b,c]){const [u,b]=cross[id];v.push(x+u,Y+b,Z);uv.push(u/6,b/6);}
     ix.push(k,k+1,k+2);
    }
   }
   if(!j)continue;
   const a=strips[j-1],b=strips[j],lz=a[0][2],dz=Z-lz;
   for(let k=0;k<6;k++){
    const left=a[k][0],right=a[k+1][0],ys=[a[k][1],a[k+1][1],b[k][1],b[k+1][1]],high=Math.max(...ys);
    const underside=Math.min(Y,a[3][1]-7)-3;
    const ceiling=k===2||k===3,low=ceiling?Math.min(g(x,lz),Y)+3.6:underside;
    const top=solid((left+right)/2,low,lz+dz/2,right-left,high-low,dz,{mineRoof:true});
    top.surfaceY=(X,Q)=>{
     const u=(X-left)/(right-left),v=(Q-lz)/dz;
     return u>=v?ys[0]*(1-u)+ys[1]*(u-v)+ys[3]*v:ys[0]*(1-v)+ys[2]*(v-u)+ys[3]*u;
    };
   }
   for(const sign of S)solid(x+sign*(radius+1.25),Y-1,lz+dz/2,2.42,5.4,dz,{mineWall:true});
   if(mine){
    const yc=g(x,lz+dz/2);
    const pitch=-Math.atan2(Y-g(x,lz),dz);
    for(const sign of S)piece(slate,x+sign*.62,yc+.085,lz+dz/2,.067,.09,dz/Math.cos(pitch)+.02,pitch);
    for(const shift of [.25,.75])piece(oak,x,g(x,lz+shift*dz)+.033,lz+shift*dz,1.81,.075,.18);
    if(j%3===1){
     for(const sign of S)piece(oak,x+sign*2.47,Y+1.54,Z,.29,3.54,.32);
     piece(oak,x,Y+3.22,Z,5.56,.32,.36);
     piece(0xe0b370,x+.32,Y+2.87,Z,.23,.28,.24);
    }
   }
  }
  const shape=new THREE.BufferGeometry();shape.setIndex(ix);
  shape.setAttribute('position',new THREE.Float32BufferAttribute(v,3));shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));shape.computeVertexNormals();
  const mesh=new THREE.Mesh(shape,granite);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Costa · '+kind;scene.add(mesh);
  if(kind==='cave'&&index%2===0){
   for(const side of S){
    const X=x+side*1.85,Z=z+half*.42,Y=g(X,Z);
    piece(slate,X,Y+1.38,Z,1.78,2.76,.32);solid(X,Y,Z,1.78,2.76,.32);
    piece(0xaf8031,X,Y+2.38,Z+.18,1.68,.14,.04);
    piece(slate,x+side*2.5,g(x,z)+1.42,z,.19,2.84,half);
    prop('Shelf_01',X,g(X,z-3),z-3,1.84);
   }
   piece(slate,x,g(x,z)+2.85,z,5.2,.14,half);
   piece(0xe4dcab,x,g(x,z)+2.74,z,1.53,.06,.31);
   lootSpots.push({x,z:z-3,y:g(x,z-3)+.08});
   details.bunkers=(details.bunkers||0)+1;
  }
  if(kind==='cave')rock(x,z-half,5.18,6,2.45,1);
  if(!arch){
   prop('wooden_crate_01',x-1.84,g(x-1.84,z),z,1.03);
   prop('Barrel_02',x+1.83,g(x+1.83,z+2),z+2,1.18);
   lootSpots.push({x,z:z-1,y:g(x,z-1)+.12},{x:x+1.21,z:z+4,y:g(x+1.21,z+4)+.04});
   if(mine){
    for(const sign of S){
     const X=x+sign*1.64,Z=z+half-5;
     piece(slate,X,g(X,Z)+.64,Z,.98,.75,1.48);
     for(const k of S)piece(oak,X,g(X,Z)+.94,Z+k*.7,1.12,.12,.14);
     solid(X,g(X,Z),Z,1.08,1.02,1.57);
    }
    addBattleLocationLabel(scene,'Mina '+(index+1),x,z+half,6);
   }
  }
  mines.push({kind,x,z,half});reserve(x,z,thick+radius+3,half+5);
 }
 const T=env.theme;
 for(let i=0;i<(T?0:75);i++){
  const m=mountains[i%5],kind=i<15?'mine':i<45?'cave':'arch',length=i<15?56+(i%4)*8:i<25?34:i<45?16:6;
  for(let j=0;j<3000;j++){
   const x=m.x+Math.round((random()-.5)*m.r*1.63),z=m.z+Math.round((random()-.5)*m.r*1.63);
   if(g(x,z)<26||roadDistance(x,z)<length/2+28||mines.some(b=>Math.abs(x-b.x)<34&&Math.abs(z-b.z)<b.half+length/2+14))continue;
   let ok=true;
   for(let k=-length/2;k<=length/2;k+=2){
    if(!free(x,z+k,12)||Math.abs(g(x,z+k)-g(x,z+k+2))>.44||S.some(s=>Math.abs(g(x+3*s,z+k)-g(x,z+k))>.91))ok=false;
   }
   if(ok){tunnel(x,z,length,kind,i);break;}
  }
 }
 if(!env.theme)Costa32.wild(env,urban,tunnel,rock);const point=(test)=>{
  for(let i=0;i<30000;i++){
   const x=random()*7130-3565,z=random()*6910-3310,y=g(x,z);
   if(test(x,y,z))return {x,y,z};
  }
  throw Error('Região rochosa insuficiente');
 };
 for(let i=0;i<(T?0:15800);i++){
  const high=i<800,big=i<5800;
  const {x,y,z}=point((x,y,z)=>y>(high?34:3.2)&&free(x,z,high?8:big?3.5:1.6));
  const w=high?3.8+random()*4:big?1.28+random()*1.8:.44+random()*.7;
  const h=high?w*.82:big?.98+random()*1.78:.28+random()*.64;
  rock(x,z,w,h,w*(.74+random()*.32),i%9,y-.06);reserve(x,z,w+1,w+1);
  if(big&&i%2===0){
   const X=x+w*.92,Z=z+w*.47;
   rock(X,Z,w*.58,Math.min(h*.48,.92),w*.49,i%5);
  }
 }
 const pebbles=scatter(outcrop(9,5),moss,58,false);
 for(let i=0;i<(T?0:30000);i++){
  const {x,y,z}=point((x,y,z)=>y>.23&&free(x,z,.24)),w=.04+random()*.29;
  pebbles(x,y-.018,z,w,w*.55,w*.68,random()*TAU);
 }
 for(let i=0;i<(T?0:500);i++){
  const {x,y,z}=point((x,y,z)=>y>-.24&&y<.84&&free(x,z,3));
  const w=1.29+random()*2.4;
  rock(x,z,w,1.18+random()*1.8,w*.85,9,y-.23);reserve(x,z,w+1,w+1);
  coast.push({x,z,w});
  for(let j=0;j<8;j++){
   const X=x+Math.sin(j*.7854)*(w+2),Z=z+Math.cos(j*.7854)*(w+2);
   if(g(X,Z)>.69&&free(X,Z,1)){details.shrubs++;bosque.planta(bosque.escolhe('moita',X,Z),X,g(X,Z)-.05,Z,1.22,{yaw:j,moita:true});break;}
  }
 }
 // Each wave ring samples the same swell phase as the ocean. Coarse foam
 // on the beach is handled in the water shader; this is the splash at rocks.
 const spray=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{clock,wet},vertexShader:`
  uniform float clock,wet; varying vec2 V;
  void main(){
   V=uv;vec4 p=instanceMatrix*vec4(position,1.);
   float wave=sin(.11*p.x+clock)+sin(.079*p.z-.83*clock);
   p.y=.08+(.075+.05*wet)*wave+pow(max(0.,wave*.5),4.)*(1.-uv.y)*(.55+.47*wet);
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,fragmentShader:`
  varying vec2 V;uniform float clock;
  void main(){
   float fizz=sin(V.x*91.+clock)*.22+sin(V.x*161.-clock*3.)*.15;
   float a=(1.-smoothstep(.05,.66,V.y+fizz))*.82;
   gl_FragColor=vec4(.81,.94,.97,a);
  }`});
 const ring=new THREE.RingGeometry(.64,1.56,32,3).rotateX(-Math.PI/2),uv=ring.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(i%33)/32,Math.floor(i/33)/3);
 const surge=scatter(ring,spray,218,false);
 for(const {x,z,w} of coast)surge(x,0,z,w,1,w);
 Object.assign(details,{pebbles:30000,coastalRocks:coast.length,solidRocks:boulders.length,passages:mines.length});
 const wind=m=>{m.alphaToCoverage=true;
  m.onBeforeCompile=program=>{
   program.uniforms.windClock=clock;FZ2Render.leafLight(program);
   // 2.4.8: o pinheiro balancava sempre igual, sem saber se estava ventando
   // ou nao. Agora segue a forca e a direcao do tempo, com a mesma rajada
   // larga das outras arvores.
   program.uniforms.windForce=FZ2Render.windForce;
   program.uniforms.windDir=FZ2Render.windDir;
   program.vertexShader='uniform float windClock,windForce;\nuniform vec2 windDir;\n'+program.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 raiz=instanceMatrix[3].xz;
    float phase=dot(raiz,vec2(.11,.19))+windClock*1.7;
    float rajada=.58+.42*sin(windClock*.37-dot(raiz,windDir)*.021);
    transformed.xz+=.034*max(position.y,0.)*sin(phase+position.y)*windForce*rajada*windDir;
   `);
  };
 };
 // 2.5: o pinheiro de cartolina e a moita do mesmo recorte sairam. As duas
 // funcoes continuam com o mesmo nome e a mesma chamada, mas plantam arvore do
 // pacote (fz2-bosque.js), da especie que combina com o mapa.
 const fir=bosque.conifera(env.theme?.arvores?.serra||'conifera');
 const palettes=[0x7f9c69,0x67895d,0xb19856,0x949a55,0x9b633e,0x668b5c,0x8fa767];
 let firs=0;
 for(let i=0;i<(T?0:1650);i++){
  const {x:X,z:Z}=point((x,y,z)=>y>(i%5===0?62:4)&&free(x,z,3));
  const n=34+Math.floor(random()*63),radius=39+random()*83;
  for(let j=0;j<n;j++){
   const x=X+(random()+random()-1)*radius,z=Z+(random()+random()-1)*radius,y=g(x,z);
   if(y<3.8||!free(x,z,1.25))continue;
   if(random()<(y>39?.75:.21)){
    const h=8+random()*10,w=h*(.82+random()*.45);
    fir(x,y-.29,z,w,h,w,random()*TAU,palettes[i%3]);
    solid(x,y-.32,z,w*.047,h*.69,w*.047,{tree:true});details.trees++;firs++;
   }else{
    const spot=tree(x,z);if(spot)spot.tint=palettes[(i+(j%7===0?1:0))%7];
   }
  }
  if(details.trees>=76500)break;
 }
 details.pines=firs;
 // Field plants are generated in deterministic 12 m ground cells. They never
 // produce a million individual Three nodes, nor do they affect peer physics.
 function plant(flower,blades=24){
  const v=[],colors=[],ix=[];
  function triangle(a,b,c,u,t){const k=v.length/3;v.push(...a,...b,...c);colors.push(...u,...u,...t);ix.push(k,k+1,k+2);}
  for(let k=0;k<(flower?9:blades);k++){
   const a=k*2.4,c=Math.cos(a),s=Math.sin(a),r=.36*Math.sqrt((k%8+.4)/8),h=.42+.55*Math.sin(k*11.3)**2,b=a*1.7+k,lean=.10+.17*Math.sin(k*5.1)**2,wd=.0135+.006*Math.sin(k*3.7)**2;
   const x=c*r,z=s*r,X=x+Math.cos(b)*lean*.34,Z=z+Math.sin(b)*lean*.34,tx=x+Math.cos(b)*lean,tz=z+Math.sin(b)*lean,ox=-Math.sin(b+.6)*wd,oz=Math.cos(b+.6)*wd,m=h*.58;
    const lo=[.045,.075,.022],mid=[.17,.235,.07],top=[.40,.47,.17];
    const q=v.length/3;v.push(x-ox,-.04,z-oz,x+ox,-.04,z+oz,X+ox*.8,m,Z+oz*.8,X-ox*.8,m,Z-oz*.8,tx,h,tz);colors.push(...lo,...lo,...mid,...mid,...top);ix.push(q,q+1,q+2,q,q+2,q+3,q+3,q+2,q+4);
    if(flower)for(let j=0;j<5;j++){
     const A=j*TAU/5,B=A+.94;
     triangle([tx,h,tz],[tx+.046*Math.cos(A),h+.02,tz+.046*Math.sin(A)],[tx+.048*Math.cos(B),h+.02,tz+.048*Math.sin(B)],[.9,.62,.2],[.9,.86,.78]);
    }
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(ix);geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));{const n=new Float32Array(v.length);for(let i=0;i<n.length;i+=3){n[i]=v[i]*.5;n[i+1]=1;n[i+2]=v[i+2]*.5;}geo.setAttribute('normal',new THREE.BufferAttribute(n,3));}return geo;
 }
 const shrub=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});wind(shrub);
 const bush=bosque.moita(env.theme?.arvores?.moita||'moita');
 for(const b of urban.gardens)for(const sign of S){
  const x=b.x+sign*5.1,z=b.z+b.s*(b.d+1.72);
  if(roadDistance(x,z)>7)bush(x,g(x,z)-.135,z,1.7,1.23,1.65,b.x,0x96aa6c);
 }
 for(let j=0;j<(T?0:1650);j++){
  const {x:X,z:Z}=point((x,y,z)=>y>2.7);
  for(let k=0;k<30;k++){
   const x=X+(random()-.5)*49,z=Z+(random()-.5)*49,h=.64+random()*1.7;
   if(g(x,z)<1.2||!free(x,z,1))continue;
   bush(x,g(x,z)-.13,z,h*1.28,h,h*1.34,k,palettes[(j+k%2)%7]);details.shrubs++;
  }
 }
 // Vegetação e geologia próprias de cada mapa novo.
 if(T)T.nature({env,urban,scatter,rock,tunnel,outcrop,fir,bush,shrub,bosque,surge,spray,pebbles,free,wind,moss,granite,brine,stone,palettes,TAU,coast,g});
 const meadowStyle=T?.meadow===undefined?{}:T.meadow;
 // Shrink only blades that intersect the immediate camera space. The
 // surrounding meadow, distant grass and physical brush remain unchanged.
 const meadowMaterial=shrub.clone();wind(meadowMaterial);
 const meadowWind=meadowMaterial.onBeforeCompile;
 meadowMaterial.onBeforeCompile=program=>{
  meadowWind(program);
  program.vertexShader=program.vertexShader.replace('#include <project_vertex>',`
   vec3 rootWorld=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
   transformed*=smoothstep(.24,.76,distance(cameraPosition,rootWorld));
   #include <project_vertex>
  `);
 };
 meadowMaterial.customProgramCacheKey=()=>'costa-close-camera-meadow';
 const grass=new THREE.InstancedMesh(plant(false,18),meadowMaterial,20250),flowers=new THREE.InstancedMesh(plant(true),meadowMaterial,1600),farGrass=new THREE.InstancedMesh(plant(false,5),shrub,22000);
 for(const m of [grass,flowers,farGrass]){m.frustumCulled=false;m.receiveShadow=true;m.name='Costa · prado';scene.add(m);}
 farGrass.name='Costa · prado distante';
 const pigment=new THREE.Color(),dummy=new THREE.Object3D();
 const flowerColors=[0xf4e7b3,0xffc743,0xf37268,0xcc99fe];
 const brush=new Set(),brushCell=(x,z)=>Math.floor(x*1.5)+16384*Math.floor(z*1.5);
 // Cache contiguous runs per meadow cell. Turning the camera only repacks
 // runs that enter or leave the frustum, never resamples the terrain.
 const fields=[grass,flowers,farGrass].map(m=>({m,runs:[],shown:[],matrices:new Float32Array(m.instanceMatrix.array.length),colors:new Float32Array(m.instanceMatrix.count*3)}));
 let lastX,lastZ;
 visibility.push(f=>{
  if(lastX==null)return;
  for(const a of fields){
   const m=a.m;let n=0,j=0,changed=false;
   for(const r of a.runs){
    if(f&&!f.intersectsBox(r.box))continue;
    if(a.shown[j]!==r||r.at!==n){
     a.shown[j]=r;r.at=n;changed=true;
     m.instanceMatrix.array.set(a.matrices.subarray(r.start*16,r.end*16),n*16);
     m.instanceColor.array.set(a.colors.subarray(r.start*3,r.end*3),n*3);
    }
    j++;n+=r.end-r.start;
   }
   a.shown.length=j;m.count=n;m.visible=n>0;
   if(changed){m.instanceMatrix.updateRange.count=n*16;m.instanceColor.updateRange.count=n*3;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;}
  }
 });
 streams.push(p=>{
  const ix=Math.floor(p.x/12),iz=Math.floor(p.z/12);
  if(p.height>42||!meadowStyle){grass.visible=flowers.visible=farGrass.visible=false;lastX=null;return;}
  if(ix===lastX&&iz===lastZ)return;
  for(const a of fields)a.runs.length=a.shown.length=0;
  brush.clear();grass.visible=flowers.visible=farGrass.visible=true;lastX=ix;lastZ=iz;grass.count=flowers.count=farGrass.count=0;
  const quality=FortzoneSettings.get('vegetation'),farR=quality==='low'?57:quality==='high'?86:72,ring=Math.ceil(farR/12);
  for(let a=ix-ring;a<=ix+ring;a++)for(let b=iz-ring;b<=iz+ring;b++){
   for(const field of fields)field.start=field.m.count;
   let minY=Infinity,maxY=-Infinity;
   let seed=(Math.imul(a,49157)^Math.imul(b,73856093))>>>0;
   const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const max=(125+rand()*122)*(meadowStyle.density??1)*({low:.45,high:1.25}[FortzoneSettings.get('vegetation')]||1),base=.29+rand()*.53,bloom=rand()>.6,tone=flowerColors[Math.floor(rand()*4)];
   for(let k=0;k<max;k++){
    const X=(a+rand())*12,Z=(b+rand())*12,h=base*(.48+rand());
    const edge=Math.hypot(X-12*(ix+.5),Z-12*(iz+.5)),outer=edge>53||edge>43&&k%4===0;
    if(edge>=farR||outer&&k%4!==0)continue;
    const y=g(X,Z);
    const fade=outer?THREE.MathUtils.smoothstep(edge,44,60)*(1-THREE.MathUtils.smoothstep(edge,farR*.82,farR)):1-THREE.MathUtils.smoothstep(edge,35,53);
    if(!fade||y<(meadowStyle.minY??2.6)||roadDistance(X,Z)<5.7||FieldKit.trilhaEm(X,Z)||meadowStyle.skip?.(X,Z,y))continue;
    let density=1;
    if(game?.training){
      const dx=Math.abs(X),dz=Math.min(Math.abs(Z-CAMP_NORTH),Math.abs(Z-CAMP_SOUTH));
      const border=Math.max(dx-140,dz-100);
      density=THREE.MathUtils.smoothstep(border+3*Math.sin(X*.4)*Math.cos(Z*.3),-16,12);
      if(!density||border>=0&&occupied(X,Z))continue;
    }else if(occupied(X,Z))continue;
    const m=outer?farGrass:bloom&&k%7===0?flowers:grass;
    if(m.count>=m.instanceMatrix.count)continue;
    if(!outer&&h*fade*density>.41)brush.add(brushCell(X,Z));
    if(y<minY)minY=y;if(y>maxY)maxY=y;
    dummy.position.set(X,y-.032,Z);dummy.rotation.y=k*2.1;dummy.scale.set(outer?1.45:.93,h*fade*density,outer?1.45:.93);dummy.updateMatrix();
    m.setMatrixAt(m.count,dummy.matrix);
    m.setColorAt(m.count++,pigment.setHex(m===flowers?tone:(k%2?meadowStyle.a??0x83ab5c:meadowStyle.b??0x9cb864)));
   }
   if(minY<=maxY){
    const box=new THREE.Box3(new THREE.Vector3(a*12-2,minY-1,b*12-2),new THREE.Vector3(a*12+14,maxY+3,b*12+14));
    for(const field of fields)if(field.m.count>field.start)field.runs.push({box,start:field.start,end:field.m.count,at:-1});
   }
  }
  for(const a of fields){
   const m=a.m;a.matrices.set(m.instanceMatrix.array.subarray(0,m.count*16));
   if(m.count)a.colors.set(m.instanceColor.array.subarray(0,m.count*3));
  }
 });
 // Rock shoulders soften the cut ends of each tunnel. Leave a clear
 // path along the entire axis, including both exits and the ore carts.
 for(const m of mines)for(const end of S)for(const side of S){
  const z=m.z+end*m.half;
  for(let n=0;n<(m.kind==='arch'?1:3);n++){
   const r=n===0?1.52:2.13+n*.26,x=m.x+side*(5.92+n*2.06);
   rock(x,z+end*(.24+.43*n),r,n===0?3.52:5.8-n*.95,r*.7,(m.half+n)%9);
  }
 }
 details.solidRocks=boulders.length;
 for(const batch of groups){
  const {cells,geo,material,range:maxRange,count,shadow}=batch;
  if(!count)continue;
  const mesh=new THREE.InstancedMesh(geo,material,count);mesh.frustumCulled=false;
  mesh.name='Costa · '+(material===spray?'espuma':'rochas');
  mesh.castShadow=mesh.receiveShadow=shadow;scene.add(mesh);
  let X,Z,previous;
  streams.push(p=>{
   const range=Math.min(p.range,maxRange,material===spray?80:Infinity);
   const a=Math.floor(p.x/20),b=Math.floor(p.z/20);
   if(a===X&&b===Z&&previous===range)return;previous=range;
   X=a;Z=b;mesh.count=0;
   for(let i=Math.floor((p.x-range)/80);i<=Math.floor((p.x+range)/80);i++)
   for(let j=Math.floor((p.z-range)/80);j<=Math.floor((p.z+range)/80);j++){
    const list=cells.get(i+1024*j);if(!list)continue;
    for(const spot of list)if((spot.x-p.x)**2+(spot.z-p.z)**2<range*range){
     mesh.setMatrixAt(mesh.count,spot.mat);
     if(material!==spray)mesh.setColorAt(mesh.count,pigment.setHex(spot.tint));
     mesh.count++;
    }
   }
   mesh.visible=mesh.count>0;
   if(mesh.visible){
    mesh.instanceMatrix.updateRange.count=mesh.count*16;mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor){mesh.instanceColor.updateRange.count=mesh.count*3;mesh.instanceColor.needsUpdate=true;}
   }
  });
 }
 function update(p,t,rain){
  clock.value=t;wet.value=rain;
  moss.roughness=.94-.46*rain;granite.roughness=.93-.49*rain;brine.roughness=.42-.25*rain;
 }
 return {mines,boulders,coast,update,inBrush:(x,z)=>brush.has(brushCell(x,z))};
}
