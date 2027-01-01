/* FORTZONE 2.0 · cinco mapas originais. Cada um define relevo, materiais,
 * construções, natureza e clima. Metros; leste +X, sul +Z. Geração por semente:
 * todos os aparelhos produzem exatamente o mesmo mapa. */
(()=>{
 const TAU=Math.PI*2,S=[-1,1],sat=v=>Math.max(0,Math.min(1,v)),sm=v=>{v=sat(v);return v*v*(3-2*v);},mix=(a,b,t)=>a+(b-a)*t;
 const hash=(i,j,s)=>{let k=Math.imul(i,0x9347f3b)^Math.imul(j,0x37af5e1)^Math.imul(s,0x5bd1e99);k=Math.imul(k^(k>>>13),0x5bd1e995);return ((k^(k>>>15))>>>0)/4294967296;};
 const noise=(x,z,s=1)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v);};
 const fbm=(x,z,s=1,o=4)=>{let f=0,a=.5,k=0;for(let i=0;i<o;i++){f+=a*noise(x,z,s+i*17);k+=a;a*=.5;x=x*2.03+7.1;z=z*2.03-3.7;}return f/k;};
 const ridge=(x,z,s,o=4)=>{let f=0,a=.5,k=0;for(let i=0;i<o;i++){const n=1-Math.abs(2*noise(x,z,s+i*13)-1);f+=a*n*n;k+=a;a*=.5;x=x*2.07+3.1;z=z*2.07+9.2;}return f/k;};
 const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const link=(t,pairs)=>pairs.map(([a,b])=>({a:t[a],b:t[b]}));
 /* 3.1: vilas novas nos vazios, pistas ligadas sem atravessar umas as outras e
    lotes planos na beira. `solo` e o relevo cru com as vilas ja assentadas. */
 const nomes=['Vila do Poente','Ponte Seca','Vale Fundo','Serra Baixa','Barro Preto','Curva Longa','Recanto','Vila Oeste','Quatro Ventos','Pouso Alto','Passo Fundo','Vila Leste','Morada Nova','Encruzilhada','Vila Franca','Boa Vista'];
 function povoa(N,o){
  const novas=FZ31Estradas.espalha(o.novas,{metade:o.metade,seed:o.seed,livre:o.livre,vilas:N.map(([,x,z])=>({x,z})).concat(o.longe||[]),serve:o.serve});
  return N.concat(novas.map((p,i)=>[(o.nomes||nomes)[i%nomes.length],p.x,p.z,o.tipos[i%o.tipos.length],o.flat||74]));
 }
 function liga(L,o){
  const pads=(x,z,y)=>{for(const t of L.towns){const d=Math.hypot(t.x-x,t.z-z),a=t.flat,f=t.fade;if(d<a+f)y=t.y+(y-t.y)*sm((d-a)/f);}return y;},solo=(x,z)=>pads(x,z,o.raw(x,z));
  const m=FZ31Estradas.malha(L.towns,{seed:o.seed,max:o.max,desvia:o.desvia||[],pode:o.pode,curva:o.curva});L.roads=m.roads;L.linhas=m.linhas;
  L.lotes=FZ31Estradas.lotes(m.linhas,{passo:o.passo||92,seed:o.seed+5,vilas:L.towns,raio:15,recuo:25,max:o.max_lotes||240,serve:(x,z)=>{const y=solo(x,z);return y>(o.min??4)&&(!o.serve||o.serve(x,z))&&[-16,16].every(d=>Math.abs(solo(x+d,z)-y)<6&&Math.abs(solo(x,z+d)-y)<6);}});
  FZ31Estradas.interior(L.lotes,{linhas:m.linhas,vilas:L.towns,metade:o.interior||Math.min(HALF_WORLD*.9,1180),seed:o.seed+9,serve:(x,z)=>{const y=solo(x,z);return y>(o.min??4)&&(!o.serve||o.serve(x,z))&&[-15,15].every(d=>Math.abs(solo(x+d,z)-y)<6.5&&Math.abs(solo(x,z+d)-y)<6.5);}});
  for(const l of L.lotes)l.y=Math.round(solo(l.x,l.z)*10)/10;L.assenta=FZ31Estradas.assenta(L.lotes,24);return L;
 }

 // ================= construtor geral de edifícios com andares =================
 function block(K,o){
  const {env,buildings}=K,{piece,solid,lootSpots,chestSpots,prop,random}=env;
  const {x,z,w,d,up=1,f=1,skin,trim:trim0=0x8d8a80,floor=env.oak,tallWindows=false,frame=0x2c3236,kind='bloco',open=false,doorW=1.8,level}=o,h=3.2,y=(level??env.arena(x,z))+.17,H=up*h,trim=trim0??skin;
  const draw=(m,X,Y,Z,W,B,D,rx=0,ry=0,rz=0)=>piece(m,x+X,y+Y,z+f*Z,W,B,D,f*rx,ry,rz);
  const botDoor={x,y,z:z+f*d,f};
  const panel=(m,X,Y,Z,W,B,D,support=false,extra)=>{if(W<.05||D<.05||B<.05)return;draw(m,X,Y+B/2,Z,W,B,D);return solid(x+X,y+Y,z+f*Z,W,B,D,{supportOnly:support,botDoor,...extra});};
  const info={x,y,z,kind,city:o.city||0,model:o.serial||0,storeys:up,width:2*w,depth:2*d,height:H+1,f,roofAccess:true,door:null};buildings.push(info);K.reserve(x,z,w+2.4,d+2.4);
  panel(o.base||skin,0,-.9,0,w*2+.5,.9,d*2+.5,true);draw(floor,0,.012,0,w*2,.024,d*2);
  // Predio baixo ganha janela com moldura e porta de verdade; torre fica com a vidraca.
  const janelas=!o.vazado&&up<=(o.andaresJanela??6),lados=[1];
  const atras=y-arenaMeshHeight(x,z-f*(d+1.3));if(!open&&o.fundos!==false&&atras>-.1&&atras<.8)lados.push(-1);
  function wall(k,alongX,at,half,gap){
   const b=k*h,L=2*half,n=Math.max(1,Math.round(L/(o.bay||3.3))),step=L/n,sill=tallWindows?(o.sill??.72):1.02,top=tallWindows?(o.top??2.72):2.35,T=.24;
   const p=(m,c,Y,len,B,t=T,sup=false)=>alongX?panel(m,c,Y,at,len,B,t,sup):panel(m,at,Y,c,t,B,len,sup);
   const v=(m,c,Y,len,B,t)=>alongX?draw(m,c,Y+B/2,at,len,B,t):draw(m,at,Y+B/2,c,t,B,len);
   if(gap){for(const s of S)p(skin,s*(gap/2+(half-gap/2)/2),b,half-gap/2,sill);}else p(skin,0,b,L,sill);
   p(skin,0,b+top,L,h-top);
   const ombreira=gap?gap/2+.28:0;
   for(let i=0;i<=n;i++){const c=-half+i*step;const m=i===0||i===n?Math.max(.5,(o.pier||0)/2+.02):(o.pier??.46);
    if(gap&&Math.abs(c)<ombreira+m/2)continue;
    p(skin,Math.max(-half+m/2,Math.min(half-m/2,c)),b+sill,m,top-sill);}
   if(gap)for(const s of S)p(skin,s*(gap/2+.14),b,.28,top);
   for(let i=0;i<n;i++){let c=-half+(i+.5)*step,m=step-(o.pier??.46);
    if(gap){const e0=c-m/2,e1=c+m/2;
     if(e0<ombreira&&e1>-ombreira){
      if(e0>=-ombreira&&e1<=ombreira)continue;        // cabe todo no vao: fora
      if(e0<-ombreira){m=-ombreira-e0;c=e0+m/2;}      // sobra o pedaco da esquerda
      else{m=e1-ombreira;c=e1-m/2;}                   // sobra o pedaco da direita
      if(m<.3)continue;
     }}
    v(trim,c,b+sill-.05,m+.16,.1,.36);
    if(o.vazado){for(const e of [.3,.62])v(frame,c,b+sill+(top-sill)*e,m,.07,.08);continue;}
    const face=Math.sign(at)||1;
    if(janelas&&m>.7)env.windowArt(alongX?x+c:x+at,y+b+sill,alongX?z+f*at:z+f*c,m,top-sill,alongX?(face*f<0?Math.PI:0):face*Math.PI/2);
    else v(env.vidro,c,b+sill,m,top-sill,.11);}
   if(gap)v(frame,0,b+top-.06,gap+.3,.12,.34);
  }
  if(!open)for(let k=0;k<up;k++){wall(k,true,d,w,k?0:doorW);wall(k,true,-d,w,k||lados.length<2?0:Math.min(doorW,1.9));wall(k,false,w,d,0);wall(k,false,-w,d,0);}
  else for(let k=0;k<up;k++)for(const a of S)for(const b of [-1,0,1])panel(skin,a*(w-.3),k*h,b*(d-.3),.5,h,.5);
  if(!open&&K.gate&&doorW<=3)for(const s of lados){const pw=s<0?Math.min(doorW,1.9):doorW,top=tallWindows?(o.top??2.72):2.35;K.gate(x,y,z+f*s*d,f*s,pw,top,frame);}
  if(lados.length>1&&atras>.26){draw(o.base||skin,0,-atras*.75,-d-.7,2.4,atras*.5,.9);solid(x,y-atras,z-f*(d+.7),2.4,atras*.5,.9,{supportOnly:true});}
  for(let k=1;k<=up;k++){
   const Y=k*h;panel(o.slab||skin,-1.05,Y-.17,0,2*w-2.1,.17,2*d,true);draw(floor,-1.05,Y+.008,0,2*w-2.3,.018,2*d-.3);
   for(const s of S)panel(o.slab||skin,w-1.05,Y-.17,s*(d+2.62)/2,2.1,.17,d-2.62,true);
   for(let j=0;j<16;j++)env.degrau(panel(o.stair||0x6d6f6c,w-1.12,Y-h+j*.2,2.4-j*.32,1.72,.2,.325),f,.2,j===15);
   draw(frame,w-2.06,Y-h+2.5,0,.05,.05,6.0,.559);
   if(trim)for(const s of S){draw(trim,0,Y-.04,s*(d+.05),2*w+.3,.24,.2);draw(trim,s*(w+.05),Y-.04,0,.2,.24,2*d+.3);}
  }
  for(const s of S){panel(skin,s*w,H,0,.26,1,2*d);panel(skin,0,H,s*d,2*w,1,.26);draw(trim,s*w,H+1.03,0,.4,.1,2*d+.3);draw(trim,0,H+1.03,s*d,2*w+.3,.1,.4);}
  // Divisórias, mobília e itens por andar.
  if(!open)for(let k=0;k<up;k++){
   const b=k*h,e=(o.serial||0)+k;
   if(w>6){panel(o.inner||skin,-w*.46,b,-.6,w*.86,h-.2,.14);if(d>6)panel(o.inner||skin,-w*.12-.55,b,-d*.62,.14,h-.2,d*.7);}
   if(up<6||k%2===0){const y1=y+b+.02;
    prop(e%3===0?'WoodenTable_01':e%3===1?'sofa_02':'Shelf_01',x-w*.55,y1,z+f*1.3,e%3===0?.82:e%3===1?1.0:1.9,f<0?Math.PI:0);
    prop(e%2?'drawer_cabinet':'WoodenChair_01',x-w*.72,y1,z-f*(d-1.1),.95,e);
    if(w>6)prop(e%2?'modern_arm_chair_01':'wooden_crate_01',x+w*.18,y1,z+f*(d-1.6),.98,e*1.7);}
   lootSpots.push({x:x-w*.3,z:z+f*d*.52,y:y+b+.04});if(w>6||k%2)lootSpots.push({x:x-w*.72,z:z-f*d*.5,y:y+b+.04});
  }
  if(random()<(o.chest??.6))chestSpots.push({x:x-w*.32,z:z-f*d*.34,y:y+(random()<.5?0:(up-1)*h)+.04});
  lootSpots.push({x:x-2,y:y+H+.04,z});return info;
 }
 // ================= subterrâneos: fosso no relevo, laje e rampas =================
 const inPit=(p,x,z)=>Math.abs(x-p.x)<=p.a+.01&&Math.abs(z-p.z)<=p.b+.01;
 function underground(K,p,concrete,opt={}){
  const {env}=K,{piece,solid,lootSpots,chestSpots,prop}=env,{x,z,a,b,step}=p,top=p.y+.02,low=p.y-p.depth,Hh=p.depth-.5;
  const slab=(X,Z,W,D)=>{piece(concrete,x+X,top-.25,z+Z,W,.5,D);solid(x+X,top-.5,z+Z,W,.5,D,{supportOnly:true});};
  const rw=3.2,run=Math.min(2*b*.42,16),A=a+step+.6,B=b+step+.6,ends=p.ramps||[1];
  // Laje principal com recorte para as rampas.
  const zs=-B+(ends.includes(-1)?step+.6+run:0),ze=B-(ends.includes(1)?step+.6+run:0);
  slab(0,(zs+ze)/2,2*A,ze-zs);
  for(const e of ends){const c=e*(B-(step+.6+run)/2),len=step+.6+run;for(const s of S)slab(s*(A+rw)/2,c,A-rw,len);
   const z0=z+e*(b+step),z1=z+e*(b-run+.4);
   const n=14;for(let i=0;i<n;i++){const t=(i+.5)/n,Z=mix(z0,z1,t),Y=mix(top,low+.05,t);piece(concrete,x,Y-.22,Z,2*rw,.44,Math.abs(z1-z0)/n/Math.cos(Math.atan2(top-low,Math.abs(z1-z0)))+.12,(e>0?1:-1)*-Math.atan2(top-low,Math.abs(z1-z0))*-1);}
   const r=solid(x,low-.4,(z0+z1)/2,2*rw,top-low+.4,Math.abs(z1-z0),{supportOnly:true});r.surfaceY=(_,Z)=>mix(top,low+.05,sat((Z-z0)/(z1-z0)));
   for(const s of S){piece(concrete,x+s*(rw+.12),(top+low)/2,(z0+z1)/2,.24,top-low+1.6,Math.abs(z1-z0));solid(x+s*(rw+.12),low,(z0+z1)/2,.24,top-low+.8,Math.abs(z1-z0));}
   piece(0xd7a532,x,top+.9,z0+e*-.2,.01,.01,.01);
  }
  for(const s of S){piece(concrete,x+s*(a-.1),low+Hh/2,z,.3,Hh+.4,2*b);solid(x+s*(a-.1),low,z,.3,Hh,2*b);
   const open=ends.includes(s);if(open){for(const t of S){const W=a-rw-.2;piece(concrete,x+t*(rw+.2+W/2),low+Hh/2,z+s*(b-.1),W,Hh+.4,.3);solid(x+t*(rw+.2+W/2),low,z+s*(b-.1),W,Hh,.3);}}
   else{piece(concrete,x,low+Hh/2,z+s*(b-.1),2*a,Hh+.4,.3);solid(x,low,z+s*(b-.1),2*a,Hh,.3);}}
  piece(opt.floor||concrete,x,low+.03,z,2*a,.06,2*b);
  for(let i=-Math.floor((a-3)/6);i<=Math.floor((a-3)/6);i++)for(let j=-Math.floor((b-3)/7);j<=Math.floor((b-3)/7);j++){
   if(Math.abs(i*6)<4.5||(opt.clear&&Math.abs(i*6-opt.clear)<3))continue;piece(concrete,x+i*6,low+Hh/2,z+j*7,.7,Hh,.7);solid(x+i*6,low,z+j*7,.7,Hh,.7);
   if(Math.abs(j)%2===0)piece(K.lampMat,x+i*6+2.4,low+Hh-.08,z+j*7,.28,.07,1.5);
   if((i+j)%3===0)lootSpots.push({x:x+i*6+1.7,z:z+j*7,y:low+.08});
  }
  for(let i=0;i<4;i++)chestSpots.push({x:x+(i%2?1:-1)*(a-2.2),z:z+(i<2?1:-1)*(b*.35+i),y:low+.08});
  lootSpots.push({x,z,y:low+.08},{x:x-a+2,z:z+b*.5,y:low+.08},{x:x+a-2,z:z-b*.5,y:low+.08});
  for(let i=-1;i<=1;i++)for(let j=-b+8;j<b;j+=14)K.pitLights.push(new THREE.Vector3(x+i*a*.62,low+Hh-.7,z+j));
  K.reserve(x,z,a+step+2,b+step+2);
 }
 const digs=(list,x,z,y)=>{for(const p of list)if(inPit(p,x,z))return p.y-p.depth;return y;};

 // ================= peças comuns =================
 function common(K,g){
  const {env}=K,{mats,piece,solid}=env,s=FZ2Terrain.surface('concreto');
  env.arena=arenaMeshHeight;K.pitLights=env.extraLights=[];
  const std=(o)=>new THREE.MeshStandardMaterial({roughness:.88,side:THREE.DoubleSide,...o});
  K.concrete=[0xb9b7b0,0x9a9b99,0xc9c2b4,0x83878a].map(c=>std({map:s.map,normalMap:s.normalMap,normalScale:new THREE.Vector2(.5,.5),color:c}));
  const cloth=(k,c,s=.8,o={})=>{const q=FZ2Terrain.surface(k);return std({map:q.map,normalMap:q.normalMap,normalScale:new THREE.Vector2(s,s),color:c,roughness:.97,envMapIntensity:.6,...o});};
  K.clay=(list)=>list.map(c=>cloth('barro',c));K.straw=(list)=>list.map(c=>cloth('palha',c,1.1,{envMapIntensity:.35}));
  K.lampMat=new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.25,1.65)});K.redLamp=new THREE.MeshBasicMaterial({color:new THREE.Color(3,.25,.16)});
  K.steel=std({color:0x6d757a,metalness:.72,roughness:.42});K.yellow=std({color:0xc98d1c,metalness:.35,roughness:.5});K.rust=std({color:0x7c4a30,metalness:.45,roughness:.72});
  K.sphere=new THREE.SphereGeometry(1,20,14);K.half=new THREE.SphereGeometry(1,28,12,0,TAU,0,Math.PI/2);K.tube=new THREE.CylinderGeometry(1,1,1,14);
  K.pole=(x,y,z,h,r=.07,m=K.steel)=>{piece(m,x,y+h/2,z,r,h,r,0,0,0,K.tube);solid(x,y,z,r*2.2,h,r*2.2);};
  K.lamp=(x,z,ry=0)=>{const y=arenaMeshHeight(x,z);K.pole(x,y,z,6.2,.075);const c=Math.cos(ry),n=Math.sin(ry);piece(K.steel,x+c*.8,y+6.2,z-n*.8,1.7,.08,.1,0,ry);piece(K.lampMat,x+c*1.45,y+6.13,z-n*1.45,.55,.07,.2,0,ry);};
  K.beam=(m,a,b,r)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),D=B.clone().sub(A),L=D.length();piece(m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,L,-Math.asin(D.y/L),Math.atan2(D.x,D.z));};
  K.tank=(x,z,r,h,m)=>{const y=arenaMeshHeight(x,z);piece(m,x,y+h/2,z,r,h,r,0,0,0,K.tube);piece(K.steel,x,y+h+.1,z,r*1.02,.22,r*1.02,0,0,0,K.tube);for(const k of [.33,.66])piece(K.steel,x,y+h*k,z,r*1.012,.1,r*1.012,0,0,0,K.tube);
   for(const [a,b] of [[1.9,1.1],[1.1,1.9],[1.55,1.55]])solid(x,y,z,r*a,h,r*b);K.reserve(x,z,r+1.5,r+1.5);};
  K.sandbags=(x,z,ry)=>{const y=arenaMeshHeight(x,z),long=Math.abs(Math.sin(ry))<.5;for(let r=0;r<3;r++)for(let i=-2;i<=2;i++){const u=i*.72+(r%2?.3:0);piece(K.sack,x+(long?u:0),y+.14+r*.25,z+(long?0:u),long?.4:.25,.15,long?.25:.4,0,0,0,K.sphere);}solid(x,y,z,long?3.9:.7,.85,long?.7:3.9);};
  K.sack=std({color:0x8c7c5c,roughness:1});
  let sucatas=0;
  K.wreck=(x,z,ry)=>{const y=arenaMeshHeight(x,z),id='carcaca'+(sucatas++%4),c=env.models[id];ry+=((sucatas*7)%5-2)*.07;if(c)env.prop(id,x,y-.05,z,c.size.y,ry,false);const l=Math.abs(Math.sin(ry))>.5;solid(x,y,z,l?4.4:1.9,1.35,l?1.9:4.4);K.reserve(x,z,3,3);};
  // Caixotes cubicos de madeira, com cantoneiras; servem de cobertura.
  K.caixote=(x,y,z,s=1)=>{piece(env.oak,x,y+s/2,z,s*.95,s*.95,s*.95);const m=mats[5];for(const a of S){for(const b of S)piece(m,x+a*s*.46,y+s/2,z+b*s*.46,s*.11,s,s*.11);for(const h of [.05,.95]){piece(m,x+a*s*.46,y+s*h,z,s*.1,s*.1,s*.84);piece(m,x,y+s*h,z+a*s*.46,s*.84,s*.1,s*.1);}}solid(x,y,z,s,s,s);};
  K.crates=(x,z,n,random)=>{for(let i=0;i<n;i++){const X=x+(i%2)*1.12-.56,Z=z+Math.floor(i/2)*1.12,y=arenaMeshHeight(X,Z),s=.92+random()*.14;if(i%4===3)env.prop('wooden_crate_01',X,y,Z,.6,random()*.3);else K.caixote(X,y,Z,s);if(i===0&&n>2)K.caixote(X+.06,y+s,Z+.04,.8);}};
  K.chance=(p)=>env.random()<p;
  K.spots=(c,rows,cols,dx,dz,w,d)=>{const out=[];for(let i=-rows;i<=rows;i++)for(let j=-cols;j<=cols;j++){const x=c.x+j*dx+(env.random()-.5)*4,z=c.z+i*dz+(env.random()-.5)*4;if(env.roadDistance(x,z)<w+8||Math.hypot(x-c.x,z-c.z)>(c.flat??90)-4||K.occupied(x,z)||[-w,w].some(a=>[-d,d].some(b=>K.occupied(x+a,z+b)))||!K.flat(x,z,w,d))continue;out.push({x,z,y:arenaMeshHeight(x,z),f:i<0?1:-1,city:c.id,r:Math.hypot(x-c.x,z-c.z)*.006+env.random()});}return out.sort((a,b)=>a.r-b.r);};
  K.fuel=(c)=>{for(let r=26;r<150;r+=6)for(let i=0;i<20;i++){const a=i*TAU/20,x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;if(env.roadDistance(x,z)<15||!K.flat(x,z,8,10)||[-9,0,9].some(u=>[-10,0,10].some(v=>K.occupied(x+u,z+v))))continue;const s={x,z,y:arenaMeshHeight(x,z),f:1,row:0,city:c.id};K.stations.push(s);K.reserve(x,z,10,11);K.service(K.stations.length-1,s);return s;}};
  for(const t of env.towns)addBattleLocationLabel(env.scene,t.name,t.x,t.z,t.sign??24);
 }
 function caves(N,count,opts={}){
  const {env,free,tunnel,g}=N;let made=0;
  for(let i=0;i<count*1400&&made<count;i++){
   const m=env.mountains[made%env.mountains.length],kind=opts.kind?.(made)||'cave',length=opts.length||26,x=Math.round(m.x+(env.random()-.5)*m.r*1.7),z=Math.round(m.z+(env.random()-.5)*m.r*1.7);
   if(Math.max(Math.abs(x),Math.abs(z))>HALF_WORLD-60||g(x,z)<(opts.min??12)||env.roadDistance(x,z)<34)continue;
   let ok=true;for(let k=-length/2;k<=length/2&&ok;k+=3)if(!free(x,z+k,10)||Math.abs(g(x,z+k)-g(x,z+k+3))>1.0||S.some(s=>Math.abs(g(x+3*s,z+k)-g(x,z+k))>1.5))ok=false;
   if(!ok)continue;tunnel(x,z,length,kind,made);made++;
  }
  return made;
 }
 const spotAt=(env,free,g,test,R,n=4000)=>{for(let i=0;i<n;i++){const x=(env.random()*2-1)*R,z=(env.random()*2-1)*R,y=g(x,z);if(test(x,y,z))return {x,y,z};}return null;};
 function rocks(N,count,big,range,test){const {env,free,rock,g}=N;for(let i=0;i<count;i++){const p=spotAt(env,free,g,(x,y,z)=>y>.4&&free(x,z,3)&&(!test||test(x,y,z)),range,60);if(!p)continue;const w=i<big?1.8+env.random()*3.6:.5+env.random()*1.1;rock(p.x,p.z,w,w*(.6+env.random()*.7),w*(.74+env.random()*.35),i%9,p.y-.08);N.urban.reserve(p.x,p.z,w+1,w+1);}}
 // Palmeira com folíolos; tronco curvo e coroa própria.
 function palmGeometry(seed=1){
  const v=[],c=[],ix=[],r=rng(seed*7919);const tri=(a,b,d,ca,cb,cd)=>{const k=v.length/3;v.push(...a,...b,...d);c.push(...ca,...cb,...cd);ix.push(k,k+1,k+2);};
  const bend=.10+.07*r(),cx=t=>bend*t*t,bark=t=>[.30-.06*Math.sin(t*60),.235-.05*Math.sin(t*60),.165];
  for(let j=0;j<9;j++){const t0=j/9,t1=(j+1)/9,r0=.030-.014*t0+(j?0:.012),r1=.030-.014*t1;for(let i=0;i<7;i++){const a=i*TAU/7,b=a+TAU/7,p=(t,q,R)=>[cx(t)+Math.cos(q)*R,t*.86,Math.sin(q)*R];tri(p(t0,a,r0),p(t1,b,r1),p(t0,b,r0),bark(t0),bark(t1),bark(t0));tri(p(t0,a,r0),p(t1,a,r1),p(t1,b,r1),bark(t0),bark(t1),bark(t1));}}
  const X=cx(1),Y=.86;
  for(let f=0;f<15;f++){const a=f*2.39996,ca=Math.cos(a),sa=Math.sin(a),L=.30+.09*r(),up=.10+.12*(f%4)/3-.07*(f>9),droop=.30+.12*r(),at=t=>[X+ca*L*t,Y+up*t*1.6-droop*t*t,sa*L*t];
   for(let j=0;j<24;j++){const t=.09+j*.0385,p=at(t),q=at(Math.min(1,t+.021)),len=.112*Math.sin(Math.PI*Math.min(.97,t*.86+.1)),shade=.75+.5*t,g0=[.10*shade,.22*shade,.055*shade],g1=[.26*shade,.38*shade,.10*shade];
    for(const s of S){const e=[p[0]-sa*s*len+ca*len*.55,p[1]-len*.42,p[2]+ca*s*len+sa*len*.55];tri(p,q,e,g0,g0,g1);}}
  }
  const geo=new THREE.BufferGeometry();geo.setIndex(ix);geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.computeVertexNormals();return geo;
 }
 function cactusGeometry(){
  const parts=[],add=(g,x,y,z,rx=0,rz=0)=>{g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);parts.push(g.toNonIndexed());};
  add(new THREE.CapsuleGeometry(.085,.86,5,11),0,.47,0);add(new THREE.CapsuleGeometry(.055,.16,4,9),.16,.45,0,0,Math.PI/2);add(new THREE.CapsuleGeometry(.055,.26,4,9),.26,.60,0);add(new THREE.CapsuleGeometry(.05,.13,4,9),-.15,.58,0,0,Math.PI/2);add(new THREE.CapsuleGeometry(.05,.18,4,9),-.235,.70,0);
  const p=[],n=[],c=[];for(const g of parts){const a=g.attributes.position,m=g.attributes.normal;for(let i=0;i<a.count;i++){p.push(a.getX(i),a.getY(i),a.getZ(i));n.push(m.getX(i),m.getY(i),m.getZ(i));const s=.6+.4*Math.abs(Math.sin(Math.atan2(m.getZ(i),m.getX(i))*5.5));c.push(.17*s,.30*s,.13*s);}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return geo;
 }
 const leafy=()=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const CLEAR={name:'Céu limpo',strength:0};

 // ============================================================ DESERTO VERMELHO
 const desert=(()=>{
  const step=8,H=1600;let L;
  const pits=[{x:-960,z:-640,a:16,b:24,depth:4.8,ramps:[1,-1]},{x:808,z:-912,a:16,b:24,depth:4.8,ramps:[1]},{x:256,z:1000,a:16,b:24,depth:4.8,ramps:[1,-1]}].map(p=>({...p,step}));
  const mesas=[[-420,-980,330,96],[520,-330,250,74],[-1130,300,280,88],[1080,560,300,104],[-120,520,190,58],[1180,-1080,260,82]].map(([x,z,r,h])=>({x,z,r:r*.86,h:h*.5}));
  function raw(x,z){
   const m=.35+.9*sm(fbm(x*.0016,z*.0016,5)*1.8-.45),u=(x*.62+z*.78)*.0165+3.2*fbm(x*.0032,z*.0032,9,3),s=u-Math.floor(u),wave=s<.68?sm(s/.68):sm((1-s)/.32);
   let y=13+9*fbm(x*.0021,z*.0021,3)+4.2*m*wave*wave+.7*fbm(x*.03,z*.03,2,2);
   for(const q of mesas){const d=Math.hypot(x-q.x,z-q.z)+58*(fbm(x*.011,z*.011,21,3)-.5)*2;if(d<q.r){const e=(q.r-d)/q.r,t=sm(e*2.5);const cut=.44*sm(e/.14)+.33*sm((e-.24)/.07)+.23*sm((e-.42)/.06);y+=q.h*mix(t*.3,cut,.88)+3*ridge(x*.02,z*.02,8,3)*t;}}
   const c=Math.abs(x-190*Math.sin(z*.0031)-90*Math.sin(z*.0083)-60)-34;if(z>-1500&&z<430){const k=sm((26-c)/44)*sm((430-z)/90)*sm((z+1500)/80);y=mix(y,7.5+2*fbm(x*.02,z*.02,4),k);}
   const o=Math.hypot(x+560,(z-770)*1.25);if(o<150)y=mix(y,-3.6,sm((112-o)/58)),y=o<150?Math.min(y,mix(y,6,sm((150-o)/50))):y;
   const edge=Math.max(Math.abs(x),Math.abs(z));if(edge>1420)y+=62*sm((edge-1420)/170);
   return y;
  }
  const N=[['Vila Areal',-620,-120,'village',96],['Forte Poeira',900,-760,'military',120],['Poço Rubro',420,240,'factory',120],['Refinaria Sol',-880,-460,'factory',120],['Miragem',-650,940,'village',90],['Cruzeiro',120,1080,'town',104],['Mina Escarlate',860,1000,'mill',90],['Pista Morta',-140,-560,'military',118],['Último Oásis',1240,100,'village',86]];
  const seco=(x,z)=>Math.hypot(x+560,(z-770)*1.25)>190&&!mesas.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+95);
  function layout(){if(L)return L;const towns=povoa(N,{novas:11,metade:1290,seed:41,livre:350,longe:pits,tipos:['village','town','mill','village','factory','village'],flat:78,serve:seco}).map(([name,x,z,type,flat],id)=>({name,x,z,type,id,r:100,flat,fade:95,y:Math.max(9,Math.round(raw(x,z)*.6+6))}));
   for(const p of pits){const t={name:'Bunker',x:p.x,z:p.z,hidden:true,flat:62,fade:70,y:Math.max(10,Math.round(raw(p.x,p.z)*.7+4))};p.y=t.y;p.pad=t;}
   L={towns,mountains:mesas};liga(L,{raw,seed:17,max:980,desvia:[...mesas.map(q=>({x:q.x,z:q.z,r:q.r+34})),...pits.map(p=>({x:p.x,z:p.z,r:74})),{x:-560,z:770,r:150}],serve:(x,z)=>seco(x,z)&&!pits.some(p=>Math.hypot(p.x-x,p.z-z)<96)});return L;}
  return {
   arvores:{alta:'seca',media:'seca',baixa:'moitaSeca',serra:'seca',moita:'moitaSeca'},
   seed:0x51fa3b,layout,grade:true,minBuild:5,rimHeight:52,rimColor:[.52,.27,.15],drawRange:760,
   terrain(x,z,{pads}){let y=L.assenta(x,z,pads(x,z,raw(x,z)));for(const p of pits){const d=Math.hypot(p.x-x,p.z-z);if(d<132)y=p.y+(y-p.y)*sm((d-62)/70);}return digs(pits,x,z,y);},
   ground:{base:['dunas',7.5,[.86,.43,.24]],loose:['brita',7,[.72,.43,.29]],rock:['rocha',24,[.78,.40,.25]],special:[[.2,.2,.2],.6],bump:[.42,.8,1.2]},
   splat(x,z,y,s,sm){const r=sm((s-.17)/.2),c=Math.abs(x-190*Math.sin(z*.0031)-90*Math.sin(z*.0083)-60)<40&&z<430?1:0;let g=c;for(const t of L.towns){const d=Math.hypot(t.x-x,t.z-z);if(d<t.flat+40)g=Math.max(g,sm((t.flat+40-d)/50));}return [(1-r)*(1-g*.9),(1-r)*g*.9,r,0];},
   tint:(p)=>[.94+.12*p,.92+.10*p,.90+.10*p],water:{deep:[.01,.06,.06],shallow:[.07,.2,.15]},
   mapColor:(y,x,z)=>y<0?[54,112,112]:y>78?[128,68,44]:y>46?[158,86,54]:[196,128,82],relief:3.4,
   stepSound:()=>'stepSand',
   plan(K){
    common(K);const {env}=K,{random,piece,solid,lootSpots,chestSpots,prop}=env,adobe=K.clay([0xc98a58,0xe6d6b8,0xb4583a,0xdcae66,0x9c6a48].map(c=>new THREE.Color(c).convertSRGBToLinear().getHex())),wood=env.oak;
    K.metal.forEach((m,i)=>m.color.setHex([0x8a5a3c,0xa07a52,0x6d6a52,0xb08a4a,0x7a6b5c,0x8c4a34][i]));
    const house=(s,i)=>{const up=i%3===0?2:1,w=5.2+(i%3)*.8,d=4.6+(i%2)*.7,b=block(K,{...s,w,d,up,skin:adobe[i%5],trim:wood,floor:env.mats[5],stair:adobe[(i+1)%5],serial:i,kind:'adobe',level:s.y,chest:.35,pier:1.75,frame:[0x3f6a6c,0x6b3b24,0x2f5570,0x7a4a1f][i%4]});
     for(let k=1;k<=up;k++)for(let j=-3;j<=3;j++)piece(wood,s.x+j*(w/3.6),s.y+k*3.2-.12,s.z,.09,2*d+1.3,.09,Math.PI/2,0,0,K.tube);
     if(i%2){for(const a of S)K.pole(s.x+a*2.6,s.y,s.z+s.f*(d+2.6),2.5,.07,wood);piece([0xa03c2a,0xc7a25c,0x3f6a6c][i%3],s.x,s.y+2.6,s.z+s.f*(d+1.35),6,.06,2.9,s.f*.09);}return b;};
    let n=0;for(const c of env.towns){
     const list=K.spots(c,3,4,19,19,7.5,7.5);const kinds={village:['a'],town:['a','predio','shop','a','estacionamento','a','clinic','predio'],military:['warehouse','apartments','workshop','warehouse'],factory:['factory','warehouse','workshop','a'],mill:['warehouse','a','workshop']}[c.type];
     for(const s of list.slice(0,c.type==='military'?18:30)){const k=kinds[n%kinds.length];if(k==='a')house(s,n);else if(k==='predio'||k==='estacionamento')FZ31Cena[k](K,s,n);else{K.reserve(s.x,s.z,9,9.8);K.building({...s,kind:k,serial:n});if(random()<.7)chestSpots.push({x:s.x-2,z:s.z-1,y:s.y+.22});}n++;}
     if(['town','military','factory'].includes(c.type))K.fuel(c);
     for(let i=0;i<6;i++){const a=i*TAU/6+.4,x=c.x+Math.cos(a)*(c.flat-12),z=c.z+Math.sin(a)*(c.flat-12);if(!K.occupied(x,z)&&env.roadDistance(x,z)>7)i%2?K.sandbags(x,z,i):K.wreck(x,z,a);}
     for(let i=0;i<5;i++){const x=c.x+(i-2)*30,z=c.z+8;if(!K.occupied(x,z)&&env.roadDistance(x,z)>6)K.lamp(x,z,Math.PI/2);}
     if(c.type==='factory')for(let i=0;i<9;i++){const a=i*2.4,r=c.flat+14+i*9,x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;if(env.roadDistance(x,z)<14||K.occupied(x,z)||!K.flat(x,z,3,3)&&i>5)continue;i%3===2?K.tank(x,z,5.2,7.5,adobe[2]):pump(x,z,a);}
     if(c.type==='military'){for(let i=-6;i<=6;i++)for(const s of S){const x=c.x+i*15,z=c.z+s*(c.flat-3);if(Math.abs(i)<2||env.roadDistance(x,z)<9||!K.flat(x,z,7,1))continue;piece(K.concrete[0],x,arenaMeshHeight(x,z)+1.3,z,15,2.6,.4);solid(x,arenaMeshHeight(x,z),z,15,2.6,.4);}
      for(const s of S)tower(c.x+s*(c.flat-16),c.z+(c.flat-18));}
    }
    FZ31Cena.beira(K,L.lotes,{casa:house,troca:{ferrovelho:'garagens'}});FZ31Cena.placas(K,L.linhas);
    function pump(x,z,a){const y=arenaMeshHeight(x,z),B=K.beam,m=K.rust,c=Math.cos(a),q=Math.sin(a),P=(u,h,v=0)=>[x+c*u-q*v,y+h,z+q*u+c*v];
     piece(K.concrete[1],x,y+.1,z,5,.5,5);solid(x,y-.2,z,5,.55,5,{supportOnly:true});for(const s of S){B(m,P(-1.1,.3,s*.7),P(0,4.6,0),.2);B(m,P(1.1,.3,s*.7),P(0,4.6,0),.2);}B(m,P(-3.1,4.1),P(3.4,5.1),.34);piece(m,...P(3.5,4.6),.5,1.7,.5,0,-a);B(K.steel,P(3.5,.3),P(3.5,4),.05);piece(m,...P(-3,2.5),.5,1.8,1.3,0,-a);B(m,P(-3,3),P(-3.05,4.1),.12);solid(x,y,z,2.2,4.4,2.2);K.reserve(x,z,5,5);}
    function tower(x,z){if(K.occupied(x,z)||!K.flat(x,z,2,2))return;const y=arenaMeshHeight(x,z);for(const a of S)for(const b of S){K.beam(wood,[x+a*1.9,y,z+b*1.9],[x+a*1.4,y+6,z+b*1.4],.2);solid(x+a*1.65,y,z+b*1.65,.3,6,.3);}
     // 2.4.8: nao dava para subir a torre. A escada passava por um vao de
     // 1 m entre os dois pedacos do piso de cima, e o jogador tem exatamente
     // 1 m de largura; ainda por cima a perna da torre, em x+1,65, caia
     // dentro desse vao. O piso recuou para x-0,85 com 2 m, o patamar foi
     // para x+1,0 com 1,7 e a escada para x+0,8: o vao ficou com 1,7 m e a
     // perna fica de fora dele.
     piece(wood,x-.85,y+6,z,2,.2,3.6);solid(x-.85,y+5.9,z,2,.2,3.6,{supportOnly:true});for(let j=0;j<30;j++){piece(wood,x+.8,y+.1+j*.2,z+6.6-j*.23,1.3,.1,.26);solid(x+.8,y+j*.2,z+6.6-j*.23,1.3,.2,.26,{stair:true});}
     piece(wood,x+1,y+6,z-.9,1.7,.2,1.8);solid(x+1,y+5.9,z-.9,1.7,.2,1.8,{supportOnly:true});// O parapeito do lado +z ia de x-1,8 a x+0,8 e a escada agora passa por
     // baixo dele: subindo, a cabeca do jogador batia nele dois degraus antes
     // do fim. Encurtado ate x+0, que e a boca da escada -- parapeito nao
     // atravessa vao de escada mesmo.
     for(const [u,v,w,d] of [[-1.8,0,.12,3.6],[-.2,-1.8,3.4,.12],[-.9,1.8,1.8,.12]]){piece(wood,x+u,y+6.6,z+v,w,1,d);solid(x+u,y+6.1,z+v,w,1,d);}piece(K.metal[1],x,y+9,z,4.6,.12,4.6,.08);for(const a of S)for(const b of S)K.beam(wood,[x+a*1.8,y+6,z+b*1.8],[x+a*1.8,y+9,z+b*1.8],.12);
     lootSpots.push({x:x-.6,z,y:y+6.15});K.reserve(x,z,4,8);}
    for(const p of pits){underground(K,p,K.concrete[1]);piece(K.steel,p.x+10,p.y+2.6,p.z-10,3,5,3);solid(p.x+10,p.y,p.z-10,3,5.1,3);piece(K.redLamp,p.x+10,p.y+5.3,p.z-10,.2,.2,.2);addBattleLocationLabel(env.scene,'Bunker',p.x,p.z,9);for(let i=0;i<4;i++)K.sandbags(p.x-13+i*8.6,p.z+(i%2?30:-30),0);}
    // Oleoduto entre a refinaria e o poço.
    const a=env.towns[3],b=env.towns[7];for(let i=0;i<44;i++){const q=t=>[mix(a.x+70,b.x-60,t),mix(a.z+66,b.z+74,t)],[x,z]=q(i/44),[X,Z]=q((i+1)/44);if(env.roadDistance(x,z)<9)continue;const y=arenaMeshHeight(x,z)+1.1,Y=arenaMeshHeight(X,Z)+1.1;K.beam(K.rust,[x,y,z],[X,Y,Z],.55);piece(K.concrete[1],x,y-.8,z,.5,1.3,.5);solid(x,y-1.1,z,1,1.4,1);}
    // Avião acidentado na pista.
    const c=env.towns[7],y=c.y;for(let i=0;i<9;i++){piece(K.steel,c.x+66,y+1.6,c.z-30+i*2.6,1.7-(i>6?(i-6)*.35:0),2.62,1.7-(i>6?(i-6)*.35:0),Math.PI/2+.03,0,.0,K.tube);}
    if(!K.occupied(c.x+66,c.z-20)){solid(c.x+66,y,c.z-19,3.2,3.3,23);piece(K.steel,c.x+60,y+1.1,c.z-20,13,.28,3.4,0,.3,.12);solid(c.x+60,y,c.z-20,11,1.4,3);piece(K.steel,c.x+66,y+4,c.z-29,.25,4,2.6,-.2);K.reserve(c.x+64,c.z-20,9,14);lootSpots.push({x:c.x+61,z:c.z-15,y:y+.05},{x:c.x+70,z:c.z-22,y:y+.05});chestSpots.push({x:c.x+70,z:c.z-15,y:y+.05});}
   },
   nature(N){const {env,scatter,free,g,wind,bush}=N,{random,solid}=env;for(const [m,c] of [[N.moss,0xb06c48],[N.granite,0xa8623f],[N.brine,0x7c4a35]])m.color.setHex(c);
    caves(N,9,{kind:i=>i<4?'mine':'cave',length:30,min:20});rocks(N,900,330,1420);
    const mat=leafy(),cactus=scatter(cactusGeometry(),mat,330);let n=0;for(let i=0;i<2600&&n<1050;i++){const p=spotAt(env,free,g,(x,y,z)=>y>4&&y<48&&free(x,z,1.5),1400,30);if(!p)continue;const h=1.7+random()*3.3;cactus(p.x,p.y-.05,p.z,h*1.05,h,h*1.05,random()*TAU,[0xffffff,0xd8e0b8,0xe8d9a8][i%3]);solid(p.x,p.y,p.z,h*.18,h*.9,h*.18,{tree:true});n++;}
    for(let i=0;i<2300;i++){const p=spotAt(env,free,g,(x,y,z)=>y>1&&y<60&&free(x,z,.8),1450,10);if(p){const h=.35+random()*.75;bush(p.x,p.y-.08,p.z,h*1.5,h,h*1.5,i,[0xb89a62,0xa68a58,0xc4a86e][i%3]);}}
    // Acacias e troncos secos em grupos ralos: a areia aberta era um vazio.
    for(let q=0;q<150;q++){const c=spotAt(env,free,g,(x,y,z)=>y>3.6&&y<46&&free(x,z,3),1420,70);if(!c)continue;for(let i=0;i<2+random()*5;i++){const x=c.x+(random()-.5)*46,z=c.z+(random()-.5)*46;if(free(x,z,2))env.tree(x,z);}}
    const palmM=leafy();wind(palmM);const palm=scatter(palmGeometry(3),palmM,430);for(let i=0;i<120;i++){const a=random()*TAU,r=94+random()*62,x=-560+Math.cos(a)*r,z=770+Math.sin(a)*r*.82,y=g(x,z);if(y<.4||!free(x,z,1))continue;const h=7+random()*5;palm(x,y-.15,z,h,h,h,random()*TAU);solid(x,y,z,.5,h*.8,.5,{tree:true});}
   },
   meadow:{density:.10,minY:3,a:0xb39a5e,b:0xc9b076}
  };
 })();

 // ============================================================ CIDADE ZERO
 const city=(()=>{
  const step=4,P=110,G=4,base=12,pits=[{x:-220-55,z:-55,a:28,b:28,depth:4.6,y:base,step,ramps:[1,-1],name:'Garagem Central'},{x:55,z:0,a:12,b:88,depth:5.4,y:base,step,ramps:[1,-1],name:'Galeria Central'},{x:275,z:165,a:24,b:28,depth:4.6,y:base,step,ramps:[1],name:'Garagem Leste'}];
  // Quadras residenciais: casas com gramado no lugar de predio repetido.
  const CASAS=[[-4,-4],[-4,-3],[-3,-4],[0,-4],[1,2],[1,3],[-2,3],[-4,2],[3,1]];
  let L;const N=[['Centro',0,-110,'town'],['Financeiro',-220,-110,'town'],['Hospital Aurora',220,-220,'town'],['Distrito Policial',220,110,'military'],['Shopping Zênite',-220,220,'town'],['Bairro Norte',0,-330,'village'],['Parque Memorial',0,220,'village'],['Docas',-440,0,'harbor'],['Zona Fabril',440,330,'factory'],['Vila Alta',440,-330,'village'],['Terminal Sul',-330,440,'factory'],['Ruínas',330,0,'town']];
  function layout(){if(L)return L;const towns=N.map(([name,x,z,type],id)=>({name,x,z,type,id,r:70,flat:1,fade:1,y:base,sign:40}));const roads=[];for(let i=-G;i<=G;i++){roads.push({a:{x:i*P,z:-G*P-150},b:{x:i*P,z:G*P+150}},{a:{x:-G*P,z:i*P},b:{x:G*P+150,z:i*P}});}
   // Avenida de contorno: toda rua termina nela, nenhuma acaba no nada.
   const A={x:-G*P,z:-G*P-150},B={x:G*P+150,z:-G*P-150},D={x:G*P+150,z:G*P+150},E={x:-G*P,z:G*P+150};roads.push({a:A,b:B},{a:B,b:D},{a:D,b:E});L={linhas:[[A,B],[B,D],[D,E]]};const linhas=L.linhas;
   L={towns,roads,linhas,mountains:[{x:620,z:-620,r:150,h:40},{x:620,z:600,r:140,h:34}]};return L;}
  return {
   seed:0x3c17a9,layout,grade:false,minBuild:4,ocean:false,rimHeight:7,rimColor:[.17,.18,.17],drawRange:1100,lootCap:1150,
   terrain(x,z){const e=Math.max(Math.abs(x),Math.abs(z));let y=base;if(x<-540)y=mix(base,-7,sm((-540-x)/46));if(e>600&&x>-520){y+=26*fbm(x*.006,z*.006,4)*sm((e-600)/140);}
    return digs(pits,x,z,y);},
   ground:{base:['concreto',8,[.50,.50,.49]],loose:['grama',5.2,[.38,.48,.25]],rock:['reboco',7,[.62,.60,.56]],special:[[.1,.1,.1],.5],bump:[.8,1,1]},
   splat(x,z,y,s,sm){const e=Math.max(Math.abs(x),Math.abs(z)),park=x>0&&x<110&&z>110&&z<330||x>-110&&x<0&&z>220&&z<330||x>330&&z<-330||CASAS.some(([i,j])=>x>i*P&&x<i*P+P&&z>j*P&&z<j*P+P),g=e>447?1:park?1:0,r=sm((s-.2)/.3);return [(1-g)*(1-r),g*(1-r),r,0];},
   tint:p=>[.88+.18*p,.88+.18*p,.88+.16*p],water:{deep:[.008,.03,.04],shallow:[.04,.09,.09]},
   mapColor:(y,x,z)=>y<0?[36,66,82]:Math.max(Math.abs(x),Math.abs(z))>560?[84,96,70]:[112,114,116],relief:5,stepSound:(p,road)=>'stepRoad',
   plan(K){
    common(K);const {env}=K,{random,piece,solid,lootSpots,chestSpots,prop,mats}=env,C=K.concrete,brick=K.tinted(mats[3],[0xb9a394,0x9d8f86,0xc7b29b]),pl=K.clay([0xd8d3c6,0xa9b2b6,0xbfa88f,0x84929a,0xe2d8c0]);
    const level=base+.14,mid=v=>(v+.5)*P,pitAt=(x,z)=>pits.some(p=>Math.abs(p.x-x)<p.a+step+4&&Math.abs(p.z-z)<p.b+step+4);let n=0;
    const tower=(x,z,w,d,up,i,f=1)=>block(K,{x,z,w,d,up,f,level,skin:[C[0],C[1],C[3],pl[0],C[2]][i%5],trim:[0x5e6468,0x3a4146,0xb8b2a4][i%3],tallWindows:true,floor:C[1],inner:pl[0],serial:i,kind:'torre',doorW:2.6,bay:i%3?3.4:2.5,sill:i%3===2?.3:.72,top:i%3===2?2.95:2.72,pier:i%3===2?.16:.46,chest:.8,city:1});
    const flats=(x,z,w,d,up,i,f=1)=>block(K,{x,z,w,d,up,f,level,skin:i%2?brick[i%3]:pl[i%5],trim:0xc9c2b2,tallWindows:i%4!==3,floor:env.mats[5],inner:pl[0],serial:i,kind:'prédio',chest:.6,city:2});
    const sidewalk=(X,Z)=>{const w=P-15;piece(C[2],X,base+.05,Z,w,.17,w);solid(X,base-.1,Z,w,.24,w,{supportOnly:true});for(const s of S){piece(0x9d9d98,X+s*w/2,base+.07,Z,.3,.2,w+.3);piece(0x9d9d98,X,base+.07,Z+s*w/2,w+.3,.2,.3);}
     for(const a of S)for(const b of S)if(!pitAt(X+a*44,Z+b*44)){K.lamp(X+a*45.5,Z+b*28,a>0?0:Math.PI);}};
    /* 2.5: mobilia de calcada. A cidade tinha predio, poste e chao cinza; agora
       cada quarteirao tem arvore no canteiro, banco, lixeira, hidrante, banca e
       ponto de onibus, sempre na beira da rua e fora do eixo das portas (±23). */
    const verde=0x2f5a3c,vermelho=0xa8352a,toldos=[0x2f5d62,0xb5533c,0x3f5f8a,0x7a8450];
    const canteiro=(x,z)=>{piece(C[2],x,base+.24,z,1.9,.34,1.9);piece(0x4a3b2c,x,base+.40,z,1.55,.06,1.55);solid(x,base,z,1.9,.42,1.9);env.tree(x,z,true);};
    const jardineira=(x,z,longo)=>{const w=longo?3.2:.9,d=longo?.9:3.2;piece(C[0],x,base+.36,z,w,.5,d);piece(0x4a3b2c,x,base+.60,z,w-.2,.05,d-.2);solid(x,base,z,w,.64,d);for(const q of [-1,0,1])env.bosque.planta(env.bosque.escolhe('moita',x+q,z),x+(longo?q:0),base+.60,z+(longo?0:q),.55+.12*q,{yaw:q*2.1+x,moita:true});};
    const banco=(x,z,longo,s)=>{const w=longo?1.9:.5,d=longo?.5:1.9;piece(env.oak,x,base+.62,z,w,.08,d);piece(env.oak,x+(longo?0:s*.24),base+.95,z+(longo?s*.24:0),longo?1.9:.07,.42,longo?.07:1.9);for(const q of S)piece(K.steel,x+(longo?q*.75:0),base+.37,z+(longo?0:q*.75),longo?.08:.44,.46,longo?.44:.08);solid(x,base,z,w,.68,d);};
    const lixeira=(x,z)=>{piece(verde,x,base+.62,z,.27,.92,.27,0,0,0,K.tube);piece(K.steel,x,base+1.1,z,.30,.08,.30,0,0,0,K.tube);solid(x,base,z,.55,1.1,.55);};
    const hidrante=(x,z)=>{piece(vermelho,x,base+.48,z,.15,.66,.15,0,0,0,K.tube);piece(vermelho,x,base+.84,z,.19,.12,.19,0,0,0,K.tube);piece(vermelho,x,base+.6,z,.46,.15,.15);solid(x,base,z,.4,.9,.4);};
    const banca=(x,z,q)=>{const m=K.metal[q%6],cor=toldos[q%4];for(const s of S)piece(m,x+s*1.55,base+1.36,z,.1,2.4,2);piece(m,x,base+1.36,z+.95,3.2,2.4,.1);piece(m,x,base+.7,z-.9,3.2,1.05,.3);piece(m,x,base+2.62,z,3.5,.14,2.3);piece(cor,x,base+2.35,z-1.45,3.4,.06,1.1,-.36);
     for(let k=0;k<6;k++)piece([0xc9a13a,0x3f6c8f,0xa8443a,0xd8d6cc,0x4f7a55,0x7c5a8a][(k+q)%6],x-1.2+k*.48,base+1.34,z-.86,.38,.24,.24);solid(x,base,z,3.3,2.7,2.1);lootSpots.push({x:x+2.4,z,y:base+.16});};
    const ponto=(x,z,longo)=>{const p=(m,X,Y,Z,w,h,d)=>longo?piece(m,x+X,base+Y,z+Z,w,h,d):piece(m,x+Z,base+Y,z+X,d,h,w);
     for(const s of S)p(K.steel,s*1.9,1.4,.55,.09,2.5,.09);p(K.steel,0,2.68,.1,4.2,.1,1.5);p(env.oak,0,.62,.32,2.8,.08,.42);for(const s of S)p(K.steel,s*1.1,.38,.32,.08,.46,.36);p(0x1f4f78,2.35,2.2,-.3,.06,.62,.5);
     longo?solid(x,base,z+.55,3.9,2.4,.16):solid(x+.55,base,z,.16,2.4,3.9);};
    const mobilia=(X,Z,q)=>{const B=44.6;
     for(const s of S)for(const v of [-36,-10,10,36]){if(!pitAt(X+v,Z+s*B)&&K.chance(.72))canteiro(X+v,Z+s*B);if(!pitAt(X+s*B,Z+v)&&K.chance(.72))canteiro(X+s*B,Z+v);}
     const lado=q%2?1:-1,poe=(f,x,z,...r)=>{if(!pitAt(x,z))f(x,z,...r);};
     poe(banco,X-3.4,Z+lado*43.6,true,-lado);poe(banco,X+3.4,Z-lado*43.6,true,lado);poe(banco,X+lado*43.6,Z+3.2,false,-lado);
     poe(lixeira,X-5.4,Z+lado*44.6);poe(lixeira,X+lado*44.6,Z-5);poe(hidrante,X+lado*46.4,Z+15.5);
     if(q%3===0)poe(banca,X+15.6,Z-lado*43.4,q);
     if(q%3===1)poe(ponto,X-lado*44.6,Z+17,false);else poe(ponto,X-16,Z+44.2,true);
     poe(jardineira,X+lado*41.6,Z+38,false);poe(jardineira,X-38,Z-lado*41.6,true);};
    const vagas=(X,Z)=>{for(const s of S){if(pitAt(X+s*25,Z))continue;for(let v=-33;v<=33;v+=3.1)piece(0xd9d8d0,X+s*25,base+.075,Z+v,5.2,.012,.13);piece(0xd9d8d0,X+s*22.4,base+.075,Z,.13,.012,66);}};
    const plan={};const at=(i,j,k)=>plan[i+','+j]=k;
    at(-1,-2,'torre');at(-2,-2,'torre');at(-3,-2,'torre');at(-2,-1,'torre');at(0,-2,'torre');at(-1,-3,'torre');at(-3,-1,'garagem');at(0,-1,'galeria');at(0,0,'galeria');at(1,-3,'hospital');at(2,-3,'predio');at(1,0,'policia');at(-3,1,'shopping');at(-2,1,'shopping2');at(0,1,'parque');at(0,2,'parque');at(-1,2,'praca');at(2,1,'garagem2');at(3,3,'fabrica');at(3,2,'fabrica');at(2,3,'fabrica');at(-3,3,'fabrica');at(-4,3,'fabrica');at(-4,0,'docas');at(-4,-1,'docas');at(-4,1,'docas');at(2,-1,'ruina');at(3,-1,'ruina');at(3,0,'ruina');at(2,0,'obra');at(3,-4,'casas');at(3,-3,'casas');at(2,-4,'casas');for(const [i,j] of CASAS)at(i,j,'casas');at(-1,-1,'torre2');at(-1,0,'torre2');at(1,-1,'torre2');at(1,-2,'torre');
    for(let i=-G;i<G;i++)for(let j=-G;j<G;j++){
     const X=mid(i),Z=mid(j),k=plan[i+','+j]||'predio';n++;
     if(!['garagem','garagem2','galeria','parque','casas'].includes(k))sidewalk(X,Z);
     if(!['parque','casas','docas','ruina','obra','fabrica'].includes(k))mobilia(X,Z,n);
     if(k==='galeria')vagas(X,Z);
     if(k==='torre'||k==='torre2'){
      const big=k==='torre';if(n%3===0&&big){tower(X-22,Z-2,18,22,17+n%5,n);tower(X+22,Z-23,17,16,11,n+1,-1);tower(X+22,Z+23,17,16,8,n+2);}else for(const a of S)for(const b of S)tower(X+a*23,Z+b*23,16.5+(n%2)*1.6,15.5+(n%3),big?9+(n*7+a*3+b*2+9)%9:6+(n+a+b*2+3)%5,n*4+a+b*2+3,b);
     }else if(k==='predio')for(const a of S)for(const b of S){const q=n*3+a+b*2+4;if(random()<.12){K.crates(X+a*22,Z+b*20,5,random);continue;}flats(X+a*23,Z+b*23,15+(q%3)*1.7,14.5+(q%2)*2,4+q%5,q,b);}
     else if(k==='hospital'){const b=block(K,{x:X,z:Z-8,w:34,d:15,up:5,f:1,level,skin:C[2],trim:0xe6e6e2,tallWindows:true,floor:C[2],inner:pl[0],serial:3,kind:'hospital',doorW:4,chest:1});for(let q=0;q<4;q++)for(let u=0;u<8;u++){prop('GothicBed_01',X-29+u*7,b.y+q*3.2+.03,Z-8-11.6,1.3);if(u%2)lootSpots.push({x:X-27+u*7,z:Z-13,y:b.y+q*3.2+.04});}
      for(const [w,h] of [[1.7,6],[6,1.7]])piece(new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.12,.1)}),X+24,b.y+12.6,Z+7.3,w,h,.2);piece(C[1],X,b.y+3.5,Z+12,16,.35,9);for(const s of S)K.pole(X+s*7,base,Z+16,3.4,.16);for(let u=0;u<4;u++)chestSpots.push({x:X-24+u*15,z:Z-15,y:b.y+(u%4)*3.2+.04});}
     else if(k==='policia'){const b=block(K,{x:X-6,z:Z-6,w:24,d:14,up:3,f:1,level,skin:pl[3],trim:0x24384a,tallWindows:true,floor:C[1],inner:C[0],serial:5,kind:'delegacia',doorW:3,chest:1});piece(new THREE.MeshBasicMaterial({color:new THREE.Color(.2,.7,2.2)}),X-6,b.y+3.1,Z+8.4,12,.45,.12);for(let u=0;u<6;u++){chestSpots.push({x:X-26+u*7,z:Z-15,y:b.y+(u%3)*3.2+.04});for(let q=0;q<6;q++)piece(K.steel,X-24+u*5+q*.35,b.y+1.5,Z-14,.05,3,.05);}for(let u=0;u<4;u++)K.wreck(X-24+u*9,Z+26,0);K.sandbags(X+12,Z+20,0);K.sandbags(X-10,Z+20,0);}
     else if(k==='shopping'){const b=block(K,{x:X+4,z:Z,w:43,d:34,up:3,f:1,level,skin:C[0],trim:0xc78f2c,tallWindows:true,floor:C[2],inner:pl[4],serial:9,kind:'shopping',doorW:7,bay:5,sill:.25,top:2.95,chest:1});for(let q=0;q<3;q++)for(let u=0;u<7;u++)for(const v of S){const x=X-34+u*11,z=Z+v*22,y=b.y+q*3.2+.02;if(x>X+42||Math.hypot(x-X-45,z-Z)<8)continue;piece(pl[(u+q)%5],x+5,y+1.45,z+v*4,.18,2.9,15);solid(x+5,y,z+v*4,.18,2.9,15);prop('Shelf_01',x,y,z+v*7,1.9,v>0?Math.PI:0);prop('Shelf_01',x+2.4,y,z+v*2,1.8,Math.PI/2);lootSpots.push({x,z:z+v,y:y+.03});if((u+q)%3===0)chestSpots.push({x:x+2,z:z+v*5,y:y+.03});}piece(new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.25,.3)}),X+4,b.y+8.4,Z+34.3,22,1.2,.2);}
     else if(k==='shopping2'){for(const a of S)for(const b of S)flats(X+a*23,Z+b*23,18,17,3,n+a+b+2,b);}
     else if(k==='parque'){for(let q=0;q<26;q++){const x=X+(random()-.5)*88,z=Z+(random()-.5)*88;if(Math.abs(x-X)>5&&Math.abs(z-Z)>5)env.tree(x,z,true);}for(const r of [0,Math.PI/2])piece(C[2],X,base+.03,Z,r?96:3.2,.09,r?3.2:96);
      if(j===1){piece(C[0],X,base+.4,Z,9,.9,9);solid(X,base,Z,9,.85,9);piece(C[3],X,base+5,Z,2.2,9,2.2);solid(X,base,Z,2.4,10,2.4);piece(K.yellow,X,base+10.6,Z,1.2,1.2,1.2,.6,.7,0,K.sphere);}for(let q=0;q<6;q++){const x=X-40+q*16;piece(env.oak,x,base+.55,Z+3.2,1.8,.1,.5);solid(x,base,Z+3.2,1.8,.6,.5);}lootSpots.push({x:X+8,z:Z+8,y:base+.06},{x:X-20,z:Z+10,y:base+.06},{x:X+24,z:Z-20,y:base+.06});}
     else if(k==='praca'){piece(C[1],X,base+.2,Z,30,.35,30);solid(X,base,Z,30,.38,30,{supportOnly:true});for(let q=0;q<8;q++){const a=q*TAU/8;piece(C[0],X+Math.cos(a)*13,base+3.4,Z+Math.sin(a)*13,.7,6.4,.7,0,0,0,K.tube);solid(X+Math.cos(a)*13,base,Z+Math.sin(a)*13,1.3,6.6,1.3);}piece(C[0],X,base+1.2,Z,3,2,3,0,0,0,K.tube);solid(X,base,Z,5,2.2,5);for(const a of S)flats(X+a*34,Z-34,9,8,3,n+a);chestSpots.push({x:X,z:Z+6,y:base+.42});}
     else if(k==='fabrica'){for(const a of [-1,0,1])for(const b of S){const s={x:X+a*28,z:Z+b*20,y:level,f:b,city:8,kind:(n+a)%3?'warehouse':'factory',serial:n*5+a+b};K.reserve(s.x,s.z,9,10);K.building(s);chestSpots.push({x:s.x-2,z:s.z,y:level+.22});}K.tank(X+40,Z,4,8,C[0]);}
     else if(k==='docas'){for(let a=-2;a<=2;a++)for(let b=-3;b<=3;b++){if(random()<.28)continue;const x=X+a*17+(b%2)*3,z=Z+b*12.5,h=random()<.4?2:1;for(let q=0;q<h;q++)cargoBox(x,base+.14+q*2.72,z,n+a*3+b+q);if(h===1&&random()<.5)lootSpots.push({x,z,y:base+2.95});lootSpots.push({x:x+5,z,y:level+.03});}crane(X-32,Z);}
     else if(k==='ruina'){for(const a of S)for(const b of S){const x=X+a*22,z=Z+b*21;if((a+b+n)%3===0){for(let q=0;q<34;q++){const w=.8+random()*2.6,u=x+(random()-.5)*20,v=z+(random()-.5)*18;piece(C[q%4],u,base+w*.25+random()*1.4*(1-Math.hypot(u-x,v-z)/14),v,w,w*.55,w*.8,random()*.7,random()*3,random()*.7);}solid(x,base,z,11,1.9,9);solid(x,base,z,17,.9,14);for(let q=0;q<4;q++)piece(C[1],x-8+q*5,base+3+q,z-8,.7,6+q*2,.7,random()*.2,0,random()*.25);lootSpots.push({x,z,y:base+2});chestSpots.push({x:x+10.5,z:z+8.5,y:level+.05});}
       else block(K,{x,z,w:15,d:14,up:4+(n+a)%4,f:b,level,skin:C[1+(n+b+1)%3],trim:0x6a6a66,floor:C[3],inner:C[1],serial:n+a,kind:'ruína',chest:.7});}for(let q=0;q<3;q++)K.wreck(X-46,Z-30+q*26,0);}
     else if(k==='obra'){block(K,{x:X-12,z:Z,w:18,d:16,up:7,level,skin:brick[1],trim:0xc9c2b2,floor:C[1],serial:2,kind:'prédio',chest:1});for(let q=1;q<=7;q++)for(let u=0;u<3;u++)lootSpots.push({x:X-22+u*8,z:Z-8+u*6,y:base+.31+q*3.2});tcrane(X+28,Z+4);K.crates(X+26,Z-26,8,random);for(let q=0;q<5;q++){piece(K.rust,X+16+q*.6,base+.5,Z+34,.3,.3,12);}solid(X+17,base,Z+34,3,.7,12);}
     else if(k==='casas'){for(const a of [-1.5,-.5,.5,1.5])for(const b of S){const s={x:X+a*23,z:Z+b*24,y:base,f:-b,city:9,kind:['house','house','cabin','house','shop'][(n+Math.round(a*2)+b+9)%5],serial:n*7+Math.round(a*2)+b};if(!K.flat(s.x,s.z,7,7))continue;K.reserve(s.x,s.z,8,9);K.building(s);if(random()<.4)chestSpots.push({x:s.x-2,z:s.z,y:base+.23});env.tree(s.x+11,s.z+4,true);}}
    }
    for(const p of pits){underground(K,p,C[1]);addBattleLocationLabel(env.scene,p.name,p.x,p.z,8);const low=p.y-p.depth;
     for(let i=0;i<(p.a-3)/3;i++)piece(0xd8c25c,p.x-p.a+4+i*6,low+.075,p.z,.12,.012,2*p.b-8);}
    function cargoBox(x,y,z,i){const m=K.metal[Math.abs(i)%6];piece(m,x,y+1.3,z,2.5,2.6,6.1);for(let j=0;j<18;j++)for(const s of S)piece(m,x+s*1.28,y+1.3,z-2.8+j*.33,.07,2.3,.16);for(const s of S)for(const t of S)piece(K.trim,x+s*1.22,y+1.3,z+t*3.02,.14,2.64,.14);solid(x,y,z,2.6,2.66,6.2);K.containers.push({x,z,y,f:1,leaves:[]});K.reserve(x,z,2.4,4);}
    function crane(x,z){const Y=base,m=K.yellow;for(const a of S)for(const b of S){K.beam(m,[x+a*7,Y,z+b*9],[x+a*7,Y+19,z+b*9],.8);solid(x+a*7,Y,z+b*9,1,19,1);}for(const b of S){K.beam(m,[x-7,Y+19,z+b*9],[x+7,Y+19,z+b*9],1);K.beam(m,[x-7,Y+8,z+b*9],[x+7,Y+14,z+b*9],.35);}for(const a of [-1.6,1.6])K.beam(m,[x-34,Y+20,z+a],[x+20,Y+20,z+a],.7);for(let i=0;i<18;i++)K.beam(m,[x-34+i*3,Y+20,z-1.6],[x-32.5+i*3,Y+20,z+1.6],.18);piece(0x35424a,x+3,Y+17.6,z,2.6,2.4,2.6);K.beam(K.steel,[x-20,Y+20,z],[x-20,Y+9,z],.09);piece(K.metal[0],x-20,Y+7.6,z,2.5,2.6,6.1);piece(K.redLamp,x-34,Y+20.6,z,.25,.25,.25);}
    function tcrane(x,z){const Y=base,m=K.yellow,H=44;for(const a of S)for(const b of S)K.beam(m,[x+a*.9,Y,z+b*.9],[x+a*.9,Y+H,z+b*.9],.18);for(let i=0;i<22;i++)for(const s of S){K.beam(m,[x-.9,Y+i*2,z+s*.9],[x+.9,Y+i*2+2,z+s*.9],.1);K.beam(m,[x+s*.9,Y+i*2,z-.9],[x+s*.9,Y+i*2+2,z+.9],.1);}solid(x,Y,z,2.1,H,2.1);for(const s of S)K.beam(m,[x+13,Y+H,z+s*.8],[x-46,Y+H,z+s*.8],.2);K.beam(m,[x+13,Y+H+1.6,z],[x-46,Y+H+1.6,z],.2);for(let i=0;i<29;i++)K.beam(m,[x+12-i*2,Y+H,z-.8],[x+11-i*2,Y+H+1.6,z],.08);piece(C[1],x+11,Y+H-1.4,z,3,2.6,1.8);piece(0x35424a,x-2,Y+H-1.4,z+1.5,1.6,2.2,1.5);K.beam(K.steel,[x-30,Y+H,z],[x-30,Y+22,z],.07);piece(K.rust,x-30,Y+21.6,z,5,.5,.5);piece(K.redLamp,x-46,Y+H+.4,z,.3,.3,.3);}
    // Ruas: faixas, semáforos, barricadas e carros abandonados.
    for(let i=-G;i<=G;i++)for(let j=-G;j<=G;j++){const x=i*P,z=j*P;for(let q=-3;q<=3;q++){for(const s of S){piece(0xd9d8d0,x+q*1.25,base+.075,z+s*8.6,.62,.012,2.6);piece(0xd9d8d0,x+s*8.6,base+.075,z+q*1.25,2.6,.012,.62);}}
     if((i+j)%2===0&&!pitAt(x+6.6,z+6.6)){K.pole(x+6.6,base,z+6.6,5.2,.09,K.steel);K.beam(K.steel,[x+6.6,base+5.1,z+6.6],[x+2.2,base+5.1,z+6.6],.09);piece(0x1b1f20,x+2.4,base+4.6,z+6.6,.34,1.0,.3);piece(i%2?K.redLamp:new THREE.MeshBasicMaterial({color:0x35d06a}),x+2.4,base+(i%2?4.92:4.28),z+6.43,.2,.2,.04);}
     if(random()<.42){const r=random()<.5;K.wreck(x+(r?2.4:22+random()*50),z+(r?22+random()*50:-2.4),r?0:Math.PI/2);}
     if(random()<.2)for(let q=0;q<3;q++){const a=x+30+q*2.4,b=z-3+q*2.6;piece(C[0],a,base+.5,b,.6,.95,2.2,0,.2);solid(a,base,b,.9,.95,2.2);}}
    for(const c of [env.towns[3],env.towns[8],env.towns[10],env.towns[7]]){for(const [dx,dz] of [[30,-70],[-75,30],[75,60],[-70,-70],[82,-26],[-26,82]]){const x=c.x+dx,z=c.z+dz;if([-9,0,9].some(u=>[-11,0,11].some(v=>K.occupied(x+u,z+v)))||env.roadDistance(x,z)<15||pitAt(x,z)||Math.max(Math.abs(x),Math.abs(z))>560)continue;const s={x,z,y:base+.08,f:1,row:0,city:c.id};K.stations.push(s);K.reserve(x,z,10,11);K.service(K.stations.length-1,s);break;}}
    // Cinturao residencial entre as quadras e a avenida de contorno.
    FZ31Cena.preenche(K,{x0:-412,x1:564,z0:-566,z1:-462,passo:26,max:34,kinds:['house','predio','estacionamento','cabin','house','garagem','predio','shop','house','workshop'],f:(x,z)=>z<-515?-1:1});
    FZ31Cena.preenche(K,{x0:-412,x1:564,z0:464,z1:568,passo:26,max:34,kinds:['house','predio','workshop','estacionamento','house','cabin','predio','house','warehouse','shop'],f:(x,z)=>z<515?-1:1});
    FZ31Cena.preenche(K,{x0:466,x1:566,z0:-412,z1:412,passo:27,max:34,kinds:['house','predio','shop','estacionamento','house','predio','house','clinic','house']});
    FZ31Cena.placas(K,env.theme.layout_.linhas,150);
    for(let i=0;i<9;i++){const z=-440+i*110;piece(C[1],-536,base-1.2,z,5,3.2,110);K.pole(-535,base,z,1,.18,0x222222);}
   },
   nature(N){const {env,bush,free,g}=N,{random}=env;for(let i=0;i<900;i++){const p=spotAt(env,free,g,(x,y,z)=>y>2&&Math.max(Math.abs(x),Math.abs(z))>560&&x>-520&&free(x,z,2),780,20);if(p)i%3?env.tree(p.x,p.z):bush(p.x,p.y-.1,p.z,1.4,1.1,1.4,i,0x8b9c62);}
    for(let i=0;i<260;i++){const p=spotAt(env,free,g,(x,y,z)=>x>4&&x<106&&z>114&&z<326&&free(x,z,1),330,40);if(p)bush(p.x,p.y-.1,p.z,1.1,.9,1.1,i,0x7f9d58);}rocks(N,40,10,760,(x,y,z)=>Math.max(Math.abs(x),Math.abs(z))>600);},
   meadow:{minY:3,skip:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<452&&!(x>4&&x<106&&z>114&&z<326)&&!(x>334&&z<-334),density:1.1}
  };
 })();

 // ============================================================ FRONTEIRA GLACIAL
 const glacial=(()=>{
  let L;const step=8,lake={x:80,z:60,r:330},pits=[{x:-608,z:-712,a:16,b:24,depth:4.8,step,ramps:[1,-1]}];
  const peaks=[[-720,-1080,420,250],[260,-1190,480,310],[1080,-820,430,270],[-1250,-240,360,210],[1240,260,340,170],[-880,820,300,130]].map(([x,z,r,h])=>({x,z,r:r*.9,h:h*.42}));
  function raw(x,z){let y=12+13*fbm(x*.0028,z*.0028,31)+2.4*fbm(x*.012,z*.012,7,3);
   for(const p of peaks){const d=Math.hypot(x-p.x,z-p.z)/p.r;if(d<1.5){const k=Math.max(0,1-d/1.5);y+=p.h*(k*k*(.62+.75*ridge(x*.0055,z*.0055,3)));}}
   const l=Math.hypot(x-lake.x,(z-lake.z)*1.22)+70*(fbm(x*.008,z*.008,13,3)-.5);if(l<lake.r+150)y=mix(5,y,sm((l-lake.r)/150));
   const f=z-1130-90*Math.sin(x*.004)-50*fbm(x*.01,1,4);y=mix(y,-8,sm(f/95));const e=Math.max(Math.abs(x),-z);if(e>1440)y+=90*sm((e-1440)/150);return y;}
  const N=[['Porto Gelado',-160,980,'harbor',100],['Vila Neve',-620,300,'village',96],['Estação Polar',640,-420,'observatory',120],['Base Ártica',-520,-560,'military',124],['Pinhal',900,560,'mill',92],['Alto Frio',120,-700,'village',84],['Lagoa Branca',520,340,'town',90],['Cabana do Norte',-1060,-560,'village',74],['Mina Azul',1090,-120,'factory',90]];
  const lago=(x,z)=>Math.hypot(x-lake.x,(z-lake.z)*1.22)<lake.r+120;
  function layout(){if(L)return L;const towns=povoa(N,{novas:11,metade:1270,seed:57,livre:350,longe:pits,tipos:['village','town','village','mill','harbor','village'],nomes:['Vila Cristal','Geada','Pico Branco','Vila Aurora','Refúgio','Pinheiral','Vila Gelo','Clareira','Monte Claro','Vila Inverno','Degelo'],flat:78,serve:(x,z)=>z<960&&!lago(x,z)&&!peaks.some(p=>Math.hypot(x-p.x,z-p.z)<p.r*.95)}).map(([name,x,z,type,flat],id)=>({name,x,z,type,id,r:96,flat,fade:110,y:Math.max(7,Math.round(raw(x,z)*.75+3))}));const p=pits[0];p.y=towns[3].y;
   L={towns,mountains:peaks};liga(L,{raw,seed:23,max:980,desvia:[...peaks.map(p=>({x:p.x,z:p.z,r:p.r*.8})),{x:lake.x,z:lake.z,r:lake.r+46},{x:p.x,z:p.z,r:74}],serve:(x,z)=>!lago(x,z)&&z<1020&&Math.hypot(x-p.x,z-p.z)>96});return L;}
  const iced=(x,z)=>Math.hypot(x-lake.x,(z-lake.z)*1.22)+70*(fbm(x*.008,z*.008,13,3)-.5)<lake.r+8;
  return {
   arvores:{alta:'neve',media:'neve',baixa:'neve',serra:'neve',neve:.9},
   seed:0x77e01d,layout,grade:true,minBuild:5,rimHeight:88,rimColor:[.72,.77,.84],iced,gardens:false,
   terrain(x,z,{pads}){const y=L.assenta(x,z,pads(x,z,raw(x,z)));return digs(pits,x,z,y);},
   ground:{base:['neve',6,[.80,.83,.88]],loose:['brita',7,[.55,.56,.58]],rock:['rocha',26,[.50,.52,.56]],special:[[.40,.58,.70],.10],ice:true,bump:[.75,.7,1.3]},
   splat(x,z,y,s,sm){const r=sm((s-.24)/.22)*(1-.35*sm((y-120)/120));if(iced(x,z)&&s<.02)return [0,0,0,1];let g=y<3?sm((3-y)/2)*.8:0;return [(1-r)*(1-g),(1-r)*g,r,0];},
   tint:p=>[.95+.05*p,.96+.05*p,.98+.03*p],water:{deep:[.008,.038,.06],shallow:[.05,.15,.18]},
   mapColor:(y,x,z)=>y<0?[42,82,108]:iced(x,z)?[158,196,216]:y>150?[176,184,196]:[222,229,236],relief:2.2,
   stepSound:(p)=>iced(p.x,p.z)?'stepRoad':'stepSnow',
   plan(K){
    common(K);const {env}=K,{random,piece,solid,lootSpots,chestSpots,prop}=env,snow=FZ2Terrain.surface('neve');env.snow=new THREE.MeshStandardMaterial({map:snow.map,normalMap:snow.normalMap,color:0xe2e9f2,roughness:.95});K.snow=env.snow;
    K.roofs.forEach((m,i)=>m.color.setHex([0x6e3a30,0x3d4650,0x37564c,0x5c3a2a,0x2f3740,0x44586a][i]));
    const mats=K.clay([0xf2f5f6,0xb4c3cc,0xd0643c,0x6d8492]);let n=0;
    function dome(x,z,r,i){const y=arenaMeshHeight(x,z)+.1;K.reserve(x,z,r+2,r+2);piece(mats[i%2?0:1],x,y+.05,z,r,r*.86,r,0,0,0,K.half);piece(K.concrete[1],x,y,z,r*1.06,.5,r*1.06,0,0,0,K.tube);solid(x,y-.6,z,r*1.7,.82,r*1.7,{supportOnly:true});
     const m=Math.round(r*2.3);for(let k=0;k<m;k++){const a=k*TAU/m;if(Math.abs(Math.atan2(Math.sin(a-Math.PI/2),Math.cos(a-Math.PI/2)))<2.1/r)continue;const s=TAU*r/m*.78;solid(x+Math.cos(a)*r*.97,y,z+Math.sin(a)*r*.97,s,r*.5,s);}
     for(const s of S){piece(mats[2],x+s*1.5,y+1.35,z+r+.8,.3,2.7,3.4);solid(x+s*1.5,y,z+r+.8,.3,2.7,3.4);}piece(mats[2],x,y+2.8,z+r+.8,3.4,.3,3.6);piece(K.lampMat,x,y+2.6,z+r+.6,.9,.06,.3);piece(K.lampMat,x,y+r*.8,z,.9,.08,.9);
     for(let k=0;k<4;k++){const a=k*TAU/4+.7;prop(k%2?'Shelf_01':'WoodenTable_01',x+Math.cos(a)*r*.6,y+.24,z+Math.sin(a)*r*.6,k%2?1.9:.85,a);lootSpots.push({x:x+Math.cos(a+.5)*r*.45,z:z+Math.sin(a+.5)*r*.45,y:y+.26});}chestSpots.push({x:x-1,z:z-r*.35,y:y+.26});K.buildings.push({x,z,y,width:r*1.8,depth:r*1.8,kind:'domo',height:r,storeys:1,f:1});K.pitLights.push(new THREE.Vector3(x,y+r*.6,z));}
    for(const c of env.towns){
     if(c.type==='observatory'){dome(c.x-46,c.z-40,13,0);dome(c.x+44,c.z-44,10,1);dome(c.x+52,c.z+42,9,2);dome(c.x-50,c.z+44,9,1);
      const x=c.x,z=c.z-78,y=arenaMeshHeight(x,z);if(!K.occupied(x,z)){K.pole(x,y,z,9,.9,mats[1]);piece(mats[0],x,y+13,z,8,2.4,8,.9,0,0,K.half);K.beam(K.steel,[x,y+12,z],[x,y+17,z+5],.2);piece(K.redLamp,x,y+17,z+5,.25,.25,.25);K.reserve(x,z,5,5);}}
     const kinds={village:['cabin','house','cabin','cabin'],town:['house','predio','shop','house','estacionamento','clinic','apartments','predio'],military:['warehouse','apartments','warehouse','workshop'],harbor:['warehouse','house','shop','workshop'],factory:['factory','workshop','warehouse'],mill:['barn','cabin','warehouse'],observatory:['workshop','apartments']}[c.type];
     for(const s of K.spots(c,3,4,20,21,8.2,8.6).slice(0,32)){const k=kinds[n%kinds.length];if(k==='predio'||k==='estacionamento')FZ31Cena[k](K,s,n);else{K.reserve(s.x,s.z,9,10);K.building({...s,kind:k,serial:n});}n++;if(random()<.55)chestSpots.push({x:s.x-2,z:s.z-(s.f)*1.9,y:s.y+.23});}
     if(['town','military','harbor','mill'].includes(c.type))K.fuel(c);
     for(let i=0;i<7;i++){const x=c.x+(i-3)*26,z=c.z+8;if(!K.occupied(x,z)&&env.roadDistance(x,z)>6)K.lamp(x,z,Math.PI/2);}
     for(let i=0;i<7;i++){const a=i*TAU/7,x=c.x+Math.cos(a)*(c.flat-10),z=c.z+Math.sin(a)*(c.flat-10);if(!K.occupied(x,z)&&env.roadDistance(x,z)>7)i%2?K.sandbags(x,z,i):K.crates(x,z,3,random);}
    }
    FZ31Cena.beira(K,L.lotes,{inicio:3});FZ31Cena.placas(K,L.linhas);
    underground(K,pits[0],K.concrete[0]);addBattleLocationLabel(env.scene,'Laboratório Subterrâneo',pits[0].x,pits[0].z,9);
    // Cais e barcos presos no gelo.
    const c=env.towns[0];for(let i=0;i<26;i++){const z=c.z+110+i*3,x=c.x+30;if(arenaMeshHeight(x,z)>1.5)continue;piece(env.oak,x,1.35,z,4,.2,3);solid(x,1.05,z,4,.4,3.05,{supportOnly:true});if(i%3===0)for(const s of S)piece(env.oak,x+s*1.8,-1.6,z,.3,6.4,.3);}
    for(let i=0;i<70;i++){const x=(random()*2-1)*1350,z=1180+random()*330,h=arenaMeshHeight(x,z);if(h>-2.5)continue;const r=2.5+random()*8;piece(env.snow,x,.12,z,r,.5,r*(.6+random()*.4),0,random()*3,0,K.tube);solid(x,-.3,z,r*1.35,.68,r*1.0,{supportOnly:true});if(i%6===0)lootSpots.push({x,z,y:.4});}
   },
   nature(N){const {env,scatter,free,g,fir}=N,{random,solid}=env;for(const [m,c] of [[N.moss,0x8d959e],[N.granite,0x7b828c],[N.brine,0x59636c]])m.color.setHex(c);
    // Neve acumulada na face superior de pinheiros e rochas.
    const frost=(m,k,lo,hi)=>{const p=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{p?.call(m,s,r);s.vertexShader='varying float fzUp;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n \n #ifdef USE_INSTANCING\n fzUp=normalize(mat3(instanceMatrix)*objectNormal).y;\n #else\n fzUp=objectNormal.y;\n #endif\n');s.fragmentShader='varying float fzUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),smoothstep(${lo},${hi},fzUp*(gl_FrontFacing?1.:-1.)*.6+abs(fzUp)*.4)*${k});`);};m.needsUpdate=true;};
    for(const m of [N.moss,N.granite])frost(m,'.95','.5','.78');
    caves(N,10,{kind:i=>i<3?'mine':'cave',length:28,min:22});rocks(N,850,330,1420);
    let n=0;for(let i=0;i<420;i++){const c=spotAt(env,free,g,(x,y,z)=>y>4&&y<150&&free(x,z,3)&&!iced(x,z),1420,60);if(!c)continue;const m=20+random()*42,R=30+random()*70;for(let j=0;j<m;j++){const x=c.x+(random()+random()-1)*R,z=c.z+(random()+random()-1)*R,y=g(x,z);if(y<3||!free(x,z,1.4)||iced(x,z))continue;const h=7+random()*10,w=h*(.8+random()*.4);fir(x,y-.3,z,w,h,w,random()*TAU,[0x9fb0a4,0x8ba096,0xb0bcb2][j%3]);solid(x,y-.3,z,w*.047,h*.69,w*.047,{tree:true});n++;}}
    env.details.trees+=n;
   },
   meadow:false
  };
 })();

 // ============================================================ ILHAS PERDIDAS
 const isles=(()=>{
  let L;const I=[[0,-60,520,84,1],[-860,-620,330,20,0],[830,-700,360,28,0],[-980,430,340,22,0],[900,520,380,26,0],[-180,1010,330,17,0],[300,-1180,240,30,0],[-1260,-60,150,16,0],[1330,-140,160,18,0],[430,1230,170,20,0]].map(([x,z,r,h,main])=>({x,z,r,h,main}));
  const riverX=z=>40+60*Math.sin(z*.012)+26*Math.sin(z*.031);
  function raw(x,z){let y=-9;for(const q of I){const a=Math.atan2(z-q.z,x-q.x),R=q.r*(1+.15*Math.sin(a*3+q.x)+.09*Math.sin(a*5+q.z)+.12*(fbm(x*.006,z*.006,17,3)-.5)),d=Math.hypot(x-q.x,z-q.z)/R;if(d>1.35)continue;
    let k=mix(-9,2.6,sm((1.24-d)/.30));if(d<1)k+=sm((1-d)/.5)*(4+q.h*.35*fbm(x*.006,z*.006,q.r|0));
    if(q.main){const m=Math.hypot(x+130,z+180)/300;if(m<1)k+=q.h*Math.pow(1-m,1.35)*(.72+.5*ridge(x*.007,z*.007,5));const l=Math.hypot(x-260,z+200)/170;if(l<1)k+=46*sm(1-l)*(.7+.4*ridge(x*.01,z*.01,6));}
    else{const m=Math.hypot(x-q.x-q.r*.25,z-q.z+q.r*.2)/(q.r*.5);if(m<1)k+=q.h*sm(1-m)*(.6+.6*ridge(x*.011,z*.011,9));}
    y=Math.max(y,k);}
   // Penhasco, poço da cachoeira e rio até o mar.
   const p=Math.hypot(x-58,z-8);if(p<74){y=mix(y,-3.2,sm((42-p)/26));}
   if(z<-14&&z>-120&&Math.abs(x-58)<70)y+=34*sm((-z-14)/12)*sm((70-Math.abs(x-58))/30)*sm((120+z)/60);
   if(z>0&&z<560&&Math.abs(x)<420){const c=Math.abs(x-riverX(z)-18*(1-sm(z/60)));y=mix(y,-2.2,sm((20-c)/15));y=c<60?Math.min(y,mix(y,5,sm((60-c)/40)*.7)):y;}
   return y;}
  const N=[['Vila do Farol',-300,150,'village',70],['Templo Perdido',-190,-430,'mill',74],['Porto Coral',240,270,'harbor',72],['Ilha do Norte',-860,-560,'village',78],['Recife Alto',800,-620,'military',84],['Ilha das Palmas',-980,470,'village',78],['Enseada Oculta',900,560,'dockyard',86],['Ilha Sul',-200,1000,'village',80],['Ilhota das Aves',300,-1170,'observatory',56],['Vila Coqueiral',330,-60,'village',60],['Praia Norte',60,-420,'village',56],['Baía Mansa',-1030,-760,'harbor',58],['Ponta Oeste',-700,-440,'village',54],['Mirante Leste',960,-560,'village',56],['Praia Rasa',660,-800,'harbor',56],['Vila Maré',-840,560,'dockyard',56],['Costa Verde',-1130,370,'village',54],['Porto Velho',760,660,'harbor',58],['Vila Atol',1060,600,'village',56],['Recanto Sul',-60,1110,'village',56],['Areia Branca',-330,900,'harbor',56]];
  function layout(){if(L)return L;const towns=N.map(([name,x,z,type,flat],id)=>({name,x,z,type,id,r:82,flat,fade:id>8?44:60,y:id===1?15:id===4?12:5.4,berth:null}));L={towns,mountains:[{x:-130,z:-180,r:230,h:84},{x:260,z:-200,r:150,h:46},{x:-780,z:-690,r:130,h:42},{x:930,z:-770,r:150,h:60},{x:-900,z:360,r:130,h:46},{x:990,z:440,r:150,h:54}],roads:[]};
   const seca=(a,b)=>{let n=0;for(let i=1;i<16;i++)if(raw(a.x+(b.x-a.x)*i/16,a.z+(b.z-a.z)*i/16)<1.5)n++;return n/15;};
   liga(L,{raw,seed:29,max:900,passo:74,min:4.2,curva:.05,pode:(a,b,d)=>d<980&&seca(a,b)<.62,desvia:[{x:-130,z:-180,r:205},{x:58,z:-40,r:96},...L.mountains.slice(2).map(m=>({x:m.x,z:m.z,r:m.r*.62}))],serve:(x,z)=>Math.hypot(x-58,z-8)>110&&Math.abs(x-riverX(z))>34});return L;}
  const bridges=[[-330,300,-300,500,0]];
  return {
   arvores:{alta:'tropical',media:'tropical'},
   seed:0x19c4e7,layout,grade:true,minBuild:4,ocean:true,drawRange:760,
   terrain(x,z,{pads}){return L.assenta(x,z,pads(x,z,raw(x,z)));},
   ground:{base:['grama',5.2,[.34,.47,.22]],loose:['areia',6.5,[1.0,.93,.80]],rock:['musgo',9,[.66,.68,.60]],special:[[.1,.1,.1],.5]},
   splat(x,z,y,s,sm){const r=sm((s-.24)/.22),b=sm((4.6-y)/2.2)*(1-r);return [Math.max(0,1-r-b),b,r,0];},
   tint:p=>[.82+.3*p,.92+.16*p,.76+.26*p],water:{deep:[.004,.075,.115],shallow:[.055,.36,.34]},
   mapColor:(y,x,z)=>y<-4?[24,92,120]:y<0?[58,158,168]:y<4?[226,208,160]:y>60?[92,104,78]:[70,116,62],relief:3,
   stepSound:(p)=>p.y<4?'stepSand':null,
   plan(K){
    common(K);const {env}=K,{random,piece,solid,lootSpots,chestSpots,prop,mats}=env,stone=K.tinted(mats[7],[0x9a9584,0x858171,0xaaa28c]),thatch=K.straw([0xc9ab72,0xb0925c,0xd9bf88]),wood=K.tinted(mats[5],[0x7d5b3a,0x6a4c32]);let n=0;
    function hut(s,i){const {x,z,f}=s,y=s.y+1.25,w=4.2+(i%2)*.7,d=3.7,h=2.9,D=(m,X,Y,Z,W,B,T,rx=0,rz=0)=>piece(m,x+X,y+Y,z+f*Z,W,B,T,f*rx,0,rz),P=(m,X,Y,Z,W,B,T,o)=>{D(m,X,Y+B/2,Z,W,B,T);return solid(x+X,y+Y,z+f*Z,W,B,T,o);};
     K.reserve(x,z,w+2,d+4.5);for(const a of [-1,0,1])for(const b of S){piece(wood[1],x+a*w*.9,y-1.3,z+b*d*.86,.13,2.9,.13,0,0,0,K.tube);}
     P(wood[0],0,-.2,.9,2*w+.4,.2,2*d+1.8,{supportOnly:true});
     for(const a of S){P(wood[i%2],a*w,0,0,.16,1.0,2*d);P(wood[i%2],a*w,2.2,0,.16,.7,2*d);for(const b of S)P(wood[1],a*w,0,b*d,.22,h,.22);P(wood[i%2],a*(w+.9)/2,0,d,w-.9,h,.16);}{const pf=.9;for(const a of S)P(wood[i%2],a*(w+pf)/2,0,-d,w-pf,h,.16);P(wood[i%2],0,2.36,-d,1.8,h-2.36,.16);P(wood[i%2],0,2.36,d,1.8,h-2.36,.16);
     K.gate(x,y,z+f*d,f,1.8,2.36,wood[1]);K.gate(x,y,z-f*d,-f,1.8,2.36,wood[1]);P(wood[0],0,-.2,-d-.75,2.6,.2,1.5,{supportOnly:true});
     for(let j=0;j<7;j++){const Y=y-.2-j*.2,Z=z-f*(d+1.65+j*.3);piece(wood[0],x,Y,Z,1.8,.12,.34);env.degrau(solid(x,Y-.5,Z,1.8,.56,.34),f,.2);}
     for(const a of S){for(const q of [-1,0,1]){env.windowArt(x+a*w,y+1,z+q*d*.62,d*.5,1.2,a*Math.PI/2);}for(const q of [-.31,.31])P(wood[1],a*w,1,q*d,.18,1.2,d*.13);for(const q of S)P(wood[1],a*w,1,q*d*.935,.18,1.2,d*.13);}}
     for(const a of S){D(thatch[i%3],0,h+1.1,a*(d+.9)/2,2*w+1.8,.26,(d+1.2)/Math.cos(.6),a*.6);const c=solid(x,y+h-.2,z+a*(d+.8)/2,2*w+1.6,2.7,d+.8,{supportOnly:true});c.surfaceY=(_,Z)=>y+h+2.45-Math.abs(Z-z)*Math.tan(.6);}
     for(let j=0;j<7;j++){const Y=y-.2-j*.2,Z=z+f*(d+1.95+j*.3);piece(wood[0],x,Y,Z,1.8,.12,.34);env.degrau(solid(x,Y-.5,Z,1.8,.56,.34),-f,.2);}
     prop('WoodenTable_01',x-w*.5,y+.02,z-f*1.4,.7);prop('wooden_crate_01',x+w*.6,y+.02,z-f*2.2,.8,.3);lootSpots.push({x:x+.8,z:z+f*.6,y:y+.04},{x:x-w*.4,z:z+f*1.6,y:y+.04});if(random()<.45)chestSpots.push({x:x+w*.3,z:z-f*2,y:y+.04});K.buildings.push({x,z,y,width:2*w,depth:2*d+1.6,kind:'palafita',height:h+2,storeys:1,f});}
    function temple(c){const x=c.x,z=c.z,y=arenaMeshHeight(x,z);K.reserve(x,z,26,26);const lv=6,R=19;for(let i=0;i<lv;i++){const r=R-i*2.7,Y=y+i*1.9;piece(stone[i%3],x,Y+.95,z,2*r,1.9,2*r);solid(x,Y-(i?0:1),z,2*r,1.9+(i?0:1),2*r);piece(stone[(i+1)%3],x,Y+1.86,z,2*r+.5,.16,2*r+.5);}
     // 2.4.8: a escada do templo nao dava para subir -- parava na metade.
     // Ela entrava para o centro 20,5 m ao longo dos 11,4 m de subida, ou
     // 1,80 m por metro de altura, enquanto os patamares da piramide so
     // recuam 2,7 a cada 1,9, ou 1,42. Da metade para cima a escada ficava
     // enterrada na pedra e o jogador batia nela. Agora o recuo e lv*2.7,
     // exatamente o dos patamares: a escada encosta na piramide o caminho
     // inteiro, com 1,7 m de folga no pior ponto, e termina em cima do
     // ultimo patamar.
     for(const s of S){const steps=57;for(let j=0;j<steps;j++){const Y=y+j*.2,r=R+4.2-(j/steps)*(lv*2.7);piece(stone[j%3],x,Y+.1-.6,z+s*r,4.6,1.4,.42);solid(x,Y-1,z+s*r,4.6,1.2,.44,{stair:true});}for(const a of S)for(let j=0;j<8;j++)piece(stone[1],x+a*2.7,y+.6+j*1.42,z+s*(R+3.6-j*2.36),.7,1.7,2.5);}
     const T=y+lv*1.9;for(const a of S)for(const b of S){piece(stone[0],x+a*2.4,T+1.7,z+b*2.4,1.1,3.4,1.1);solid(x+a*2.4,T,z+b*2.4,1.1,3.4,1.1);}piece(stone[2],x,T+3.7,z,7,.8,7);piece(stone[1],x,T+4.5,z,5,.9,5);solid(x,T+3.4,z,7,1.5,7);chestSpots.push({x:x-.8,z,y:T+.05},{x:x+1.4,z:z+.4,y:T+.05});lootSpots.push({x:x+3.4,z:z+.3,y:T+.05});
     for(let i=0;i<18;i++){const a=i*TAU/18+.1,q=33+(i%3)*5,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,Y=arenaMeshHeight(X,Z);if(env.roadDistance(X,Z)<7||K.occupied(X,Z))continue;const h=i%4?3+random()*3:1.2;piece(stone[i%3],X,Y+h/2,Z,.75,h,.75,0,0,0,K.tube);solid(X,Y,Z,1.35,h,1.35);if(i%5===0){piece(stone[2],X,Y+h+.3,Z,1.9,.5,1.9);}if(i%3===0)lootSpots.push({x:X+2,z:Z,y:arenaMeshHeight(X+2,Z)+.05});}}
    for(const c of env.towns){
     if(c.id===1){temple(c);continue;}
     const m=c.type==='military'?['apartments','warehouse','workshop']:c.type==='harbor'||c.type==='dockyard'?['hut','warehouse','hut','shop']:['hut'];
     for(const s of K.spots(c,3,3,17,19,6.5,7.5).slice(0,26)){const k=m[n%m.length];if(k==='hut')hut(s,n);else{K.reserve(s.x,s.z,9,9.8);K.building({...s,kind:k,serial:n});if(random()<.7)chestSpots.push({x:s.x-2,z:s.z-1,y:s.y+.23});}n++;}
     if(['harbor','military','dockyard'].includes(c.type)||c.id===7)K.fuel(c);
     // Píer na direção do mar mais próximo.
     let best=null;for(let a=0;a<32;a++){const q=a*TAU/32;for(let r=40;r<330;r+=6){const x=c.x+Math.cos(q)*r,z=c.z+Math.sin(q)*r;if(arenaMeshHeight(x,z)<-.6){if(!best||r<best.r)best={r,q};break;}}}
     if(best&&c.id!==8){const q=Math.round(best.q/(Math.PI/2))*Math.PI/2;let r=20;while(r<420&&arenaMeshHeight(c.x+Math.cos(q)*r,c.z+Math.sin(q)*r)>1)r+=2;if(r<420){const cx=Math.round(Math.cos(q)),cz=Math.round(Math.sin(q)),hx=Math.abs(cx),deck=1.15;for(let i=-3;i<16;i++){const x=c.x+cx*(r+i*3),z=c.z+cz*(r+i*3);if(arenaMeshHeight(x,z)>deck+.3)continue;piece(wood[0],x,deck,z,hx?3.02:3.6,.18,hx?3.6:3.02);solid(x,deck-.32,z,hx?3.05:3.6,.42,hx?3.6:3.05,{supportOnly:true});if(i%2===0)for(const s of S)piece(wood[1],x+(hx?0:s*1.7),-1.4,z+(hx?s*1.7:0),.14,6.2,.14,0,0,0,K.tube);}
       lootSpots.push({x:c.x+cx*(r+40),z:c.z+cz*(r+40),y:deck+.12});c.berth=[c.x+cx*(r+38)+(hx?0:6),c.z+cz*(r+38)+(hx?6:0),q+Math.PI/2];}}
    }
    FZ31Cena.beira(K,L.lotes,{inicio:1,troca:{casa:'casa',galpao:'sobrado',ferrovelho:'loja'},casa:(s,i)=>i%2?hut(s,i):(K.reserve(s.x,s.z,9,10),K.building({...s,kind:'house',serial:i,city:i%7}))});FZ31Cena.placas(K,L.linhas);
    // Pontes de madeira sobre o rio.
    for(const z of [90,190,330]){const X=riverX(z)+18*(1-sm(z/60)),y=4.1;for(let i=-13;i<=13;i++){const x=X+i*1.9,Y=y-1.1*(1-(i/13)**2);if(arenaMeshHeight(x,z)>Y+.35)continue;piece(wood[i&1],x,Y,z,1.75,.13,3);solid(x,Y-.35,z,1.92,.41,3,{supportOnly:true});for(const s of S){if(i%3===0){piece(wood[1],x,Y+.6,z+s*1.45,.1,1.2,.1);}if(i<13)K.beam(K.sack,[x,Y+1.05,z+s*1.45],[x+1.9,y-1.1*(1-((i+1)/13)**2)+1.05,z+s*1.45],.06);solid(x,Y,z+s*1.5,1.92,1,.12);}}}
    // Naufrágio na Enseada Oculta.
    const c=env.towns[6];let wx=c.x+230,wz=c.z-60;for(let r=120;r<420;r+=6)if(arenaMeshHeight(c.x+r,c.z-60)<-1.2){wx=c.x+r;break;}
    for(let i=0;i<11;i++){const t=i/10,w=6.4*Math.sin(Math.PI*Math.min(.95,.18+t*.8)),x=wx,z=wz-16+i*3.2;for(const s of S)piece(K.rust,x+s*w*.5+1.2,.6,z,.35,5.4,3.3,0,0,s*.22+.16);piece(K.rust,x+1,.9,z,w,.25,3.3,0,0,.16);}solid(wx+1,-2,wz,5.6,3.1,33,{supportOnly:true});for(const s of S)solid(wx+s*3+1.2,-2,wz,.6,5,30);piece(K.concrete[2],wx+1,4,wz-9,4,4.6,5,0,0,.16);chestSpots.push({x:wx+1,z:wz+4,y:1.15},{x:wx+1,z:wz+10,y:1.15});lootSpots.push({x:wx+1,z:wz,y:1.15});
   },
   nature(N){const {env,scatter,free,g,wind,bush,rock,surge,coast}=N,{random,solid,scene}=env;for(const [m,c] of [[N.moss,0x8a8f7c],[N.granite,0x74786c],[N.brine,0x474d48]])m.color.setHex(c);
    caves(N,9,{length:26,min:9});rocks(N,520,200,1450,(x,y,z)=>y>3);
    for(let i=0;i<150;i++){const p=spotAt(env,free,g,(x,y,z)=>y>-1.4&&y<.7&&free(x,z,3),1450,300);if(!p)continue;const w=1.3+random()*2.6;rock(p.x,p.z,w,1.2+random()*2,w*.85,9,p.y-.3);surge(p.x,0,p.z,w,1,w);coast.push({x:p.x,z:p.z,w});}
    const kinds=[3,8,12].map(s=>{const m=leafy();wind(m);return scatter(palmGeometry(s),m,400);});
    const palm=(x,z,i)=>{const y=g(x,z);if(y<1.5||y>85||!free(x,z,1.2))return;const h=6.5+random()*6.5;kinds[i%3](x,y-.2,z,h*1.05,h,h*1.05,random()*TAU,[0xffffff,0xe2f0c8,0xf0e8c0][i%3]);solid(x,y,z,h*.052,h*.8,h*.052,{tree:true});};
    for(let q=0;q<230;q++){const c=spotAt(env,free,g,(x,y,z)=>y>1.6&&y<16&&free(x,z,2),1450,200);if(!c)continue;const R=14+random()*32;for(let i=0;i<9+random()*8;i++)palm(c.x+(random()+random()-1)*R,c.z+(random()+random()-1)*R,i);}
    for(let q=0;q<330;q++){const c=spotAt(env,free,g,(x,y,z)=>y>6&&y<135&&free(x,z,2),1400,200);if(!c)continue;const R=16+random()*36;for(let i=0;i<15;i++){const x=c.x+(random()+random()-1)*R,z=c.z+(random()+random()-1)*R;if(!free(x,z,1.6))continue;const t=env.tree(x,z);if(t)t.tint=[0x86b45c,0x6fa04e,0x9ab862][i%3];}}
    for(let i=0;i<8200;i++){const p=spotAt(env,free,g,(x,y,z)=>y>2.6&&free(x,z,.8),1420,12);if(p){const h=.7+random()*1.9;bush(p.x,p.y-.14,p.z,h*1.3,h,h*1.3,i,[0x6f9a45,0x82ab50,0x5d8a40,0x93b45c][i%4]);}}
    // Cachoeira: lâmina de água com deslocamento vertical e bruma no poço.
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{clock:FZ2Render.windClock,noiseMap:{value:FZ2Render.noiseTexture()},sun:FZ2Render.skyUniforms.direct,amb:FZ2Render.skyUniforms.horizon},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float clock;uniform sampler2D noiseMap;uniform vec3 sun,amb;varying vec2 u;void main(){float a=texture2D(noiseMap,vec2(u.x*1.1,u.y*.55+clock*.55)).g,b=texture2D(noiseMap,vec2(u.x*2.6,u.y*1.1+clock*.95)).r;float k=smoothstep(.22,.72,a*.6+b*.55);float e=smoothstep(0.,.14,u.x)*smoothstep(1.,.86,u.x);vec3 c=mix(vec3(.10,.27,.29),vec3(.96),k)*(amb*.8+sun*.6);gl_FragColor=vec4(c,(.55+.45*k)*e);}'});
    const geo=new THREE.PlaneGeometry(1,1,16,60),p=geo.attributes.position;let zTop=-30,hTop=-99;for(let z=-60;z<0;z+=1){const y=g(58,z);if(y>hTop+.02){hTop=y;zTop=z;}}
    for(let i=0;i<p.count;i++){const t=.5-p.getY(i),z=mix(zTop-5,2,t),X=58+p.getX(i)*(12+7*t)+Math.sin(t*9)*.8;p.setXYZ(i,X,Math.max(-.05,g(X,z)+.55+.35*Math.sin(X*1.7+t*20)),z+.4);}geo.computeVertexNormals();
    const fall=new THREE.Mesh(geo,mat);fall.name='Cachoeira';fall.frustumCulled=false;scene.add(fall);env.fallAt=new THREE.Vector3(58,2,-16);
    const mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:FZ2Render.windClock,amb:FZ2Render.skyUniforms.horizon,sun:FZ2Render.skyUniforms.direct},vertexShader:'uniform float clock;varying vec2 u;varying float a;void main(){u=uv*2.-1.;vec3 c=instanceMatrix[3].xyz;float s=instanceMatrix[0].x,t=fract(clock*.13+c.x*.37+c.z*.11);c.y+=t*6.;a=sin(t*3.1416);vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*s*(.6+t);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 amb,sun;varying vec2 u;varying float a;void main(){float k=a*.20*smoothstep(1.,0.,length(u));gl_FragColor=vec4(amb*.9+sun*.35,k);}'}),42);mist.frustumCulled=false;for(let i=0;i<42;i++)mist.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(58+(random()-.5)*20,random()*2-.5,-16+(random()-.5)*11),new THREE.Quaternion(),new THREE.Vector3(5+random()*6,1,1)));scene.add(mist);
   },
   meadow:{minY:3.2,a:0x7fae4c,b:0x96bf58,density:1.05}
  };
 })();

 // ============================================================ ZONA INDUSTRIAL
 const industrial=(()=>{
  let L;const base=9,H=320,step=1.6,pits=[{x:0,z:96,a:9.6,b:32,depth:4.4,y:base,step,ramps:[1,-1]}];
  const N=[['Pátio de Contêineres',-150,-120,'harbor'],['Fundição',110,-140,'factory'],['Canteiro de Obras',150,110,'mill'],['Armazéns',-150,130,'factory'],['Pátio Central',0,-10,'dockyard']];
  function layout(){if(L)return L;const towns=N.map(([name,x,z,type],id)=>({name,x,z,type,id,r:46,flat:1,fade:1,y:base,sign:22}));L={towns,mountains:[],// Anel em volta do complexo; a pista de voo ganha uma so rua de acesso.
   roads:[[-252,40,252,40],[-60,-252,-60,252],[60,-252,60,252],[-252,-62,60,-62],[-252,-252,60,-252],[-252,-252,-252,252],[-252,252,252,252],[252,40,252,252],[245,40,245,-8]].map(([a,b,c,d])=>({a:{x:a,z:b},b:{x:c,z:d}}))};return L;}
  return {
   seed:0x6a2f31,layout,grade:false,minBuild:3,rimHeight:16,rimColor:[.17,.17,.14],drawRange:700,
   terrain(x,z){const e=Math.max(Math.abs(x),Math.abs(z));let y=base+.5*fbm(x*.03,z*.03,3)*0;if(e>268)y+=15*sm((e-268)/40)+4*fbm(x*.05,z*.05,8)*sm((e-268)/40);return digs(pits,x,z,y);},
   ground:{base:['brita',2.4,[.60,.57,.52]],loose:['concreto',6,[.62,.61,.58]],rock:['musgo',8,[.55,.55,.45]],special:[[.045,.045,.05],.22],bump:[.8,.7,1]},
   splat(x,z,y,s,sm){const e=Math.max(Math.abs(x),Math.abs(z));if(e>272)return [.25,0,.75,0];const c=sm((fbm(x*.022,z*.022,5)-.44)/.1),oil=sm((fbm(x*.09,z*.09,41,3)-.69)/.04);return [(1-c)*(1-oil),c*(1-oil),0,oil*.45];},
   tint:p=>[.84+.24*p,.84+.22*p,.84+.2*p],mapColor:(y,x,z)=>Math.max(Math.abs(x),Math.abs(z))>272?[88,92,66]:[136,130,118],relief:9,stepSound:(p)=>'stepRoad',
   plan(K){
    common(K);const {env}=K,{random,piece,solid,lootSpots,chestSpots,prop,mats}=env,C=K.concrete,brick=K.tinted(mats[3],[0x9d7b68,0x86685a])[0],tin=K.metal,Y=base;let n=0;tin.forEach((m,i)=>{m.color.setHex([0x7a3b2c,0x2f5561,0x5c6b45,0x9a7434,0x4b535c,0x34566e][i]);m.metalness=.22;m.roughness=.68;});
    // Pista regional reservada, afastada dos galpões e do muro perimetral.
    K.reserve(245,-130,22,125);piece(0x777a78,245,Y+.020,-130,29,.032,242);
    for(let j=0;j<20;j++)piece(0xe9e5d6,245,Y+.042,-244+j*12,.18,.016,5.8);
    // Contêineres empilhados formando corredores.
    const box=(x,y,z,i,ns=true)=>{const m=tin[Math.abs(i)%6],W=ns?2.5:6.1,D=ns?6.1:2.5;piece(m,x,y+1.3,z,W,2.6,D);for(let j=0;j<18;j++)for(const s of S)ns?piece(m,x+s*1.28,y+1.3,z-2.8+j*.33,.07,2.3,.16):piece(m,x-2.8+j*.33,y+1.3,z+s*1.28,.16,2.3,.07);for(const s of S)for(const t of S)piece(K.trim,x+s*(W/2-.03),y+1.3,z+t*(D/2-.03),.14,2.64,.14);solid(x,y,z,W+.1,2.66,D+.1);K.containers.push({x,z,y,width:W,depth:D,f:1,leaves:[]});K.reserve(x,z,W/2+1.2,D/2+1.2);};
    for(let i=-5;i<=4;i++)for(let j=-5;j<=4;j++){const x=-164+i*9.6,z=-164+j*9.4;if(env.roadDistance(x,z)<9.5)continue;const q=random();if(q<.18){lootSpots.push({x,z,y:Y+.05});continue;}if(q>.86){K.cargo(x,z,Y,Math.abs(i*3+j),1);if(random()<.5)chestSpots.push({x,z:z-1.6,y:Y+.2});continue;}const h=q<.5?1:q<.76?2:3;for(let k=0;k<h;k++)box(x,Y+k*2.68,z,i+j*2+k,!((i+j)%3===0));if(h===1&&random()<.6)lootSpots.push({x,z,y:Y+2.78});lootSpots.push({x:x+4.8,z:z+(random()-.5)*3,y:Y+.05});if(h<3&&random()<.35){piece(env.prop&&K.trim,x+2.2,Y+.5,z,.01,.01,.01);prop('wooden_crate_01',x+2.4,Y,z+1,1.25,0);}}
    for(const [cx,cz,a,b,gx,gz] of [[-6,-106,4,3,10.5,9],[-168,-14,7,5,10.5,9.2],[-10,205,5,5,10,9.6],[152,212,3,4,10,9.4],[214,40,2,3,10,9]])for(let i=0;i<a;i++)for(let j=0;j<b;j++){const x=cx+(i-(a-1)/2)*gx,z=cz+(j-(b-1)/2)*gz;if(env.roadDistance(x,z)<9.2||Math.abs(x+18)<4.5||Math.abs(x-12)<4.5||Math.abs(x)<14&&Math.abs(z-96)<46||K.occupied(x,z)||random()<.2)continue;const h=1+Math.floor(random()*2.7);for(let k=0;k<h;k++)box(x,Y+k*2.68,z,i*2+j+k,(i+j)%4!==0);lootSpots.push({x:x+5,z,y:Y+.05});if(h===1)lootSpots.push({x,z,y:Y+2.78});if(random()<.16)chestSpots.push({x:x+5,z:z+2,y:Y+.05});}
    gantry(-164,-118);
    // Galpões grandes, atravessáveis e com passarela.
    function hall(x,z,w,d,h,m,i){const g=6.4,P=(mm,X,Yy,Z,W,B,D,o)=>{piece(mm,x+X,Y+Yy+B/2,z+Z,W,B,D);return solid(x+X,Y+Yy,z+Z,W,B,D,o);};K.reserve(x,z,w+3,d+3);K.buildings.push({x,z,y:Y,width:2*w,depth:2*d,height:h+2,kind:'galpão',storeys:1,f:1});
     P(C[1],0,-.5,0,2*w,.56,2*d,{supportOnly:true});for(const s of S){for(const t of S)P(m,t*(w+g/2)/2,0,s*d,w-g/2,h,.3);P(m,0,4.6,s*d,g,h-4.6,.3);for(const t of S)P(m,s*w,0,t*(d*.5+1.6),.3,h,d-3.2);P(m,s*w,3,0,.3,h-3,6.4);
      for(let k=-3;k<=3;k++){const zz=k*(d-.6)/3;piece(K.steel,x+s*(w-.35),Y+h/2,z+zz,.36,h,.36);K.beam(K.steel,[x+s*(w-.3),Y+h-.3,z+zz],[x,Y+h+2.2,z+zz],.22);}
      piece(tin[(i+2)%6],x+s*w/2,Y+h+1.25,z,w/Math.cos(.14*w/12+.05)+.3,.16,2*d+1,0,0,-s*Math.atan2(2.4,w));const r=solid(x+s*w/2,Y+h-.2,z,w,2.9,2*d+1,{supportOnly:true});r.surfaceY=(X)=>Y+h+2.5-Math.abs(X-x)*2.4/w;
      P(K.steel,s*(w-1.7),3.4,0,2.4,.14,2*d-1,{supportOnly:true});for(let q=0;q<Math.floor(d);q++)piece(K.yellow,x+s*(w-2.85),Y+4.05,z-d+1.2+q*2,.06,1.1,.06);piece(K.yellow,x+s*(w-2.85),Y+4.55,z,.06,.07,2*d-1.4);
      for(let j=0;j<17;j++){piece(K.steel,x+s*(w-4.2),Y+.1+j*.2,z+s*(-d+2+j*.36),1.8,.12,.4);solid(x+s*(w-4.2),Y,z+s*(-d+2+j*.36),1.8,.2*(j+1),.36,{stair:true});}P(K.steel,s*(w-4.0),3.4,s*(-d+2+17*.36+.8),2.4,.14,1.7,{supportOnly:true});
      for(let q=-1;q<=1;q++){piece(K.lampMat,x+s*w*.4,Y+h-.7,z+q*d*.6,1.6,.1,.4);}
      lootSpots.push({x:x+s*(w-1.7),z:z+d*.4,y:Y+3.58},{x:x+s*(w-1.7),z:z-d*.4,y:Y+3.58},{x:x+s*w*.4,z:z+s*d*.5,y:Y+.1});}
     for(let q=0;q<7;q++){const X=x+(random()-.5)*w*1.1,Z=z+(random()-.5)*d*1.5;if(Math.abs(X-x)<3)continue;if(q%3===0){piece(tin[q%6],X,Y+1.5,Z,3,3,2.2);solid(X,Y,Z,3,3,2.2);piece(K.yellow,X,Y+3.1,Z,3.1,.12,2.3);}else for(let u=0;u<3;u++)prop(u===2?'Barrel_02':'wooden_crate_01',X+(u%2)*1.2,Y+.06,Z+(u>1?1.3:0),1.15,0);}
     chestSpots.push({x:x-2,z,y:Y+.1},{x:x+w*.5,z:z-d*.7,y:Y+.1});K.pitLights.push(new THREE.Vector3(x,Y+h-1,z));}
    hall(118,-150,26,34,9,tin[1],1);hall(-150,100,24,30,8,tin[5],2);hall(-156,206,22,24,8,tin[2],3);hall(204,-20,22,26,7.4,tin[0],4);hall(0,-180,24,28,8.4,brick,5);
    for(const [x,z] of [[92,-92],[104,-92],[116,-92],[204,-150],[204,-166]])K.tank(x,z,4.6,11,C[0]);for(let i=0;i<3;i++){const x=150+i*7,z=-206;piece(brick,x,Y+13,z,1.5,26,1.5,0,0,0,K.stack);solid(x,Y,z,2.8,26,2.8);piece(K.redLamp,x,Y+26.2,z,.2,.2,.2);}
    for(let i=0;i<9;i++){K.beam(K.rust,[86+i*10,Y+5.6,-100],[96+i*10,Y+5.6,-100],.5);K.beam(K.steel,[86+i*10,Y+6.4,-101],[96+i*10,Y+6.4,-101],.3);if(i%2===0)K.pole(86+i*10,Y,-100.5,6.2,.14);}
    // Canteiro de obras com esqueleto, guindaste e andaimes.
    block(K,{x:164,z:112,w:19,d:17,up:6,level:Y,skin:brick,trim:0xb8b2a4,floor:C[1],serial:4,kind:'prédio',chest:1});for(let q=1;q<=6;q++)for(let u=0;u<3;u++)lootSpots.push({x:152+u*9,z:102+u*8,y:Y+.2+q*3.2});
    block(K,{x:120,z:172,w:12,d:10,up:4,level:Y,skin:C[3],trim:0x6e6e6a,floor:C[1],serial:7,kind:'escritório',tallWindows:true,chest:1});block(K,{x:214,z:206,w:11,d:10,up:3,level:Y,skin:brick,trim:0xa89c86,floor:C[1],serial:8,kind:'escritório',tallWindows:true,chest:1});block(K,{x:-214,z:-8,w:11,d:9,up:3,level:Y,skin:C[2],trim:0x4b5b62,floor:C[1],serial:9,kind:'escritório',tallWindows:true,chest:1});
    tcrane(196,122);for(let i=0;i<12;i++){const x=100+i%4*12,z=84+Math.floor(i/4)*17;if(K.occupied(x,z)||env.roadDistance(x,z)<8)continue;i%2?K.crates(x,z,4,random):(piece(C[0],x,Y+.6,z,2.4,1.1,.8),solid(x,Y,z,2.4,1.15,.8));}
    underground(K,pits[0],C[1]);addBattleLocationLabel(env.scene,'Galeria Técnica',0,96,7);
    function gantry(x,z){const m=K.yellow;for(const a of S)for(const b of S){K.beam(m,[x+a*46,Y,z+b*7],[x+a*46,Y+17,z+b*3],.7);solid(x+a*46,Y,z+b*6,1.2,15,1.6);}for(const b of S)K.beam(m,[x-56,Y+17,z+b*2.4],[x+56,Y+17,z+b*2.4],.9);for(let i=0;i<28;i++)K.beam(m,[x-55+i*4,Y+17,z-2.4],[x-53+i*4,Y+17,z+2.4],.16);piece(0x35424a,x+12,Y+15,z,3,2.6,3);K.beam(K.steel,[x+12,Y+14,z],[x+12,Y+9,z],.1);piece(tin[3],x+12,Y+7.8,z,2.5,2.6,6.1);}
    function tcrane(x,z){const m=K.yellow,h=38;for(const a of S)for(const b of S)K.beam(m,[x+a*.9,Y,z+b*.9],[x+a*.9,Y+h,z+b*.9],.18);for(let i=0;i<19;i++)for(const s of S){K.beam(m,[x-.9,Y+i*2,z+s*.9],[x+.9,Y+i*2+2,z+s*.9],.1);K.beam(m,[x+s*.9,Y+i*2,z-.9],[x+s*.9,Y+i*2+2,z+.9],.1);}solid(x,Y,z,2.1,h,2.1);K.reserve(x,z,2,2);for(const s of S)K.beam(m,[x+12,Y+h,z+s*.8],[x-48,Y+h,z+s*.8],.2);K.beam(m,[x+12,Y+h+1.6,z],[x-48,Y+h+1.6,z],.2);for(let i=0;i<29;i++)K.beam(m,[x+11-i*2,Y+h,z-.8],[x+10-i*2,Y+h+1.6,z],.08);piece(C[1],x+10,Y+h-1.4,z,3,2.6,1.8);piece(0x35424a,x-2,Y+h-1.4,z+1.5,1.6,2.2,1.5);K.beam(K.steel,[x-30,Y+h,z],[x-30,Y+24,z],.07);piece(K.rust,x-30,Y+23.7,z,5,.5,.5);piece(K.redLamp,x-48,Y+h+.4,z,.3,.3,.3);}
    // Muro perimetral, iluminação e cobertura baixa.
    for(let i=-17;i<17;i++)for(const s of S){const u=(i+.5)*15.6;for(const [x,z,w,d] of [[u,s*266,15.6,.4],[s*266,u,.4,15.6]]){piece(C[(i+20)%2],x,Y+1.7,z,w,3.4,d);solid(x,Y,z,w,3.4,d);}}
    for(let i=0;i<9;i++)for(const [x,z] of [[-240+i*60,48],[-240+i*60,-70],[68,-240+i*60],[-68,-240+i*60]])if(!K.occupied(x,z)&&env.roadDistance(x,z)>5.5&&i%2===0)K.lamp(x,z,Math.PI/2);
    FZ31Cena.preenche(K,{x0:-228,x1:228,z0:-230,z1:230,passo:19,max:20,kinds:['shop','predio','estacionamento','house','garagem','predio','warehouse','cabin'],f:(x,z)=>z>40||z<-150&&z>-250?1:-1,serve:(x,z)=>Math.abs(x+18)>13&&Math.abs(x-12)>13});
    for(let i=0;i<230;i++){const x=(random()*2-1)*250,z=(random()*2-1)*250;if([-2,2].some(a=>[-2,2].some(b=>K.occupied(x+a,z+b)))||env.roadDistance(x,z)<7||Math.abs(x+18)<4||Math.abs(x-12)<4)continue;const q=i%5;if(q===0)K.sandbags(x,z,i%2);else if(q===1)K.crates(x,z,2+i%3,random);else if(q===2)K.wreck(x,z,i%2?0:Math.PI/2);else if(q===3){piece(C[0],x,Y+.55,z,2.6,1.1,.7);solid(x,Y,z,2.6,1.1,.7);}else{prop('Barrel_02',x,Y,z,1.1);prop('Barrel_02',x+.9,Y,z+.3,1.1);}K.reserve(x,z,2.4,2.4);if(i%3===0)lootSpots.push({x:x+2.6,z,y:Y+.05});}
    for(const [x,z] of [[90,-24],[-96,-24]]){if(K.occupied(x,z))continue;const s={x,z,y:Y,f:1,row:0,city:4};K.stations.push(s);K.reserve(x,z,10,11);K.service(K.stations.length-1,s);}
   },
   nature(N){const {env,bush,free,g}=N,{random}=env;for(let i=0;i<340;i++){const a=random()*TAU,x=Math.cos(a)*(278+random()*34),z=Math.sin(a)*(278+random()*34);if(Math.max(Math.abs(x),Math.abs(z))>316||Math.max(Math.abs(x),Math.abs(z))<272)continue;i%3?bush(x,g(x,z)-.1,z,1.5,1.2,1.5,i,0x8c8f58):env.tree(x,z);}
    for(let i=0;i<260;i++){const p=spotAt(env,free,g,(x,y,z)=>free(x,z,.5)&&Math.max(Math.abs(x),Math.abs(z))<258,258,20);if(p){const h=.3+random()*.4;bush(p.x,p.y-.05,p.z,h*1.4,h,h*1.4,i,0x9b9a5e);}}},
   meadow:{minY:3,density:.14,a:0x9a9450,b:0xada45e,skip:(x,z)=>fbm(x*.05,z*.05,9)<.5}
  };
 })();

 const territorial={...industrial,seed:0x31982,drawRange:600,
  layout(){const T=FZ311War.tamanho(),F=FZ311War.fundo()-4,towns=[{name:'Base A',x:-156,z:0,id:0,r:40,flat:1,fade:1,y:9,type:'military'},{name:'Base B',x:156,z:0,id:1,r:40,flat:1,fade:1,y:9,type:'military'},{name:'Centro',x:0,z:0,id:2,r:35,flat:1,fade:1,y:9,type:'town'}];
   towns[0].x=-T.meio;towns[1].x=T.meio;const roads=[{a:{x:-F,z:0},b:{x:F,z:0}}];return {towns,roads,mountains:[]};},
  // Barranco com mata atras dos muros: nada de horizonte vazio.
  terrain(x,z){const T=FZ311War.tamanho(),e=Math.max(Math.abs(z)-T.lado-5,Math.abs(x)-FZ311War.fundo()-3);return 9+(e>0?11*sm(e/34)+5*fbm(x*.025,z*.025,5)*sm(e/50):0);},
  ground:{base:['barro',4.2,[.50,.43,.33]],loose:['grama',5.2,[.36,.43,.24]],rock:['musgo',8,[.5,.52,.4]],special:[[.1,.09,.07],.4],bump:[.9,.9,1]},
  splat(x,z,y,s,sm){const T=FZ311War.tamanho();if(Math.max(Math.abs(z)-T.lado-3,Math.abs(x)-FZ311War.fundo())>0)return [.1,.9,0,0];const c=sm((fbm(x*.03,z*.03,5)-.40)/.16);return [1-c,c,0,0];},
  tint:p=>[.86+.22*p,.86+.22*p,.86+.2*p],mapColor:(y,x,z)=>{const T=FZ311War.tamanho();return Math.abs(z)>T.lado+3||Math.abs(x)>FZ311War.fundo()?[52,68,44]:[112,104,82];},stepSound:(p,road)=>road?'stepRoad':'stepGrass',
  plan(K){common(K);FZ311War.plan(K);},
  nature(N){const {env,bush,g}=N,{random}=env,T=FZ311War.tamanho(),F=FZ311War.fundo();for(let i=0;i<430;i++){const lado=i%2?1:-1,x=(random()*2-1)*Math.min(300,F+34),z=lado*(T.lado+9+random()*random()*64);i%3?env.tree(x,z,true):bush(x,g(x,z)-.1,z,1.5,1.2,1.5,i,0x7f8d52);}for(let i=0;i<60;i++){const s=i%2?1:-1,x=s*(F+8+random()*36),z=(random()*2-1)*T.lado;if(Math.abs(x)<312)env.tree(x,z,true);}},
  meadow:{...industrial.meadow,density:.32,a:0x6f7a3e,b:0x8c8f50,skip:(x,z)=>fbm(x*.03,z*.03,5)<.44}
 };
 const W=(name,size,description,color,o)=>({name,size,description,theme:'fz2',color,...o});
 Object.assign(BATTLE_MAPS,{
  territorial:W('Campo A contra B',640,'Corredor reto e murado: lado A contra lado B.','#827c66',{bots:39,world:territorial,bounce:[.2,.2,.17],hour:14,view:[300,1700],altitude:130,weather:[CLEAR]}),
  deserto:W('Deserto Vermelho',3200,'3,2 × 3,2 km · dunas, mesas, refinaria, bunkers e tempestades de areia.','#b8663c',{bots:59,world:desert,bounce:[.42,.22,.12],haze:[1.10,.93,.78],cloud:-.16,hour:15.2,sunPeak:64,view:[760,3300],altitude:260,
   weather:[CLEAR,{name:'Vento quente',strength:.2,sand:.16,fog:.06},{name:'Tempestade de areia',strength:.7,sand:1,fog:.72},{name:'Poeira no ar',strength:.25,sand:.2,fog:.2}]}),
  cidade:W('Cidade Zero',1600,'1,6 × 1,6 km · arranha-céus com todos os andares abertos, galeria e garagens.','#6b7f91',{bots:63,world:city,bounce:[.20,.20,.20],haze:[.80,.90,1.02],cloud:.08,hour:16.6,sunPeak:50,view:[760,3300],altitude:230,
   weather:[{name:'Parcialmente nublado',strength:.15},{name:'Nublado',strength:.5,fog:.05},{name:'Tempestade',strength:1,rain:1,fog:.16},{name:'Neblina',strength:.6,fog:.45}]}),
  glacial:W('Fronteira Glacial',3200,'3,2 × 3,2 km · lago congelado, estação polar, pinhais e nevascas.','#a9c2d4',{bots:59,world:glacial,bounce:[.56,.62,.70],cloud:.10,hour:9.2,sunPeak:32,view:[620,3000],altitude:330,exposure:.80,
   weather:[{name:'Neve leve',strength:.1,snow:.22},{name:'Nublado',strength:.5,snow:.42,fog:.08},{name:'Nevasca',strength:.9,snow:1,fog:.62},{name:'Céu aberto',strength:.05}]}),
  ilhas:W('Ilhas Perdidas',3200,'3,2 × 3,2 km · arquipélago, selva, templo, cachoeira e lanchas.','#3fa3a0',{bots:59,world:isles,bounce:[.22,.24,.13],cloud:.04,hour:10.2,sunPeak:70,view:[800,3600],altitude:300,
   weather:[CLEAR,{name:'Nuvens tropicais',strength:.4},{name:'Tempestade tropical',strength:1,rain:1,fog:.24},{name:'Sol após a chuva',strength:.1}]}),
  industrial:W('Zona Industrial',640,'640 × 640 m · combate tático: contêineres, galpões e obra.','#a07b4c',{bots:23,world:industrial,bounce:[.22,.20,.17],haze:[1.05,.98,.88],cloud:.06,hour:17.1,sunPeak:46,view:[300,1700],altitude:130,
   weather:[{name:'Céu aberto',strength:.05},{name:'Nublado',strength:.45,fog:.05},{name:'Chuva',strength:.9,rain:.9,fog:.14},{name:'Névoa fabril',strength:.5,fog:.32}]})
 });
 window.FZ2Maps={noise,fbm,ridge,block};
})();

