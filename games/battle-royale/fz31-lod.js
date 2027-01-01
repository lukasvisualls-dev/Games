/* FORTZONE 3.1 · versoes leves dos soldados.
 *
 * Cada soldado tem 200 mil triangulos e era desenhado tres vezes (corpo,
 * contorno e sombra) a qualquer distancia. Aqui o mesmo modelo ganha indices
 * reduzidos: os vertices, a pele e a textura continuam os mesmos na placa de
 * video, so diminui a lista de triangulos. O nivel e escolhido pelo tamanho na
 * tela e os ossos so sao refeitos quando a pose muda. */
const FZ31LOD=(()=>{
 const PARTES=['Torso','Legs','Face','Hair'],prontos=new WeakMap();
 // Junta vertices da mesma celula (posicao, dobra da textura e lado da face).
 function reduz(g,celula,uvPasso){
  const p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal,idx=g.index,N=p.count,rep=new Uint32Array(N),mapa=new Map();
  for(let i=0;i<N;i++){
   const a=Math.round(p.getX(i)/celula)+512,b=Math.round(p.getY(i)/celula)+64,c=Math.round(p.getZ(i)/celula)+512,x=n.getX(i),y=n.getY(i),z=n.getZ(i),ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z);
   const lado=ax>=ay&&ax>=az?(x>0?0:1):ay>=az?(y>0?2:3):(z>0?4:5),q=u?Math.floor(u.getX(i)/uvPasso)*61+Math.floor(u.getY(i)/uvPasso):0;
   const k=a+':'+b+':'+c+':'+lado+':'+q;let r=mapa.get(k);if(r===undefined)mapa.set(k,r=i);rep[i]=r;
  }
  const saida=[],vistos=new Set();
  for(let i=0;i<idx.count;i+=3){const a=rep[idx.getX(i)],b=rep[idx.getX(i+1)],c=rep[idx.getX(i+2)];if(a===b||b===c||a===c)continue;const m=Math.min(a,b,c),M=Math.max(a,b,c),k=m*N*4+M+(a+b+c-m-M)/N;if(vistos.has(k))continue;vistos.add(k);saida.push(a,b,c);}
  const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(new THREE.BufferAttribute(N>65535?new Uint32Array(saida):new Uint16Array(saida),1));
  if(!g.boundingSphere)g.computeBoundingSphere();o.boundingSphere=g.boundingSphere.clone();o.boundingBox=g.boundingBox?.clone()||null;o.name=g.name+' leve';o.userData.sharedBattleGeometry=true;return o;
 }
 const CELULAS={Torso:[.0048,.012,.028],Legs:[.0048,.012,.028],Face:[.0026,.007,.016],Hair:[.0042,.011,.024]},PASSO={Face:[1e6,1e6,1e6]};
 function niveis(nome,g){let r=prontos.get(g);if(!r){r=[.06,.14,.4].map((u,i)=>reduz(g,CELULAS[nome][i],PASSO[nome]?.[i]||u));prontos.set(g,r);}return r;}
 function prepara(char){
  if(!char?.pilot||!char.model)return null;if(char.fzLOD)return char.fzLOD;
  const L=[];for(const nome of PARTES){const m=char.model.getObjectByName(nome),o=char.model.getObjectByName(nome+' outline');if(!m?.geometry?.index)return null;L.push({m,o,n:niveis(nome,m.geometry),cheia:m.geometry,som:m.castShadow});}
  const ossos=[];char.model.traverse(q=>{if(q.isSkinnedMesh&&q.skeleton&&!ossos.includes(q.skeleton))ossos.push(q.skeleton);});
  // O esqueleto so e recalculado quando a pose foi atualizada.
  for(const s of ossos){const refaz=s.update.bind(s);s.fzNovo=true;s.update=()=>{if(s.fzNovo){s.fzNovo=char.fzSempre!==false;refaz();}};}
  return char.fzLOD={L,ossos,nivel:-1};
 }
 // 0 perto (contorno e sombra), 1 medio, 2 longe (sem contorno nem sombra).
 function nivel(char,n){const d=prepara(char);if(!d||d.nivel===n)return;d.nivel=n;for(const q of d.L){q.m.geometry=q.n[n];if(q.o){q.o.geometry=q.n[Math.max(1,n)];q.o.fzLonge=n>=2;}q.m.castShadow=q.som&&n<2;}}
 function contornos(char){const d=char.fzLOD;if(!d)return;for(const q of d.L)if(q.o)q.o.visible=q.m.visible&&!q.o.fzLonge;}
 // Guarda a pose no quadro em que ela mudou e congela os demais.
 // Entre uma pose e outra o corpo desliza com a posicao real (so a translacao).
 function congela(bot,mudou){const d=bot.char?.fzLOD;if(!d)return;bot.char.fzSempre=false;bot.mesh.matrixWorldAutoUpdate=mudou;const p=bot.mesh.position;
  if(mudou||!d.malhas){for(const s of d.ossos)s.fzNovo=true;d.malhas=[];bot.mesh.traverseVisible(o=>{if(o.isMesh)d.malhas.push(o);});(d.em??=new THREE.Vector3()).copy(p);bot.mesh.matrixWorldAutoUpdate=true;return;}
  const x=p.x-d.em.x,y=p.y-d.em.y,z=p.z-d.em.z;if(x*x+y*y+z*z<1e-7)return;d.em.copy(p);for(const o of d.malhas){const e=o.matrixWorld.elements;e[12]+=x;e[13]+=y;e[14]+=z;}}
 // Rodizio: quantos soldados mudam de pose por quadro, os de perto sempre.
 let quadro=0,ativos=0,contados=0;
 function novoQuadro(){quadro++;ativos=contados;contados=0;}
 function vez(bot,d2){if(bot.foraDaVista)return true;contados++;return d2<11*11||(bot.index+quadro)%Math.max(1,Math.ceil(ativos/11))===0;}
 function solta(bot){const c=bot.char;if(c)c.fzSempre=true;if(c?.fzLOD)for(const s of c.fzLOD.ossos)s.fzNovo=true;bot.mesh.matrixWorldAutoUpdate=true;}
 return {prepara,nivel,contornos,congela,solta,novoQuadro,vez,reduz};
})();
