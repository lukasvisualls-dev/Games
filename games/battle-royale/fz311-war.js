/* Territorial adapter to the existing simulation. */
const FZ311War=(()=>{
 /* A contra B: um corredor reto. O tamanho escolhido define comprimento,
  * largura, numero de fileiras de cobertura e a frota de cada lado. */
 // Cor de tinta em sRGB convertida para a luz linear do renderizador.
 const tinta=h=>[16,8,0].reduce((n,k)=>n|Math.round(255*Math.pow((h>>k&255)/255,1.9))<<k,0);
 const FROTA={p:['tank','jet'],m:['tank','tank','jet'],g:['tank','tank','jet','helicopter'],x:['tank','tank','tank','jet','jet','helicopter']};
 const TAMANHOS={'10x10':{a:10,b:10,meio:92,lado:38,frota:FROTA.p,limite:60},'15x15':{a:15,b:15,meio:106,lado:43,frota:FROTA.m,limite:90},'20x15':{a:20,b:15,meio:118,lado:47,frota:FROTA.g,limite:105},'20x20':{a:20,b:20,meio:120,lado:49,frota:FROTA.g,limite:120},'50x50':{a:50,b:50,meio:158,lado:62,frota:FROTA.x,limite:250}};
 let escolhido=(()=>{try{const v=localStorage.getItem('fz_ab_tamanho');return TAMANHOS[v]?v:'10x10';}catch{return '10x10';}})(),montado=null;
 const tamanho=()=>TAMANHOS[escolhido];
 const bases=[{x:-tamanho().meio,y:9,z:0},{x:tamanho().meio,y:9,z:0}];
 function escolhe(id){if(!TAMANHOS[id])return;escolhido=id;try{localStorage.setItem('fz_ab_tamanho',id);}catch{}}
 // Chamado antes de montar o mapa: aplica o tamanho ao terreno e as bases.
 function prepara(){const t=tamanho();bases[0].x=-t.meio;bases[1].x=t.meio;if(montado!==escolhido){montado=escolhido;const w=typeof BATTLE_MAPS!=='undefined'&&BATTLE_MAPS.territorial?.world;if(w)w.layout_=null;}}
 const fundo=()=>tamanho().meio+100;
 const colors=[0x387fd1,0xcf5646];
 const config={respawnSeconds:FZ311.CONFIG.respawnSeconds,captureSeconds:FZ311.CONFIG.captureSeconds,radius:FZ311.CONFIG.captureRadius};
 const isActive=g=>g?.fz2Mode?.territory===true;
 function slotPose(s){
  const t=tamanho(),side=s.team===0?-1:1,i=Number(s.id.split(':')[1]),lista=typeof game!=='undefined'&&game?.war?.frota||(s.frota??FROTA.x);
  const nth=lista.slice(0,i).filter(k=>k===s.kind).length,n=lista.filter(k=>k===s.kind).length;
  const z=(nth-(n-1)/2)*(s.kind==='tank'?Math.min(30,t.lado*.72):Math.min(56,t.lado*1.15)),x=t.meio+(s.kind==='tank'?54:82);
  // A frente de cada jato fica livre de tanque para a corrida de decolagem.
  const jatos=lista.filter(k=>k==='jet').length,Z=s.kind==='helicopter'?t.lado*(jatos>1?.8:.55):s.kind==='jet'?(jatos>1?(nth?15:-15):lista.includes('helicopter')?-t.lado*.5:0):n===1?-t.lado*.5:z;
  return {x:side*x,z:Z,yaw:-side*Math.PI/2};
 }
 const nasce=e=>{const t=tamanho(),s=e.team?1:-1;return {x:s*(t.meio+31),z:0,r:Math.min(t.lado-5,30),serve:(x,z)=>x*s>t.meio+17&&x*s<t.meio+45&&Math.abs(z)<t.lado-4};};
 function canSpawn(g,s){
  const p=slotPose(s),r=s.kind==='tank'?7:12;
  return !nearbyColliders(g.worldColliders,p.x,p.z,r).some(c=>!c.removed&&!c.supportOnly&&circleRectOverlapXZ(p.x,p.z,r,c))&&
   ![g.player,...g.bots].some(e=>e?.alive&&e.phase==='playing'&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<r);
 }

 /* ---------- rotas dos bots ----------
  * Grade de 1 m com o custo de chegar a cada base, calculada uma vez no
  * carregamento. Tres caminhos a pe (centro e as duas laterais) e um para
  * tanque, com folga de 2,6 m. O bot so desce o custo: nao bate em barreira. */
 let malha=null;
 // Barreira baixa e destrutivel: a lagarta do tanque passa por cima.
 const esmagavel=(c,y)=>!!c.warStructure&&!c.warStructure.door&&c.top<y+1.7&&(c.bottom??-1e9)<y+1;
 function rotas(g){
  const t=tamanho(),W=2*(t.meio+104)+1,H=2*(t.lado+6)+1,X0=-(t.meio+104),Z0=-(t.lado+6),n=W*H;
  const pe=new Uint8Array(n),tanque=new Uint8Array(n);
  const portas=new Set();for(const c of g.worldColliders)if(c.warStructure?.door||c.door)portas.add(c);
  for(const c of g.worldColliders){
   if(c.removed||c.supportOnly||c.vehicleId!=null||portas.has(c)||c.top<9.5||(c.bottom??-1e9)>10.7)continue;
   for(const [mapa,r] of [[pe,.52],[tanque,2.6]]){
    if(mapa===tanque&&esmagavel(c,9))continue;
    const a=Math.max(0,Math.ceil(c.minX-r-X0)),b=Math.min(W-1,Math.floor(c.maxX+r-X0)),d=Math.max(0,Math.ceil(c.minZ-r-Z0)),e=Math.min(H-1,Math.floor(c.maxZ+r-Z0));
    for(let j=d;j<=e;j++)mapa.fill(1,j*W+a,j*W+b+1);
   }
  }
  // Dijkstra com baldes: custos inteiros pequenos, ~10 ms por mapa.
  const custo=(bloqueio,alvo,faixa)=>{
   const D=new Int32Array(n).fill(1e9),B=Array.from({length:96},()=>[]),peso=new Uint8Array(H);
   for(let j=0;j<H;j++)peso[j]=2+Math.min(4,Math.round(Math.abs(j+Z0-faixa)/7));
   const cx=Math.round(bases[alvo].x-X0),cz=Math.round(-Z0);let vivos=0;
   for(let dj=-6;dj<=6;dj++)for(let di=-6;di<=6;di++){const k=(cz+dj)*W+cx+di;if(!bloqueio[k]){D[k]=0;B[0].push(k);vivos++;}}
   for(let c=0;vivos>0;c++){
    const L=B[c%96];while(L.length){const k=L.pop();vivos--;if(D[k]!==c)continue;const i=k%W,j=(k-i)/W;
     for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const I=i+di,J=j+dj;if(I<0||J<0||I>=W||J>=H)continue;const q=J*W+I;if(bloqueio[q]||di&&dj&&(bloqueio[j*W+I]||bloqueio[J*W+i]))continue;
      const v=c+(di&&dj?7:5)*peso[J];if(v<D[q]){D[q]=v;B[v%96].push(q);vivos++;}}
    }
   }
   return D;
  };
  const lados=[0,-t.lado*.5,t.lado*.5];
  malha={g,W,H,X0,Z0,pe,tanque,campo:[0,1].map(a=>lados.map(z=>custo(pe,a,z))),campoTanque:[0,1].map(a=>custo(tanque,a,0))};
 }
 // Proximo ponto do caminho de b ate a base `alvo`. null = va direto.
 function rumo(g,b,alvo,tanque=false){
  if(malha?.g!==g)return null;
  const {W,H,X0,Z0}=malha,D=tanque?malha.campoTanque[alvo]:malha.campo[alvo][b.index%3],livre=tanque?malha.tanque:malha.pe,p=b.pos;
  if(!tanque&&Math.hypot(p.x-bases[alvo].x,p.z)<8)return null;
  let i=Math.round(p.x-X0),j=Math.round(p.z-Z0);if(i<0||j<0||i>=W||j>=H)return null;
  let k=j*W+i;
  if(D[k]>=1e9){let melhor=1e9,q=-1;for(let r=1;r<=6&&q<0;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const I=i+di,J=j+dj;if(I<0||J<0||I>=W||J>=H)continue;const v=D[J*W+I];if(v<melhor){melhor=v;q=J*W+I;}}if(q<0)return null;return {x:q%W+X0,z:Math.floor(q/W)+Z0};}
  const reto=q=>{const x=q%W+X0,z=Math.floor(q/W)+Z0,d=Math.hypot(x-p.x,z-p.z),m=Math.ceil(d/.6);for(let s=1;s<m;s++){const a=Math.round(p.x+(x-p.x)*s/m-X0),c=Math.round(p.z+(z-p.z)*s/m-Z0);if(livre[c*W+a])return false;}return true;};
  let bom=k;for(let s=0;s<(tanque?16:9);s++){const I=k%W,J=(k-I)/W;let q=k;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=I+di,c=J+dj;if(a<0||c<0||a>=W||c>=H)continue;const w=c*W+a;if(D[w]<D[q])q=w;}if(q===k)break;k=q;if(s<2||reto(k))bom=k;else break;}
  return {x:bom%W+X0,z:Math.floor(bom/W)+Z0};
 }
 /* Guarnicao: veiculo vazio ganha motorista. Do seu lado sempre sobra um de
  * cada tipo, e as aeronaves esperam um minuto por voce. */
 function tripula(g){
  const w=g.war,eu=g.player;
  for(const s of w.slots){
   const v=s.vehicle;if(s.state!=='active'||!v||v.destroyed||v.occupants.some(Boolean)||Math.abs(v.speed)>.5)continue;
   const ar=v.jet||v.helicopter;
   if(s.team===eu.team&&!(w.time>60&&ar&&BattleVehicles.current(eu))&&w.slots.filter(o=>o.team===s.team&&o.kind===s.kind&&o!==s&&o.state==='active'&&!o.vehicle?.destroyed&&!o.vehicle?.occupants.some(Boolean)).length<1)continue;
   if(ar&&w.time<12)continue;
   const p=v.group.position;if(w.time>4&&eu.alive&&eu.pos.distanceTo(p)<30)continue;
   let quem=null,melhor=70;for(const b of g.bots){if(!b.alive||b.team!==s.team||b.phase!=='playing'||b.target?.alive||b.vehicleId>=0||b.weapon?.typeId==='rpg')continue;const d=b.pos.distanceTo(p);if(d<melhor){melhor=d;quem=b;}}
   if(!quem)continue;quem.ensureAppearance();if(BattleVehicles.enter(quem,v,'driver')){quem.ride={goal:{x:bases[1-s.team].x,z:0}};quem.lootTarget=quem.car=null;quem.jam=quem.jams=0;}
  }
 }
 // Ultimo recurso: tanque de bot entalado longe da sua vista volta para a rota.
 function destrava(g,v,b){
  if(g.player.pos.distanceTo(v.group.position)<45)return false;
  const r=rumo(g,b,1-b.team,true);if(!r)return false;const q=rumo(g,{index:0,pos:{x:r.x,y:9,z:r.z}},1-b.team,true)||r;
  const yaw=q===r||Math.hypot(q.x-r.x,q.z-r.z)<1?(b.team?-1:1)*Math.PI/2:Math.atan2(q.x-r.x,q.z-r.z),fit=BattleVehicles.groundFit(v,r.x,r.z,yaw,9,true);
  if(!fit||!BattleVehicles.footprint(v,r.x,r.z,yaw,fit.y,g.frameColliders||g.worldColliders,fit))return false;
  v.speed=0;BattleVehicles.setPose(v,r.x,r.z,yaw,fit);return true;
 }
 function setup(g){
  const frota=tamanho().frota;g.war=FZ311.territory({...config,bases,frota});g.war.frota=frota;g.war.limite=tamanho().limite;g.warDebris=[];g.warWrecks=[];g.warAlerts=[false,false];
  rotas(g);
  g.war.tick(0,[],s=>g.spawnMilitarySlot(s),s=>canSpawn(g,s));
  if(g.war.slots.some(s=>s.state!=='active'))throw Error('Não foi possível preparar os veículos do A contra B.');
  for(const [team,p] of bases.entries()){
   const ring=new THREE.Mesh(new THREE.RingGeometry(config.radius-.28,config.radius,72),new THREE.MeshBasicMaterial({color:colors[team],side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
   ring.rotation.x=-Math.PI/2;ring.position.set(p.x,p.y+.10,p.z);g.scene.add(ring);
  }
 }
 function expireWrecks(g,time){
  let changed=false;for(let i=g.warWrecks.length-1;i>=0;i--){const w=g.warWrecks[i];if(time<w.until)continue;w.group.removeFromParent();w.collider.removed=true;const j=g.worldColliders.indexOf(w.collider);if(j>=0)g.worldColliders.splice(j,1);g.warWrecks.splice(i,1);changed=true;}if(changed)prepareWorldCollisionIndex(g.worldColliders);
 }
 function tick(g,dt){
  if(!g.war||g.matchEnded)return;
  expireWrecks(g,g.war.time+dt);
  const winner=g.war.tick(dt,[g.player,...g.bots],s=>g.spawnMilitarySlot(s),s=>canSpawn(g,s));
  updateDebris(g,dt);
  if((g.war.ronda=(g.war.ronda??1.2)-dt)<=0){g.war.ronda=3;tripula(g);}
  for(const o of g.war.objectives){if(o.attackers&&!g.warAlerts[o.team]&&o.team===g.player.team)FZ2HUD.banner('POSTO INVADIDO','Inimigos no objetivo da sua equipe');g.warAlerts[o.team]=o.attackers>0;}
  const placar=g.fz2Mode?.score||[0,0],porMortes=placar.findIndex(n=>n>=g.war.limite);
  if(winner!==null||porMortes>=0){g.war.porMortes=winner===null;FZ2Modes.end((winner??porMortes)===g.player.team);}
 }
 function placePart(env,m,x,y,z,w,h,d,hp,supportOnly=false){
  const spot=env.piece(m,x,y+h/2,z,w,h,d);
  const c=env.solid(x,y,z,w,h,d,{supportOnly});
  if(hp>0)c.warStructure={hp,maxHp:hp,spot,colliders:[c],color:typeof m==='number'?m:0xa9a298,invalidate:env.invalidate};
  return c;
 }
 function makeDoor(env,x,y,z,f){
  const w=1.86,h=2.28,t=.12,hinge=x-w/2;
  const spot=env.piece(tinta(0x7a5536),x,y+h/2,z,w,h,t),closed=env.solid(x,y,z,w,h,t),open=env.solid(hinge,y,z-f*w/2,t,h,w,{removed:true});
  const st={hp:75,maxHp:75,spot,colliders:[closed,open],color:0x695442,invalidate:env.invalidate};closed.warStructure=open.warStructure=st;
  const d={x,y,z,open:false,destroyed:false,set(value){if(this.destroyed||this.open===value)return;this.open=value;closed.removed=value;open.removed=!value;spot.mat=value?env.mtx(hinge,y+h/2,z-f*w/2,w,h,t,0,f*Math.PI/2):env.mtx(x,y+h/2,z,w,h,t);env.invalidate();AudioSys.play(value?'doorOpen':'doorShut',this);},tick(){}};
  st.door=d;env.doors.push(d);return d;
 }
 // Casa modular: cada painel, janela e movel pode ser destruido.
 function casaModular(K,x,z,id){
  const {env}=K,y=9,part=(...args)=>placePart(env,...args),w=7,d=6,h=3.1,pele=K.tinted&&env.mats?.[3]?K.tinted(env.mats[3],[[0xb39c86,0x8f9a8c,0xb0a583,0x8d949c][id%4]])[0]:[0x5c4b3a,0x48554b,0x62583c,0x4d545b][id%4],telha=K.concrete?.[3]??0x3c4648;
  K.reserve(x,z,w+2,d+2);const info={x,y,z,width:w*2,depth:d*2,height:h+1,kind:'casa',storeys:1,f:1,model:id};K.buildings.push(info);env.houses.push(info);
  part(K.concrete?.[1]??0x4a4238,x,y-.10,z,w*2,.12,d*2,0,true);
  for(const f of [-1,1])for(let i=-3;i<=3;i++)if(i!==0)part(pele,x+i*2,y,z+f*d,1.99,h,.26,110);
  for(const f of [-1,1]){part(pele,x,y+2.3,z+f*d,2,.8,.26,90);makeDoor(env,x,y,z+f*d,f);}
  for(const f of [-1,1])for(let i=-2;i<=2;i++){
   const Z=z+i*2.4;
   if(i%2===0){part(pele,x+f*w,y,Z,.26,.85,2.39,75);part(pele,x+f*w,y+2.25,Z,.26,.85,2.39,75);}
   else part(pele,x+f*w,y,Z,.26,h,2.39,110);
  }
  for(const a of [-1,0,1])part(telha,x+a*4.6,y+h,z,4.65,.2,d*2+.7,165,true);
  for(const [key,X,Z,H] of [['sofa_02',-4,-3,1],['WoodenTable_01',-4,2,.7],['drawer_cabinet',4,-3,.85],['WoodenChair_01',4,2,.9]]){
   const spot=env.prop(key,x+X,y,z+Z,H,0,true);
   if(spot?.bound)spot.bound.warStructure={hp:55,maxHp:55,spot,colliders:[spot.bound],color:0x836849,invalidate:env.invalidate};
  }
  for(const [a,b] of [[0,-3],[0,3],[3,0]])env.lootSpots.push({x:x+a,y:y+.03,z:z+b});
  env.chestSpots.push({x:x-3,y:y+.04,z});
 }
 function plan(K){
  const {env}=K,t=tamanho(),y=9,L=t.lado,F=fundo(),part=(...args)=>placePart(env,...args),C=K.concrete||[0x6b6a66,0x55565a,0x74706a,0x484b4d],tijolo=K.tinted&&env.mats?.[3]?K.tinted(env.mats[3],[0x9a7a68])[0]:0x5a3f34,times=[tinta(0x2b6cb8),tinta(0xb8402f)];
  K.metal?.forEach?.((m,i)=>{m.color.setHex([0x6e3427,0x2b4c57,0x525f3d,0x8a672d,0x42494f,0x2e4c60][i%6]).convertSRGBToLinear();m.roughness=.72;m.metalness=.2;});
  const patio=C[3];
  const vago=(x,z,w,d)=>!K.occupied?.(x,z)&&Math.abs(z)-d>6.2&&Math.abs(z)+d<L;let serie=0;
  const sacos=(x,z,ry=Math.PI/2)=>K.sandbags?K.sandbags(x,z,ry):part(C[0],x,y,z,.7,.9,3.9,90);
  const jersey=(x,z,ao=false)=>{const w=ao?3.5:.62,d=ao?.62:3.5;part(C[(serie++)%2?1:3],x,y,z,w,.42,d,120);part(C[serie%2],x,y+.4,z,ao?3.5:.36,.72,ao?.36:3.5,170);};
  const tmuro=(x,z,n=1,h=2.7)=>{for(let i=0;i<n;i++){const Z=z+(i-(n-1)/2)*2.04;part(C[1],x,y,Z,.34,h,2,220);part(C[3],x,y,Z,1.1,.3,2,0);}};
  const caixa=(x,z,i,alto=1,deitado=false)=>{K.reserve(x,z,deitado?4.2:2.3,deitado?2.3:4.2);for(let k=0;k<alto;k++){const m=K.metal?.[(i+k*2)%6]??0x39464e,W=deitado?6.1:2.5,D=deitado?2.5:6.1,Y=y+k*2.62;env.piece(m,x,Y+1.3,z,W,2.6,D);for(let j=0;j<11;j++)for(const s of [-1,1])deitado?env.piece(m,x-2.7+j*.54,Y+1.3,z+s*1.28,.24,2.3,.08):env.piece(m,x+s*1.28,Y+1.3,z-2.7+j*.54,.08,2.3,.24);env.solid(x,Y,z,W+.1,2.62,D+.1);}};
  // Casamata: parede grossa, seteiras viradas para o inimigo e porta atras.
  const casamata=(x,z,s)=>{K.reserve(x,z,5,5);const m=C[1],P=(X,Y,Z,w,h,d,sup)=>{env.piece(m,x+X,y+Y+h/2,z+Z,w,h,d);env.solid(x+X,y+Y,z+Z,w,h,d,sup?{supportOnly:false}:undefined);};
   P(-s*3.6,0,0,.7,1.15,8);P(-s*3.6,1.75,0,.7,.75,8);for(const u of [-3.7,-1.25,1.25,3.7])P(-s*3.6,1.1,u,.7,.7,.7);
   for(const f of [-1,1]){P(0,0,f*3.75,6.6,1.15,.6);P(0,1.75,f*3.75,6.6,.75,.6);for(const u of [-3,0,3])P(u,1.1,f*3.75,.7,.7,.6);}
   for(const f of [-1,1])P(s*3.6,0,f*2.6,.6,2.5,2.9);env.piece(m,x,y+2.68,z,8.6,.42,9);env.solid(x,y+2.5,z,8.6,.42,9);env.chestSpots.push({x:x+s*1.6,y:y+.05,z:z+1.6});env.lootSpots.push({x,y:y+.05,z:z-1.4});};
  // ---------- muros do corredor ----------
  const passo=6.2,n=Math.ceil(F*2/passo),mold=(x,z,w,d,alt,c)=>{env.piece(C[1],x,y+alt/2,z,w,alt,d);env.solid(x,y-.4,z,w,alt+.4,d);env.piece(c,x,y+alt+.09,z,w>d?w:d*0+.8,.18,w>d?.8:d);};
  for(let i=0;i<n;i++){const x=-F+(i+.5)*(F*2/n),alt=5.2+(i%5===0?.5:0);for(const s of [-1,1]){mold(x,s*(L+2.6),F*2/n,.7,alt,x<0?times[0]:times[1]);if(i%2===0){env.piece(C[3],x,y+alt/2,s*(L+2.15),.7,alt+.3,.35);}if(i%6===3&&K.lamp)K.lamp(x,s*(L+1.4),s>0?Math.PI/2:-Math.PI/2);}}
  for(const s of [-1,1])for(let i=0;i<Math.ceil((L*2+5)/passo);i++){const q=Math.ceil((L*2+5)/passo),z=-(L+2.5)+(i+.5)*(L*2+5)/q;env.piece(C[1],s*F,y+2.6,z,.7,5.2,(L*2+5)/q);env.solid(s*F,y-.4,z,.7,5.6,(L*2+5)/q);}
  // ---------- base de cada lado ----------
  // Corredor de saida de cada tanque: nada de caixote na frente.
  const nt=t.frota.filter(k=>k==='tank').length,saida=Array.from({length:nt},(_,i)=>nt===1?-t.lado*.5:(i-(nt-1)/2)*Math.min(30,t.lado*.72));
  for(const s of [-1,1]){
   const B=s*t.meio,cor=times[s<0?0:1];
   // Posto: meia-lua de barreiras com quatro passagens.
   for(const f of [-1,1]){for(const [X,Z,W,D] of [[-s*13,f*8.2,.6,5.4],[-s*8,f*15.5,7.5,.6],[s*5,f*15.5,7.5,.6]]){part(C[0],B+X,y,Z,W,1.25,D,190);part(cor,B+X,y+1.25,Z,W,.14,D,0);}sacos(B-s*15.6,f*4.6);tmuro(B-s*19,f*(L*.42),3,2.9);tmuro(B-s*19,f*(L*.78),3,2.9);}
   // Muralha entre o posto e a area onde o time nasce: tres saidas largas.
   for(let z=-L+1.5;z<L;z+=3.02)if(Math.abs(z)>7&&Math.abs(Math.abs(z)-L*.62)>4.2){env.piece(C[1],s*(t.meio+15.5),y+1.6,z,.6,3.2,3);env.solid(s*(t.meio+15.5),y,z,.6,3.2,3);env.piece(cor,s*(t.meio+15.5),y+3.27,z,.7,.14,3);}
   for(const f of [-1,1])casamata(s*(t.meio+9),f*(L-7),s);
   // Patio dos veiculos.
   env.piece(patio,s*(t.meio+54),y+.03,0,15,.05,Math.min(L*2-6,86));env.piece(patio,s*(t.meio+82),y+.03,0,22,.05,L*2-6);
   for(let z=-L+8;z<L-6;z+=11){if(saida.some(q=>Math.abs(z*.96-q)<7.5))continue;K.crates?.(s*(t.meio+38.5),z*.96,2,env.random||Math.random);}
   for(const z of [-9,9])env.chestSpots.push({x:s*(t.meio+22),y:y+.05,z});
   for(const z of [-L+7,-12,-5,5,12,L-7])env.lootSpots.push({x:s*(t.meio+3),y:y+.05,z:z*.9});
  }
  // ---------- fileiras de cobertura, giradas 180 graus entre os lados ----------
  const ORDEM=['casa','jersey','caixas','casa','casamata','muro','casa','quintal','caixas','casa','sacos'],ultima=t.meio-27;let fila=0;
  for(let d=15;d<=ultima;d+=13.2){
   const tipo=ORDEM[fila%ORDEM.length];fila++;
   for(const s of [-1,1]){const x=s*d;let i=0;
    if(tipo==='casa'){
     // Casa mobiliada de dois andares de um lado, casa destrutivel do outro.
     const Z=s*(L-10.5);casaModular(K,x,-Z*(L>45?.74:.66),fila+(s>0?2:0));
     if(K.building){const site={x,z:Z,y,f:-s,kind:['house','house','shop'][fila%3],serial:fila*3+4,city:fila%7};K.reserve(x,Z,8.5,9);K.building(site);env.chestSpots.push({x:x-2,z:Z,y:y+.23});}
     if(L>56){casaModular(K,x,-s*(L-8.4),fila+1);if(K.building){const Q=s*17.5;K.reserve(x,Q,8.5,8);K.building({x,z:Q,y,f:s,kind:'cabin',serial:fila*5+1,city:fila%5});}}
     else sacos(x-s*2,s*(L>45?17:14));
    }
    else if(tipo==='quintal'){
     // Muros de quintal baixos em L, com arvore e entulho.
     for(let z=9.5;z<L-3;z+=9.4)for(const f of [-1,1]){const Z=f*z,X=x+(i%2?2.2:-2.2)*s;if(!vago(X,Z,2,2.6))continue;part(tijolo,X,y,Z,.3,1.5,4.6,95);if(i%2)part(tijolo,X+s*1.7,y,Z+f*2.3,3.4,1.5,.3,95);else env.prop?.('Barrel_02',X+s*1.2,y,Z+f*1.3,1.05);i++;}
    }
    else if(tipo==='jersey'){for(let z=8.8;z<L-2;z+=6.1)for(const f of [-1,1]){jersey(x+((i>>1)%2?2.6:-2.6)*s,f*z);i++;}for(const f of [-1,1])jersey(x+s*5.4,f*7.2,true);}
    else if(tipo==='sacos'){for(let z=10;z<L-3;z+=8.6)for(const f of [-1,1]){const Z=f*z,X=x+((i>>1)%2?1.8:-1.8)*s;sacos(X,Z);sacos(X+s*1.9,Z+f*2,0);i++;}}
    else if(tipo==='caixas'){for(let z=11.5;z<L-4;z+=8.8)for(const f of [-1,1]){const k=i++,Z=f*z*1;caixa(x+((k>>1)%2?2.4:-2.4)*s,Z,k+fila,(k>>1)%3===1?2:1,(k>>1)%2===1);env.lootSpots.push({x:x+s*4.6,y:y+.05,z:Z});}}
    else if(tipo==='casamata'){for(const f of [-1,1]){casamata(x,f*L*.46,s);tmuro(x-s*1.5,f*(L*.80),4,2.5);sacos(x-s*7.4,f*L*.46);}}
    else if(tipo==='muro'){for(let z=10.5;z<L-3;z+=9.2)for(const f of [-1,1]){tmuro(x+((i>>1)%2?2:-2)*s,f*z,3,(i>>1)%2?2.7:2.1);i++;}}
   }
  }
  // ---------- terra de ninguem ----------
  for(const f of [-1,1]){casamata(0,f*L*.42,f);tmuro(0,f*L*.74,5,2.6);jersey(0,f*9.2);if(K.wreck){K.wreck(f*4.6,-f*4.2,0);K.wreck(-f*6.5,f*(L-7),Math.PI/2);}K.crates?.(f*4,f*13.5,4,env.random||Math.random);}
  if(K.wreck)for(let d=34;d<t.meio-24;d+=31)for(const s of [-1,1])K.wreck(s*d,s*4.4,(d%2)*.6);
  for(let x=-t.meio+20;x<=t.meio-20;x+=14)for(const z of [-7.5,7.5])env.lootSpots.push({x,y:y+.04,z});
 }
 function structureDamage(g,c,amount){
  if(!isActive(g)||!c?.warStructure||c.removed||amount<=0)return false;
  const s=c.warStructure;s.hp=Math.max(0,s.hp-amount);
  if(s.hp===0){
   for(const collider of s.colliders||[c])collider.removed=true;
   for(const spot of s.spots||[s.spot])if(spot)spot.gone=true;if(s.door)s.door.destroyed=true;s.invalidate();
   for(const b of g.bots){b.routeTTL=0;b.doorTimer=0;if(b.exitDoor&&Math.hypot(b.exitDoor.x-(c.minX+c.maxX)/2,b.exitDoor.z-(c.minZ+c.maxZ)/2)<6)b.exitDoor=null;}
   const x=(c.minX+c.maxX)/2,y=(c.bottom+c.top)/2,z=(c.minZ+c.maxZ)/2;
   FZ2FX.impact('stone',x,y,z);FZ2FX.smoke(x,y,z,1.2);spawnParticles(x,y,z,s.color||0xaaa292,10,4);debris(g,x,y,z,s.color);AudioSys.play('break',{x,y,z});
  }
  return true;
 }
 function debris(g,x,y,z,color){
  if(!g.warDebris||g.player.pos.distanceToSquared({x,y,z})>150**2)return;
  g.warDebrisGeo??=new THREE.BoxGeometry(1,1,1);g.warDebrisMats??=new Map();
  if(!g.warDebrisMats.has(color))g.warDebrisMats.set(color,new THREE.MeshStandardMaterial({color:color||0xa9a298,roughness:1}));
  for(let i=0;i<5;i++){let item=g.warDebris.find(d=>d.life<=0);if(!item&&g.warDebris.length<72){item={mesh:new THREE.Mesh(g.warDebrisGeo,g.warDebrisMats.get(color)),vel:new THREE.Vector3()};g.scene.add(item.mesh);g.warDebris.push(item);}if(!item)break;
   item.mesh.material=g.warDebrisMats.get(color);item.mesh.position.set(x,y,z);item.mesh.scale.set(.12+Math.random()*.22,.09+Math.random()*.23,.14+Math.random()*.28);item.mesh.visible=true;item.vel.set((Math.random()-.5)*5,2+Math.random()*4,(Math.random()-.5)*5);item.life=5+Math.random()*3;}
 }
 function updateDebris(g,dt){for(const d of g.warDebris||[]){if(d.life<=0)continue;d.life-=dt;if(d.life<=0){d.mesh.visible=false;continue;}if(d.vel.lengthSq()===0)continue;d.vel.y-=12*dt;d.mesh.position.addScaledVector(d.vel,dt);d.mesh.rotation.x+=dt*1.8;d.mesh.rotation.z+=dt*2.1;const p=d.mesh.position,floor=terrainHeight(p.x,p.z)+d.mesh.scale.y*.5;if(p.y<=floor){p.y=floor;if(Math.abs(d.vel.y)>1.5){d.vel.y*=-.2;d.vel.x*=.3;d.vel.z*=.3;}else d.vel.set(0,0,0);}}}
 function blast(g,pos,damage,radius){
  if(!isActive(g))return;
  for(const c of nearbyColliders(g.worldColliders,pos.x,pos.z,radius)){
   if(c.removed||!c.warStructure)continue;
   const x=Math.max(c.minX,Math.min(c.maxX,pos.x)),y=Math.max(c.bottom,Math.min(c.top,pos.y)),z=Math.max(c.minZ,Math.min(c.maxZ,pos.z)),d=Math.hypot(x-pos.x,y-pos.y,z-pos.z);
   if(d<radius)structureDamage(g,c,damage*(1-d/radius));
  }
 }
 function markers(g){
  if(!g?.war)return [];
  const posts=g.war.objectives.map(o=>({x:o.x,y:o.y+2,z:o.z,kind:'objective',text:'Posto '+(o.team?'B':'A'),color:o.contested?'#ffd166':o.team?'#e96f5e':'#65aaff'}));
  for(const s of g.war.slots){if(s.state!=='active'||s.vehicle?.destroyed||s.vehicle?.driver||s.team!==g.player.team)continue;const p=s.vehicle.group.position;if(g.player.vehicleId>=0||Math.hypot(p.x-g.player.pos.x,p.z-g.player.pos.z)>55)continue;posts.push({x:p.x,y:p.y+2,z:p.z,kind:'vehicle',text:s.kind==='tank'?'Tanque':s.kind==='jet'?'Jato':'Helicóptero',color:'#87dca2'});}return posts;
 }
 function status(g){
  const w=g.war;if(!w)return null;if(typeof FZ2HUD!=='undefined')return null; // o placar proprio ja mostra tudo
  const a=w.objectives[0],b=w.objectives[1],alive=team=>[g.player,...g.bots].filter(e=>e.alive&&e.team===team).length;
  const text='A '+alive(0)+' × '+alive(1)+' B   ·   Posto A '+Math.floor(a.progress*100)+'%'+(a.contested?' (contestado)':'')+' · Posto B '+Math.floor(b.progress*100)+'%'+(b.contested?' (contestado)':'');
  return {text,left:FZ2Modes.clock(w.time)};
 }
 return {destrava,esmagavel,rumo,get malha(){return malha},TAMANHOS,tamanho,escolhe,prepara,nasce,fundo,get escolhido(){return escolhido},bases,config,expireWrecks,isActive,slotPose,canSpawn,setup,tick,plan,structureDamage,blast,markers,status};
})();
