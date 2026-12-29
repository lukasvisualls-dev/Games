// FORTZONE original source. Units in metres, +Z forward, Y up.
// id, display name, type, width, length, height, paint, speed, acceleration, engine fundamental
const FleetArt=(()=>{
 // 2.5: nao ha mais veiculo desenhado em codigo. Buggy, quadriciclo, moto,
 // scooter, triciclo, blindado, planador e a picape antiga sairam do jogo: na
 // rua so andam os seis carros do pacote (imports, mais abaixo).
 const T=THREE,V=T.Vector3,pi=Math.PI,tau=pi*2,side=[-1,1];
 const black=0x181a1c,rubber=0x29282a,steel=0x8d908f,chrome=0xc1c3bc,seat=0x343536,white=0xf2ece0,red=0xac251b,amber=0xff9922;
 const mats={},textures={},cache=new Map();
 function mat(key){
  if(!mats[key]){
   const opt={vertexColors:true,side:T.DoubleSide,roughness:.87,metalness:.08};
   if(key==='paint'||key==='steel')Object.assign(opt,textures,{metalness:key==='paint'?.31:.74,roughness:key==='paint'?.35:.49,normalScale:new T.Vector2(.44,.44)});
   if(key==='glass')Object.assign(opt,{transparent:true,opacity:.26,depthWrite:false,roughness:.12});
   if(key==='light')Object.assign(opt,{emissive:0xffefa5,emissiveIntensity:1.1});
   mats[key]=new T.MeshStandardMaterial(opt);mats[key].name=key;
   if(key==='reflector'||key==='rainPane')BorealFX.surface(mats[key],key==='rainPane');
  }
  return mats[key];
 }
 async function load(){
  await Promise.all(Object.entries({map:'enamel',normalMap:'relief',roughnessMap:'abrasion'}).map(async([key,file])=>{
   const m=await new T.TextureLoader().loadAsync('assets/fleet/'+file+'.jpg');
   m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;textures[key]=m;
  }));
 }
 // Batches geometry per material inside each moving part, preserving local pivots.
 function kit(name){
  const group=new T.Group(),batches=new Map();group.name=name;
  function add(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,k='trim'){
   if(!batches.has(k))batches.set(k,{p:[],n:[],uv:[],col:[],ix:[]});
   const b=batches.get(k),base=b.p.length/3,clr=new T.Color(c);
   geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
   if(!geo.attributes.normal)geo.computeVertexNormals();
   const a=geo.attributes.position,n=geo.attributes.normal;
   for(let i=0;i<a.count;i++){
    const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),A=n.getX(i),B=n.getY(i),C=n.getZ(i);
    b.p.push(X,Y,Z);b.n.push(A,B,C);b.col.push(clr.r,clr.g,clr.b);
    b.uv.push((Math.abs(A)>.65?Z:X)*.63,(Math.abs(B)>.65?Z:Y)*.63);
   }
   for(let i=0;i<(geo.index?.count||a.count);i++)b.ix.push(base+(geo.index?geo.index.getX(i):i));
   geo.dispose();
  }
  function finish(){
   for(const [k,b] of batches){
    const geo=new T.BufferGeometry();
    for(const [n,a,d] of [['position',b.p,3],['normal',b.n,3],['color',b.col,3],['uv',b.uv,2]])geo.setAttribute(n,new T.Float32BufferAttribute(a,d));
    geo.setIndex(b.ix);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat(k));mesh.name=name+'_'+k;
    mesh.userData={sharedBattleGeometry:true,sharedBattleMaterial:true,paint:k==='paint'};
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
   }
   batches.clear();return group;
  }
  const box=(x,y,z,w,h,d,c,k='trim',rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz,k);
  const oval=(x,y,z,w,h,d,c,k='trim')=>add(new T.SphereGeometry(1,20,12).scale(w,h,d),c,x,y,z,0,0,0,k);
  function pipe(a,b,r,c,k='trim',r2=r){
   const p=new V(...a),q=new V(...b),dir=q.clone().sub(p),mid=p.add(q).multiplyScalar(.5);
   const g=new T.CylinderGeometry(r2,r,dir.length(),10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()));
   add(g,c,...mid.toArray(),0,0,0,k);
  }
  function quad(a,b,c,d,color,k='paint'){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));g.setIndex([0,1,2,0,2,3]);add(g,color,0,0,0,0,0,0,k);
  }
  function loft(rings,c,k='paint'){
   const g=new T.BufferGeometry(),ix=[],n=rings[0].length;
   g.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3));
   for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n);
   }
   const end=n*(rings.length-1);
   for(let i=2;i<n;i++)ix.push(0,i,i-1,end,end+i-1,end+i);
   g.setIndex(ix);g.computeVertexNormals();add(g,c,0,0,0,0,0,0,k);
  }
  function child(o,x=0,y=0,z=0){o.position.set(x,y,z);group.add(o);return o;}
  function chair([x,y,z],w=.57){
   oval(x,y,z,w*.56,.095,.335,seat);box(x,y+.27,z-.27,w,.53,.13,seat,'trim',-.11);
   oval(x,y+.62,z-.31,.168,.135,.075,rubber);
   for(const s of side)pipe([x+s*w*.38,y+.05,z-.19],[x+s*w*.38,y+.5,z-.26],.014,0x686156);
  }
  return {add,box,oval,pipe,quad,loft,child,chair,finish,group};
 }
 function rotor(size,count,i){
  const b=kit('propeller-'+i);
  for(let j=0;j<count;j++){
   const a=j*tau/count;
   b.add(new T.SphereGeometry(1,10,8).scale(size*.088,size*.54,size*.035),black,-Math.sin(a)*size*.48,Math.cos(a)*size*.48,0,0,.4,a);
   b.box(-Math.sin(a)*size*.936,Math.cos(a)*size*.936,0,size*.09,size*.042,size*.04,amber,'trim',0,0,a);
  }
  b.oval(0,0,.08,size*.16,size*.16,size*.29,steel,'steel');return b.finish();
 }
 function transport(){
  const b=kit('Boreal C-4'),{loft,pipe,child,box,quad,oval}=b,paint=0x647582,dark=0x3d4947;
  const rings=[[-13,.21,2.05],[-11,.65,1.83],[-8,1.24,1.25],[-5,1.93,.07],[-3,2.03,0],[7.4,2.03,0],[9.22,1.84,-.09],[10.32,1.45,-.24],[11.29,.93,-.456],[11.76,.4,-.53],[11.83,.09,-.53]];
  loft(rings.map(([z,r,y])=>Array.from({length:32},(_,i)=>[r*Math.cos(tau*i/32),y+1.047*r*Math.sin(tau*i/32),z])),paint);
  for(const s of side){
   const cross=(x,y,z,r,t)=>Array.from({length:14},(_,i)=>[s*x,y+t*Math.sin(tau*i/14),z+r*Math.cos(tau*i/14)]);
   loft([cross(0,1.74,1,2.37,.49),cross(8.8,1.76,1,2.27,.39),cross(16.32,1.79,.98,1.31,.189),cross(16.72,1.81,.94,1.11,.102)],paint);
   loft([cross(0,2,-10.9,1.77,.237),cross(6.24,2.15,-11.831,.94,.115)],paint);
   oval(s*16.65,1.83,1.82,.095,.08,.168,s>0?red:0x2baa65,'light');
   for(const x of [4.29,8.59]){
    oval(s*x,1.04,2.16,.776,.839,2.778,dark,'paint');
    pipe([s*x,1.04,3.75],[s*x,1.04,4.34],.725,steel,'steel',.584);
    oval(s*x,.487,4.01,.467,.25,.21,black);
    child(rotor(1.92,4,x*s),s*x,1.08,4.69);
    pipe([s*x,.898,.01],[s*x,.86,-.998],.338,black,'steel');
   }
   oval(s*1.872,-.941,-.88,.617,.784,3.395,paint,'paint');
   const wind=[[s*.044,1.91,9.1],[s*1.31,1.6,9.15],[s*1.455,.493,10.59],[s*.044,.533,11.22]];
   quad(wind[1],wind[2],[s*2.07,.462,8.12],[s*1.72,1.47,8.15],0x183440,'steel');
   quad(wind[0],wind[1],[s*.97,1.808,7.45],[s*.044,2.146,7.42],paint);
   quad([s*.97,1.808,7.45],wind[1],[s*1.72,1.47,8.15],[s*1.72,1.21,7.42],paint);
   for(const z of [-3.57,-3.29])b.add(new T.TorusGeometry(2.042,.061,4,32).scale(1,1.047,1),amber,0,0,z);
   for(const j of [-1,0,1])box(s*3.2,-.27+j*.24,3.15,.306,.155,.129,white);
   for(const z of [-9.12,-6.84,-4.61])pipe([s*2.03,-.57,z],[s*2.03,.41,z],.026,steel,'steel');
   quad(...wind,0x10222b,'steel');
   for(let k=0;k<4;k++)pipe(wind[k],wind[(k+1)%4],.044,dark,'steel');
   for(let k=0;k<3;k++)oval(s*1.972,.585,7.12-k*.543,.127,.293,.222,0x10222b,'steel');
   quad([s*1.21,1.336,9.05],[s*1.68,1.11,7.86],[s*2.01,.531,7.92],[s*1.28,.69,10.02],0x273741,'steel');
   for(const z of [-4.81,-3.9,2.73,4.04,5.47,6.61])oval(s*2.008,.363,z,.09,.198,.196,black);
   for(const [z,r,y] of rings.slice(2,-4))b.add(new T.TorusGeometry(r,.014,4,32).scale(1,1.047,1),dark,0,y,z);
   quad([s*.28,1.9,-7.06],[s*.254,2,-12.83],[s*.085,7.75,-13.77],[s*.066,7.75,-11.36],paint);
   quad([s*.25,1.9,-7.06],[s*.066,7.75,-11.36],[-s*.066,7.75,-11.36],[-s*.25,1.9,-7.06],dark);
   box(s*.17,6.89,-12.3,.041,.35,2.39,amber);
   pipe([s*1.63,-1,-4.88],[s*.83,.6,-9.4],.06,dark);
  }
  const ramp=kit('ramp');ramp.box(0,0,-1.9,2.49,.15,3.8,dark,'steel');
  for(let j=0;j<11;j++)ramp.box(0,.08,-j*.32-.16,2.45,.054,.066,steel);
  child(ramp.finish(),0,-1.81,-4.4).rotation.x=.51;
  oval(0,7.79,-13.45,.083,.08,.14,red,'light');
  return b.finish();
 }
 /* 2.5: a partida sai de um jato de passageiros de verdade (fz25aviao.glb). O
    cargueiro desenhado em codigo continua so no suprimento, porque e ele que
    tem a rampa por onde a caixa cai. */
 function plane(jato=false){
  if(jato&&cache.has('jato'))return cache.get('jato').clone(true);
  if(!cache.has('air'))cache.set('air',transport());
  return cache.get('air').clone(true);
 }
 async function carregaJato(){
  if(cache.has('jato'))return;
  const g=(await new BattleGLTF.GLTFLoader().loadAsync('assets/costa/fz25aviao.glb')).scene;g.name='Jato';
  g.traverse(o=>{if(!o.isMesh)return;o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;o.userData.sharedBattleGeometry=o.userData.sharedBattleMaterial=true;if(o.material.map)o.material.map.anisotropy=8;o.material.envMapIntensity=.8;});
  const poe=(geo,mat,x,y,z,nome)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=nome;o.userData.sharedBattleGeometry=o.userData.sharedBattleMaterial=true;g.add(o);return o;};
  // Luzes de navegacao: vermelha na asa esquerda, verde na direita, branca
  // piscando na cauda e na barriga. Sao bolinhas acesas, nao luz de cena.
  const bola=new T.SphereGeometry(.16,8,6),luz=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  poe(bola,luz(0xff2a1c),18.1,.62,-2.6,'luz');poe(bola,luz(0x25ff6a),-18.1,.62,-2.6,'luz');
  poe(bola,luz(0xffffff),0,8.7,-16.9,'pisca');poe(bola,luz(0xff3a2a),0,-2.2,1,'pisca');
  // Esteira de condensacao atras de cada motor.
  const cv=document.createElement('canvas');cv.width=8;cv.height=256;const c=cv.getContext('2d'),d=c.createImageData(8,256);
  for(let y=0;y<256;y++)for(let x=0;x<8;x++){const i=(y*8+x)*4,t=y/255,b=1-Math.abs(x-3.5)/4.2;d.data[i]=d.data[i+1]=d.data[i+2]=255;d.data[i+3]=255*.42*b*Math.min(1,t*9)*Math.pow(1-t,1.6);}
  c.putImageData(d,0,0);const tx=new T.CanvasTexture(cv);tx.flipY=false;
  const mat=new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}),v=[],uv=[],ix=[];
  for(const [dx,dy] of [[1,0],[0,1]])for(const k of [0]){const n=v.length/3;v.push(-.42*dx,-.42*dy,0,.42*dx,.42*dy,0,2.6*dx,2.6*dy,-150,-2.6*dx,-2.6*dy,-150);uv.push(0,0,1,0,1,1,0,1);ix.push(n,n+1,n+2,n,n+2,n+3);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
  for(const s of side){const o=poe(geo,mat,s*6.1,-1.5,1,'esteira');o.frustumCulled=false;o.renderOrder=2;}
  cache.set('jato',g);
 }
 function fly(o,time,open){
  if(!o?.visible)return;
  for(const m of o.children){
   if(m.name.startsWith('propeller'))m.rotation.z=time*32;
   else if(m.name==='pisca')m.visible=(time*1.1)%1<.09||((time*1.1+.16)%1<.05);
   if(m.name==='ramp')m.rotation.x=open?.51-.68*Math.min(1,time/3):.51;
  }
 }
 function forecourt(i){
  const colors=[0x217675,0xa33c31,0x353f4a,0x475b38,0x1c466e,0x754938,0x267067,0x494748];
  const b=kit('Boreal '+i),{box,pipe,oval,child}=b,c=colors[i%8],accent=[amber,white,0x8aabab,0xd6cc9e][i%4];
  const worn=i%4===3,old=i%3===1;
  // Raised fascia lettering on the roof, in world units.
  const font=['110101110101110','111101101101111','110101110101101','111100110100111','010101111101101','100100100100111'];
  for(const s of side){
   for(let j=0;j<font.length;j++)for(let n=0;n<15;n++)if(font[j][n]==='1'){
    box(s*((j-2.5)*.32+(n%3-1)*.064),4.211+(2-Math.floor(n/3))*.06,s*4.062,.064,.06,.019,white);
   }
   for(const x of [-1,1])box(x*4.05,4.21,s*4.063,5.46,.08,.024,accent);
   if(i%3===1)for(let x=-6;x<=6;x+=2)box(x,4.62,s*1.99,.085,.12,4.17,steel,'steel',s*.102);
   if(i%3===2){
    for(const x of [-4,4])pipe([x,2.49,0],[x+s*1.42,4.04,s*1.93],.069,accent,'paint');
   }
  }
  for(const s of side){
   box(0,4.18,s*3.995,14.08,.45,.09,c,'paint');box(0,4.065,s*4.05,14.08,.064,.024,accent);
   box(s*7.02,4.18,0,.125,.46,8,c,'paint');
   if(i%2===1)box(0,4.52,s*2.07,14.28,.133,4.21,c,'paint',s*.102);
   for(let k=0;k<8;k++)box(k*1.9-6.65,3.87,s*2.15,.122,.061,2.36,white,'light');
   // Shelf stock, two shop windows and lintel.
   box(2.84*s,1.68,-4.857,3.34,1.53,.096,0x1d3b44,'rainPane');
   for(const y of [.92,2.43])box(2.84*s,y,-4.74,3.57,.085,.142,white);
   for(let k=-1;k<2;k++)box(2.84*s+k*1.67,1.68,-4.734,.076,1.56,.13,chrome);
   box(0,2.903,-4.81,10.38,.46,.233,c,'reflector');
   for(let row=0;row<3;row++)for(let j=0;j<8;j++)box(s*(2.25+j*.196),.5+row*.447,-7.85,.148,.246,.178,[c,amber,red,white][(j+row+i)%4]);
   const p=kit('pump-'+s);
   p.box(0,.09,0,1.31,.18,1.13,0x898881,'steel');
   p.box(0,.25,0,1.13,.17,.88,black);
   p.box(0,.84,0,.967,1.23,.756,c,'paint');
   if(old)p.oval(0,1.931,0,.528,.33,.403,c,'paint');
   else p.box(0,2.092,0,1.14,.13,.908,accent,'paint');
   p.box(0,1.589,0,1.078,.888,.843,worn?steel:white,'paint');
   for(const face of side){
    p.box(0,1.699,.43*face,.87,.396,.035,black);
    if(old){
     p.pipe([0,1.69,.438*face],[0,1.69,.463*face],.171,white);
     p.pipe([0,1.69,.47*face],[-.089,1.772,.47*face],.012,black);
    }else for(let j=0;j<5;j++){
     const X=(j-2)*.139;
     for(let d=0;d<7;d++){
      const digit=[0,1,2,5,0][face>0?j:4-j];
      const order=face>0||d<3?d:d<5?d+2:d-2;
      if(!['023456','56','01236','','','01245'][digit].includes(String(order)))continue;
      p.box(X+(d<3?0:d<5?-.043:.043),1.7+(d<3?(d-1)*.099:d%2?.05:-.05),.452*face,d<3?.087:.012,d<3?.012:.083,.009,0xa5dbb7,'light');
     }
    }
    if(!old)p.box(0+face*.069,1.599,.455*face,.021,.021,.009,0xa5dbb7,'light');
    for(let j=-2;j<=2;j++)p.box(j*.137,1.346,.436*face,.101,.067,.037,[red,black,amber,black,c][j+2]);
    p.box(0,.495,face*.391,.8,.056,.021,accent);
    for(let j=0;j<5;j++)p.box(0,.691+j*.046,.39*face,.54,.016,.025,black);
   }
   for(let j=0;j<4;j++)p.oval((j%2?1:-1)*.427,1.248+Math.floor(j/2)*.717,.43,.017,.017,.018,steel);
   p.add(new T.TubeGeometry(new T.CatmullRomCurve3([[.51,1.947,.15],[.797,1.82,.15],[.875,.5,.128],[.66,.358,.168],[.591,1.24,.32]].map(v=>new V(...v))),29,.036,8),black);
   const nozzle=kit('nozzle');nozzle.box(0,0,0,.11,.319,.121,black,'trim',.36);
   nozzle.pipe([0,.15,0],[-.16,.232,-.047],.039,chrome,'steel');
   nozzle.box(.07,.069,.009,.105,.237,.097,accent,'paint');
   p.child(nozzle.finish(),.589,1.38,.327);
   for(const f of side){
    p.pipe([0,.082,f*.8],[0,.875,f*.8],.07,accent,'steel');
    p.pipe([0,.545,f*.8],[0,.643,f*.8],.073,black);
   }
   child(p.finish(),s*4,0,.26);
  }
  return b.finish();
 }
 function station(i){
  if(!cache.has(i))cache.set(i,forecourt(i));
  return cache.get(i).clone(true);
 }
 // id, nome, tipo, velocidade max, aceleracao, frequencia do motor
 const imports=[
  ['sedan25','Sedã Litorâneo','sedan',32,10.5,46],
  ['hatch25','Hatch Urbano','compact',30,11,54],
  ['suv25','SUV Boreal','jeep',29,9.5,41],
  ['van25','Van Carreto','van',25,7.2,36],
  ['coupe25','Cupê Maré','coupe',38,13.5,34],
  ['offroad25','Trilheiro 4x4','jeep',28,9.8,44]];
 // Arquivo, comprimento real em metros, se o nariz aponta para -Z, e os bancos.
 const CARROS25={
  // inverter: conferido olhando os seis de frente. Cinco vieram com o nariz
  // para -Z; so o cupe ja apontava para +Z.
  sedan25:  {arq:'fz25sedan',  comp:4.44,inverter:true, larg:1.82,alt:1.42,bancos:4},
  hatch25:  {arq:'fz25hatch',  comp:4.02,inverter:true, larg:1.78,alt:1.42,bancos:4},
  suv25:    {arq:'fz25suv',    comp:4.72,inverter:true, larg:1.92,alt:1.80,bancos:4},
  van25:    {arq:'fz25van',    comp:4.84,inverter:true, larg:1.90,alt:1.88,bancos:4},
  coupe25:  {arq:'fz25coupe',  comp:4.26,inverter:false,larg:1.80,alt:1.34,bancos:2},
  offroad25:{arq:'fz25offroad',comp:4.10,inverter:true, larg:1.86,alt:1.66,bancos:4}
 };
 // Monta um GLB de carro na convencao da frota: +Z para frente, metros, pivo
 // de roda no centro dela para girar e esterçar.
 // Sombra de contato: sem ela o carro parece flutuar um palmo do chao.
 const sombraGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);let sombraM=null;
 function sombraMat(){
  if(sombraM)return sombraM;
  const n=64,d=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=Math.abs((x+.5)/n*2-1),v=Math.abs((y+.5)/n*2-1),f=t=>{t=Math.min(1,Math.max(0,(1-t)/.42));return t*t*(3-2*t);};
   d[(y*n+x)*4+3]=Math.round(238*f(u)*f(v));
  }
  const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
  return sombraM=new T.MeshBasicMaterial({map:t,color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,name:'sombra'});
 }
 async function carroImportado(id,nome,tipo,max,accel,hz){
  const C=CARROS25[id];
  const cena=(await new BattleGLTF.GLTFLoader().loadAsync('assets/costa/'+C.arq+'.glb')).scene;
  cena.updateMatrixWorld(true);
  const eRoda=o=>/^Wheel/i.test(o.name||'');
  const temMalha=o=>{let s=false;o.traverse(k=>{if(k.isMesh)s=true;});return s;};
  const rodas=[];
  cena.traverse(o=>{
   if(!eRoda(o)||!temMalha(o))return;
   for(let a=o.parent;a;a=a.parent)if(eRoda(a))return;   // so o no de cima
   rodas.push(o);
  });
  if(rodas.length!==4)throw Error('Carro '+id+' com '+rodas.length+' rodas, esperava 4');
  const caixaDe=o=>new T.Box3().setFromObject(o);
  const todo=caixaDe(cena),meio=todo.getCenter(new T.Vector3());
  // Os modelos do pacote nao estao alinhados com nenhum eixo: cada um vem
  // girado um tanto. O angulo sai das proprias rodas. Entre os 6 pares de
  // rodas, os 2 maiores sao as diagonais e os 2 do meio sao as laterais --
  // e lateral aponta para a frente do carro.
  const centros=rodas.map(r=>caixaDe(r).getCenter(new T.Vector3()));
  const pares=[];
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)
   pares.push(new T.Vector3().subVectors(centros[j],centros[i]));
  pares.sort((u,v)=>u.length()-v.length());
  const frente=new T.Vector3();
  for(const lado of [pares[2],pares[3]]){
   const v=lado.clone();v.y=0;
   if(frente.lengthSq()&&v.dot(frente)<0)v.negate();
   frente.add(v);
  }
  const giro=-Math.atan2(frente.x,frente.z)+(C.inverter?Math.PI:0);
  // Comprimento medido depois de girar. Girar os cantos da caixa alinhada
  // aos eixos daria uma caixa maior que o carro e o deixaria curto demais,
  // entao a medida sai dos vertices mesmo.
  const R=new T.Matrix4().makeRotationY(giro);
  let zMin=Infinity,zMax=-Infinity;
  const ponto=new T.Vector3();
  cena.traverse(o=>{
   if(!o.isMesh)return;
   const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    ponto.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    ponto.x-=meio.x;ponto.z-=meio.z;ponto.applyMatrix4(R);
    if(ponto.z<zMin)zMin=ponto.z;
    if(ponto.z>zMax)zMax=ponto.z;
   }
  });
  if(!(zMax>zMin))throw Error('Carro '+id+' sem comprimento');
  const k=C.comp/(zMax-zMin);
  const B=new T.Matrix4().makeScale(k,k,k).multiply(R)
   .multiply(new T.Matrix4().makeTranslation(-meio.x,-todo.min.y,-meio.z));
  const model=new T.Group();model.name=nome;
  const naRoda=new Set();
  for(const r of rodas)r.traverse(o=>naRoda.add(o));
  for(const r of rodas){
   const c=caixaDe(r).getCenter(new T.Vector3()).applyMatrix4(B);
   const pivo=new T.Group();pivo.position.copy(c);model.add(pivo);
   const volta=new T.Matrix4().makeTranslation(-c.x,-c.y,-c.z).multiply(B);
   r.traverse(o=>{if(!o.isMesh)return;
    const m=new T.Mesh(o.geometry,o.material);m.name='pneu';m.castShadow=m.receiveShadow=true;
    m.applyMatrix4(new T.Matrix4().multiplyMatrices(volta,o.matrixWorld));pivo.add(m);});
   pivo.userData.r=pivo.position.y;
  }
  // +Z e a frente. Nomeia pelo sinal de z e de x, como a picape.
  for(const pivo of model.children){
   const frente=pivo.position.z>0;
   pivo.name='wheel-'+(frente?'front':'rear')+'-'+(pivo.position.x<0?'L':'R');
  }
  const corpo=new T.Group();corpo.name='carroceria';
  cena.traverse(o=>{if(!o.isMesh||naRoda.has(o))return;
   const m=new T.Mesh(o.geometry,o.material);m.name=o.name||'corpo';m.castShadow=!/^(Glass|Optics)/i.test(o.material.name);m.receiveShadow=true;
   m.applyMatrix4(new T.Matrix4().multiplyMatrices(B,o.matrixWorld));corpo.add(m);});
  model.add(corpo);model.updateMatrixWorld(true);
  // Onde fica o banco: sai do vidro do proprio carro, nao de um chute. A
  // base do para-brisa e a linha de cintura; o assento fica pouco abaixo
  // dela e a cabeca do boneco ainda sobra debaixo do teto. Chutar a altura
  // punha o boneco sentado em cima do teto.
  let cintura=null,teto=0;
  corpo.children.forEach(m=>{
   const b=new T.Box3().setFromObject(m);
   teto=Math.max(teto,b.max.y);
   if(/glass|window|vidro/i.test(m.name))cintura=cintura===null?b.min.y:Math.min(cintura,b.min.y);
  });
  if(cintura===null)cintura=teto*.55;
  // Boneco sentado ocupa cerca de 0,86 m do assento ao alto da cabeca.
  const hb=Math.max(.18,Math.min(cintura-.30,teto-.92));
  // 2.5: com o banco num lugar fixo a cabeca do motorista saia pelo teto do
  // seda e do 4x4: ali em cima ja e para-brisa inclinado, nao teto. Agora o
  // perfil do teto sai da carroceria, a fila da frente recua ate caber e, se
  // ainda assim faltar altura, o banco desce.
  const perfil=new Float32Array(121).fill(0),quina=new T.Vector3();
  corpo.children.forEach(m=>{
   const a=m.geometry.attributes.position,ix=m.geometry.index,q=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
   for(let i=0,L=ix?ix.count:a.count;i<L;i+=3){
    for(let j=0;j<3;j++)q[j].fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(m.matrix);
    // Amostra o triangulo: no teto cada um tem mais de um metro.
    const n=Math.max(1,Math.min(48,Math.ceil(Math.max(q[0].distanceTo(q[1]),q[1].distanceTo(q[2]),q[2].distanceTo(q[0]))/.045)));
    for(let u=0;u<=n;u++)for(let w=0;w<=n-u;w++){
     quina.set(0,0,0).addScaledVector(q[0],u/n).addScaledVector(q[1],w/n).addScaledVector(q[2],(n-u-w)/n);
     const f=Math.round(quina.z*20)+60;if(f<0||f>120||Math.abs(Math.abs(quina.x)-.37)>.24)continue;
     if(quina.y>perfil[f])perfil[f]=quina.y;
    }
   }
  });
  const vao=z=>{let y=9;for(let d=0;d<=.30;d+=.05){const p=perfil[Math.max(0,Math.min(120,Math.round((z+d)*20)+60))];if(p>0)y=Math.min(y,p);}return y;};
  const cabe=.90;let zf=C.bancos===2?.05:.30;
  for(let z=zf,melhor=0;z>=-.25;z-=.05){const y=vao(z);if(y>=hb+cabe){zf=z;break;}if(y>melhor){melhor=y;zf=z;}}
  const fila=z=>{const y=Math.max(.16,Math.min(hb,vao(z)-cabe));return [[-.37,y,z],[.37,y,z]];};
  const bancos=C.bancos===2?fila(zf):[...fila(zf),...fila(zf-.84)];
  const sombra=new T.Mesh(sombraGeo,sombraMat());sombra.name='sombra';sombra.scale.set(C.larg*1.42,1,C.comp*1.2);
  sombra.position.y=.035;sombra.userData.paint=false;sombra.userData.sharedBattleGeometry=sombra.userData.sharedBattleMaterial=true;sombra.castShadow=sombra.receiveShadow=false;model.add(sombra);
  const trim=kit('banco-'+id);bancos.forEach(b=>trim.chair(b,.46));model.add(trim.finish());
  return {id,name:nome,type:tipo,width:C.larg,length:C.comp,height:teto,model,
   layout:bancos,seats:bancos.length,open:false,heavy:C.bancos===4,max,accel,hz,
   glider:false,amphibious:false};
 }
 /* Pintura: na textura, a lataria e a parte com cor e o resto (para-choque,
    grade, vao de porta) e cinza. O shader troca so a cor da lataria e guarda o
    sombreado da foto, entao qualquer cor fica com cara de fabrica. O SUV e a
    excecao: a lataria dele e grafite, e sai pelo brilho em vez da cor. */
 const LATARIA={sedan25:.31,hatch25:.95,suv25:-.0185,van25:.098,coupe25:.78,offroad25:.0212};
 const latas=new WeakMap(),pintados=new Map();
 function pinta(material,cor){
  const base=latas.get(material)?.base||material,claro=latas.get(base)?.claro;
  if(claro===undefined)return null;
  const chave=base.uuid+'/'+cor;if(pintados.has(chave))return pintados.get(chave);
  const m=base.clone(),u={corLata:{value:new T.Color(cor).convertSRGBToLinear()},claroLata:{value:claro}};
  m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,u);
   shader.fragmentShader='uniform vec3 corLata;uniform float claroLata;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    {vec3 t=diffuseColor.rgb;float hi=max(t.r,max(t.g,t.b)),lo=min(t.r,min(t.g,t.b)),sat=(hi-lo)/(hi+.0004);
     float k=claroLata>0.?smoothstep(.45,.72,sat)*smoothstep(.0015,.006,hi):smoothstep(.0012,.0021,hi)*(1.-smoothstep(.045,.09,hi));
     float som=hi/abs(claroLata);if(claroLata<0.)som=pow(som,.3);
     diffuseColor.rgb=mix(t,corLata*clamp(som,0.,1.25),k);}`);};
  m.customProgramCacheKey=()=>'fleet-lataria';
  latas.set(m,{base,claro});pintados.set(chave,m);return m;
 }
 async function imported(){
  const out=[];
  try{await carregaJato();}catch(e){console.warn('Jato indisponivel, vai o cargueiro:',e?.message||e);}
  // Um carro que nao carregue nao derruba os outros nem a partida.
  for(const [id,name,type,max,accel,hz] of imports){
   try{
    const t=await carroImportado(id,name,type,max,accel,hz);
    t.model.traverse(o=>{const m=o.isMesh&&o.material;if(!m)return;
     if(/^Body/i.test(m.name)){latas.set(m,{base:m,claro:LATARIA[id]});m.metalness=.28;m.roughness=.36;m.envMapIntensity=.9;}
     else if(/^Glass/i.test(m.name)){m.metalness=.1;m.roughness=.06;m.envMapIntensity=1.3;BorealFX.surface(m,true);}
     else if(/^Optics/i.test(m.name)){m.metalness=.15;m.roughness=.22;BorealFX.surface(m,false);}
     else if(/^Whee/i.test(m.name)){m.metalness=.12;m.roughness=.7;}
    });
    out.push(t);
   }catch(e){console.warn('Carro '+id+' indisponivel:',e?.message||e);}
  }
  if(!out.length)throw Error('Nenhum carro carregou');
  for(const t of out)prontos.set(t.id,t);
  return out;
 }
 /* Carcaca queimada: o mesmo carro, numa malha so, sem vidro, sem banco, e
    arriado no aro. Substitui o sucata de caixotes que havia nos mapas. */
 const prontos=new Map(),carcacas=new Map();let ferrugemM=null;
 function ferrugem(){
  if(ferrugemM)return ferrugemM;
  // Ruido em quatro oitavas que emenda nas bordas: manchas de ferrugem sobre
  // chapa queimada, com a tinta velha aparecendo em poucos pontos.
  const n=256,d=new Uint8Array(n*n*4),h=(x,y,s)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v);};
  const ruido=(x,y,f,s)=>{const X=x*f/n,Y=y*f/n,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),q=(p,r)=>h((p+f)%f,(r+f)%f,s);
   return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b;};
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const g=ruido(x,y,4,1)*.5+ruido(x,y,9,2)*.28+ruido(x,y,24,3)*.15+ruido(x,y,71,4)*.12,f=ruido(x,y,110,5);
   const o=Math.min(1,Math.max(0,(g-.40)*4.2)),k=(y*n+x)*4,luz=.74+.38*f;
   // sRGB: cinza de fuligem -> marrom de ferrugem
   d[k]=(62+o*52)*luz;d[k+1]=(58+o*16)*luz;d[k+2]=(56-o*5)*luz;d[k+3]=255;
  }
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.encoding=T.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;
  return ferrugemM=new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:.94,metalness:.12,side:T.DoubleSide,name:'ferrugem'});
 }
 function carcaca(i){
  const lista=['sedan25','hatch25','van25','suv25'].filter(k=>prontos.has(k));if(!lista.length)return null;
  const id=lista[i%lista.length];if(carcacas.has(id))return carcacas.get(id);
  const model=prontos.get(id).model;model.updateMatrixWorld(true);
  const inv=model.matrixWorld.clone().invert(),M=new T.Matrix4(),v=new V(),n=new V(),p=[],nn=[],uv=[],col=[];
  model.traverse(o=>{
   if(!o.isMesh||o.name==='sombra'||o.material.vertexColors||/^(Glass|Optics)/i.test(o.material.name))return;
   const g=o.geometry,a=g.attributes.position,q=g.attributes.normal,roda=/^Whee/i.test(o.material.name);
   M.multiplyMatrices(inv,o.matrixWorld);const N=new T.Matrix3().getNormalMatrix(M);
   for(let k=0,L=g.index?g.index.count:a.count;k<L;k++){
    const j=g.index?g.index.getX(k):k;v.fromBufferAttribute(a,j).applyMatrix4(M);n.fromBufferAttribute(q,j).applyMatrix3(N).normalize();
    // Lataria amassada: empurra os vertices por uma onda larga.
    if(!roda){const w=Math.sin(v.x*3.1+v.z*2.3+i)*Math.cos(v.z*1.7-v.y*2.9);v.y-=.07*Math.max(0,w)*Math.min(1,v.y);v.x+=.035*w;}
    else v.y=Math.max(.0,v.y-.04);
    p.push(v.x,v.y,v.z);nn.push(n.x,n.y,n.z);uv.push((v.x+v.z)*.55,(v.y+v.z*.3)*.55);
    const r=.5+.5*Math.sin(v.x*2.3+1.7*Math.sin(v.z*1.9+i))*Math.cos(v.y*3.7+v.z*1.3),fogo=Math.min(1,Math.max(0,1.25-v.y*.62));
    const c=roda?.42:(.62+.5*r)*(.55+.45*fogo);col.push(c,c,c);
   }
  });
  const g=new T.BufferGeometry();for(const [k,d,c] of [['position',p,3],['normal',nn,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(d,c));
  g.computeBoundingBox();const size=g.boundingBox.getSize(new V());carcacas.set(id,{geometry:g,size});return carcacas.get(id);
 }
 return {load,plane,fly,imports,imported,pinta,carcaca,ferrugem,station,kit,textures};
})();
