/* FORTZONE 2.5 · aquecimento da partida.
 *
 * O jogo rodava a 60 FPS com engasgos soltos: 3,6 s e 1,3 s no aviao e de 85 a
 * 244 ms correndo pelo mapa. O perfil mostrou sempre a mesma coisa -- o
 * navegador montando shader e subindo textura na primeira vez que cada
 * material entrava na tela. Nada disso depende do jogador, entao da para fazer
 * tudo com a tela de carregamento aberta: um representante de cada material e
 * desenhado aqui, em lotes, com a mesma luz, sombra e alvo da partida. */
const FZ2Aquece=(()=>{
 const respira=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
 // Um boneco de cada operador e uma arma de cada tipo: sao os que nasciam
 // no meio do combate, com textura de 2048 e tudo.
 function amostras(){
  const g=new THREE.Group();g.name='fz2-aquece';
  const poe=f=>{try{const o=f();if(o)g.add(o);}catch(e){console.warn('Aquecimento',e);}};
  for(const t of WEAPON_TYPES)poe(()=>buildGunMesh(makeWeapon(t.id,RARITIES[0])));
  // Uma arma pintada basta: todas as estampas usam o mesmo shader.
  poe(()=>buildGunMesh(makeWeapon('fuzil',RARITIES[0]),'selva'));
  return g;
 }
 function chaves(o){
  const lista=Array.isArray(o.material)?o.material:[o.material];
  return lista.filter(Boolean).map(m=>[m.uuid,o.isInstancedMesh?1:0,o.instanceColor?1:0,o.isSkinnedMesh?1:0,o.receiveShadow?1:0,o.castShadow?1:0,o.geometry?.attributes?.color?1:0].join());
 }
 // Compilar em fila custava 100 ms por shader. Aqui todos sao disparados de uma
 // vez, sem perguntar nada ao driver (perguntar e o que trava), e a tela espera
 // os processos dele terminarem. Os materiais sao soltos em seguida: o que fica
 // e o binario no cache, e a montagem de verdade, logo depois, sai pronta.
 async function adianta(scene,fila,aviso,mochila){
  const gl=renderer.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile');
  if(!ext)return;
  const criados=[],liga=gl.linkProgram,pergunta=gl.getProgramParameter,apaga=gl.deleteProgram;
  const alvo=renderer.getRenderTarget(),tom=renderer.toneMapping;
  try{
   gl.linkProgram=function(p){criados.push(p);return liga.call(gl,p);};
   gl.deleteProgram=()=>{};
   gl.getProgramParameter=function(p,q){return q===gl.ACTIVE_UNIFORMS||q===gl.ACTIVE_ATTRIBUTES?0:pergunta.call(gl,p,q);};
   const destino=FZ2Render.alvo();
   renderer.toneMapping=destino?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
   renderer.setRenderTarget(destino);renderer.compile(scene,camera);
   // A mochila desenha com outra luz e outro alvo: sao shaders a mais, na mesma leva.
   if(mochila){renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(mochila.alvo);for(const s of mochila.cenas)renderer.compile(s,mochila.cam);}
   const materiais=new Set();
   for(const s of [scene,...(mochila?.cenas||[])])s.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materiais.add(m);});
   for(const m of materiais)m.dispose();
  }finally{
   gl.linkProgram=liga;gl.getProgramParameter=pergunta;gl.deleteProgram=apaga;
   renderer.setRenderTarget(alvo);renderer.toneMapping=tom;
  }
  const limite=performance.now()+20000;
  let faltam=criados.length;
  while(faltam&&performance.now()<limite){
   faltam=criados.filter(p=>!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR)).length;
   aviso('Preparando gráficos '+Math.round((1-faltam/criados.length)*40)+'%');
   await respira();
  }
  for(const p of criados)gl.deleteProgram(p);
  api.adiantados=criados.length;
 }
 async function rodar(aviso=()=>{},sinal){
  if(!game?.scene)return;
  const scene=game.scene,p=game.player,t0=performance.now();
  const etapas=[],marca=n=>etapas.push(n+' '+Math.round(performance.now()-t0));
  const extra=amostras();scene.add(extra);marca('armas');
  // Um bot detalhado por operador, para esqueleto, pele e roupa ja subirem.
  const vistos=new Set();
  for(const b of game.bots){
   if(b.wild||b.detailedCharacter||vistos.has(b.characterId))continue;
   vistos.add(b.characterId);orcamento.resta=1;
   try{b.ensureAppearance();}catch(e){console.warn('Aquecimento',e);}
   await respira();sinal?.throwIfAborted();
  }
  marca('bonecos');
  // Luzes que nasciam no primeiro tiro, na lanterna e no farol.
  try{FZ2FX.update(0);FZ2HUD.lanterna();BattleVehicles.farol(p.pos);}catch(e){console.warn('Aquecimento',e);}
  // Maos em primeira pessoa: nasciam no quadro do pouso.
  const fase=p.phase;
  try{p.phase='playing';updateCamera(0);updateFirstPersonView(0);}catch(e){console.warn('Aquecimento',e);}
  p.phase=fase;
  try{BattleEvents.render(0);updateCamera(0);}catch(e){console.warn('Aquecimento',e);}
  FortzoneSettings.applyScene(scene);
  let mochila=null;try{mochila=BattleInventoryArt.aquece(p);}catch(e){console.warn('Aquecimento',e);}
  if(game.fpView)game.fpView.group.visible=true;

  const vistas=new Set(),fila=[],guarda=[];
  scene.traverse(o=>{
   guarda.push([o,o.visible,o.frustumCulled]);
   if(!(o.isMesh||o.isSprite||o.isPoints||o.isLine)||!o.material)return;
   const k=chaves(o);if(k.every(x=>vistas.has(x)))return;
   k.forEach(x=>vistas.add(x));fila.push(o);
  });
  // So as luzes acesas de verdade: o numero de luzes entra na chave do shader,
  // e com uma a mais todos nasciam de novo no primeiro quadro da partida.
  const luzes=new Set();
  scene.traverseVisible(o=>{if(o.isLight)for(let a=o;a;a=a.parent)luzes.add(a);});
  await adianta(scene,fila,aviso,mochila);sinal?.throwIfAborted();
  marca('shaders');
  try{mochila?.desenha();}catch(e){console.warn('Aquecimento',e);}marca('mochila');
  const sombra=renderer.shadowMap.autoUpdate;
  const devolve=()=>{for(const [o,v,f] of guarda){o.visible=v;o.frustumCulled=f;}renderer.shadowMap.autoUpdate=sombra;};
  const LOTE=20;
  try{
   for(let i=0;i<fila.length;i+=LOTE){
    const mostra=new Set(luzes);
    for(const o of fila.slice(i,i+LOTE)){for(let a=o;a;a=a.parent)mostra.add(a);o.frustumCulled=false;}
    mostra.add(scene);
    for(const [o] of guarda)o.visible=mostra.has(o);
    const sol=game.events?.sun;if(sol?.castShadow)sol.shadow.needsUpdate=true;
    FZ2Render.render(scene,camera,16);
    aviso('Preparando gráficos '+Math.min(99,40+Math.round((i+LOTE)/fila.length*60))+'%');
    await respira();sinal?.throwIfAborted();
   }
  }finally{
   devolve();scene.remove(extra);
   if(game?.fpView)game.fpView.group.visible=false;
  }
  api.ultimo={etapas,materiais:fila.length,ms:Math.round(performance.now()-t0),programas:renderer.info.programs.length};
 }
 const api={rodar,ultimo:null};
 return api;
})();
window.FZ2Aquece=FZ2Aquece;
