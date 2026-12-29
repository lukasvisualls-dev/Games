// Expanded Costa Boreal. All coordinates use metres in the original origin.
const Costa32=(()=>{
 const names=['Porto Branco','Pinhal Alto','Aurora','Serra Azul','Geada','Termas','Caldeira','Vale Frio','Bosque Real','Cedros','Pedra Rubra','Basalto','Sete Fontes','Cidade do Aço','Dunas','Oásis','Campo Sul','Vale Verde','Mata Alta','Sol Poente','Areial','São Bento','Fazenda Nova','Copa Verde'];
 const towns=[],roads=[],highways=[],caves=[],landmarks=[];
 const at=(x,z)=>({x,z});
 const add=(a,b,kind)=>{
  const dx=b.x-a.x,dz=b.z-a.z,r={a,b,dx,dz,len:Math.hypot(dx,dz),kind};
  roads.push(r);if(kind==='highway')highways.push(r)
 };
 for(let z=-12000;z<=12000;z+=6000)for(let x=-12000;x<=12000;x+=6000){
  if(!x&&!z)continue;
  const id=26+towns.length,city=x===12000&&!z;
  towns.push({x,z,id,city,name:names[id-26],type:city?'shipyard':'village',r:city?495:155});
  const cx=x-490,cz=z+480;
  caves.push({x:cx,z:cz,half:24,city:id});
  landmarks.push({x:cx,z:cz+37,name:'Gruta · '+names[id-26]});
 }
 for(const t of towns){
  for(const [u,w] of [[6000,0],[0,6000]]){
   const b=towns.find(c=>c.x===t.x+u&&c.z===t.z+w);if(b)add(t,b,'highway')
  }
  if(t.city){
   for(const i of [-400,-300,-200,-100,100,200,300,400]){
    add(at(t.x-440,i),at(t.x+440,i),'street');
    add(at(t.x+i,-440),at(t.x+i,440),'street')
   }
  }else for(const offset of [-80,80])add(at(t.x-140,t.z+offset),at(t.x+140,t.z+offset),'street')
 }
 // Connect with the existing arterial roads, leaving the old city centres intact.
 for(const [X,Z,x,z] of [[0,-6000,-240,-2880],[0,6000,180,2920],[-6000,0,-3010,80],[6000,0,2680,480]])add(at(X,Z),at(x,z),'link');
 const cells=new Map(),key=(i,j)=>i+256*j;
 for(const r of roads){
  for(let i=Math.floor((Math.min(r.a.x,r.b.x)-220)/400);i<=Math.floor((Math.max(r.a.x,r.b.x)+220)/400);i++)
  for(let j=Math.floor((Math.min(r.a.z,r.b.z)-220)/400);j<=Math.floor((Math.max(r.a.z,r.b.z)+220)/400);j++){
   const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r)
  }
 }
 function distance(x,z){
  let best=Infinity;
  const list=cells.get(key(Math.floor(x/400),Math.floor(z/400)));if(!list)return best;
  for(const {a,dx,dz,len} of list){
   const u=x-a.x,w=z-a.z,f=Math.max(0,Math.min(1,(u*dx+w*dz)/(len*len)));
   best=Math.min(best,(u-f*dx)**2+(w-f*dz)**2)
  }return Math.sqrt(best)
 }
 const sm=v=>v<=0?0:v>=1?1:v*v*(3-2*v),{sin,cos,abs,max,min}=Math;
 const coord=i=>{const k=i-440;return Math.sign(k)*(Math.min(200,abs(k))*20+max(0,abs(k)-200)*50)};
 const index=v=>440+Math.sign(v)*(min(4000,abs(v))/20+max(0,abs(v)-4000)/50);
 function warp(attr,n){
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)attr.setXYZ(j*(n+1)+i,coord(i),0,coord(j))
 }
 function height(x,z){
  const edge=max(abs(x),abs(z));
  const border=min(edge-4310+65*sin(.003*x+.005*z),15450-edge+230*cos(x*.002)*sin(z*.002));
  if(border<=-160)return -7;
  const dx=x-6000*Math.round(x/6000),dz=z-6000*Math.round(z/6000);
  const local=max(abs(dx),abs(dz)),city=abs(x-12000)<1000&&abs(z)<1000;
  const flat=min(distance(x,z)-115,local-(city?540:190),max(abs(dx+490),abs(dz-480))-95);
  const dune=desert(x,z);
  const hills=14+24*(sin(.00147*x+.0012*z)*cos(.00153*z)+1)+
   (z< -5500?210:94)*Math.pow(.5+.5*cos(x*.0011-z*.0016)*sin(z*.0022),4)+7*sin(.009*x)*cos(.007*z);
  const sand=6+18*(.55+.45*sin(.01*x+.004*z+sin(z*.002)))**2;
  return -7+sm((border+160)/355)*(21+sm(flat/410)*(hills*(1-dune)+sand*dune))
 }
 function desert(x,z){return sm((z-4500+350*sin(x*.0012))/1500)*sm((-x-1200+400*cos(z*.001))/2400)}
 function climate(x,z,b){
  if(max(abs(x),abs(z))<=4000)return b;
  const snow=sm((-z-5400+400*cos(x*.001))/1600),sand=desert(x,z);
  const lava=sm((-x-6550+390*sin(z*.002))/2100)*(1-snow)*(1-sand);
  return {snow,lava,forest:sm((x-2500+400*cos(z*.001))/2500)*(1-snow),sand}
 }
 function mapColor(x,z,h){
  if(h<0)return [31,64,79];
  const b=CostaNature.region(x,z);
  if(b.snow>.58)return [216,229,240];if(b.lava>.6)return [115,61,49];if(b.forest>.6)return [40,88,57];
  if(desert(x,z)>.45)return [208,171,110];return h>85?[126,120,92]:[108,128,77]
 }
 function districts(env,kit){
  const {piece,solid,lootSpots,mats,oak,slate,scene,details}=env;
  const {building,cargo,reserve,stations,lanes}=kit;
  const g=arenaMeshHeight,S=[-1,1];
  const counts=details.expansion={homes:0,barns:0,warehouses:0,apartments:0,containers:0,cranes:0,farms:0,stations:0,fires:0,walls:0,fences:0,trees:0,caves:0};
  function barrier(x,z,w,d,H,m,tag){
   const y=g(x,z);piece(m,x,y+H/2,z,w,H,d);solid(x,y-.13,z,w,H+.13,d,{[tag]:true})
  }
  function lot(kind,x,z,f,city,n){
   const before=kit.buildings.length;building({kind,x,z,f,y:g(x,z),city,serial:n});if(before===kit.buildings.length)return;reserve(x,z,10,10);
   if(kind==='house'||kind==='cabin'){
    counts.homes++;
    const wall=n%2?0x9c7659:0xc4b698;
    for(const a of S){
     barrier(x+a*10,z,.25,20,1.65,wall,'residentialWall');
     barrier(x+a*6,z+f*10,8,.25,1.4,wall,'residentialWall')
    }
    barrier(x,z-f*10,20,.25,1.65,wall,'residentialWall');counts.walls++
   }
   if(kind==='barn')counts.barns++;
   if(kind==='warehouse')counts.warehouses++;
   if(kind==='apartments')counts.apartments++
  }
  function fuel(x,z,f,city){
   stations.push({x,z,f,city,y:g(x,z)});reserve(x,z,12,12);counts.stations++
  }
  const fires=env.camp32=[];
  function fire(x,z){
   const y=g(x,z);fires.push({x,y,z});counts.fires++;
   for(let k=0;k<8;k++)piece(0x55595b,x+.53*cos(k*.7854),y+.105,z+.53*sin(k*.7854),.29,.21,.25,0,-k*.7854);
   piece(oak,x,y+.12,z,.87,.16,.21,0,.6);piece(oak,x,y+.23,z,.29,.16,.88,0,.6);
   piece(0xff8b28,x,y+.44,z,.26,.63,.26,0,0,0,env.cone32)
  }
  env.cone32=new THREE.ConeGeometry(1,1,7);
  for(const c of towns){
   const {x,z,id}=c;
   addBattleLocationLabel(scene,c.name,x,z,36);
   if(!c.city){
    for(const a of S)for(let k=-4;k<=4;k++){
     if(!k)continue;
     const X=x+29*k,Z=z+65*a;
     lot(k===4&&a===1?'warehouse':k===-4&&a===1?'shop':k===-4&&a===-1?'workshop':k%2?'house':'cabin',X,Z,a,id,k+6+(a+1)*4)
    }
    fuel(x+46,z-20,1,id);fire(x-54,z+27);
   }else{
    for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
     const X=x+100*i+50,Z=z+100*j+50;
     if(i>=1){
      lot('warehouse',X-22,Z-26,-1,id,i*5+j+8);
      if((i+j)%2===0)cranes(env,X+23,Z-16,counts,i%2===0);
      for(let u=-3;u<=3;u++)for(let v=0;v<2;v++){
       cargo(X+u*7,Z+14+v*17,g(X+u*7,Z+14+v*17),counts.containers++,v?1:-1,true)
      }
     }else{
      for(const a of S)for(const b of S){
       const kind=(i+j+a+b+16)%7===0?'shop':(a<0&&b<0&&j===2)?'clinic':'apartments';
       lot(kind,X+a*23,Z+b*28,b,id,30+i*5+j+a+b);
      }
      if(j===-3&&i%2===0)fire(X,Z)
     }
    }
    for(const a of S)fuel(x+a*460,21,-1,id);
    for(let i=-4;i<=4;i++)for(let j=-4;j<4;j++)for(const a of S){
     barrier(x+100*j+50,100*i+a*5.45,76,.55,.18,0xaeb5b7,'curb');
     barrier(x+100*i+a*5.45,100*j+50,.55,76,.18,0xaeb5b7,'curb')
    }
   }
  }
  // Highways have a gate at each farm, crossroad and service court.
  for(const [id,r] of highways.entries()){
   const east=r.dx>0;
   const xy=(s,l)=>[r.a.x+(east?s:l),r.a.z+(east?l:s)];
   const gaps=[];
   for(let i=1;i<=5;i++){
    const s=i*1000,side=(i+id)%2?1:-1;
    gaps.push(s);
    const [x,z]=xy(s,side*45);
    if(east&&i===3){fuel(x,z,-side,r.a.id);continue}
    lot('house',x-17,z,east?-side:1,r.a.id,i+id);
    lot('cabin',x+17,z,east?-side:1,r.a.id,53+i+id);
    if(i===2||i===4){
     const X=east?x:x+side*38,Z=east?z+38*side:z;
     lot('barn',X,Z,east?-side:1,r.a.id,id+i);counts.farms++;
     for(let k=-4;k<=4;k++)piece(k%2?0x9c8132:0xc5a54b,X+k*1.5,g(X,Z)+.21,Z+side*17,1,.42,10);
     for(let k=0;k<4;k++)piece(0xe2bf6a,X+14,g(X,Z)+.8,Z-6+3*k,1.45,2.2,1.45,Math.PI/2,0,0,kit.cylinder)
    }
    fire(x,z+15);reserve(x,z,66,66)
   }
   for(let s=170;s<5840;s+=20){
    if(r.a.city&&s<550||r.b.city&&s>5450||gaps.some(a=>abs(s-a)<35))continue;
    for(const sign of S){
     const [x,z]=xy(s,sign*8),y=g(x,z);
     for(const H of [.45,1.14,1.84])piece(oak,x,y+H,z,east?20.08:.14,.18,east?.14:20.08);
     for(let q=-10;q<10;q+=5)piece(oak,x+(east?q:0),y+1,z+(east?0:q),.24,2.05,.24);
     solid(x,y-.15,z,east?20.08:.24,2.25,east?.24:20.08,{fence:true,highway32:true});counts.fences++
    }
   }
  }
 }

 function cranes(env,x,z,counts,tower){
  const {piece,solid,slate}=env,base=arenaMeshHeight(x,z),S=[-1,1],C=[0,slate];
  const K={yellow:0xf1b82e,steel:slate,rust:0x813b29,metal:[0x2f676b],redLamp:0xff4833,beam(m,a,b,d){
   const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p),len=v.length();
   const spot=piece(m,...p.lerp(q,.5).toArray(),d,len,d);
   spot.mat=new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()),new THREE.Vector3(d,len,d))
  }};
    function crane(x,z){const Y=base,m=K.yellow;for(const a of S)for(const b of S){K.beam(m,[x+a*7,Y,z+b*9],[x+a*7,Y+19,z+b*9],.8);solid(x+a*7,Y,z+b*9,1,19,1);}for(const b of S){K.beam(m,[x-7,Y+19,z+b*9],[x+7,Y+19,z+b*9],1);K.beam(m,[x-7,Y+8,z+b*9],[x+7,Y+14,z+b*9],.35);}for(const a of [-1.6,1.6])K.beam(m,[x-34,Y+20,z+a],[x+20,Y+20,z+a],.7);for(let i=0;i<18;i++)K.beam(m,[x-34+i*3,Y+20,z-1.6],[x-32.5+i*3,Y+20,z+1.6],.18);piece(0x35424a,x+3,Y+17.6,z,2.6,2.4,2.6);K.beam(K.steel,[x-20,Y+20,z],[x-20,Y+9,z],.09);piece(K.metal[0],x-20,Y+7.6,z,2.5,2.6,6.1);piece(K.redLamp,x-34,Y+20.6,z,.25,.25,.25);}
    function tcrane(x,z){const Y=base,m=K.yellow,H=44;for(const a of S)for(const b of S)K.beam(m,[x+a*.9,Y,z+b*.9],[x+a*.9,Y+H,z+b*.9],.18);for(let i=0;i<22;i++)for(const s of S){K.beam(m,[x-.9,Y+i*2,z+s*.9],[x+.9,Y+i*2+2,z+s*.9],.1);K.beam(m,[x+s*.9,Y+i*2,z-.9],[x+s*.9,Y+i*2+2,z+.9],.1);}solid(x,Y,z,2.1,H,2.1);for(const s of S)K.beam(m,[x+13,Y+H,z+s*.8],[x-46,Y+H,z+s*.8],.2);K.beam(m,[x+13,Y+H+1.6,z],[x-46,Y+H+1.6,z],.2);for(let i=0;i<29;i++)K.beam(m,[x+12-i*2,Y+H,z-.8],[x+11-i*2,Y+H+1.6,z],.08);piece(C[1],x+11,Y+H-1.4,z,3,2.6,1.8);piece(0x35424a,x-2,Y+H-1.4,z+1.5,1.6,2.2,1.5);K.beam(K.steel,[x-30,Y+H,z],[x-30,Y+22,z],.07);piece(K.rust,x-30,Y+21.6,z,5,.5,.5);piece(K.redLamp,x-46,Y+H+.4,z,.3,.3,.3);}
  if(tower)tcrane(x,z);else crane(x,z);counts.cranes++
 }
 function wild(env,urban,tunnel,rock){
  const count=env.details.expansion;
  for(const [i,c] of caves.entries()){tunnel(c.x,c.z,48,'cave',101+2*i);count.caves++}
  let seed=104729;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const {bosque,solid}=env;
  for(let i=0;i<1250;i++){
   const X=i<520?5300+9200*rng():29000*rng()-14500,Z=29000*rng()-14500;
   if(max(abs(X),abs(Z))<4820)continue;
   const b=CostaNature.region(X,Z),density=b.sand>.55?6:b.forest>.55?101:56;
   for(let j=0;j<density;j++){
    const a=rng()*6.283,r=125*Math.sqrt(rng()),x=X+cos(a)*r,z=Z+sin(a)*r;
    if(distance(x,z)<17||urban.occupied(x,z)||towns.some(t=>max(abs(x-t.x),abs(z-t.z))<t.r)||
      caves.some(c=>abs(c.x-x)<23&&abs(c.z-z)<52))continue;
    const y=arenaMeshHeight(x,z);if(y<2)continue;
    if(j===0){rock(x,z,3+5*rng(),2+4*rng(),3+3*rng(),i%9);continue}
    const h=9+10*rng(),n=bosque.escolhe(b.snow>.4?'neve':b.sand>.4?'seca':rng()<.28?'conifera':'copa',x,z,h);
    if(bosque.planta(n,x,y-.32,z,h,{yaw:rng()*6.28})){
     solid(x,y-.32,z,.62,h*.65,.62,{tree:true});count.trees++
    }
   }
  }
 }
 function update(env,p,t){
  if(!env.camp32)return;
  if(!env.fx32){env.fx32=CostaEffects.fire();env.scene.add(env.fx32.root)}
  const fx=env.fx32;let best=60**2,spot;
  for(const c of env.camp32){const d=(c.x-p.x)**2+(c.z-p.z)**2;if(d<best){spot=c;best=d}}
  fx.root.visible=!!spot;
  if(spot){fx.root.position.set(spot.x,spot.y+.18,spot.z);fx.update(t)}
 }
 return {towns,roads,landmarks,caves,height,coord,index,warp,distance,climate,mapColor,districts,wild,update}
})();
