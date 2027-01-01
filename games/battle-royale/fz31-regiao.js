/* A Costa tem 32 km de lado; deserto, gelo e ilhas, 3,2 km. Cada partida acontece numa regiao povoada:
 * zona, aviao, pousos, veiculos e mapa ficam enquadrados ali. */
const FZ31Regiao=(()=>{
 const R=1700,LISTA=[['Vale do Mel',-1600,400],['Campos do Leste',2000,-800],['Cidade do Aço',11200,-400],['Ribeira do Sul',800,2000],['Nova Aurora',-6800,-12700],['Vila dos Arcos',6400,-8800]];
 let atual=null,ultima=-1;
 // Rivais usam sempre a primeira, para os dois computadores montarem o mesmo jogo.
 function escolhe(mapa,modo,opcoes){
  atual=null;FZ31Cena.limpa();if(mapa!=='costa'&&HALF_WORLD<1000||opcoes?.training||modo?.arena||modo?.openWorld||modo?.extract)return null;
  if(mapa!=='costa'){
   // Em volta das vilas com mais vizinhas.
   const T=FortzoneCoast.layout().towns.map(t=>({nome:t.name||'',x:Math.round(t.x),z:Math.round(t.z),n:FortzoneCoast.layout().towns.filter(q=>Math.hypot(q.x-t.x,q.z-t.z)<760).length})).filter(t=>Math.max(Math.abs(t.x),Math.abs(t.z))<HALF_WORLD-500).sort((a,b)=>b.n-a.n);
   if(!T.length)return null;const t=T[opcoes?.rivalStage?0:Math.floor(Math.random()*Math.min(4,T.length))];return atual={nome:t.nome,x:t.x,z:t.z,r:820};
  }
  let i=0;if(!opcoes?.rivalStage){do i=Math.floor(Math.random()*LISTA.length);while(i===ultima);ultima=i;}
  const [nome,x,z]=LISTA[i];return atual={nome,x,z,r:R};
 }
 const raio=()=>atual?atual.r*1.04:HALF_WORLD*Math.SQRT2+15;
 // Cerca de 17 minutos no total, sempre fechando.
 function fases(){
  const b=atual?atual.r:Math.min(HALF_WORLD,2400);
  return [[150,150,.66,.4],[120,120,.38,.9],[90,90,.2,1.8],[60,75,.075,3.5],[45,60,0,6]].map(([wait,shrink,k,dps])=>({wait,shrink,radius:Math.round(b*k),dps}));
 }
 const dentro=(x,z,folga=0)=>!atual||Math.hypot(x-atual.x,z-atual.z)<atual.r-folga;
 // Onde nascem os carros: nas cidades ou, na Costa, ao longo das ruas da regiao.
 function paradas(){
  if(!atual)return [...CITIES.entries()];const P=[];
  for(const {a,b} of MAP_ROADS){const x=(a.x+b.x)/2,z=(a.z+b.z)/2;if(P.length>21)break;if(!dentro(x,z,150)||arenaMeshHeight(x,z)<1||P.some(p=>Math.hypot(p.x-x,p.z-z)<atual.r*.176))continue;P.push({x,z,r:40,type:['town','village','harbor','military'][P.length%4]});}
  // Nos estacionamentos da regiao tambem ficam carros prontos para dirigir.
  for(const v of FZ31Cena.vagas.filter(v=>dentro(v.x,v.z,40)).slice(0,8))P.push({x:v.x,z:v.z,r:20,type:'town'});
  return P.map((p,i)=>[26+i,p]);
 }
 return {escolhe,paradas,raio,fases,dentro,LISTA,get atual(){return atual},get x(){return atual?.x||0},get z(){return atual?.z||0},
  get meio(){return atual?atual.r*1.5:HALF_WORLD},get lado(){return this.meio*2}};
})();
