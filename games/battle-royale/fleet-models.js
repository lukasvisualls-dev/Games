// FORTZONE original source. Units in metres, +Z forward, Y up.
// id, display name, type, width, length, height, paint, speed, acceleration, engine fundamental
const FleetArt=(()=>{
 const specs=[
 ['litoral','Litoral 1300','sedan',1.83,4.48,1.55,0x397cac,31,10,49],
 ['trilha','Trilha 469','jeep',1.98,4.34,2.04,0x697645,27,9,41],
 ['brasa','Brasa GT','coupe',1.99,4.92,1.44,0xb74a2b,39,14,35],
 ['pampa','Pampa CD','pickup',2.06,5.36,1.94,0x842d39,30,9,39],
 ['viga','Viga 4x4','flatbed',1.95,4.87,1.87,0x27756e,29,10,46],
 ['expresso','Expresso 6','van',2.06,5.23,2.31,0xd2be93,25,7,36],
 ['vigia','Vigia','patrol',1.97,4.92,1.65,0x273c60,36,13,42],
 ['serra','Serra 4x4','compact',1.88,4.01,1.79,0xc4c9c6,29,11,58],
 ['duna','Buggy Duna','buggy',1.97,3.65,1.78,0xe6a135,33,14,69],
 ['arisco','Quad Arisco','quad',1.23,2.28,1.38,0x91613b,25,12,67],
 ['cross','Cross 250','moto',.86,2.14,1.39,0xc8332c,38,17,85],
 ['vespa66','Brisa','scooter',.82,1.89,1.25,0x74ae9d,23,8,94],
 ['triciclo','Tucano','trike',1.53,2.96,1.92,0xcca24f,21,7,74],
 ['anfibio','Blindado Arraia','armor',2.58,5.78,2.56,0x4f5c48,23,6.4,29],
 ['asa','Planador Albatroz','glider',8.6,4.4,2.97,0xc87b31,32,9,79]
 ];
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
 function wheel(r,w,front,thin){
  const b=kit('wheel-'+(front?'front':'rear'));
  const wall=thin?.23:.32;
  b.add(new T.TorusGeometry(r*(1-wall),r*wall,10,32).scale(1,1,w/(2*r*wall)),rubber,0,0,0,0,pi/2);
  for(let i=0;i<26;i++){
   const a=i*tau/26;b.box(0,Math.cos(a)*(r-.009),Math.sin(a)*(r-.009),w*.83,.026,r*.124,black,'trim',a);
  }
  b.pipe([-w*.38,0,0],[w*.38,0,0],r*.51,0x313339,'steel');
  for(const s of side){
   b.pipe([s*w*.397,0,0],[s*w*.47,0,0],r*.155,black);
   for(let i=0;i<5;i++){
    const a=i*tau/5,Y=Math.cos(a)*r*.134,Z=Math.sin(a)*r*.134;
    b.pipe([s*w*.463,Y,Z],[s*w*.497,Y,Z],r*.028,chrome,'steel');
   }
   b.add(new T.TorusGeometry(r*.52,r*.047,6,24),steel,w*.36*s,0,0,0,pi/2,0,'steel');
   for(let i=0;i<8;i++){const a=i*tau/8;b.pipe([0,0,0],[s*w*.36,Math.cos(a)*r*.5,Math.sin(a)*r*.5],r*.075,chrome,'steel');}
  }
  b.pipe([-w*.49,0,0],[w*.49,0,0],r*.21,steel,'steel');return b.finish();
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
 function vehicle([id,name,type,width,L,H,C,max,accel,hz]){
  const b=kit(name),{box,oval,pipe,loft,quad,child,chair}=b,w=width/2,l=L/2;
  const moto=['moto','scooter'].includes(type),trike=type==='trike',bug=type==='buggy',quadBike=type==='quad',glider=type==='glider';
  const open=moto||trike||bug||quadBike||glider,armor=type==='armor',van=type==='van',cab=type==='pickup'||type==='flatbed',flat=type==='flatbed';
  const suv=['jeep','compact','van'].includes(type)||cab,heavy=armor||van||cab;
  const r=armor?.55:glider?.23:type==='scooter'||trike?.245:moto?.354:quadBike?.315:bug||suv?.412:.342;
  const track=glider?.8:moto?0:open?w-.115:w-.035,axle=l*(moto?.685:glider?.42:.66);
  let seats=[];
  for(const s of side){
   const front=s===1,z=axle*s;
   pipe([-track,r,z],[track||.05,r,z],.06,black);
   for(const x of (moto||front&&(glider||trike)?[0]:[-track,track])){
    const wh=child(wheel(r,moto?.13:glider?.12:.246,front,moto),x,r,z);
    wh.userData.r=r;wh.userData.axle=z;
    pipe([x*.54,r+.31,z*.8],[x,r,z],.043,steel,'steel');
   }
  }
  if(moto||quadBike){
   const sc=type==='scooter';
   const y=sc?.64:.83;
   seats=[[0,y,.025],[0,y+.057,-.48]];
   for(const s of side){
    pipe([s*.092,r,axle],[s*.105,1.12,axle-.26],.035,chrome,'steel');
    pipe([s*.092,r,-axle],[s*.126,.51,.1],.046,black);
    pipe([s*.178,.37,.03],[s*.22,.53,-.73],.063,steel,'steel');
    pipe([s*.178,.37,.03],[s*.178,y,.32],.033,C,'paint');
    box(s*.218,.31,.01,.14,.046,.34,rubber);
    if(quadBike)for(const z of [-axle,axle])oval(s*.43,.705,z,.2,.074,.46,C,'paint');
   }
   for(const s of side){
    pipe([s*.13,1.13,.319],[s*.31,1.124,.26],.022,steel,'steel');
    pipe([s*.29,1.125,.319],[s*.432,1.125,.319],.041,rubber);
    pipe([s*.269,1.12,.318],[s*.373,1.303,.345],.011,chrome,'steel');
    oval(s*.365,1.32,.347,.069,.045,.026,rubber);
    oval(s*.365,1.32,.329,.062,.041,.016,steel,'steel');
    oval(s*.172,1.024,.508,.043,.039,.072,amber);
    pipe([s*.165,.48,-.098],[s*.138,y-.025,-.61],.041,C,'paint');
    box(s*.119,y-.065,-.446,.043,.121,.44,C,'paint');
    if(quadBike){
     for(const z of [-.79,-.58,.67,.89])pipe([s*.45,.817,z],[0,.817,z],.019,black);
     pipe([s*.45,.817,-.79],[s*.45,.817,-.58],.019,black);
     pipe([s*.45,.817,.67],[s*.45,.817,.89],.019,black);
    }
   }
   pipe([.218,.46,-.43],[.22,.59,-.839],.091,chrome,'steel');
   pipe([.22,.59,-.838],[.22,.596,-.859],.058,black);
   pipe([0,1.045,.346],[0,1.055,.519],.149,black);
   if(!sc)oval(0,y,.295,.219,.182,.302,C,'paint');
   else {oval(0,.65,.43,.31,.386,.117,C,'paint');oval(0,.45,-.35,.32,.24,.48,C,'paint');}
   oval(0,y,-.278,.203,.109,.48,seat);
   box(0,.48,0,.27,.28,.32,steel,'steel');
   for(let j=0;j<5;j++)box(0,.39+j*.041,0,.31,.016,.37,rubber);
   pipe([-.43,1.125,.319],[.43,1.125,.319],.032,black);
   oval(0,1.06,.53,.14,.117,.085,white,'steel');
   oval(0,y-.019,-.795,.118,.053,.055,red);
   if(!quadBike)oval(0,r*2+.08,axle,.105,.041,.31,C,'paint');
  }else if(bug||glider||trike){
   const a=glider?.46:trike?.69:.76,roof=glider?1.86:H-.05;
   seats=trike?[[0,.68,.43],[-.32,.66,-.52],[.32,.66,-.52]]:[[0,.61,.43],[0,bug?.945:.71,-.56]];
   box(0,.43,0,a*2,.114,L*.67,black);
   for(const s of side){
    const path=[[s*a,.5,-l*.72],[s*a*.86,roof,-.81],[s*a*.76,roof,.44],[s*a*.94,.57,l*.66],[s*a,.52,-l*.72]];
    for(let j=1;j<path.length;j++)pipe(path[j-1],path[j],.044,C,'paint');
    pipe(path[1],[s*a,.48,.78],.036,steel,'steel');
    pipe(path[0],[-s*a,.54,-l*.71],.048,C,'paint');
    if(!glider)quad(path[0],path[3],[s*a,.796,.84],[s*a,.802,-1],C);
    if(trike)quad(path[2],path[3],[-s*a*.94,.57,l*.66],[-s*a*.76,roof,.44],0x85b9c2,'glass');
    oval(s*a*.64,.72,l*.83,.111,.11,.111,white);
   }
   pipe([-.17,1.02,.909],[.17,1.02,.909],.027,black);
   b.add(new T.TorusGeometry(.17,.026,8,24),rubber,0,1.02,.902,-.29);
   pipe([0,1.02,.919],[0,.643,1.15],.041,steel,'steel');
   if(bug)for(const s of side){
    pipe([s*a*.93,.477,.827],[s*.78,.64,l*.84],.048,black);
    pipe([s*.75,.65,l*.85],[0,.65,l*.85],.046,steel,'steel');
    pipe([s*a*.818,roof,-.81],[-s*a*.97,.52,-l*.72],.045,black);
    for(let j=0;j<2;j++)oval(s*(.18+j*.34),roof+.08,.218,.112,.108,.083,chrome,'steel');
   }
   if(!glider){
    box(0,roof,-.19,a*1.85,.1,1.44,trike?black:C,'paint');
    oval(0,.576,l*.69,a*.76,.192,.429,C,'paint');
    box(0,.83,-l*.71,.88,.36,.44,rubber);
    for(let i=0;i<5;i++)box(0,.68+i*.068,-l*.71-.228,.71,.026,.058,steel);
   }else{
    pipe([0,.42,-.6],[0,H,.09],.055,steel);
    for(const s of side){
     const tip=[s*w,H-.43,-1.76],front=[0,H,1.75],rear=[0,H-.11,-.94];
     quad(front,tip,[s*w*.77,H-.52,-2.03],rear,C);
     pipe(front,tip,.055,chrome);pipe([0,.6,-.09],tip,.021,steel);
     pipe([0,1.2,.71],[s*.58,1.16,.77],.03,black);
    }
    child(rotor(1.12,3,0),0,1.34,-1.35);oval(0,1.33,-1.14,.26,.24,.24,steel);
   }
  }else{
   const belt=armor?1.33:van?1.2:suv?1.13:.95;
   const front=van?l*.85:armor?l*.6:cab?l*.56:l*.47,back=cab?(flat?-.4:-1.15):suv||armor?-l*.92:-l*.65;
   const y=armor?.92:van?.91:suv?.77:.58;
   const fz=van?1.44:cab?.61:armor?.72:.22,rz=flat?-1.47:van?.305:fz-1.055;
   for(const z of [fz,rz,...(van?[-.965]:[])])for(const s of side)seats.push([s*w*.46,flat&&z===rz?.88:y,z]);
   // Chamfered longitudinal frame. The roof, glass, pillars and doors are independent.
   function section(z,A,Y,B){
    return [[-A*.85,B,z],[A*.85,B,z],[A,B+.112,z],[A,Y-.082,z],[A*.93,Y,z],[-A*.93,Y,z],[-A,Y-.082,z],[-A,B+.112,z]];
   }
   const bottom=armor?.51:suv?.385:.3;
   loft([section(-l*.98,w*.87,belt-.13,bottom+.11),section(-l*.864,w,belt,bottom),section(0,w,belt,bottom),section(l*.82,w,belt-.041,bottom),section(l*.98,w*.87,belt-.196,bottom+.107)].map(a=>a.map(([x,Y,z])=>[x,Math.min(Y,bottom+.246),z])),C);
   const topF=front-(van?.33:armor?.52:.55),topB=back+(suv?.095:.413),roof=H-(type==='patrol'?.23:.055);
   if(cab){
    box(0,.655,(-l+back)/2,w*1.92,.18,l+back,rubber);
    for(const s of side)box(s*w*.94,.87,(-l+back)/2,.113,.542,l+back,C,'paint');
    box(0,.889,-l+.108,1.84*w,.49,.12,C,'paint');
   }else if(!suv)loft([section(-l*.98,w*.84,belt-.1,.498),section(-l*.89,w*.94,belt,.51),section(back,w,belt+.043,.51)],C);
   loft([section(front-.01,w,belt,bottom+.12),section(l*.82,w*.98,belt-.065,bottom+.12),section(l*.975,w*.879,belt-.174,bottom+.106)],C);
   loft([section(topB-.1,w*.806,roof-.018,roof-.126),section(topB+.193,w*.84,roof+.055,roof-.08),section(topF-.25,w*.84,roof+.055,roof-.08),section(topF+.081,w*.8,roof,roof-.115)],C);
   for(const s of side){
    const X=s*w*.968,R=s*w*.81;
    pipe([X,belt,front],[R,roof,topF],.047,C,'paint');
    pipe([X,belt,back],[R,roof,topB],.067,C,'paint');
    const edges=flat||type==='coupe'||type==='compact'?[back,front]:van?[back,-.51,.72,front]:[back,fz-.468,front];
    for(let j=1;j<edges.length;j++){
     const A=edges[j-1],B=edges[j],door=kit('door'+(s===-1?'L':'R')+j);
     const start=j===1?topB:A,stop=j===edges.length-1?topF:B;
     door.box(0,(belt+bottom)/2,(A-B)/2,.076,belt-bottom,B-A-.018,C,'paint');
     door.box(s*.04,belt-.117,-.81*(B-A),.058,.038,.186,chrome,'steel');
     door.box(s*.031,bottom+.15,(A-B)/2,.05,.055,B-A-.022,rubber);
     door.quad([0,belt,A-B],[0,belt,0],[R-X,roof-.074,stop-B],[R-X,roof-.074,start-B],0x84adba,'glass');
     if(j>1)door.pipe([0,belt,A-B],[R-X,roof,start-B],.049,black);
     child(door.finish(),X,0,B).userData.side=s;
    }
    for(const zz of [-axle,axle]){
     b.add(new T.TorusGeometry(r+.055,.048,7,24,pi),black,X+s*.037,r,zz,0,pi/2);
    }
    box(X+s*.038,belt+.106,front-.212,.238,.131,.132,black);
    box(X+s*.042,belt+.11,front-.286,.184,.09,.01,steel,'steel');
    // Lamp bezels, separate lenses, indicators and sill trim.
    const lx=s*w*.673,ly=belt-.255;
    const round=type==='jeep'||type==='compact'||type==='coupe';
    oval(lx,ly,l*.973,.213,.128,.082,rubber);
    if(round){
     pipe([lx,ly,l*.968],[lx,ly,l*.994],.125,chrome,'steel');
     oval(lx,ly,l*.996,.106,.106,.034,0xf3eee0,'steel');
    }else{
     for(const i of [-1,1])oval(lx+i*.085,ly,l*.997,.082,.079,.037,white,'steel');
    }
    oval(lx,ly-.162,l*.984,.083,.039,.041,amber);

    pipe([X+s*.041,belt-.043,back],[X+s*.041,belt-.043,front],.012,steel,'steel');
    for(const zz of [-axle,axle]){
     b.add(new T.TorusGeometry(r+.066,.044,8,32,pi),C,X+s*.089,r,zz,0,pi/2,0,'paint');
     box(X,r*.731,zz-r-.02,.18,r*.962,.035,black);
    }
    if(suv||armor){
     box(X,bottom+.063,-.08,.243,.078,L*.42,black);
     for(let k=0;k<3;k++)box(X+s*(.037+k*.037),bottom+.105,-.08,.018,.01,L*.41,steel,'steel');
     if(!cab)for(let k=0;k<4;k++){
      const Z=topB+.18+(topF-topB-.36)*k/3;
      pipe([R,roof+.08,Z],[R,roof+.18,Z],.027,black);
      pipe([R,roof+.18,Z],[0,roof+.18,Z],.022,steel,'steel');
     }
    }
    if(type==='jeep'||armor||type==='patrol'){
     pipe([s*w*.512,bottom+.06,l+.09],[s*w*.512,belt-.04,l+.09],.048,rubber);
     pipe([s*w*.512,belt-.04,l+.09],[0,belt-.04,l+.09],.042,rubber);
    }
    box(s*w*.722,belt-.241,-l*.983,.261,.113,.048,red);
    box(s*w*.877,belt-.244,l*.94,.074,.095,.074,amber);
    if(suv)pipe([R,roof+.064,topB],[R,roof+.064,topF],.025,black);
    if(type==='patrol')box(s*.34,roof+.144,-.154,.63,.132,.28,s===1?red:0x1358a4);
   }
   box(0,bottom+.145,l+.047,.45,.13,.025,0xf2f1dc);
   if(suv||armor){
    box(0,(belt+bottom)/2,back+.054,w*1.918,belt-bottom,.134,C,'paint');
    box(0,belt-.131,back-.034,.23,.037,.034,rubber);
   }
   for(const s of side){
    pipe([s*.045,belt+.017,front+.023],[s*w*.658,belt+.112,front-.063],.014,black);
    pipe([s*w*.644,belt+.011,front],[s*w*.57,belt-.076,l*.826],.009,rubber);
   }
   for(const [lo,hi] of [[front,topF],[back,topB]])quad([-w*.968,belt,lo],[w*.968,belt,lo],[w*.81,roof-.063,hi],[-w*.81,roof-.063,hi],0x598396,'glass');
   for(const s of side)box(0,bottom+.137,s*(l-.048),w*1.9,.15,.156,rubber);
   for(let j=0;j<6;j++)box(0,belt-.33+j*.031,l*.981,w*.89,.019,.037,j%2?steel:black,'steel');
   box(0,belt-.336,-l*.99,.432,.145,.02,white);
   box(0,belt-.13,front-.136,w*1.82,.235,.29,black);
   b.add(new T.TorusGeometry(.186,.022,8,28),rubber,-w*.46,belt+.009,fz+.426,-.39);
   box(-w*.46,belt+.009,fz+.426,.247,.044,.064,black);
   for(let j=0;j<3;j++)oval(-w*.46+.136*(j-1),belt-.037,front-.288,.055,.055,.013,white);
   if(type==='jeep'){const spare=child(wheel(.349,.178,false,false),0,1.1,-l);spare.name="spare";spare.rotation.y=pi/2;}
   if(armor){
    for(const s of side)quad([s*w,.63,front],[s*w*.71,1.46,front],[s*w*.6,1.16,l],[s*w*.71,.52,l],C);
    b.add(new T.CylinderGeometry(.41,.665,.353,12),C,0,H,0,0,0,0,'paint');
   }
  }
  if(!moto&&!quadBike)seats.forEach(s=>chair(s,trike?.51:.573));
  return {id,name,type,width,length:L,height:H,model:b.finish(),layout:seats,seats:seats.length,open,heavy,max,accel,hz,glider,amphibious:armor};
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
 function plane(){
  if(!cache.has('air'))cache.set('air',transport());
  return cache.get('air').clone(true);
 }
 function fly(o,time,open){
  if(!o?.visible)return;
  for(const m of o.children){
   if(m.name.startsWith('propeller'))m.rotation.z=time*32;
   if(m.name==='ramp')m.rotation.x=open?.51-.68*Math.min(1,time/3):.51;
  }
 }
 function forecourt(i){
  const colors=[0x007c98,0xd5371e,0x224eac,0x138349,0x153987,0xd65312,0x008684,0x782643];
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
   box(2.84*s,1.68,-4.857,3.34,1.53,.096,0x1d3b44,'steel');
   for(const y of [.92,2.43])box(2.84*s,y,-4.74,3.57,.085,.142,white);
   for(let k=-1;k<2;k++)box(2.84*s+k*1.67,1.68,-4.734,.076,1.56,.13,chrome);
   box(0,2.903,-4.81,10.38,.46,.233,c,'paint');
   for(let row=0;row<3;row++)for(let j=0;j<8;j++)box(s*(2.25+j*.196),.5+row*.447,-7.85,.148,.246,.178,[c,amber,red,white][(j+row+i)%4]);
   const p=kit('pump-'+s);
   const grade=s>0?0x16ac65:0xe44528;
   for(const k of side){
    box(s*4,2.92,k*.2,.396,.28,.036,c,'paint');
    box(s*4,3.12,k*.2,.396,.07,.036,accent,'paint');
    box(s*4,4.18,k*4.082,5.65,.125,.024,c,'paint');
    p.box(k*.47,.84,0,.058,1.14,.79,grade,'paint');
    p.box(0,1.07,k*.391,.89,.111,.026,grade,'paint');
    p.box(0,.95,k*.39,.89,.033,.026,white);
    for(let j=0;j<3;j++)p.box(.358,.6+j*.06,k*.403,.093,.026,.014,steel,'steel');
   }
   for(let j=0;j<5;j++)box(s*2.84,1.21+j*.255,-4.802,3.27,.021,.026,0x416277,'steel');
   box(s*2.84,.82,-4.72,3.67,.11,.28,steel,'steel');
   box(s*2.84,2.54,-4.59,3.76,.12,.67,c,'paint',.12);
   for(let j=0;j<9;j++)box(s*2.84+(j-4)*.411,2.5,-4.25,.4,.126,.046,j%2?white:c,'paint');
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
   nozzle.box(.07,.069,.009,.105,.237,.097,grade,'paint');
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
 function fleet(){return specs.map(vehicle);}
 return {load,plane,fly,specs,fleet,station,kit,textures};
})();
