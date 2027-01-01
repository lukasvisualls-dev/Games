/* FORTZONE 3.1 · construcoes de beira de estrada, garagens e placas.
 * Garagens e placas: modelos CC BY 4.0 (creditos em assets/credits.json). */
const FZ31Cena=(()=>{
 const CAIXAS={"fz31garagem1":[[-4.02,0.0,-2.4,4.23,0.33,2.22],[-4.02,0.33,-0.42,-3.36,2.97,2.22],[-4.02,2.64,-2.4,4.23,2.97,-1.74],[-4.02,2.64,2.22,3.9,2.97,2.55],[-4.02,2.97,-2.07,4.23,3.3,-1.08],[-4.02,2.97,-1.08,3.9,3.63,-0.75],[-4.02,2.97,-0.09,-3.36,3.3,1.89],[-4.02,3.3,-0.75,3.9,3.63,0.9],[-3.69,0.33,-2.4,3.9,2.64,-2.07],[-3.69,0.33,-2.07,-2.7,1.98,-1.74],[-3.69,0.33,-1.74,-3.36,2.97,-0.42],[-3.69,1.98,-2.07,-3.36,2.64,-1.74],[-3.69,2.97,-0.75,-3.36,3.3,-0.09],[-3.36,0.33,1.23,-2.7,1.32,1.56],[-3.36,0.33,1.89,3.9,2.97,2.22],[-3.36,0.66,-1.74,-2.7,1.32,1.23],[-3.36,1.32,-1.74,-2.7,1.98,-0.42],[-3.36,1.32,0.57,-2.7,1.98,1.23],[-3.36,1.65,-0.42,-2.7,1.98,0.57],[-3.36,1.65,1.23,-2.7,1.98,1.56],[-3.36,2.64,1.56,0.6,3.3,1.89],[-3.36,2.97,0.57,-3.03,3.3,1.56],[-3.03,0.33,-1.74,-2.7,0.66,1.23],[-3.03,1.32,-0.42,-2.7,1.65,-0.09],[-3.03,1.32,1.23,-2.7,1.65,1.56],[-3.03,1.98,-2.07,-2.7,2.64,-1.74],[-3.03,1.98,1.23,-2.7,2.64,1.56],[-3.03,2.97,0.9,3.9,3.3,1.56],[-2.37,2.97,0.57,-1.71,3.3,0.9],[-2.37,3.3,0.9,3.9,3.63,1.23],[-1.71,0.0,2.22,4.23,0.33,2.55],[-1.05,2.97,0.57,-0.39,3.3,0.9],[-1.05,2.97,1.89,3.9,3.3,2.22],[-0.72,0.33,-2.07,-0.39,2.64,-1.74],[0.27,0.33,-2.07,0.93,2.64,-1.74],[0.27,2.97,0.57,0.6,3.3,0.9],[0.6,2.97,1.56,3.9,3.3,1.89],[1.26,0.33,-2.07,3.9,2.64,-1.74],[1.26,2.64,1.56,1.59,2.97,1.89],[1.26,2.97,-0.75,1.92,3.3,-0.42],[1.26,2.97,0.57,1.92,3.3,0.9],[2.25,0.33,2.22,3.9,2.64,2.55],[2.58,2.97,-0.75,3.24,3.3,-0.42],[2.58,2.97,0.57,2.91,3.3,0.9],[3.57,2.64,-1.74,3.9,2.97,1.89],[3.57,2.97,-0.75,3.9,3.3,0.9]],"fz31garagem2":[[-4.7,0.0,-2.31,2.89,0.33,2.31],[-4.7,0.33,-2.31,2.89,2.64,-1.98],[-4.7,0.33,-1.98,-4.37,2.64,2.31],[-4.37,0.33,1.98,2.89,2.64,2.31],[-4.37,2.31,-1.98,2.23,2.64,1.98],[0.91,2.31,2.31,1.9,2.64,2.64],[0.91,2.64,-2.31,3.22,2.97,2.31],[1.24,2.64,2.31,2.89,2.97,2.64],[2.56,0.33,-1.98,4.54,2.64,-1.65],[2.56,0.33,1.65,3.55,2.64,1.98],[2.56,2.31,-1.65,2.89,2.64,1.65],[2.89,0.0,-1.98,4.54,0.33,-1.65],[2.89,0.0,1.65,3.55,0.33,1.98],[3.22,0.0,1.32,4.21,2.64,1.65],[3.55,0.0,-1.65,4.87,0.33,-1.32],[3.55,2.31,-1.65,4.87,2.64,-1.32],[3.88,0.0,0.99,4.87,2.64,1.32],[4.21,0.0,-2.31,4.54,2.64,-1.98],[4.21,0.33,-1.65,4.87,2.31,-1.32],[4.54,0.0,-1.32,4.87,2.64,-0.99]],"fz31garagem3":[[-4.47,0.0,-2.25,3.45,2.97,-1.92],[-4.47,0.0,-1.92,3.12,0.33,2.37],[-4.47,0.33,-1.92,-4.14,2.97,2.37],[-4.47,2.97,-0.93,3.12,3.3,1.38],[-4.14,0.33,2.04,3.45,2.97,2.37],[-4.14,2.64,-1.92,3.12,2.97,-0.6],[-4.14,2.64,1.05,3.12,2.97,2.04],[2.79,0.33,-1.92,3.12,2.64,-1.59],[2.79,2.64,-0.6,3.12,2.97,1.05],[3.12,0.0,-2.58,3.78,2.97,-2.25],[3.12,0.0,2.04,3.45,0.33,2.7],[3.12,0.33,2.37,3.78,2.97,2.7],[3.45,0.0,-2.91,4.11,2.97,-2.58],[3.45,0.0,2.37,3.78,0.33,3.03],[3.45,0.33,2.7,4.44,2.64,3.03],[3.78,0.0,-3.24,4.44,2.97,-2.91],[3.78,0.0,2.7,4.44,0.33,3.03],[3.78,2.64,2.7,4.44,2.97,3.03],[4.11,0.0,3.03,4.77,2.97,3.36]]};
 const S=[-1,1],ALTURA={fz31garagem1:3.62,fz31garagem2:2.7,fz31garagem3:3.26};
 /* Garagem com colisao por parede; quarto = giros de 90 graus. */
 function garagem(K,x,z,tipo=0,quarto=0,y=arenaMeshHeight(x,z)){
  const {env}=K,id='fz31garagem'+(1+tipo%3),yaw=quarto*Math.PI/2,c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw));
  if(!env.prop(id,x,y+.02,z,ALTURA[id],yaw,false))return;
  for(const [a,b,e,A,B,E] of CAIXAS[id]){const q=[[a,e],[A,E]].map(([u,v])=>[u*c+v*s,-u*s+v*c]),x0=Math.min(q[0][0],q[1][0]),x1=Math.max(q[0][0],q[1][0]),z0=Math.min(q[0][1],q[1][1]),z1=Math.max(q[0][1],q[1][1]);
   if(B<.3)continue;env.solid(x+(x0+x1)/2,y+b,z+(z0+z1)/2,x1-x0,B-b,z1-z0,b>1.9?{supportOnly:false}:undefined);}
  K.reserve(x,z,s?4:5.4,s?5.4:4);env.lootSpots.push({x,z,y:y+.06});if(tipo%2)env.chestSpots.push({x:x-c*1.6,z:z+s*1.6,y:y+.06});
 }
 const livre=(K,x,z,w=9,d=10)=>![-w,0,w].some(a=>[-d,0,d].some(b=>K.occupied(x+a,z+b)));
 function casa(K,l,kind,n){K.reserve(l.x,l.z,9,10);K.building({x:l.x,z:l.z,y:arenaMeshHeight(l.x,l.z),f:l.f,kind,serial:n,city:30+n%11});if(n%3===0)K.env.chestSpots.push({x:l.x-2,z:l.z-l.f*1.5,y:arenaMeshHeight(l.x,l.z)+.23});}
 function muro(K,l,cor){const {env}=K;for(const s of S){const x=l.x+s*10.6,z=l.z-l.f*2,y=arenaMeshHeight(x,z);if(K.occupied(x,z)||env.roadDistance(x,z)<8)continue;env.piece(cor,x,y+.62,z,.28,1.24,13);env.solid(x,y-.2,z,.3,1.44,13);}}
 function trincheira(K,x,z,f){
  const {env}=K,y=arenaMeshHeight(x,z),m=K.concrete?.[1]||0x8b8c88;
  for(const s of S){env.piece(m,x+s*3.1,y+.55,z,2.4,1.1,.7);env.solid(x+s*3.1,y,z,2.4,1.1,.7);env.piece(m,x+s*5.6,y+.95,z-f*2,.6,1.9,3.4);env.solid(x+s*5.6,y,z-f*2,.6,1.9,3.4);}
  if(K.sandbags){K.sandbags(x-2.2,z+f*2.6,0);K.sandbags(x+2.6,z+f*2.9,0);}
  env.lootSpots.push({x,z:z-f*1.6,y:y+.05});
 }
 // Predio de apartamentos: fechado, porta na frente e nos fundos, escada ate o terraco.
 function predio(K,l,n,y=arenaMeshHeight(l.x,l.z)){
  const bloco=FZ2Maps.block;
  const {env}=K,cor=env.fachadas||K.plaster,w=7.4+(n%3)*.4,d=7.6,up=3+(n*7)%4;
  const b=bloco(K,{x:l.x,z:l.z,w,d,up,f:l.f,skin:cor[(n*5+3)%cor.length],trim:[0xd8d2c4,0x3c454b,0xb7a98f][n%3],floor:env.oak,inner:K.plaster?.[n%K.plaster.length],stair:0x77756e,pier:1.35,serial:n,kind:'prédio',chest:.9,level:y,city:30+n%11});
  // Sacadas na frente, com guarda-corpo.
  for(let k=1;k<up;k++)for(const s of S){const X=l.x+s*w*.55,Y=b.y+k*3.2,Z=l.z+l.f*(d+.62);env.piece(0x9a978e,X,Y-.06,Z,2.9,.14,1.1);env.piece(0x2f363a,X,Y+.95,Z+l.f*.52,2.9,.07,.07);for(const q of [-1.42,-.7,0,.7,1.42])env.piece(0x2f363a,X+q,Y+.45,Z+l.f*.52,.05,.95,.05);for(const q of S)env.piece(0x2f363a,X+q*1.42,Y+.95,Z,.07,.07,1.1);env.solid(X,Y-.13,Z,2.9,.14,1.1,{supportOnly:true});env.solid(X,Y,Z+l.f*.52,2.9,1,.08);}
  return b;
 }
 // Estacionamento: 0 aberto · 1 coberto · 2 edificio-garagem. Carros de dirigir nascem nas vagas.
 let vagas=[];
 function estacionamento(K,l,n,y=arenaMeshHeight(l.x,l.z)){
  const {env}=K,t=(n>>1)%3,A=0x26292b,F=l.f;K.reserve(l.x,l.z,9,10);
  if(t===2){
   const b=FZ2Maps.block(K,{x:l.x,z:l.z,w:8.3,d:8.4,up:3,f:F,skin:K.concrete?.[n%4]||0x77787a,trim:0xd8b23a,floor:0x45494b,doorW:5.4,pier:.6,vazado:true,serial:n,kind:'garagem',chest:.8,level:y,city:30+n%11});
   if(K.wreck)K.wreck(l.x-5.4,l.z-F*2,0);
   env.piece(0xe8e4d8,l.x,b.y+3.05,l.z+F*8.62,3.4,.62,.14);env.piece(0x20303c,l.x,b.y+3.05,l.z+F*8.7,3.1,.4,.08);
  }else{
   env.piece(A,l.x,y+.03,l.z,17.4,.1,18.6);env.solid(l.x,y-.4,l.z,17.4,.48,18.6,{supportOnly:true});
   for(const s of S)for(let j=0;j<=5;j++)env.piece(0xe6e4da,l.x+s*5.9,y+.09,l.z-7.5+j*3,5,.02,.12);
   env.piece(0xe0b23a,l.x,y+.09,l.z,.14,.02,15);
   for(const s of S){env.piece(0x9c9a92,l.x+s*8.75,y+.16,l.z,.22,.32,18.6);env.solid(l.x+s*8.75,y,l.z,.22,.32,18.6,{supportOnly:true});}
   for(const s of S)for(const j of [0,2,4])if(true)env.piece(K.concrete?.[1]||0x8b8c88,l.x+s*8.1,y+.15,l.z-6+j*3,.22,.16,1.9);
   if(t===1){const m=K.steel||0x5c656b;for(const s of S){for(const j of [-7.5,0,7.5]){env.piece(m,l.x+s*5.9,y+1.4,l.z+j,.18,2.8,.18);env.solid(l.x+s*5.9,y,l.z+j,.2,2.8,.2);}env.piece([0x7b3b2c,0x2f5267,0x5d6a4c][n%3],l.x+s*6,y+2.92,l.z,5.4,.12,17,0,0,s*.07);env.solid(l.x+s*6,y+2.8,l.z,5.4,.24,17);}}
   if(K.wreck){K.wreck(l.x-5.9,l.z-6,Math.PI/2);if(n%2)K.wreck(l.x+5.9,l.z+3,Math.PI/2);}
   // Guarita fechada na entrada.
   const gx=l.x+(n%2?7:-7),gz=l.z+F*8;env.piece(0xc9b78f,gx,y+.55,gz,1.9,1.1,1.6);env.piece(env.vidro,gx,y+1.65,gz,1.8,1.1,1.5);env.piece(0x3a4146,gx,y+2.28,gz,2.3,.16,2);env.solid(gx,y,gz,1.9,2.3,1.6);
   if(K.lamp&&!K.occupied(l.x,l.z-F*11))K.lamp(l.x,l.z-F*9.8,0);
   env.lootSpots.push({x:l.x,z:l.z+3,y:y+.12},{x:l.x+3,z:l.z-5,y:y+.12});if(n%2)env.chestSpots.push({x:l.x+3.4,z:l.z-F*8,y:y+.12});
   vagas.push({x:l.x,z:l.z,y:y+.08});
  }
 }
 /* Preenche os lotes ao longo das pistas. `o.casa(s,n)` troca a casa do bioma. */
 const ORDEM=['casa','galpao','garagens','casa','barreira','oficina','casa','deposito','loja','fazenda','casa','militar','sobrado','reservatorio','casa','galpao','ferrovelho','predio','estacionamento','casa','posto','escola','predio','estacionamento'];
 let estilo={};
 function beira(K,lotes,o={}){
  estilo=o;
  const {env}=K,feito={total:0};let n=o.inicio||0,q=Math.floor((o.inicio||0)*1.7);
  for(const l of lotes){
   if(!K.flat(l.x,l.z,8.5,9.5)||!livre(K,l.x,l.z)||env.roadDistance(l.x,l.z)<17)continue;
   const y=arenaMeshHeight(l.x,l.z);let k=ORDEM[(q++*7)%ORDEM.length];if(o.troca?.[k])k=o.troca[k];n++;feito[k]=(feito[k]||0)+1;feito.total++;
   if(k==='casa'||k==='sobrado'){if(o.casa)o.casa({x:l.x,z:l.z,y,f:l.f,city:0},n);else casa(K,l,n%3===1&&o.cabana!==false?'cabin':'house',n);if(n%2)muro(K,l,(K.muros??=K.tinted?.(env.mats[3],[0xb08a62,0x8c8a80,0xa3654a].map(c=>new THREE.Color(c).convertSRGBToLinear().getHex()))||[0x6b563f,0x68675f,0x61452f])[n%3]);}
   else if(k==='predio')predio(K,l,n,y);
   else if(k==='estacionamento')estacionamento(K,l,n,y);
   else if(k==='galpao'||k==='oficina'||k==='fazenda'||k==='loja'||k==='escola'){casa(K,l,{galpao:'warehouse',oficina:'workshop',fazenda:'barn',loja:'shop',escola:n%2?'school':'clinic'}[k],n);
    for(const s of S){const x=l.x+s*11.2,z=l.z+l.f*4;if(!K.occupied(x,z)&&env.roadDistance(x,z)>8){const [id,h]=[['Barrel_02',1.02],['field:factorymain',1.6],['field:factorywest',.96],['wooden_crate_01',1.1],['field:factoryeast',.45]][(n*2+(s>0))%5];env.prop(id,x,arenaMeshHeight(x,z),z,h,s*n);}}}
   else if(k==='garagens'){const de=l.f>0?3:1;garagem(K,l.x-5.2,l.z,n,de,y);garagem(K,l.x+5.2,l.z,n+1,de,y);if(K.wreck&&!K.occupied(l.x,l.z+l.f*9.5))K.wreck(l.x+1,l.z+l.f*9.5,Math.PI/2);}
   else if(k==='barreira'||k==='militar'){trincheira(K,l.x,l.z+l.f*4,l.f);K.cargo(l.x-4,l.z-l.f*5,y,n%6,l.f);if(k==='militar'){garagem(K,l.x+5,l.z-l.f*6,2,l.f>0?3:1,y);K.lamp?.(l.x+9.5,l.z+l.f*5,0);}K.reserve(l.x,l.z,8,9);}
   else if(k==='deposito'){for(const a of [-7,0,7])K.cargo(l.x+a,l.z-l.f*(a?1:4),y,(n+a+7)%6,l.f,a===0);K.crates?.(l.x,l.z+l.f*7,4,env.random);K.reserve(l.x,l.z,10,9);}
   else if(k==='reservatorio'){if(K.tank){K.tank(l.x-4,l.z-l.f*2,3.1,7,K.concrete[n%4]);garagem(K,l.x+5.4,l.z,n,l.f>0?3:1,y);}else casa(K,l,'workshop',n);}
   else if(k==='ferrovelho'){if(K.wreck){for(const [a,b] of [[-7,-4],[-1,-6],[5,-3],[-5,4],[3,5]])K.wreck(l.x+a,l.z+b*l.f,a>0?0:Math.PI/2);env.lootSpots.push({x:l.x+1,z:l.z,y:y+.05});}else casa(K,l,'warehouse',n);}
   else if(k==='posto'){const s={x:l.x,z:l.z,y,f:1,row:0,city:0};K.stations.push(s);K.reserve(l.x,l.z,10,11);if(K.service&&env.theme)K.service(K.stations.length-1,s);}
  }
  return feito;
 }
 // Buracos no meio do mapa (cidade e industria): anda numa grade e ocupa.
 function preenche(K,{x0,x1,z0,z1,passo=22,kinds,max=40,f=()=>1,serve=()=>true}){
  // Os candidatos entram salteados: o limite de casas cobre a area toda, e nao so um canto.
  const {env}=K,P=[];for(let x=x0;x<=x1;x+=passo)for(let z=z0;z<=z1;z+=passo)P.push([x,z]);
  let n=0,salto=Math.max(1,Math.round(P.length*.382));const mdc=(a,b)=>b?mdc(b,a%b):a;while(P.length&&mdc(salto,P.length)>1)salto++;
  for(let i=0;i<P.length&&n<max;i++){const [x,z]=P[i*salto%P.length];if(!serve(x,z)||env.roadDistance(x,z)<17||!livre(K,x,z)||!K.flat(x,z,8.5,9.5))continue;const k=kinds[n%kinds.length],l={x,z,f:f(x,z),raio:14};n++;if(k==='garagem')garagem(K,x,z,n,l.f>0?3:1);else if(k==='predio')predio(K,l,n);else if(k==='estacionamento')estacionamento(K,l,n);else casa(K,l,k,n*3+1);}return n;
 }
 // Ultima passada: acha o que ficou vazio no mapa e ocupa com lotes variados.
 function adensa(K,{passo=60,raio=44,max=170,proibido=()=>false}={}){
  const {env}=K,H=HALF_WORLD-70,todos=()=>[...K.buildings,...K.containers],lotes=[];
  const B=todos(),perto=(x,z,l)=>l.some(b=>Math.abs(b.x-x)<raio&&Math.abs(b.z-z)<raio);
  for(let i=0,x=-H;x<H;x+=passo,i++)for(let j=0,z=-H;z<H;z+=passo,j++)for(let k=0;k<5;k++){
   const X=x+(j%2)*passo/2+(env.random()-.5)*passo*.7,Z=z+(env.random()-.5)*passo*.7;
   if(Math.abs(X)>H||Math.abs(Z)>H||!FZ31Regiao.dentro(X,Z)||proibido(X,Z)||arenaMeshHeight(X,Z)<1.2||env.roadDistance(X,Z)<17||perto(X,Z,B)||perto(X,Z,lotes)||!K.flat(X,Z,8.5,9.5)||!livre(K,X,Z))continue;
   lotes.push({x:X,z:Z,raio:14,f:env.roadDistance(X,Z-12)<env.roadDistance(X,Z+12)?-1:1});break;
  }
  while(lotes.length>max)lotes.splice(Math.floor(env.random()*lotes.length),1);
  const o=estilo;beira(K,lotes,{...o,inicio:2,troca:{...o.troca,posto:o.troca?.loja||'loja'}});
  // Protecao miuda na beira das ruas: sacos, sucata, caixotes, tambores e postes.
  let m=0;const M=[];
  for(let x=-H;x<H;x+=26)for(let z=-H;z<H;z+=26){
   if(m>=230)break;const X=x+(env.random()-.5)*20,Z=z+(env.random()-.5)*20,d=env.roadDistance(X,Z);
   if(d<8.5||d>19||!FZ31Regiao.dentro(X,Z)||proibido(X,Z)||arenaMeshHeight(X,Z)<1.2||!K.flat(X,Z,2.5,2.5)||!livre(K,X,Z,3,3)||M.some(p=>Math.hypot(p[0]-X,p[1]-Z)<24))continue;
   M.push([X,Z]);const t=(m++*5+(X>0?1:0))%6,y=arenaMeshHeight(X,Z);
   if(t===0&&K.sandbags)K.sandbags(X,Z,m%2?0:Math.PI/2);else if(t===1&&K.wreck)K.wreck(X,Z,m%2?0:Math.PI/2);else if(t===2&&K.crates)K.crates(X,Z,3,env.random);else if(t===3)for(const s of S)env.prop('Barrel_02',X+s*.45,y,Z+s*.3,1.02,m);else if(t===4&&K.lamp)K.lamp(X,Z,m);else if(K.concrete){env.piece(K.concrete[m%4],X,y+.45,Z,3,.9,.55);env.solid(X,y,Z,3,.9,.55);}
  }
  return lotes.length;
 }
 // Placa de transito perto dos cruzamentos e na entrada das vilas.
 function placas(K,linhas,cada=230){
  const {env}=K;let n=0;for(const P of linhas){let anda=62;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],d=Math.hypot(b.x-a.x,b.z-a.z);while(anda<d){const f=anda/d,ux=(b.x-a.x)/d,uz=(b.z-a.z)/d,s=n%2?1:-1,x=a.x+(b.x-a.x)*f-uz*6.6*s,z=a.z+(b.z-a.z)*f+ux*6.6*s,y=arenaMeshHeight(x,z);anda+=cada;if(y<2||K.occupied(x,z)||env.roadDistance(x,z)<5.6||n>190)continue;env.prop('fz31placa'+(n*7%10),x,y-.04,z,2.7,Math.atan2(ux*s,uz*s),false);env.solid(x,y,z,.14,2.6,.14);n++;}anda-=d;}}return n;
 }
 return {predio,estacionamento,get vagas(){return vagas},limpa(){vagas=[];},garagem,beira,adensa,preenche,placas,trincheira,livre};
})();
