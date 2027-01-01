/* FORTZONE 3.1 · tracado das estradas e lotes de beira de pista.
 * So geometria, sem desenho. As pistas ligavam as vilas em linha reta, uma
 * passava por cima da outra e o caminho entre duas vilas era vazio. Aqui:
 *  - malha(): toda vila fica ligada, duas pistas so se encontram em vila ou em
 *    cruzamento, as curvas sao suaves e desviam dos morros;
 *  - solda(): uma pista nova que encosta de lado em outra termina nela;
 *  - lotes(): terrenos planos ao longo da pista para casa, galpao e barreira. */
const FZ31Estradas=(()=>{
 'use strict';
 const semente=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function encontro(a,b,c,d){
  const ux=b.x-a.x,uz=b.z-a.z,vx=d.x-c.x,vz=d.z-c.z,k=ux*vz-uz*vx;if(Math.abs(k)<1e-9)return null;
  const t=((c.x-a.x)*vz-(c.z-a.z)*vx)/k,s=((c.x-a.x)*uz-(c.z-a.z)*ux)/k;
  return t>=0&&t<=1&&s>=0&&s<=1?{t,s,x:a.x+ux*t,z:a.z+uz*t}:null;
 }
 const cruza=(P,Q,perto=3)=>{for(let i=1;i<P.length;i++)for(let j=1;j<Q.length;j++){const e=encontro(P[i-1],P[i],Q[j-1],Q[j]);if(e&&![P[0],P.at(-1)].some(n=>(n===Q[0]||n===Q.at(-1))&&dist(n,e)<perto))return e;}return null;};
 function pertoDe(p,Q){let m={d:Infinity};for(let j=1;j<Q.length;j++){const a=Q[j-1],b=Q[j],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),x=a.x+dx*t,z=a.z+dz*t,d=Math.hypot(p.x-x,p.z-z);if(d<m.d)m={d,x,z,dx,dz};}return m;}
 // Trechos prontos para o jogo, com a normal media nas emendas da curva.
 function trechos(P,kind){
  const R=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len>.1)R.push({a,b,dx,dz,len,kind});}
  const n=(a,b)=>{const x=a.dz/a.len+b.dz/b.len,z=-a.dx/a.len-b.dx/b.len,k=Math.hypot(x,z)||1;return [x/k,z/k];};
  R.forEach((r,i)=>{r.n0=n(R[i-1]||r,r);r.n1=n(r,R[i+1]||r);});return R;
 }
 function caminho(a,b,{curva=.07,desvia=[],r}){
  const L=dist(a,b),n=Math.max(2,Math.ceil(L/38)),ux=(b.x-a.x)/L,uz=(b.z-a.z)/L,amp=Math.min(L*curva,46)*(r()<.5?-1:1),fase=.8+r()*1.3,P=[];
  for(let i=0;i<=n;i++){const f=i/n,w=amp*Math.sin(Math.PI*f)**2*(.6+.7*Math.sin(f*Math.PI*2*fase));P.push({x:a.x+ux*L*f-uz*w,z:a.z+uz*L*f+ux*w});}
  P[0]=a;P[n]=b;
  const obst=desvia.filter(o=>dist(o,a)>o.r+8&&dist(o,b)>o.r+8);
  if(obst.length)for(let k=0;k<90;k++){
   for(let i=1;i<n;i++)for(const o of obst){const dx=P[i].x-o.x,dz=P[i].z-o.z,d=Math.hypot(dx,dz)||1;if(d<o.r){P[i].x+=dx/d*(o.r-d)*.6;P[i].z+=dz/d*(o.r-d)*.6;}}
   if(k<82)for(let i=1;i<n;i++){P[i].x+=((P[i-1].x+P[i+1].x)/2-P[i].x)*.5;P[i].z+=((P[i-1].z+P[i+1].z)/2-P[i].z)*.5;}
  }
  return P;
 }
 function malha(nos,{desvia=[],seed=7,curva=.07,max=1e9,angulo=42,pode=()=>true,kind='rodovia'}={}){
  const r=semente(seed),E=[];
  for(let i=0;i<nos.length;i++)for(let j=i+1;j<nos.length;j++){
   const a=nos[i],b=nos[j],d=dist(a,b);if(!pode(a,b,d))continue;
   if(nos.some((c,k)=>k!==i&&k!==j&&dist(a,c)**2+dist(b,c)**2<d*d))continue;
   E.push({a,b,i,j,d});
  }
  E.sort((p,q)=>p.d-q.d);
  const pai=nos.map((_,i)=>i),raiz=i=>pai[i]===i?i:pai[i]=raiz(pai[i]);
  for(const e of E){const a=raiz(e.i),b=raiz(e.j);if(a!==b){pai[a]=b;e.base=true;}}
  const vai=(n,e)=>{const o=e.a===n?e.b:e.a;return Math.atan2(o.z-n.z,o.x-n.x);},folga=(e,f)=>[e.a,e.b].every(n=>n!==f.a&&n!==f.b||Math.abs(Math.atan2(Math.sin(vai(n,e)-vai(n,f)),Math.cos(vai(n,e)-vai(n,f))))>angulo*Math.PI/180);
  const linhas=[],feitas=[];
  for(const e of [...E.filter(e=>e.base),...E.filter(e=>!e.base)]){
   if(!e.base&&(e.d>max||!feitas.every(f=>folga(e,f))))continue;
   let P=null;for(const c of [curva,curva*.4,0]){const q=caminho(e.a,e.b,{curva:c,desvia,r});if(!linhas.some(l=>cruza(q,l))){P=q;break;}}
   if(!P){if(!e.base)continue;P=[e.a,e.b];}
   linhas.push(P);feitas.push(e);
  }
  return {linhas,roads:linhas.flatMap(P=>trechos(P,kind))};
 }
 /* Pista nova contra as que ja existem. Encosto raso (as duas quase paralelas)
    vira entroncamento; cruzamento aberto continua sendo cruzamento. */
 function solda(P,feitas,{longe=26,livre=150}={}){
  const a=P[0],b=P.at(-1),caixa=Q=>Q.caixa??={x0:Math.min(...Q.map(p=>p.x))-60,x1:Math.max(...Q.map(p=>p.x))+60,z0:Math.min(...Q.map(p=>p.z))-60,z1:Math.max(...Q.map(p=>p.z))+60},m=caixa(P);
  const viz=feitas.filter(Q=>{const c=caixa(Q);return c.x0<m.x1&&c.x1>m.x0&&c.z0<m.z1&&c.z1>m.z0;});
  const toque=(i)=>{const p=P[i];if(dist(p,a)<livre||dist(p,b)<livre)return null;const g=P[Math.min(P.length-1,i+1)],h=P[Math.max(0,i-1)],ux=g.x-h.x,uz=g.z-h.z,ul=Math.hypot(ux,uz)||1;
   for(const Q of viz){const q=pertoDe(p,Q);if(q.d<longe){const ql=Math.hypot(q.dx,q.dz)||1,raso=Math.abs((ux*q.dx+uz*q.dz)/(ul*ql))>.80;if(raso)return {x:q.x,z:q.z};}}return null;};
  let i=0,j=P.length-1,A=null,B=null;for(;i<P.length;i++)if(A=toque(i))break;if(!A)return [P];
  for(;j>i;j--)if(B=toque(j))break;
  const out=[];if(i>0)out.push([...P.slice(0,i),A]);if(B&&j<P.length-1)out.push([B,...P.slice(j+1)]);else if(!B&&i<P.length-1)out.push([A,...P.slice(i+1)]);
  return out;
 }
 function indice(L,raio){
  const C=72,m=new Map(),k=(i,j)=>i+4096*j;for(const l of L){const R=raio(l);for(let i=Math.floor((l.x-R)/C);i<=Math.floor((l.x+R)/C);i++)for(let j=Math.floor((l.z-R)/C);j<=Math.floor((l.z+R)/C);j++){const q=k(i,j);if(!m.has(q))m.set(q,[]);m.get(q).push(l);}}
  return (x,z)=>m.get(k(Math.floor(x/C),Math.floor(z/C)))||[];
 }
 function lotes(linhas,{passo=88,seed=11,vilas=[],raio=17,recuo=23,serve=()=>true,max=260}={}){
  const r=semente(seed),L=[],seg=linhas.flatMap(P=>P.slice(1).map((b,i)=>[P[i],b])),perto=(x,z)=>{let m=Infinity;for(const s of seg)m=Math.min(m,pertoDe({x,z},s).d);return m;};
  for(const P of linhas){let anda=passo*.5,lado=r()<.5?-1:1;
   for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],d=dist(a,b);while(anda<=d){
     const f=anda/d,ux=(b.x-a.x)/d,uz=(b.z-a.z)/d,px=a.x+(b.x-a.x)*f,pz=a.z+(b.z-a.z)*f;anda+=passo*(.75+r()*.5);
     for(const s of [lado,-lado]){const q=recuo+r()*7,x=px-uz*q*s,z=pz+ux*q*s;
      if(vilas.some(t=>Math.hypot(t.x-x,t.z-z)<(t.flat||80)+raio+6)||L.some(l=>Math.hypot(l.x-x,l.z-z)<raio*2+5)||perto(x,z)<recuo-1.5||!serve(x,z))continue;
      L.push({x,z,raio,f:Math.sign(pz-z)||1,lado:Math.sign(px-x)||1,px,pz,sorte:r(),i:L.length});break;}
     lado=-lado;
     if(L.length>=max)return L;
    }anda-=d;}
  }
  return L;
 }
 // Encosta o terreno no nivel do lote; `fade` e a rampa de volta ao morro.
 // Terrenos longe da pista: sitios, galpoes e postos no meio do mapa.
 function interior(L,{linhas,vilas,metade,seed=5,passo=94,max=330,serve=()=>true}){
  const r=semente(seed),T=[],trs=linhas.flatMap(P=>P.slice(1).map((b,i)=>({a:P[i],b})));
  const pista=(x,z)=>{let m=1e9;for(const {a,b} of trs){if(Math.min(a.x,b.x)>x+60||Math.max(a.x,b.x)<x-60||Math.min(a.z,b.z)>z+60||Math.max(a.z,b.z)<z-60)continue;const u=b.x-a.x,v=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a.x-u*t,z-a.z-v*t));}return m;};
  for(let i=0,x=-metade;x<metade;x+=passo,i++)for(let z=-metade+(i%2)*passo/2;z<metade;z+=passo)for(let k=0;k<4;k++){
   const p={x:Math.round(x+(r()-.5)*passo*.6),z:Math.round(z+(r()-.5)*passo*.6)};
   if(Math.abs(p.x)>metade||Math.abs(p.z)>metade||pista(p.x,p.z)<42||vilas.some(t=>dist(t,p)<(t.flat||60)+38)||L.some(l=>dist(l,p)<62)||T.some(l=>dist(l,p)<62)||!serve(p.x,p.z))continue;
   T.push({x:p.x,z:p.z,raio:15,f:r()<.5?-1:1,dentro:true});break;
  }
  while(T.length>max)T.splice(Math.floor(r()*T.length),1);L.push(...T);return T.length;
 }
 function assenta(L,fade=20){const em=indice(L,l=>l.raio+fade);return (x,z,y)=>{for(const l of em(x,z)){const d=Math.hypot(l.x-x,l.z-z);if(d>=l.raio+fade)continue;let t=Math.max(0,(d-l.raio)/fade);t=t*t*(3-2*t);y=l.y+(y-l.y)*t;}return y;};}
 /* Ultimo passo da altura: a rampa das estradas inclinava os lotes de novo.
  * O nivel sai do proprio terreno ja rampado, no centro do lote. */
 function nivela(L,base,fade=12){const em=indice(L,l=>l.raio+fade);return (x,z,y)=>{for(const l of em(x,z)){const d=Math.hypot(l.x-x,l.z-z);if(d>=l.raio+fade)continue;l.fim??=base(l.x,l.z);let t=Math.max(0,(d-l.raio)/fade);t=t*t*(3-2*t);y=l.fim+(y-l.fim)*t;}return y;};}
 // Vilas novas, espalhadas onde sobra espaco.
 function espalha(n,{metade,seed=3,vilas,livre=330,serve=()=>true}){
  const r=semente(seed),out=[];for(let k=0;k<9000&&out.length<n;k++){const p={x:Math.round((r()*2-1)*metade),z:Math.round((r()*2-1)*metade)},min=livre*(1-.35*Math.min(1,k/7000));if([...vilas,...out].some(t=>dist(t,p)<min)||!serve(p.x,p.z))continue;out.push(p);}return out;
 }
 function auditoria(roads){let n=0;const ponta=(p,r)=>dist(p,r.a)<1.5||dist(p,r.b)<1.5;for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++){const e=encontro(roads[i].a,roads[i].b,roads[j].a,roads[j].b);if(e&&!ponta(e,roads[i])&&!ponta(e,roads[j]))n++;}return n;}
 return {malha,solda,trechos,lotes,interior,assenta,nivela,espalha,auditoria,caminho,semente,dist};
})();
if(typeof module!=='undefined')module.exports=FZ31Estradas;
