// Expanded Costa Boreal. All coordinates use metres in the original origin.
const Costa32=(()=>{
 const names=['Porto Branco','Pinhal Alto','Aurora','Serra Azul','Geada','Termas','Caldeira','Vale Frio','Bosque Real','Cedros','Pedra Rubra','Basalto','Sete Fontes','Cidade do Aço','Dunas','Oásis','Campo Sul','Vale Verde','Mata Alta','Sol Poente','Areial','São Bento','Fazenda Nova','Copa Verde'];
 const towns=[],roads=[],highways=[],caves=[],landmarks=[];
 const at=(x,z)=>({x,z});
 const add=(a,b,kind)=>{
  const dx=b.x-a.x,dz=b.z-a.z,r={a,b,dx,dz,len:Math.hypot(dx,dz),kind};
  if(kind==='highway')highways.push(r);else roads.push(r)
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
 const sm=v=>v<=0?0:v>=1?1:v*v*(3-2*v),{sin,cos,abs,max,min}=Math;
 // A single seeded plan drives road meshes, the terrain, the editor and the map.
 function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
 const rnd=seed(318734),tau=2*Math.PI;
 const point=(p,x,z)=>at(p.x+x,p.z+z),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const hamlets=[],lakes=[],routes=[],belts=[],pads=new Map(),step=500;
 const idAt=(x,z)=>Math.floor(x/step)+128*Math.floor(z/step);
 function indexArea(o,r){
  for(let i=Math.floor((o.x-r)/step);i<=Math.floor((o.x+r)/step);i++)
  for(let j=Math.floor((o.z-r)/step);j<=Math.floor((o.z+r)/step);j++){
   const k=i+128*j;if(!pads.has(k))pads.set(k,[]);pads.get(k).push(o)
  }
 }
 const streamZ=x=>-3940+460*sin(x*.00091)+172*sin(x*.00225+.6)+87*sin(x*.0042);
 const forkX=z=>8810+690*sin(z*.00077)+245*sin(z*.0021);
 const waterway=(x,z)=>min(abs(z-streamZ(x))-119-28*cos(x*.0028),max(abs(x-forkX(z))-95-22*sin(z*.002),streamZ(x)-z-35));
 const inside=p=>max(abs(p.x),abs(p.z));
 const avoid=p=>waterway(p.x,p.z)<340||inside(p)<4560||inside(p)>14600||towns.some(t=>dist(p,t)<(t.city?1250:930))||caves.some(c=>dist(p,c)<570)||hamlets.some(c=>dist(c,p)<1020);
 const prefix=['Vila','Morro','Vale','Ponta','Porto','Alto','Jardim','Lagoa','Serra','Colina','Santa','Pedra','Campo','Rio','Estância','Ponte'];
 const suffix=['das Fontes','do Sol','das Flores','da Lua','dos Pinhais','do Cedro','da Mata','do Norte','da Ponte','dos Ipês','da Serra','das Águas','da Névoa','do Sul','da Rocha','do Mar'];
 function settle(p,metro=false){
  const i=hamlets.length,k=metro?3:i%4;
  const h={...p,i,metro,k,r:metro?530:k===0?225:180,name:metro?['Nova Aurora','Vila dos Arcos','São Miguel','Alto Horizonte','Santa Marina','Cidade Nova','São Pedro','Nova Estrela'][hamlets.filter(t=>t.metro).length]||'Polo '+i:prefix[i%16]+' '+suffix[(i*5+Math.floor(i/16))%16]};
  hamlets.push(h);indexArea(h,h.r+390);return h
 }
 // Anchor one settlement well inside each peripheral 4 km tile.
 const network=new Map();
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  if((i===3||i===4)&&(j===3||j===4))continue;
  const mid=at(i*4000-14000,j*4000-14000);let p;
  for(let k=0;k<500;k++){
   const a=k*2.4+j+i*.7,r=320+930*rnd();p=point(mid,cos(a)*r,sin(a)*r);
   if(!avoid(p))break
  }
  if(avoid(p))throw Error('urban plan '+i+','+j);
  network.set(i+8*j,settle(p,[2,13,16,23,40,46,51,61].includes(i+j*8)))
 }
 // Secondary villages fill the former 6 km highway blocks and outer edges.
 for(let z=-14000;z<=14000;z+=2000)for(let x=-14000;x<=14000;x+=2000){
  for(let k=0;k<6;k++){
   const p=at(x+1100*(rnd()-.5),z+1100*(rnd()-.5));
   if(!avoid(p)&&!hamlets.some(t=>dist(t,p)<1530)&&rnd()<.31){settle(p);break}
  }
 }
 function path(nodes,kind){
  const chain=[];let len=0;
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i];if(dist(a,b)<.1)continue;
   add(a,b,kind);
   const r=roads.at(-1);r.start=len;len+=r.len;chain.push(r)
  }
  const sample=(s,l=0)=>{
   const r=chain.find(r=>r.start+r.len>=s)||chain.at(-1),k=(s-r.start)/r.len;
   return at(r.a.x+r.dx*k-l*r.dz/r.len,r.a.z+r.dz*k+l*r.dx/r.len)
  };
  for(let i=0;i<chain.length;i++){
   const r=chain[i],n=(a,b)=>{const x=a.dz/a.len+b.dz/b.len,z=-a.dx/a.len-b.dx/b.len,k=Math.hypot(x,z)||1;return [x/k,z/k]};
   r.n0=n(chain[i-1]||r,r);r.n1=n(r,chain[i+1]||r)
  }
  const route={chain,len,sample,kind};routes.push(route);return route
 }
 function curve(a,b,kind='valley'){
  const L=dist(a,b),dx=(b.x-a.x)/L,dz=(b.z-a.z)/L;
  const n=Math.ceil(L/76),turn=(rnd()>.5?1:-1)*min(L*.16,520),phase=rnd()*tau,nodes=[];
  for(let j=0;j<=n;j++){
   const f=j/n,u=f*L,w=turn*sin(Math.PI*f)**2*(.85*sin(f*6.4+phase)+.38*sin(f*13.3+phase)+.16*sin(f*22));
   nodes.push(at(a.x+u*dx-w*dz,a.z+u*dz+w*dx))
  }
  return path(nodes,kind)
 }
 for(const r of highways){
  const east=r.dx>0,phase=rnd()*tau,amp=310+rnd()*349,offset=s=>
   sm((s-(r.a.city?550:190))/820)*sm((6000-s-(r.b.city?550:190))/820)*amp*(sin(s*.00146+phase)+.38*sin(s*.0035)+.15*cos(s*.0057+phase));
  const nodes=[];
  for(let s=0;s<=6000;s+=60)nodes.push(point(r.a,east?s:offset(s),east?offset(s):s));
  r.route=path(nodes,'arterial')
 }

 for(const [k,h] of network){
  for(const k2 of [k+1,k+8,k+9]){
   if(k2===k+9&&rnd()<.68)continue;
   const t=network.get(k2);if(!t||dist(t,h)>6600)continue;
   curve(h,t)
  }
 }
 for(const t of towns)curve(t,hamlets.slice().sort((a,b)=>dist(t,a)-dist(t,b))[0]);
 for(const h of hamlets){
  if(h.i>=60){
   const close=hamlets.slice(0,h.i).sort((a,b)=>dist(a,h)-dist(b,h));
   curve(h,close[0]);if(rnd()<.48)curve(h,close[1]);
  }
  const R=h.metro?380:115,loop=[],a0=rnd()*tau;
  for(let i=0;i<=24;i++){
   const a=i*tau/24;loop.push(point(h,R*(1+.13*cos(3*a+a0))*cos(a),R*(.83+.15*sin(a*4))*sin(a)))
  }
  path(loop,'boulevard');
  for(let j=0;j<4;j++)path([h,loop[j*6]],'avenue');
  if(h.metro){
   for(let j=0;j<4;j++)path([loop[j*6],point(h,180*cos(j*tau/4+.58),180*sin(j*tau/4+.58)),loop[(j+1)*6]],'avenue');
   path(loop.map(q=>point(h,(q.x-h.x)*.58,(q.z-h.z)*.58)),'boulevard')
  }
 }
 // Natural lakes, deliberately offset from the settlement centre.
 for(const h of hamlets.slice(0,100))for(let j=0;j<36;j++){
  const a=tau*rnd(),r=860+530*rnd(),p=point(h,r*cos(a),r*sin(a));
  if(inside(p)>14820||inside(p)<4700||waterway(p.x,p.z)<470||towns.some(t=>dist(p,t)<950)||hamlets.some(t=>dist(p,t)<t.r+470)||lakes.some(t=>dist(p,t)<880))continue;
  if(highways.some(t=>t.route.chain.some(q=>dist(p,q.a)<520)))continue;
  const o={...p,lake:true,w:175+rnd()*188,d:130+rnd()*108,phase:rnd()*6.28};
  lakes.push(o);indexArea(o,680);break
 }
 function basin(x,z){
  let shore=waterway(x,z);
  for(const o of pads.get(idAt(x,z))||[])if(o.lake){
   const u=(x-o.x)/o.w,v=(z-o.z)/o.d;
   shore=min(shore,(Math.hypot(u,v)-1+.105*sin(4*Math.atan2(u,v)+o.phase)+.05*cos(u*6))*o.d)
  }
  return shore
 }
 function plateau(x,z){
  let d=Infinity;
  for(const o of pads.get(idAt(x,z))||[])if(!o.lake)d=min(d,Math.hypot(o.x-x,o.z-z)-o.r);
  return d
 }
 function carved(x,z,y){
  if(abs(x-4700)<=50&&z>=-4650&&z<=-4550)return z===-4550?-7:26;
  const d=basin(x,z);
  if(d>200)return y;
  return min(y,-8+22*sm((d+45)/128)+sm((d-80)/120)*y)
 }
 function interior(x,z,old){
  // Restore land over the old surrounding sea. Retain the estuary and its inner river.
  const q=Math.hypot(x,z*1.05),s=sm((q-2700+130*cos(z*.004))/620);
  let y=old+max(0,12-old)*s;
  if(z>1180)y=max(y,11*sm((z-1300)/570)-4);
  const river=abs(x-240-267*sin(z*.0016)-105*sin(z*.0034));
  if(z< -2670)y=min(y,-7+25*sm((river-27)/103));
  if(max(abs(x),abs(z))>3440){
   const f=sm((max(abs(x),abs(z))-3440)/560);y+=(height(x,z)-y)*f
  }
  return carved(x,z,y)
 }

 const cells=new Map(),key=(i,j)=>i+256*j;
 for(const r of roads){
  for(let i=Math.floor((Math.min(r.a.x,r.b.x)-220)/400);i<=Math.floor((Math.max(r.a.x,r.b.x)+220)/400);i++)
  for(let j=Math.floor((Math.min(r.a.z,r.b.z)-220)/400);j<=Math.floor((Math.max(r.a.z,r.b.z)+220)/400);j++){
   const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r)
  }
 }
 function distance(x,z,skip){
  let best=Infinity;
  const list=cells.get(key(Math.floor(x/400),Math.floor(z/400)));if(!list)return best;
  for(const {a,dx,dz,len,kind} of list){if(skip===kind)continue;
   const u=x-a.x,w=z-a.z,f=Math.max(0,Math.min(1,(u*dx+w*dz)/(len*len)));
   best=Math.min(best,(u-f*dx)**2+(w-f*dz)**2)
  }return Math.sqrt(best)
 }
 const coord=i=>{const k=i-440;return Math.sign(k)*(Math.min(200,abs(k))*20+max(0,abs(k)-200)*50)};
 const index=v=>440+Math.sign(v)*(min(4000,abs(v))/20+max(0,abs(v)-4000)/50);
 function warp(attr,n){
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)attr.setXYZ(j*(n+1)+i,coord(i),0,coord(j))
 }
 function height(x,z){
  const edge=max(abs(x),abs(z));
  const border=15400-edge+240*cos(x*.002)*sin(z*.002)+105*cos(x*.003+z*.003);
  if(border<=-160)return -7;
  const dx=x-6000*Math.round(x/6000),dz=z-6000*Math.round(z/6000);
  const local=max(abs(dx),abs(dz)),city=abs(x-12000)<1000&&abs(z)<1000;
  const flat=min(plateau(x,z),distance(x,z)-115,local-(city?540:190),max(abs(dx+490),abs(dz-480))-95);
  const dune=desert(x,z);
  const hills=14+24*(sin(.00147*x+.0012*z)*cos(.00153*z)+1)+
   (z< -5500?210:94)*Math.pow(.5+.5*cos(x*.0011-z*.0016)*sin(z*.0022),4)+7*sin(.009*x)*cos(.007*z);
  const sand=6+18*(.55+.45*sin(.01*x+.004*z+sin(z*.002)))**2;
  return carved(x,z,-7+sm((border+160)/355)*(21+sm(flat/410)*(hills*(1-dune)+sand*dune)))
 }
 function desert(x,z){return sm((z-4500+350*sin(x*.0012))/1500)*sm((-x-1200+400*cos(z*.001))/2400)}
 function climate(x,z,b){
  if(max(abs(x),abs(z))<3050)return b;
  if(max(abs(x),abs(z))<4100){
   const f=sm((max(abs(x),abs(z))-3050)/1050),t=sm((x-2500+400*cos(z*.001))/2500);
   return {snow:b.snow*(1-f),lava:b.lava*(1-f),forest:b.forest*(1-f)+t*f}
  }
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
   const {sample,len}=r.route,gaps=[];
   for(let i=1;i<=5;i++){
    let s=i*len/6,side=(i+id)%2?1:-1;
    for(const off of [0,150,-150,300,-300,430,-430]){
     const p=sample(s+off,side*45);
     if(basin(p.x,p.z)>220&&distance(p.x,p.z,'arterial')>94&&caves.every(c=>dist(p,c)>150)){s+=off;break}
    }
    const {x,z}=sample(s,side*45);
    if(basin(x,z)<150||distance(x,z,'arterial')<45||caves.some(c=>dist({x,z},c)<120))continue;
    gaps.push(s);
    if(east&&i===3){fuel(x,z,-side,r.a.id);continue}
    lot('house',x-17,z,east?-side:1,r.a.id,i+id);
    lot('cabin',x+17,z,east?-side:1,r.a.id,53+i+id);
    if(i===2||i===4){
     const p=sample(s,side*88),X=p.x,Z=p.z;
     if(abs(X-x)>39||abs(Z-z)>21){
      lot('barn',X,Z,east?-side:1,r.a.id,id+i);counts.farms++;
      for(let k=-4;k<=4;k++)piece(k%2?0x9c8132:0xc5a54b,X+k*1.5,g(X,Z)+.21,Z+side*17,1,.42,10);
      for(let k=0;k<4;k++)piece(0xe2bf6a,X+14,g(X,Z)+.8,Z-6+3*k,1.45,2.2,1.45,Math.PI/2,0,0,kit.cylinder)
     }
    }
    fire(x,z+15);reserve(x,z,66,66)
   }
   for(let s=200;s<len-220;s+=20){
    if(r.a.city&&s<550||r.b.city&&s>len-550||gaps.some(a=>abs(s-a)<44))continue;
    for(const sign of S){
     const p=sample(s,sign*8),{x,z}=p,y=g(x,z);
     if(y<3||distance(x,z,'arterial')<21||basin(x,z)<95||caves.some(c=>dist(p,c)<60))continue;
     const a=sample(s-10,sign*8),b=sample(s+10,sign*8),dx=b.x-a.x,dz=b.z-a.z;
     for(const H of [.44,1.13,1.84])piece(oak,(a.x+b.x)/2,y+H,(a.z+b.z)/2,dist(a,b)+.14,.18,.16,0,-Math.atan2(dz,dx));
     const n=abs(dx*dz)<.01?1:6;
     for(let j=0;j<4;j++)piece(oak,a.x+dx*j/4,y+1,a.z+dz*j/4,.24,2.05,.24);
     for(let j=0;j<n;j++)solid(a.x+dx*(j+.5)/n,y-.15,a.z+dz*(j+.5)/n,abs(dx)/n+.24,2.25,abs(dz)/n+.24,{fence:true,highway32:true});
     counts.fences++
    }
   }
  }
  env.fillValleys=()=>villages(env,kit,counts)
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
 function villages(env,kit,e){
  const {solid,piece,oak,slate,lootSpots,prop}=env;
  const {reserve,occupied,cargo,buildings}=kit,g=arenaMeshHeight,random=seed(3712);
  const sides=[-1,1],ranches=env.ranches=[],yards=env.yards=[];
  Object.assign(e,{valleyHomes:0,largeHalls:0,estates:0,junkyards:0,wrecks:0,curbs:0,settlements:0});
  const free=(x,z,w,d)=>{
   if(max(abs(x),abs(z))<4150||basin(x,z)<135+max(w,d)||caves.some(c=>abs(x-c.x)<w+40&&abs(z-c.z)<d+60))return false;
   if(towns.some(t=>abs(x-t.x)<w+t.r&&abs(z-t.z)<d+t.r))return false;
   const y=g(x,z);if(y<8||distance(x,z)<min(w,d)+7)return false;
   for(const i of [-1,0,1])for(const j of [-1,0,1]){
    const X=x+i*w,Z=z+j*d;
    if(abs(g(X,Z)-y)>.32||occupied(X,Z)||distance(X,Z)<7)return false
   }
   return true
  };
  function bar(m,x,z,w,d,H,tag){
   const y=g(x,z);piece(m,x,y+H/2,z,w,H,d);solid(x,y-.1,z,w,H+.1,d,{[tag]:true})
  }
  function hall(x,z,serial){
   const y=g(x,z);
   if(CostaStudio.omit({x,z,kind:'warehouse',f:1,serial}))return;
   const m=serial%2?0x426679:0x824a36;
   buildings.push({x,y,z,width:18,depth:62,height:8,storeys:1,model:serial%24,kind:'warehouse',f:1,city:0,vale:true});
   piece(slate,x,y-.03,z,18,.21,62);
   solid(x,y-.23,z,18,.31,62,{supportOnly:true});
   for(const s of sides){
    bar(m,x+9*s,z,.28,62,6,'shed');
    for(const j of sides)bar(m,x+6*j,z+s*31,6,.25,6,'shed');
    piece(slate,x,y+5.4,z+31*s,6,1.2,.25);
    solid(x,y+4.8,z+31*s,6,1.2,.25);
    piece(0x344553,x+s*4.7,y+6.83,z,9.72,.25,63,0,0,-s*.19);
    for(let i=-28;i<=28;i+=7){
     piece(0x849ca5,x+8.7*s,y+3,z+i,.33,6,.33);
     piece(slate,x,y+5.94,z+i,18,.24,.24);
     piece(0xffffdc,x,y+5.72,z+i,3,.08,.32);
     const X=x+s*6,Z=z+i;
     piece(oak,X,y+.53,Z,3.3,1,2);solid(X,y,Z,3.3,1.07,2);
     for(let q=-1;q<=1;q++)piece(q?0x805a34:0xa39469,X+q,y+1.6,Z,.94,1.13,1.34);
     solid(X,y+1,Z,3,1.2,1.34)
    }
   }
   solid(x,y+6,z,18,1.45,62,{shedRoof:true});
   for(const j of [-21,-6,12,23])lootSpots.push({x:x+2,y:y+.16,z:z+j});
   reserve(x,z,11,33);e.largeHalls++
  }
  function yard(x,z,i){
   reserve(x,z,40,40);yards.push({x,z});e.junkyards++;
   hall(x+24,z,i);
   for(let j=0;j<5;j++)cargo(x-32,z-26+12*j,g(x-32,z-26+12*j),e.containers++,1,true);
   for(let j=-4;j<=4;j++)for(let k=0;k<4;k++){
    if(j===0)continue;
    const X=x-22+k*8+random(),Z=z+7*j,id='carcaca'+((i+j+k+4)%4);
    const m=env.models[id];if(!m)continue;
    prop(id,X,g(X,Z)-.05,Z,m.size.y,(random()-.5)*1.3+Math.PI/2);e.wrecks++
   }
   for(let j=-3;j<=3;j++){
    const X=x-14+j*3;
    for(let k=0;k<5;k++)piece(k%2?0x8b492b:slate,X,g(X,z)+.2+.29*k,z,3.4,.32,.53,0,random()*1.5);
    solid(X,g(X,z),z,3,1.6,2)
   }
  }
  function farm(x,z,i){
   const y=g(x,z);
   reserve(x,z,52,55);
   kit.building({kind:'house',x:x-28,z:z+9,f:1,y,city:0,serial:i+23});
   kit.building({kind:'barn',x:x+28,z:z-43,f:1,y,city:0,serial:i+41});

   ranches.push({x,z,y,i});e.estates++
  }
  function cottage(x,z,f,serial){
   if(!free(x,z,9,9)||CostaStudio.omit({x,z,kind:'cabin',f,serial}))return false;
   reserve(x,z,11,11);
   const y=g(x,z)+.14,w=4.5+serial%3*.83,d=4+serial%4*.56,H=3.3+serial%2*.38;
   const wall=[0xd3c197,0x8b5444,0xa3b4af,0xe5d1b4,0x9aadae,0x96a07b,0xcda87b][serial%7];
   const roof=[0x4c535c,0x843e2b,0x6a4133,0x37515a,0x745449][serial%5];
   const panel=(u,v,a,h,b,Y=0,m=wall)=>{
    piece(m,x+u,y+Y+h/2,z+v*f,a,h,b);
    solid(x+u,y+Y,z+v*f,a,h,b,{vale:true,botDoor:{x,y,z:z+d*f,f}})
   };
   piece(oak,x,y-.24,z,2*w,.48,2*d);solid(x,y-.48,z,2*w,.48,2*d,{supportOnly:true});
   panel(0,-d,w*2,H,.21);
   for(const s of sides){
    panel(s*w,0,.21,H,d*2);
    panel(s*(w+.95)/2,d,w-.95,H,.22);
    piece(0x375369,x+s*(w*.59),y+1.68,z+f*(d+.13),1.48,1.36,.08);
    piece(0xf4ddbb,x+s*(w*.59),y+.98,z+f*(d+.19),1.73,.12,.28);
    piece(0x51757b,x+(w+.13)*s,y+1.72,z, .1,1.24,2.33);
    piece(roof,x+(w+.55)*.5*s,y+H+.68,z,(w+.55)*1.05,.22,2*d+1.15,0,0,-s*Math.atan(1.45/(w+.55)));
    piece(wall,x,y+H,z+s*d,w*2,1.52,1,0,s<0?Math.PI:0,0,env.wedge)
   }
   panel(0,d,1.9,H-2.38,.22,2.38);
   piece(roof,x,y+H,z,2*w,.13,2*d);solid(x,y+H,z,2*w,.31,2*d,{valeRoof:true});
   if(serial%3===0)piece(0x703d30,x+2,y+H+1.3,z-2,.74,2.3,.77);
   piece(oak,x-2,y+.46,z,1.7,.92,1.1);solid(x-2,y,z,1.7,.92,1.1);
   if(serial%4===0)lootSpots.push({x:x+1,z,y:y+.09});
   buildings.push({x,y,z,width:w*2,depth:d*2,height:H+1.45,storeys:1,kind:'cabin',model:serial%24,city:0,f,vale:true});
   e.valleyHomes++;return true
  }
  function curb(route){
   for(const r of route.chain)for(const sign of sides){
    const len=r.len-6;if(len<3)continue;
    const {x,z}=route.sample(r.start+r.len*.5,sign*5.52);
    if(distance(x,z)<5.15||g(x,z)<6)continue;
    piece(0xbabbb6,x,g(x,z)+.115,z,len,.22,.67,0,-Math.atan2(r.dz,r.dx));e.curbs++
   }
  }
  for(const h of hamlets){
   let placed=false;
   if(h.i%3===0||h.metro||h.z>5000&&h.x>0){
    const ag=h.z>750&&h.x>-3600&&!h.metro;
    for(let k=0;k<135;k++){
     const a=tau*random(),r=h.r+36+random()*82,x=h.x+cos(a)*r,z=h.z+sin(a)*r;
     if(!free(x,z,ag?54:41,ag?56:41)||distance(x,z)>93||distance(x,z)<(ag?83:68))continue;
     if(ag)farm(x,z,h.i);else yard(x,z,h.i);
     placed=true;break
    }
   }
   if(!placed){
    for(let k=0;k<60;k++){
     const a=tau*random(),x=h.x+cos(a)*158,z=h.z+sin(a)*158;
     if(!free(x,z,13,36))continue;
     hall(x,z,h.i);break
    }
   }
   let total=0;
   for(let k=0;k<(h.metro?720:155);k++){
    const x=h.x+(random()-.5)*h.r*2,z=h.z+(random()-.5)*h.r*2,d=distance(x,z);
    if(d<21||d>49)continue;
    const f=distance(x,z-10)<distance(x,z+10)?-1:1;
    if(h.metro&&k%3===0&&total<55&&free(x,z,12,13)){
     kit.building({kind:k%2?'apartments':'shop',x,z,f,y:g(x,z),city:0,serial:5+k});
     reserve(x,z,14,15);if(k%2)e.apartments++;total++
    }else if(cottage(x,z,f,k+h.i))total++;
    if(total>=(h.metro?115:22))break
   }
   if(total){e.settlements++;if(h.metro)addBattleLocationLabel(env.scene,h.name,h.x,h.z,29)}
  }
  for(const r of routes){
   if(r.kind==='avenue'||r.kind==='boulevard'){curb(r);continue}
   for(let s=105;s<r.len-40;s+=115+random()*123){
    const side=random()<.5?-1:1;
    for(const delta of [0,random()<.48?27:0]){
     const p=r.sample(s+delta,side*(23+random()*14));
     const f=distance(p.x,p.z-10)<distance(p.x,p.z+10)?-1:1;
     if(delta||!occupied(p.x,p.z))cottage(p.x,p.z,f,Math.floor(s*.71))
    }
   }
  }
  landmarks.length=caves.length;
  landmarks.push({x:4700,z:-4559,name:'Cachoeira do Mel'},...ranches.map((p,i)=>({...p,name:'Fazenda do Arroz '+(i+1)})),...yards.map((p,i)=>({...p,name:'Ferro-velho '+(i+1)})),...hamlets);
  env.details.valleys={ranches,yards};
 }

 function wild(env,urban,tunnel,rock){
  const count=env.details.expansion;
  for(const [i,c] of caves.entries()){tunnel(c.x,c.z,48,'cave',101+2*i);count.caves++}
  scenery(env,urban,rock);let seed=104729;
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
 const designs={
  'post-rail':'Cerca com portão',worm:'Cerca zigue-zague',hybrid:'Cerca mista',stake:'Estacas cruzadas',palisade:'Paliçada',estateFence:'Grade residencial',polygonal:'Muro de pedras',vineyardWall:'Muro de vinhedo',terraceRail:'Guarda-corpo',
  clothesline:'Varal',gardenPortal:'Portal de jardim',gazebo:'Coreto',arcade:'Arcada',playFrame:'Brinquedo',labyrinth:'Labirinto',basin:'Tanque',edging:'Borda de canteiro',waterMill:'Moinho de água',
  driveway:'Entrada de garagem',platform:'Plataforma',roadJunction:'Cruzamento',roundabout:'Rotatória',culvert:'Bueiro',hillside:'Caminho de encosta',ramp:'Rampa',boulders:'Rochas'
 };
 const speciesNames=['Abeto azul','Pinheiro silvestre','Lariço','Bétula','Araucária','Carvalho','Bordo japonês','Abeto norueguês','Salgueiro','Acácia','Cedro do Atlas','Baobá'];
 const species=Object.fromEntries(speciesNames.map((s,i)=>['grove'+i,s]));
 const assets=new Map();
 function models(k){
  if(assets.has(k))return assets.get(k);
  const tree=k.startsWith('grove'),T=THREE;
  const arr=tree?Object.values(BorealGrove)[+k.slice(5)]:[BorealProps[k]];
  const result=arr.map((a,i)=>{
   const geo=CostaNature.decode(a),m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   if(tree){
    const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(bytes(a.uv).buffer),2));
    const tex=new T.DataTexture(bytes(a.rgba),a.n,a.n);
    if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;else tex.encoding=T.sRGBEncoding;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;m.map=tex;if(i)m.alphaTest=.37;
   }
   geo.computeBoundingBox();return {geo,m}
  });
  assets.set(k,result);return result
 }
 function bounds(k,emit){
  const box=(x,z,w,h,d,y=-.05)=>emit(x,y,z,w,h-y,d,{borealProp:k});
  if(k.startsWith('grove'))return box(0,0,.58,6,.58);
  if(['driveway','edging','culvert','labyrinth','roundabout','roadJunction'].includes(k))return;
  if(k==='waterMill'){box(0,1.6,9,6,4.5);box(1,4.9,4,3,3);return}
  if(k==='gazebo'){
   for(let i=0;i<8;i++)box(2.35*cos(i*tau/8),2.35*sin(i*tau/8),.19,2.6,.19);
   box(0,0,4,3.5,4,2.7);return
  }
  if(k==='clothesline'||k==='playFrame'){
   for(const s of [-1,1])box(s*(k==='playFrame'?1.65:2.25),0,.22,1.9,.22);
   return
  }
  // Cross-sections keep openings clear under arches and preserve walkable ramps.
  const geo=models(k)[0].geo,p=geo.attributes.position,b=geo.boundingBox;
  const n=Math.max(1,Math.ceil((b.max.x-b.min.x)/.34)),w=(b.max.x-b.min.x)/n;
  const slices=Array.from({length:n},()=>({lo:Infinity,hi:-Infinity,top:-Infinity}));
  for(let i=0;i<p.count;i++){
   const h=p.getY(i);if(h>2.1&&['gardenPortal','arcade'].includes(k))continue;
   const u=slices[min(n-1,Math.floor((p.getX(i)-b.min.x)/w))];
   u.lo=min(u.lo,p.getZ(i));u.hi=max(u.hi,p.getZ(i));u.top=max(u.top,h)
  }
  for(let j=0;j<n;j++){
   const a=slices[j];
   if(a.top===-Infinity){
    if(['gardenPortal','arcade'].includes(k))continue;
    let l=j,r=j;while(l>0&&slices[l].top===-Infinity)l--;while(r<n-1&&slices[r].top===-Infinity)r++;
    if(l===j||r===j)continue;
    for(const key of ['top','lo','hi'])a[key]=slices[l][key]+(slices[r][key]-slices[l][key])*(j-l)/(r-l)
   }
   if(a.top>.02)box(b.min.x+w*(j+.5),(a.lo+a.hi)/2,w+.005,a.top,max(.17,a.hi-a.lo))
  }
 }

 function scenery(env,urban,rock){
  const {scene,piece,solid,bosque,ranches,yards,oak}=env,g=arenaMeshHeight,e=env.details.expansion,rng=seed(22173);
  const {decode}=CostaNature,T=THREE,material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const stones=BorealRocks.map(decode),objects={},plants={};
  for(const [k,v] of Object.entries(BorealProps))if(!designs[k])objects[k]=decode(v);
  for(const [k,v] of Object.entries(BorealPlants))plants[k]=v.map(decode);
  Object.assign(e,{riverside:0,fruitTrees:0,beds:0,flowers:0,props:0,rice:0,forestTiles:Array(64).fill(0)});
  function tool(k,x,z,y=g(x,z),yaw=0){
   piece(material,x,y,z,1,1,1,0,yaw,0,objects[k]).range=110;e.props++
  }
  const distribution=e.distribution={};
  const fixture=(k,x,z,y=g(x,z),turn=0,scale=1,range=185)=>{
   for(const {geo,m} of models(k))piece(m,x,y,z,scale,scale,scale,0,turn,0,geo).range=range;
   const C=Math.round(cos(turn)),S=Math.round(sin(turn));
   bounds(k,(X,Y,Z,w,H,d,flags)=>solid(x+scale*(C*X+S*Z),y+Y*scale,z+scale*(C*Z-S*X),scale*(C?w:d),scale*H,scale*(C?d:w),flags));
   distribution[k]=(distribution[k]||0)+1
  };
  for(const {x,z} of ranches){
   for(const Z of [z-40,z-14])for(const sign of [-1,1]){
    for(const u of [-15,-5,5,15])fixture('post-rail',x-25+u,Z+sign*10);
    for(const u of [-5,5])fixture('post-rail',x-25+sign*20,Z+u,g(x-25+sign*20,Z+u),Math.PI/2);
   }
   for(const [k,u,v] of [['clothesline',-42,9],['basin',-15,-2],['edging',-14,1],['edging',-8,1],['vineyardWall',-37,50],['gardenPortal',-27,50],['hybrid',-15,50],['stake',-45.5,53],['worm',-7,53],['driveway',-2,-38],['culvert',-3,24],['boulders',-44,17]])fixture(k,x+u,z+v,g(x+u,z+v)+(['driveway','culvert'].includes(k)?.04:0))
  }
  for(const {x,z} of yards){
   fixture('palisade',x-16,z+35);fixture('polygonal',x-24,z+35);
   fixture('ramp',x+6,z+28);fixture('platform',x+11.6,z+28,g(x+11.6,z+28)+.35);
   fixture('terraceRail',x+11,z+29.42,g(x+11,z+29.42)+.72);
  }
  const civic=['arcade','playFrame','gazebo','labyrinth','estateFence'];
  for(const h of hamlets){
   const k=h.metro||h.i%4===0?'roundabout':'roadJunction';
   if(g(h.x,h.z)>3&&!urban.occupied(h.x,h.z))fixture(k,h.x,h.z,arenaRoadHeight(h.x,h.z)+.037,0,k==='roundabout'?1.35:2.08);
   // Dry, level parks with space on all sides.
   for(let i=0;i<64;i++){
    const a=i*2.4,r=h.metro?118:61,x=h.x+cos(a)*r,z=h.z+sin(a)*r;
    if(distance(x,z)<16||g(x,z)<6||[0,-8,8].some(u=>[0,-8,8].some(v=>urban.occupied(x+u,z+v)||abs(g(x+u,z+v)-g(x,z))>.19)))continue;
    urban.reserve(x,z,9,9);fixture(civic[h.i%5],x,z);break
   }
  }
  // Survey north banks and face the wheel downstream into the channel.
  for(let x=-13700;x<14500;x+=2350){
   let z=streamZ(x)-240;
   while(z<streamZ(x)&&g(x,z)>.65)z+=.5;
   if(distance(x,z)<44||urban.occupied(x,z)||abs(g(x,z))>1||g(x,z+7)>0||g(x,z-9)<1)continue;
   urban.reserve(x,z,12,12);fixture('waterMill',x,z,.83,0,1,440);
   fixture('boulders',x-10,z,g(x-10,z));
   landmarks.push({x,z,name:'Moinho '+distribution.waterMill})
  }
  // Locate uphill trails on real slopes. The stock ramp rises toward +X.
  for(const l of lakes){
   let found=false;
   for(let j=0;j<42&&!found;j++){
    const x=l.x+l.w+35+j*5,z=l.z,y=g(x,z);
    if(y>1&&distance(x,z)>26&&!urban.occupied(x,z)&&abs(g(x+4,z)-y-.82)<.17&&abs(g(x-4,z)-y+.82)<.17){
     fixture('hillside',x,z,y-.59);urban.reserve(x,z,6,3);found=true
    }
   }
  }
  // Add groups without displacing the original forest, orchard or collision layers.
  const br=seed(8851);
  for(let i=0;i<5400;i++){
   const X=br()*29400-14700,Z=br()*29400-14700,b=CostaNature.region(X,Z);
   const palette=b.snow>.48?[0,1,2,7]:b.lava>.42||b.sand>.35?[9,10,11]:b.forest>.36?[4,5,6,3,7]:[1,3,4,5,6];
   for(let j=0;j<5;j++){
    const x=X+br()*58-29,z=Z+br()*58-29,y=g(x,z);
    if(max(abs(x),abs(z))<4030||y<1||distance(x,z)<20||urban.occupied(x,z)||towns.some(t=>dist({x,z},t)<t.r)||caves.some(c=>abs(c.x-x)<42&&abs(c.z-z)<68))continue;
    const type=y<6&&b.snow<.3?8:palette[Math.floor(br()*palette.length)];
    const scale=.76+br()*.65;
    for(const {geo,m} of models('grove'+type))piece(m,x,y-.27,z,scale,scale,scale,0,i*2.4+j,0,geo).range=410;
    solid(x,y-.27,z,.57*scale,6*scale,.57*scale,{tree:true});
    distribution['grove'+type]=(distribution['grove'+type]||0)+1
   }
  }

  function grow(k,x,z,y,sz=1){
   const a=rng()*tau;
   for(const geo of plants[k])piece(material,x,y,z,sz,sz,sz,0,a,0,geo).range=plants[k].length===2?280:62
  }
  function stone(x,y,z,w,h,d,j){
   piece(material,x,y,z,w,h,d,0,0,0,stones[j%5]);
   solid(x,y-h/2,z,w*.82,h*.96,d*.82,{rock:true,riverRock:true});e.riverside++
  }
  for(let i=-15100,j=0;i<=15100;i+=39+40*rng(),j++)for(const fork of [false,true]){
   if(fork&&i<streamZ(forkX(i)))continue;
   for(let k=0;k<4;k++){
    const side=(rng()<.5?-1:1),a=i+k*7,off=side*(k?80+72*rng():70*rng());
    const x=fork?forkX(a)+off:a,z=fork?a:streamZ(a)+off;
    if(distance(x,z)<26||Math.hypot(x-4700,z+4580)<94||urban.occupied(x,z))continue;
    const w=2+8*rng(),y=g(x,z),h=w*.8;
    stone(x,y<0?-.2*h:y,z,w,h,w*(.7+.3*rng()),j+k)
   }
  }
  for(const h of hamlets){
   for(let j=0;j<18;j++){
    const a=j*tau/18,x=h.x+cos(a)*109,z=h.z+sin(a)*109;
    if(distance(x,z)<7||distance(x,z)>13||urban.occupied(x,z)||g(x,z)<4)continue;
    tool(['mailbox','bikeRack','dustbin','bollard'][j%4],x,z,g(x,z),-a)
   }
  }
  // Compact groves in every grid cell, thicker clusters in the wooded east.
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
   const k=j*8+i;
   for(let q=0;q<69;q++){
    const X=i*4000-15940+3880*rng(),Z=j*4000-15940+3880*rng(),b=CostaNature.region(X,Z);
    for(let u=0;u<(b.forest>.6?32:b.sand>.3?13:21);u++){
     const a=rng()*tau,d=125*Math.sqrt(rng()),x=X+cos(a)*d,z=Z+sin(a)*d;
     if(max(abs(x),abs(z))<2350||max(abs(x),abs(z))>15400||distance(x,z)<17||env.roadDistance(x,z)<17||urban.occupied(x,z)||abs(x)<210&&game?.training||
      caves.some(c=>abs(c.x-x)<26&&abs(c.z-z)<60)||hamlets.some(c=>dist({x,z},c)<c.r)||Math.hypot(x-4700,z+4590)<98)continue;
     const y=g(x,z);if(y<4)continue;
     const h=8+rng()*12,n=bosque.escolhe(b.snow>.38?'neve':b.sand>.4?'seca':rng()<.31?'conifera':'copa',x,z,h);
     if(bosque.planta(n,x,y-.29,z,h,{yaw:rng()*tau})){
      solid(x,y-.32,z,.58,h*.62,.58,{tree:true});e.trees++;e.forestTiles[k]++
     }
    }
   }
  }
  // Rice tufts, blade ribbons and drooping grain heads. The geometry uses metres.
  const vertices=[],colors=[],ix=[];
  function blade(a,b,w,color){
   const p=vertices.length/3;
   vertices.push(a[0]-w,a[1],a[2],a[0]+w,a[1],a[2],b[0]+w*.6,b[1],b[2],b[0]-w*.6,b[1],b[2]);
   for(let i=0;i<4;i++)colors.push(...color);
   ix.push(p,p+1,p+2,p,p+2,p+3)
  }
  for(let j=0;j<9;j++){
   const a=j*tau/9,d=.15+.18*rng(),h=1.1+rng()*.55;
   const b=[d*.4*cos(a),h*.81,d*.4*sin(a)],v=[d*cos(a),h,d*sin(a)];
   blade([0,0,0],b,.038,[.19,.29,.024]);blade(b,v,.029,[.42,.49,.075])
  }
  for(const side of [-1,1]){
   blade([0,0,0],[.075*side,1.73,0],.019,[.45,.45,.06]);
   for(let k=0;k<6;k++)blade([(.075+.032*k)*side,1.73-k*k*.006,0],[(.095+.032*k)*side,1.705-(k+1)**2*.006,.025],.028,[.86,.64,.14])
  }
  const riceGeo=new T.BufferGeometry();riceGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));riceGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));riceGeo.setIndex(ix);riceGeo.computeVertexNormals();
  const breeze={value:0},straw=material.clone();
  straw.onBeforeCompile=s=>{s.uniforms.paddyTime=breeze;s.vertexShader='uniform float paddyTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.044*position.y*position.y*sin(paddyTime*1.8+instanceMatrix[3].x*.53+instanceMatrix[3].z*.84);')};
  straw.customProgramCacheKey=()=> 'paddy-290';
  for(const [n,f] of ranches.entries()){
   const {x,y,z}=f;
   addBattleLocationLabel(scene,'Fazenda do Arroz '+(n+1),x,z,15);
   for(let j=0;j<4;j++)for(let l=0;l<6;l++){
    const X=x-44+l*6.6,Z=z+25+j*7;
    grow(['apple','pear','cherry','citrus'][j],X,Z,g(X,Z),j===3?1.5:.82);
    solid(X,g(X,Z),Z,.33,2.4,.33,{tree:true});e.fruitTrees++
   }
   for(let j=0;j<7;j++){
    const X=x-17+j*2.25,Z=z+9;
    piece(0x62402b,X,y+.09,Z,1.68,.21,13);e.beds++;
    for(const s of [-1,1]){
     piece(oak,X+s*.86,y+.18,Z,.12,.35,13);
     piece(oak,X,y+.18,Z+s*6.5,1.83,.35,.12)
    }
    for(let l=0;l<12;l++){
     const key=['strawberry','blueberry','gooseberry','raspberry','fig','redCurrant','tomato','carrot','cabbage','lavender','calendula','dahlia','oxeyeDaisy','shrubRose'][j*2+(l>=6?1:0)];
     grow(key,X,Z+l-5.5,y+.19,key==='fig'?.47:key==='strawberry'?1.6:.86);
     if(j>=5)e.flowers++
    }
   }
   tool('pergola',x-28,z+19,y);tool('road',x-10,z+20,y+.035);
   for(const X of [-3.9,-1.3,1.3,3.9])for(const side of [-1,1])solid(x-28+X,y,z+18.75+side*1.1,.17,2.52,.17);
   for(const [key,X,Z] of [['wheelbarrow',-18,18],['handPump',-3,19],['wateringCan',-9,16.5],['crate',-32,17],['foldingChair',-35,15]])tool(key,x+X,z+Z,y);
   for(let j=0;j<3;j++){
    const X=x+9+14*j,Z=z+7;
    piece(0x674d23,X,y+.008,Z,13,.038,77);
    for(const sign of [-1,1])piece(0x877338,X+sign*6.57,y+.10,Z,.27,.2,77);
    for(let i=0;i<24;i++)for(let k=0;k<149;k++){
     const a=X-6.07+i*.526+rng()*.06,b=Z-37.3+k*.5+rng()*.08;
     const sz=(2/1.73)*(.98+rng()*.04);piece(straw,a,g(a,b),b,1,sz,1,0,tau*rng(),0,riceGeo).range=176;e.rice++
    }
   }
  }
  const water=new T.Group();water.name='Cachoeira do Mel';scene.add(water);
  const spill=ValeSpillway({width:25,centre:0,start:0,stage:26.4,level:-.3,flow:'high',seed:914});
  const mesh=new T.PlaneGeometry(1,1,52,30),pos=mesh.attributes.position;
  const shade=new T.BufferAttribute(new Float32Array(pos.count*3),3);mesh.setAttribute('color',shade);
  const veil=new T.Mesh(mesh,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.92}));
  veil.position.set(4700,0,-4559);veil.frustumCulled=false;water.add(veil);
  for(const sign of [-1,1])for(let i=0;i<14;i++){
   stone(4700+sign*(18+i*2.7),5,-4568-rng()*14,14,36+6*rng(),33,i%2?4:0)
  }
  for(let i=0;i<9;i++)stone(4700+(i-4)*5.6,8,-4578,8,36,36,0);
  piece(0x4a9caf,4700,26.24,-4604,24,.21,91);
  solid(4700,24,-4604,24,2.22,91,{spillway:true});
  const spray=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(680*3),3);spray.setAttribute('position',buf);
  const plume=new T.Points(spray,new T.PointsMaterial({color:0xe2f6fa,size:.55,opacity:.65,transparent:true,depthWrite:false}));plume.frustumCulled=false;plume.position.copy(veil.position);water.add(plume);
  const lips=Array.from({length:53},(_,i)=>spill.lipAt((i-26)*.46));
  function animate(p,t){
   breeze.value=t;water.visible=Math.hypot(p.x-4700,p.z+4559)<1600;if(!water.visible)return;
   const source={},v={};
   for(let i=0;i<=52;i++)for(let j=0;j<=30;j++){
    const k=i+j*53,f=j/30,l=lips[i];
    spill.release(l,t-f*2.25,source);spill.flight(source,f*source.duration,v);
    pos.setXYZ(k,v.x,v.y,v.z);const q=.22+.5*f+.19*sin(i*2+j*.32-t*6);
    shade.setXYZ(k,.19+q,.5+q*.6,.7+q*.38)
   }
   for(let i=0;i<buf.count;i++){
    const age=(i*.618+t*.88)%1,angle=i*2.4;
    buf.setXYZ(i,12.4*sin(i*7)+age*cos(angle)*3,.12+age*(1-age)*(5+i%10),4+sin(angle)*age*8)
   }
   pos.needsUpdate=buf.needsUpdate=shade.needsUpdate=true
  }
  env.valeMotion=animate;animate({x:4700,z:-4559},0);
  env.details.waterfall=true
 }

 function update(env,p,t){
  env.valeMotion?.(p,t);if(!env.camp32)return;
  if(!env.fx32){env.fx32=CostaEffects.fire();env.scene.add(env.fx32.root)}
  const fx=env.fx32;let best=60**2,spot;
  for(const c of env.camp32){const d=(c.x-p.x)**2+(c.z-p.z)**2;if(d<best){spot=c;best=d}}
  fx.root.visible=!!spot;
  if(spot){fx.root.position.set(spot.x,spot.y+.18,spot.z);fx.update(t)}
 }
 return {designs,species,models,bounds,towns,roads,landmarks,caves,hamlets,lakes,routes,streamZ,forkX,waterway,interior,basin,height,coord,index,warp,distance,climate,mapColor,districts,wild,update}
})();

