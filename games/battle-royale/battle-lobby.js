(()=>{
 const status=document.getElementById('assetStatus'),play=document.getElementById('playBtn'),menu=document.getElementById('menu');let pref=battlePreferences(),busy=false,preview=null,mode="solo",tab="home",loaded=false;
 const save=()=>{try{localStorage.setItem('br3d_setup',JSON.stringify({...pref,characterId:AnimePilot.id,styleSavedAt:Date.now()}));}catch{status.textContent='Seleção aplicada; não foi possível salvá-la neste aparelho.';}};
 const wardrobe=FortzoneWardrobe.mount(pref,()=>{save();kitSync();wardrobe.sync();showCharacter();});
 const editor=FortzoneEditor.mount(pref,appearance=>{
  if(tab==='characters'&&preview?.character){preview.character.setCosmetics({...pref,appearance});preview.dirty=true;}
 },save);
 const cosmeticPreview=document.getElementById('cosmeticPreview'),previewClip=document.getElementById('previewClip'),previewClipLabel=document.getElementById('previewClipLabel');
 for(const [kind,name] of [['helmet','Capacete'],['vest','Colete'],['backpack','Mochila']])for(let level=1;level<=3;level++)document.getElementById('equipmentPreviewOptions').append(new Option(name+' '+level,'gear:'+kind+':'+level));
 const paint=document.getElementById('arsenalPaint'),swatches=[...paint.querySelectorAll('input')];
 previewClip.onchange=()=>showCharacter();
 for(const input of swatches)input.onchange=()=>{pref.weaponPaint=swatches.map(el=>el.value.slice(1)).join('');save();showCharacter();};
 paint.querySelector('button').onclick=()=>{
  pref.weaponPaint='';pref.weaponSkin='original';
  document.getElementById('weaponSkin').value='original';
  save();showCharacter();
 };
 for(const key of ['weaponSkin','gliderSkin','vehicleSkin']){const sel=document.getElementById(key);for(const [id,p] of Object.entries(BATTLE_COSMETIC_PALETTES))sel.add(new Option(p.name,id));sel.value=pref[key];sel.onchange=()=>{if(!FZ2Progress.unlocked(sel.value)){sel.value=pref[key];return;}pref[key]=battleCosmeticId(sel.value);if(key==='weaponSkin')pref.weaponPaint='';save();showCharacter();};}
 const kitSync=OperatorKit.mount(pref,()=>{cosmeticPreview.value='character';save();kitSync();wardrobe.sync();showCharacter();});
 const emoteChoice=document.getElementById('emoteChoice'),motionChoice=document.getElementById('previewMotion');
 for(const [key,label] of [['signal','Apontar'],['halt','Alto'],['rally','Venha'],['flex','Abrir e fechar as mãos']]){
  for(const sel of [emoteChoice,motionChoice])sel.add(new Option(label,key));
 }
 function syncActor(){
  const external=!!OperatorKit.models[pref.characterId];
  for(const sel of [emoteChoice,motionChoice])for(const option of sel.options)if(['signal','halt','rally','flex'].includes(option.value))option.hidden=option.disabled=!external;
  if(!external&&['signal','halt','rally','flex'].includes(pref.emote))pref.emote='wave';
  emoteChoice.value=pref.emote;motionChoice.value='idle';kitSync();wardrobe.sync();
 }
 syncActor();
 emoteChoice.value=pref.emote;emoteChoice.onchange=()=>{pref.emote=emoteChoice.value;save();document.getElementById('previewMotion').value=pref.emote;};
 cosmeticPreview.onchange=()=>showCharacter();
 const cameraSelect=document.getElementById('lobbyCamera'),sens=document.getElementById('lobbySensitivity');
 const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
 const write=(key,value)=>{try{localStorage.setItem(key,String(value))}catch{}};
 cameraSelect.value='first';sens.value=Math.max(25,Math.min(200,Number(read('br3d_sensitivity','100'))||100));
 const sensitivityOutput=document.getElementById('lobbySensitivityValue');sensitivityOutput.textContent=sens.value+'%';
 cameraSelect.addEventListener('change',()=>write('br3d_camera',cameraSelect.value));
 sens.addEventListener('input',()=>{sensitivityOutput.textContent=sens.value+'%';write('br3d_sensitivity',sens.value);});
 function refreshPlay(){play.disabled=!window.MatchLoad?.busy&&(busy||!loaded);document.getElementById('customPlay').disabled=busy||!loaded;}
 function setTab(next){
  if(tab==='characters'&&next!==tab)document.getElementById('fzEditor').open=false;
  if(window.MatchLoad?.busy&&next!=='home')return;
  tab=next;wardrobe.setActive(next==='characters'&&loaded);menu.dataset.lobbyTab=next;menu.scrollTop=0;menu.scrollLeft=0;document.querySelectorAll('[data-lobby-panel]').forEach(p=>p.hidden=p.dataset.lobbyPanel!==next);
  menu.querySelector('.lobbyNav [data-lobby-tab="home"]').hidden=next==='home';
  const slot=next==='home'?document.getElementById('lobbyStatusSlot'):next==='characters'?document.getElementById('wardrobeStatusSlot'):document.querySelector('[data-lobby-panel="'+next+'"]');if(slot&&status.parentElement!==slot)slot.prepend(status);
  document.querySelectorAll('.lobbyNav [data-lobby-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lobbyTab===next)));
  // A aba do vestiario serve a tres botoes (Inventario, Arsenal, Garagem);
  // qual deles esta aberto quem anota e view(), ali embaixo.
  const nav=document.getElementById('fzNav');
  const aqui=next!=='characters'?next:(nav.dataset.aba||'characters');
  nav.querySelectorAll('button').forEach(b=>{
   const atual=!!b.dataset.nav&&b.dataset.nav===aqui;
   b.classList.toggle('fzActive',atual);
   if(atual)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  document.getElementById(next==='characters'?'lobbyPreviewCharacters':'lobbyPreviewHome').append(document.getElementById('characterPreview'));
  if(next==='profile')BattleProfile.refresh();if(next==='rewards')renderRewards();if(next==='characters')syncWorkspace();
  if(preview)showCharacter();
  if(next!=='settings')window.captureBind=null;
 }
 menu.addEventListener('click',e=>{
  /* 2.4.8: o proprio #menu leva data-lobby-tab, porque setTab escreve nele
     a aba aberta. Entao o closest() de qualquer clique dentro do lobby
     chegava no #menu e, com o vestiario aberto, disparava view('character').
     Resultado: clicar em Arsenal ou Garagem abria a area certa e, no mesmo
     clique, era jogado de volta para Inventario. O #menu e a moldura, nao um
     botao. */
  const b=e.target.closest('[data-lobby-tab],[data-lobby-mode]');if(!b||b===menu)return;
  if(b.dataset.lobbyTab==='characters')view('character');else if(b.dataset.lobbyTab)setTab(b.dataset.lobbyTab);
  else{mode=b.dataset.lobbyMode;if(mode==='duo'&&window.fzMatchMode==='training')modeButtons.normal.click();window.fzTeam=mode;document.querySelectorAll('[data-lobby-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lobbyMode===mode)));document.getElementById('lobbyModeHint').hidden=mode!=='duo';refreshPlay();}
 });
 // Shortcuts reuse the wardrobe renderer, saved cosmetics and map controls.
 const bar=document.createElement('div');bar.id='fzNav';let workspace='character';
 menu.querySelector('.lobbyHeader').insertBefore(bar,menu.querySelector('.lobbyHeaderActions'));
 // 2.4.8: cada botao da barra de cima diz a que aba pertence. Antes a aba
 // acesa era descoberta comparando o TEXTO do botao com uma lista de nomes
 // ('Jogar', 'Arsenal', 'Garagem'...), que quebra calado assim que alguem
 // renomeia um botao ou traduz a tela. O data-nav e a mesma informacao dita
 // uma vez, no lugar onde o botao nasce.
 function action(root,name,fn,aba){const b=document.createElement('button');b.type='button';b.textContent=name;
  if(aba)b.dataset.nav=aba;b.onclick=fn;root.append(b);return b;}
 function view(id){
  workspace=id==='weapon'||id.startsWith('preview:')?'weapon':id==='glider'?'glider':id==='character'||id.startsWith('gear:')?'character':'vehicle';cosmeticPreview.value=id;
  // Guarda aqui qual dos tres botoes do vestiario esta aberto. Tentei ler da
  // propria prevista, mas ela e um <select>: atribuir um valor que nao e
  // opcao dela ('weapon') deixa value vazio, e Arsenal e Garagem acendiam
  // Inventario. Esta e a unica funcao que muda de area, entao e aqui que a
  // resposta existe.
  document.getElementById('fzNav').dataset.aba=workspace==='weapon'?'arsenal':workspace==='vehicle'?'garagem':'characters';
  setTab('characters');
  document.querySelector('.wardrobeOptions').scrollTop=0;
 }
 action(bar,'Jogar',()=>setTab('home'),'home');
 action(bar,'Inventário',()=>{field24='actors';options.classList.remove('full24');view('character')},'characters');
 action(bar,'Modos',()=>{setTab('home');FZ2ModePicker.open();});
 action(bar,'Arsenal',()=>view('weapon'),'arsenal');
 action(bar,'Missões',()=>FZ2Progress.open('missoes'));
 action(bar,'Estatísticas',()=>FZ2Progress.open('estatisticas'));
 action(bar,'Perfil',()=>setTab('profile'),'profile');
 action(bar,'Garagem',()=>view('sedan25'),'garagem');
 const rewards=document.createElement('section');rewards.className='lobbyContent fz22Rewards';rewards.dataset.lobbyPanel='rewards';rewards.hidden=true;
 rewards.innerHTML='<div class="fz22RewardIntro"><h1>Caixas de operação</h1><p>Ganhe uma caixa gratuita por partida concluída. As recompensas são cosméticas.</p><div class="fz22Crate" aria-hidden="true"><i></i><i></i><b>FZ</b></div><h2 id="fz22CrateCount"></h2><button class="lobbyConfirm" id="fz22OpenCrate">ABRIR CAIXA</button><p role="status" id="fz22RewardMessage"></p></div><div><h2>Minha coleção</h2><div id="fz22RewardCollection"></div></div>';menu.append(rewards);
 function renderRewards(){document.getElementById('fz22CrateCount').textContent=FZ2Progress.crates()+' caixas disponíveis';document.getElementById('fz22OpenCrate').disabled=!FZ2Progress.crates();const grid=document.getElementById('fz22RewardCollection');grid.replaceChildren(...FZ2Progress.crateIds.map(id=>{const card=document.createElement('article'),p=BATTLE_COSMETIC_PALETTES[id];card.innerHTML='<span style="--a:#'+p.body.toString(16).padStart(6,'0')+';--b:#'+p.detail.toString(16).padStart(6,'0')+'"></span><strong>'+p.name+'</strong><small>'+(FZ2Progress.unlocked(id)?'Liberado':'Não coletado')+'</small>';return card;}));}
 document.getElementById('fz22OpenCrate').onclick=()=>{const loot=FZ2Progress.claimCrate();if(!loot)return;rewards.querySelector('.fz22Crate').animate?.([{transform:'scale(1)'},{transform:'scale(1.1) rotate(-3deg)'},{transform:'scale(1)'}],{duration:450});document.getElementById('fz22RewardMessage').textContent='Recebido: '+loot;renderRewards();};
 action(bar,'Caixas',()=>setTab('rewards'),'rewards');
 const friends=document.createElement('section');friends.className='lobbyContent';friends.dataset.lobbyPanel='friends';friends.hidden=true;
 friends.innerHTML='<h2>AMIGOS · RIVAIS</h2><article class="lobbyCard"><h3>Jogar com amigo</h3><p>Um jogador abre a lista de amigos e envia o convite. O outro aceita no JARVIS. Não enviem dois convites.</p><p role="status"></p></article>';
 menu.append(friends);
 const social=action(menu.querySelector('[data-lobby-panel=home]'),'Amigos',()=>{friends.hidden=!friends.hidden;social.setAttribute('aria-expanded',String(!friends.hidden));});
 social.id='social23';friends.id='friends23';social.setAttribute('aria-controls',friends.id);
 if(window.parent!==window)action(friends,'Voltar ao JARVIS para receber convite',()=>{
   try{const back=window.parent.document.querySelector('button[aria-label="Voltar para JARVIS GAMES"]');if(!back)throw Error();back.click()}catch{message.textContent='Volte à Central de Jogos e aceite o convite recebido.'}
 });
 action(friends,'Fechar',()=>{setTab('home');social.setAttribute('aria-expanded','false');social.focus()});
 if(window.parent===window)action(friends,'Jogar em duas janelas',()=>{setTab('home');document.querySelector('[data-lobby-mode=duo]').click();play.click()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!friends.hidden&&!menu.classList.contains('hidden'))friends.querySelector(':scope > button').click()});

 document.getElementById('lobbyNews').onclick=()=>{setTab('profile');const news=document.getElementById('releaseNews');news.open=true;news.scrollIntoView({block:'center'});};
 document.getElementById('lobbyCoins').onclick=()=>view('character');
 const connection=navigator.connection;
 const network=()=>document.getElementById('lineTime').textContent=connection?.rtt?'≈ '+connection.rtt+' ms':'LOCAL';
 network();connection?.addEventListener('change',network);
 window.addEventListener('jarvis-battle-coins-change',()=>{if(game?.player)document.querySelector('#lobbyCoins span').textContent=(game.player.nCoinCollected||0).toLocaleString('pt-BR');});
 const message=friends.querySelector('[role=status]');
 action(friends.querySelector('article'),'Abrir lista de amigos',()=>{if(window.top===window){message.textContent='A lista online exige a central JARVIS Games. Para testar neste navegador, use duas janelas.';return;}
  try{
   const host=window.parent.document,back=host.querySelector('button[aria-label="Voltar para JARVIS GAMES"]');
   if(!back)throw Error();
   const Observer=window.parent.MutationObserver;
   const observer=new Observer(()=>{
    const title=[...host.querySelectorAll('h2')].find(h=>/^FORTZONE\b/i.test(h.textContent.trim()));
    const invite=[...(title?.parentElement.querySelectorAll('button')||[])].find(b=>b.textContent.trim()==='Jogar com amigo');
    if(invite){observer.disconnect();invite.click();}
   });
   observer.observe(host.body,{childList:true,subtree:true});window.parent.setTimeout(()=>observer.disconnect(),8000);back.click();
  }catch{message.textContent='Na central JARVIS Games, selecione FORTZONE e depois Jogar com amigo.';}
 });
 const modeBar=document.createElement('div');modeBar.className='fzMatchModes';const modeActions=document.querySelector('.lobbyActions');modeBar.id='gameModes';document.querySelector('[data-lobby-panel=home]').prepend(modeBar);
 const modeButtons={};
 for(const [id,label] of [['normal','Normal'],['ranked','Ranqueado'],['arcade','Arcade'],['training','Treinamento'],['custom','Personalizado']]){const b=action(modeBar,label,()=>{window.fzMatchMode=id;Object.entries(modeButtons).forEach(([name,button])=>button.setAttribute('aria-pressed',String(name===id)));if(id==='custom'){setTab('maps');document.getElementById('customRules').open=true;}else if(id==='training')document.querySelector('[data-lobby-mode=solo]').click();});b.dataset.mode=id;if(id==='training')b.id='eventTraining';b.setAttribute('aria-pressed',String(id==='normal'));modeButtons[id]=b;}
 window.fzMatchMode='normal';
 const teamBar=document.querySelector('.lobbyModes');for(const [id,count] of [['solo',1],['duo',2]]){const b=teamBar.querySelector('[data-lobby-mode="'+id+'"]');b.querySelector('svg').outerHTML='<svg class="lobbyActionIcon" viewBox="0 0 48 30" aria-hidden="true">'+Array.from({length:count},(_,i)=>'<g transform="translate('+(24+(i-(count-1)/2)*19)+' 0)" fill="currentColor"><circle cy="8" r="6.6"/><path d="M-10 28v-6q0-4 7-6h6q7 2 7 6v6z"/></g>').join('')+'</svg>';}
 const perspectives=document.createElement('div');perspectives.id='perspectives';perspectives.className='fzMatchModes';modeActions.prepend(perspectives);
 perspectives.textContent='1ª PESSOA';perspectives.hidden=true;
 const rankBox=document.createElement('details');rankBox.id='division23';
 modeActions.insertBefore(rankBox,perspectives);
 function refreshDivision(){
 const rp=BattleEvents.rank(),steps=[0,700,1500,2500,4000,6000,8500,12000],next=steps.find(x=>x>rp);
 rankBox.innerHTML='<summary>'+BattleEvents.rankName(rp)+' · '+rp+' RP</summary><p>Ranqueada local · Solo</p><progress max="'+(next||12000)+'" value="'+rp+'"></progress><p>'+(next?'Faltam '+(next-rp)+' RP para '+BattleEvents.rankName(next):'Divisão máxima')+'</p>'+steps.map(x=>'<div>'+BattleEvents.rankName(x)+' <b>'+x+' RP</b></div>').join('')+'<p>+10 por eliminação. Vitória +100, top 10 +40, demais +5.</p>';
 }
 refreshDivision();rankBox.hidden=true;
 modeBar.addEventListener('click',()=>{rankBox.hidden=window.fzMatchMode!=='ranked';if(!rankBox.hidden){teamBar.querySelector('[data-lobby-mode=solo]').click();refreshDivision();}});
 teamBar.addEventListener('click',()=>{if(window.fzTeam==='duo'&&window.fzMatchMode==='ranked')modeButtons.normal.click()});
 const shortcuts=document.createElement('div');shortcuts.className='fzShortcuts';
 document.querySelector('.wardrobeOptions').prepend(shortcuts);
 for(const [id,label] of [['character','Trajes'],['weapon','Armas'],['glider','Paraquedas'],['sedan25','Sedã'],['offroad25','4x4']]){
  action(shortcuts,label,()=>view(id));
 }
 const options=document.querySelector('.wardrobeOptions'),stage=document.querySelector('.wardrobePreview');
 const panel=options.closest('.characterPanel'),catalog=document.createElement('div');catalog.id='fz22Catalog';catalog.innerHTML='<h2 id="fz22CatalogTitle"></h2><input id="fz22Search" placeholder="Buscar modelo" aria-label="Buscar modelo"><div id="fz22CatalogItems"></div>';options.insertBefore(catalog,document.getElementById('cosmeticChoices'));
 const tools=document.createElement('div');tools.className='fz22StageTools';for(const child of [...stage.children])if(child.id!=='lobbyPreviewCharacters')tools.append(child);stage.append(tools);
 const help=document.createElement('small');help.className='fz22StageHint';help.textContent='Arraste para girar · role para aproximar';stage.append(help);
 for(const entry of WEAPON_TYPES)document.getElementById('weaponPreviewOptions').append(new Option(entry.name,'preview:'+entry.id));
 const vehicleGroup=document.createElement('optgroup');vehicleGroup.label='Garagem';for(const [id,name] of BattleVehicles.roster)if(!['sedan25','offroad25'].includes(id))vehicleGroup.append(new Option(name,id));cosmeticPreview.append(vehicleGroup);
 const sections=[['character','Trajes'],['weapon','Armas'],['glider','Paraquedas'],['vehicle','Veículos']];const gearnav=document.createElement('div');gearnav.id='fz22GearNav';for(const [id,label] of [['all','Trajes'],['gear','Equipamentos'],['face','Rosto']])action(gearnav,label,()=>{panel.dataset.wardrobePage=id;gearnav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===label)));if(id==='face')document.getElementById('fzEditor').open=true;});options.insertBefore(gearnav,document.getElementById('characterChoices'));panel.dataset.wardrobePage='all';
 function drawCatalog(){const q=document.getElementById('fz22Search').value.toLowerCase(),items=document.getElementById('fz22CatalogItems');const rows=workspace==='weapon'?WEAPON_TYPES.map(w=>['preview:'+w.id,w.name]):workspace==='vehicle'?BattleVehicles.roster.map(([id,name])=>[id,name]):[['glider','Paraquedas de operação']];items.replaceChildren(...rows.filter(([,name])=>name.toLowerCase().includes(q)).map(([id,name])=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(cosmeticPreview.value===id));b.onclick=()=>{cosmeticPreview.value=id;drawCatalog();showCharacter();};return b;}));}
 const finishes=document.createElement('div');finishes.id='finishes23';catalog.after(finishes);
 function fillFinishes(){
  finishes.replaceChildren();finishes.hidden=workspace==='character';if(finishes.hidden)return;
  const sel=document.getElementById(workspace==='weapon'?'weaponSkin':workspace==='vehicle'?'vehicleSkin':'gliderSkin');
  for(const [id,pal] of Object.entries(BATTLE_COSMETIC_PALETTES)){
   const b=action(finishes,pal.name,()=>{sel.value=id;sel.dispatchEvent(new Event('change'));fillFinishes()});
   b.disabled=!FZ2Progress.unlocked(id);b.setAttribute('aria-pressed',String(sel.value===id));
   const color=n=>'#'+n.toString(16).padStart(6,'0');
   b.style.setProperty('--a',color(workspace==='vehicle'?pal.vehicle:pal.body));b.style.setProperty('--b',color(pal.detail));
  }
 }
 for(const key of ['weaponSkin','gliderSkin','vehicleSkin'])document.getElementById(key).addEventListener('change',fillFinishes);
 const cabinet=document.createElement('section');cabinet.id='cabinet24';options.prepend(cabinet);
 const rail=document.createElement('nav'),shelf=document.createElement('div'),tiles=document.createElement('div'),chips=document.createElement('div'),caption=document.createElement('strong');
 tiles.className='tiles24';chips.className='chips24';shelf.append(caption,tiles,chips);cabinet.append(rail,shelf);
 let field24='sets',generation24=0;
 const pages24=[['actors','Personagens'],['music','Músicas'],['sets','Conjuntos'],['hair','Cabelo'],['eyes','Olhos'],['shirt','Blusas'],['pants','Calças'],['headwear','Cabeça'],['boots','Calçados'],['gloves','Luvas'],['mask','Máscaras'],['skin','Aparência'],['weapon','Armas'],['vehicle','Veículos'],['glider','Paraquedas'],['gear','Equipamento']];
 const hex24=n=>'#'+Number(n).toString(16).padStart(6,'0');
 // 2.5: cada peca aparece como e de fato, fotografada no corpo (assets/trajes).
 const foto25=(b,campo,valor)=>{const img=new Image();img.alt='';img.loading='lazy';img.className='traje25';const icone=b.firstChild;img.onerror=()=>img.replaceWith(icone);img.src='assets/trajes/'+campo+'-'+(valor||'original').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.webp';icone.replaceWith(img);return b;};
 function cabinetDraw(){
  const version=++generation24,oldScroll=tiles.scrollTop,oldChips=chips.scrollTop;
  if(workspace!=='character')field24=workspace;
  else if(['weapon','vehicle','glider'].includes(field24))field24='sets';
  rail.replaceChildren();tiles.classList.toggle('actorGrid',field24==='actors');tiles.replaceChildren();chips.replaceChildren();
  const special=workspace!=='character';
  for(const [k,title] of pages24){
   const btn=action(rail,title,()=>{field24=k;tiles.scrollTop=0;chips.scrollTop=0;options.classList.remove('full24');view(({weapon:'weapon',vehicle:'sedan25',glider:'glider'})[k]||'character');});
   btn.setAttribute('aria-pressed',String(k===field24));
  }
  action(rail,options.classList.contains('full24')?'Voltar':'Avançado',()=>{options.classList.toggle('full24');cabinetDraw()});
  if(field24==='music'){caption.textContent='MÚSICA DO MENU';AudioSys.musicPanel(tiles);return;}
  caption.textContent=field24==='actors'?'PERSONAGEM E CÂMERA':pages24.find(x=>x[0]===field24)[1].toUpperCase()+'   /   '+(special?'ESCOLHA O MODELO E A SKIN':'CLIQUE PARA EQUIPAR');
  const tile=(name,on,fn,a=0x647386,d=0xe8c777)=>{
   const b=action(tiles,name,()=>{fn();cabinetDraw()});b.setAttribute('aria-pressed',String(on));b.title=name;
   const art=document.createElement('i');art.className='art24 '+field24;art.style.setProperty('--a',hex24(a));art.style.setProperty('--b',hex24(d));b.prepend(art);return b;
  };
  if(special){
   const skin=pref[workspace+'Skin']||'original',models=workspace==='vehicle'?BattleVehicles.roster:workspace==='weapon'?WEAPON_TYPES.map(w=>['preview:'+w.id,w.name]):[['glider','Paraquedas']];
   const pending=[];
   for(const [id,name] of models){
    const b=tile(name,id===cosmeticPreview.value||(id==='preview:fuzil'&&cosmeticPreview.value==='weapon'),()=>{cosmeticPreview.value=id;showCharacter()});
    pending.push(async()=>{const url=await BattleInventoryArt.catalog24(id,skin);if(version===generation24){const img=new Image();img.alt='';img.src=url;b.firstChild.replaceWith(img)}});
   }
   async function pump(){if(generation24!==version||!pending.length||tab!=='characters')return;try{await pending.shift()()}catch(err){console.warn('Miniatura',err)}requestAnimationFrame(pump)}
   requestAnimationFrame(pump);
   for(const b of finishes.children){
    const c=action(chips,b.textContent,()=>{b.click();cabinetDraw()});c.style.cssText=b.style.cssText;c.disabled=b.disabled;c.setAttribute('aria-pressed',b.getAttribute('aria-pressed'));if(c.disabled)c.title='Desbloqueie nas caixas ou por nível';
   }
  }else if(field24==='sets'){
   const apply=patch=>{Object.assign(pref,patch);save();showCharacter()};
   const coat=action(chips,pref.pilotCoat?'Retirar casaco branco':'Vestir casaco branco',()=>{apply({pilotCoat:!pref.pilotCoat});cabinetDraw()});
   coat.style.cssText='grid-column:1/-1;width:100%;min-height:40px;color:white;background:#29394a';
   for(const [name,h,t,l,b,g,c] of [['Piloto',0,0,0,0,0,true],['Aurora',2,1,2,3,2,false],['Oceano',1,2,1,4,4,false],['Neblina',3,3,4,2,0,true],['Trilha',4,4,3,1,3,false]]){
    const patch={pilot_hair:h,pilot_shirt:t,pilot_pants:l,pilot_boots:b,pilot_gloves:g,pilotCoat:c};
    tile(name,Object.keys(patch).every(k=>pref[k]===patch[k]),()=>apply(patch),PilotStyle.catalog.shirt[t][1],PilotStyle.catalog.pants[l][1]);
   }
  }else if((pref.characterId===AnimePilot.id&&PilotStyle.catalog[field24])||['skin','eyes','hair'].includes(field24)){
   const k=field24==='actors'?'skin':field24,key='pilot_'+k;
   PilotStyle.catalog[k].forEach(([name,color],i)=>{
    const card=tile(name,pref[key]===i,()=>{pref[key]=i;save();showCharacter()},color,color);
    card.dataset.stylePart=k;
   });
  }else if(field24==='actors'){
   for(const b of document.querySelectorAll('#characterChoices button,#animePilotPerspective button')){
     
     const card=tile(b.textContent,b.getAttribute('aria-pressed')==='true',()=>b.click());card.disabled=b.disabled;
     if(b.dataset.characterId){
       const mark=document.createElement('strong');mark.textContent='01';
       mark.style.cssText='display:block;font-size:1.35em;color:#ffca48;margin-bottom:.45em';card.firstChild.replaceWith(mark);
     }
     if(b.parentElement===pilotPerspective){
       card.classList.add('cameraCard');const tag=document.createElement('strong');tag.textContent=b.dataset.perspective==='first'?'1ª':'3ª';
       tag.style.cssText='display:block;font-size:1.65em;color:#ffca48;margin-bottom:.35em';card.firstChild.replaceWith(tag);
     }
   }
  }else if(field24==='gear'){
   for(const k of ['helmet','vest','backpack'])for(let i=1;i<=3;i++){
    const val='gear:'+k+':'+i,b=tile(({helmet:'Capacete',vest:'Colete',backpack:'Mochila'})[k]+' '+i,cosmeticPreview.value===val,()=>{if(![...cosmeticPreview.options].some(o=>o.value===val))cosmeticPreview.add(new Option(b.textContent,val));cosmeticPreview.value=val;showCharacter()});
    const img=new Image();img.alt='';img.src=BattleInventoryArt.thumbnail(k,i,fortzoneGearSkin(pref,k,i));b.firstChild.replaceWith(img);
   }
   action(chips,'Editar equipamento',()=>{options.classList.add('full24');gearnav.children[1].click();cabinetDraw()});
  }else{
   kitSync();const s=options.querySelector('select[data-field="'+field24+'"]');
   for(const o of s.options)foto25(tile(o.textContent,s.value===o.value,()=>{s.value=o.value;s.dispatchEvent(new Event('change'))},...(OperatorKit.get(field24,o.value)?.colors||[])),field24,o.value);
  }
  tiles.scrollTop=oldScroll;chips.scrollTop=oldChips;
 }
 function syncWorkspace(){fillFinishes();cabinetDraw();panel.dataset.workspace=workspace;options.querySelector('h2').textContent=workspace==='weapon'?'ARSENAL':workspace==='vehicle'?'GARAGEM':workspace==='glider'?'PARAQUEDAS':'VESTIÁRIO';options.querySelector('h1').textContent=workspace==='weapon'?'Selecione uma arma':workspace==='vehicle'?'Seus veículos':workspace==='glider'?'Personalize a queda':'Seu personagem';catalog.hidden=workspace==='character';document.getElementById('fz22CatalogTitle').textContent=workspace==='vehicle'?'Modelos disponíveis':'Coleção';document.getElementById('fz22Search').value='';drawCatalog();shortcuts.querySelectorAll('button').forEach(b=>b.classList.toggle('fzActive',b.textContent===({character:'Trajes',weapon:'Armas',vehicle:'Carro',glider:'Paraquedas'}[workspace])));}
 document.getElementById('fz22Search').oninput=drawCatalog;
 cosmeticPreview.onchange=()=>{const id=cosmeticPreview.value;const next=id==='weapon'||id.startsWith('preview:')?'weapon':id==='glider'?'glider':id==='character'||id.startsWith('gear:')?'character':'vehicle';if(next!==workspace){workspace=next;syncWorkspace();}else drawCatalog();showCharacter();};
 const modes=document.createElement('div');modes.className='fzShortcuts';
 document.getElementById('mapChoices').before(modes);
 action(modes,'Solo',()=>{document.querySelector('[data-lobby-mode="solo"]').click();setTab('home');});
 action(modes,'Rivais',()=>{document.querySelector('[data-lobby-mode="duo"]').click();setTab('friends');});
 action(modes,'Personalizada',()=>{const rules=document.getElementById('customRules');rules.open=true;rules.scrollIntoView({block:'nearest'});});
 action(modes,'Treinamento',()=>{setTab('home');document.getElementById('eventTraining').click();});
 document.getElementById('lobbyModeHint').textContent='Rivais • Um jogador convida e o outro aceita no JARVIS.';
 const mapIds=Object.keys(BATTLE_MAPS);
 const rotateMap=delta=>{
  if(busy||window.MatchLoad.busy)return;
  const id=mapIds[(mapIds.indexOf(pref.mapId)+delta+mapIds.length)%mapIds.length];
  document.querySelector('[data-map-id="'+id+'"]').click();
 };
 document.getElementById('prevMap').onclick=()=>rotateMap(-1);
 document.getElementById('nextMap').onclick=document.getElementById('lobbyMapArt').onclick=()=>rotateMap(1);

 /* 2.5: o cartao do mapa mostra o mapa -- foto tirada dentro do jogo. */
 function mapArtURL(id){return 'assets/mapas/'+id+'.webp';}
 function mapThumbnail(id){const safe=Object.hasOwn(BATTLE_MAPS,id)?id:'costa';return '<img src="'+mapArtURL(safe)+'" alt="'+BATTLE_MAPS[safe].name+'" decoding="async">';}
 function backdrop24(){menu.style.setProperty('--scene24','url(assets/hangar.webp)')}










 const atalhos25=document.createElement('div');atalhos25.id='atalhos25';
 atalhos25.innerHTML='<small>Operador</small>';atalhos25.append(document.getElementById('lobbyCharacterName'));
 action(atalhos25,'Trajes',()=>document.querySelector('#fzNav button:nth-child(2)').click());action(atalhos25,'Armas',()=>view('weapon'));action(atalhos25,'Veículos',()=>view('sedan25'));atalhos25.append(social);
 menu.querySelector('.cinematicLobby').append(atalhos25);
 backdrop24();
 const pilotPerspective=document.createElement('div');pilotPerspective.className='kiqVariants';pilotPerspective.id='animePilotPerspective';pilotPerspective.hidden=true;
 pilotPerspective.setAttribute('role','group');pilotPerspective.setAttribute('aria-label','Perspectiva da Anime Pilot');
 document.getElementById('characterChoices').after(pilotPerspective);
 for(const [id,label]of [['first','Primeira pessoa'],['third','Terceira pessoa']]){
  const b=document.createElement('button');b.type='button';b.dataset.perspective=id;b.textContent=label;
  b.onclick=()=>{AnimePilot.setPreference(id);selected();showCharacter();};pilotPerspective.append(b);
 }
 const pilotClips=document.createElement('label');pilotClips.className='lobbyCamera';pilotClips.hidden=true;pilotClips.textContent='Testar animação ';const clipSelect=document.createElement('select');clipSelect.id='animePilotClip';
 for(const [key,label]of [['Idle_Loop','Parada'],['Stroll_Loop','Passeio'],['Walk_Loop','Caminhar'],['Trot_Loop','Trote'],['Jog_Loop','Corrida leve'],['Run_Loop','Corrida'],['Sprint_Loop','Sprint'],['Jump_Start','Salto'],['Jump_Land','Aterrissagem'],['Dash','Arranque'],['Shot','Disparo'],['Guard','Defesa'],['Helm_Loop','Postura de comando'],['Idle_Glove','Ajustar luva'],['Idle_Look','Olhar ao redor']])clipSelect.add(new Option(label,key));
 for(const [k,label] of Object.entries(PilotMotion.titles))clipSelect.add(new Option(label,'extra:'+k));pilotClips.append(clipSelect);motionChoice.parentElement.after(pilotClips);
 const selected=()=>{
  const pilot=pref.characterId===AnimePilot.id;pilotClips.hidden=!pilot;motionChoice.parentElement.hidden=pilot;emoteChoice.parentElement.hidden=pilot;
  document.getElementById('fortzoneWardrobe').hidden=pilot;document.getElementById('fzEditor').hidden=pilot;
  pilotPerspective.hidden=false;
  for(const b of pilotPerspective.children)b.setAttribute('aria-pressed',String(b.dataset.perspective===AnimePilot.preference()));
  

  document.querySelectorAll('[data-map-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapId===pref.mapId)));document.querySelectorAll('[data-character-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.characterId===pref.characterId)));const map=BATTLE_MAPS[pref.mapId];document.getElementById('mapDots').replaceChildren(...mapIds.map(id=>{const dot=document.createElement('i');dot.classList.toggle('current',id===pref.mapId);return dot;}));const art=document.getElementById('lobbyMapArt');art.className='mapArt map-'+pref.mapId;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());document.getElementById('lobbyMapName').textContent=map.name;backdrop24();document.getElementById('lobbyMapSize').textContent=map.size>=1000?(map.size/1000)+' × '+(map.size/1000)+' km':map.size+' × '+map.size+' m';document.getElementById('lobbyCharacterName').textContent=BATTLE_CHARACTERS[pref.characterId].name;BattleProfile.applyBackground();};
 for(const [id,map]of Object.entries(BATTLE_MAPS)){
  const b=document.createElement('button');b.type='button';b.className='mapCard';b.dataset.mapId=id;
  const art=document.createElement('div');art.className='mapArt map-'+id;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());
  const title=document.createElement('strong');title.textContent=map.name;const detail=document.createElement('span');detail.textContent=map.description;b.append(art,title,detail);document.getElementById('mapChoices').append(b);
  b.addEventListener('click',async()=>{if(busy)return;busy=true;refreshPlay();status.textContent=id==='serra'?'Carregando os cenários e a vegetação locais…':'Preparando mapa…';
   try{if(tab!=='home')await FortzoneCoast.load();pref.mapId=id;save();selected();status.textContent=BattleAssets.error||map.name+' · '+(map.bots??BATTLE_BOTS)+' adversários · seleção salva';}
   catch(e){status.textContent='Falha ao carregar os cenários. Tente novamente ou selecione outro mapa.';console.warn(e);}finally{busy=false;refreshPlay();}
  });
 }
 for(const [slot,c]of Object.entries(BATTLE_CHARACTERS)){

  const id=slot;
  const b=document.createElement('button');b.type='button';b.className='characterChoice';b.dataset.characterId=id;b.textContent=c.name;b.title=c.description;document.getElementById('characterChoices').append(b);

   b.addEventListener('click',()=>{const id=slot;if(id===AnimePilot.id&&!AnimePilot.ready){status.textContent='Anime Pilot: modelo original ainda não instalado.';return;}
   cosmeticPreview.value='character';editor.reset();syncActor();save();selected();showCharacter();status.textContent=BATTLE_CHARACTERS[id].description+' · seleção salva';});
 }
 let previewRevision=0;
 async function showCharacter(){
  if(!preview)return;const rev=++previewRevision;preview.dirty=true;
  const selectedSight=previewClip.value;paint.hidden=previewClipLabel.hidden=true;previewClip.replaceChildren();if(preview.asset){preview.scene.remove(preview.asset);disposeScene(preview.asset);preview.asset=null;}if(preview.character){const old=preview.character;preview.scene.remove(old.group);disposeScene(old.group);preview.character=null;}
  if(tab!=='home'&&tab!=='characters')return;
  const choice=tab==='characters'?cosmeticPreview.value:'character';
  if(choice!=='character'){let asset;try{
   if(choice.startsWith('gear:')){const [,kind,level]=choice.split(':');asset=kind==='backpack'?buildBackpackMesh(Number(level),fortzoneGearSkin(pref,kind,Number(level))):buildArmorMesh(makeArmor(kind,Number(level)),fortzoneGearSkin(pref,kind,Number(level)));}
   else if(choice.startsWith('preview:')||choice==='weapon'){
    const w=makeWeapon(choice==='weapon'?'fuzil':choice.slice(8),RARITIES[0]);
    const choices=opticIDs.filter(id=>validParts(w,attachmentBit(id)));
    previewClip.add(new Option(integralSight[w.typeId]?'Integrada · '+integralSight[w.typeId]+'×':'Padrão',''));
    for(const id of choices)previewClip.add(new Option(ARMORY_PARTS[id],id));
    previewClip.value=choices.includes(selectedSight)?selectedSight:'';
    previewClipLabel.hidden=!choices.length&&!integralSight[w.typeId];
    w.attachments=attachmentBit(previewClip.value);paint.hidden=false;
    const palette=BATTLE_COSMETIC_PALETTES[battleCosmeticId(pref.weaponSkin)];
    const body=pref.weaponSkin==='original'?ARMORY.get(w.typeId).finish:palette.body;
    swatches.forEach((e,i)=>{e.value='#'+(pref.weaponPaint?pref.weaponPaint.slice(i*6,i*6+6):[body,palette.detail,palette.body][i].toString(16).padStart(6,'0'));});
    asset=buildGunMesh(w,pref.weaponSkin,true,pref.weaponPaint);asset.rotation.y=Math.PI/2;
   }
   else asset=choice==='glider'?makeGlider(0x3fa7ff,pref.gliderSkin):await BattleVehicles.previewVehicle(choice,pref.vehicleSkin);
  }catch(e){console.warn(e);status.textContent='Não foi possível carregar a prévia 3D.';return;}if(rev!==previewRevision){disposeScene(asset);return;}
  const b=new THREE.Box3().setFromObject(asset),center=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),wrapper=new THREE.Group(),pivot=new THREE.Group();pivot.position.copy(center).multiplyScalar(-1);pivot.add(asset);wrapper.add(pivot);wrapper.scale.setScalar(2.15/Math.max(.1,size.x,size.y,size.z));wrapper.position.y=1.05;preview.scene.add(wrapper);preview.asset=wrapper;
  return;}
  const c=buildImportedCharacter(pref.characterId);preview.character=c;c.setCosmetics?.(tab==='characters'?{...pref,appearance:editor.profile()}:pref);if(tab==='characters')for(const k of FORTZONE_GEAR_KINDS)attachCharacterEquipment(c,k,wardrobe.previewLevels[k],pref);c.group.rotation.y=-.28;if(!c.pilot)c.gunMount.add(buildGunMesh(makeWeapon('fuzil',RARITIES[0]),pref.weaponSkin));preview.scene.add(c.group);
 }
 window.BattleMenu={home(){setTab('home');},refreshPlay,rivals(){setTab('friends');friends.hidden=false;social.setAttribute('aria-expanded','true');message.textContent='Se você recebeu o convite, aceite o aviso do JARVIS.';},invite(){friends.querySelector('article button').click();},ready(){
  if(!battleBridgeCompatible()){play.disabled=true;status.textContent='Atualize o JARVIS para 2.1.276 para jogar com a nova carteira de moedas.';return;}
  for(const el of document.querySelectorAll('[data-character-id]'))el.disabled=!BattleAssets.realism[el.dataset.characterId];loaded=!!BattleAssets.realism[pref.characterId];menu.dataset.ready=String(loaded);wardrobe.setActive(tab==='characters'&&loaded);refreshPlay();if(!loaded){status.textContent='Modelos realistas indisponíveis. Reinstale somente o jogo pelo catálogo.';return;}status.textContent=BattleAssets.error||'Pronto · escolhas salvas neste aparelho';selected();
  if(preview)return;const cv=document.getElementById('characterPreview'),r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(260,290,false);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,260/290,.1,30);cam.position.set(2.6,1.65,4.9);cam.lookAt(0,1.09,0);const fill=new THREE.HemisphereLight(0xffe2c0,0x3c2f22,.62),light=new THREE.DirectionalLight(0xffd9b0,1.75),edge=new THREE.DirectionalLight(0xffa640,3.1);{const E=new THREE.Scene(),wall=(c,x,y,z,s)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(s,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(...c)}));o.position.set(x,y,z);E.add(o);};E.background=new THREE.Color(.055,.045,.036);wall([9,5.4,2.4],5,4,-2,1);wall([5,3.6,2.2],-5,3,3,1.1);wall([.5,.36,.2],0,-6,0,4.6);const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(E,.05).texture;pm.dispose();}light.position.set(4,4,2.8);edge.position.set(-4,3,-3);scene.add(fill,light,edge);preview={scene,cam,renderer:r,character:null};showCharacter();
  let orbit=.12,drag=null,previewZoom=1;cv.addEventListener("wheel",e=>{if(tab!=="characters")return;e.preventDefault();previewZoom=clamp(previewZoom*Math.exp(e.deltaY*.001),.8,1.5);},{passive:false});cv.addEventListener('pointerdown',e=>{if(tab!=='characters')return;drag={x:e.clientX,id:e.pointerId};cv.setPointerCapture(e.pointerId);});cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;orbit+=(e.clientX-drag.x)*.012;drag.x=e.clientX;});for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,()=>{drag=null;});
  let previous=0;function frame(t){requestAnimationFrame(frame);if(document.hidden||menu.classList.contains('hidden')||!['home','characters'].includes(tab)||t-previous<16)return;const rect=cv.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;const w=Math.round(rect.width),h=Math.round(rect.height),sizeChanged=preview.width!==w||preview.height!==h;const dt=Math.min(.1,(t-previous)/1000);previous=t;cam.aspect=w/h;const selectedMotion=tab==='characters'?document.getElementById('previewMotion').value:'idle',
   // 2.4.8: na tela inicial o boneco ficava de braco cruzado e sem arma. A
   // pose do lobby ja foi desenhada para segurar o fuzil baixo e atravessado
   // (ver lobbyPose em operator-motion), so que armed saia falso aqui e o
   // gunMount ficava escondido junto com ela.
   armed=tab==='home'||selectedMotion==='aim'||selectedMotion.startsWith('armed-'),
   /* 2.4.9: a tela inicial herdava a animacao escolhida na aba Personagens.
      Quem tinha deixado 'aim' marcado chegava na home com o boneco em
      posicao de tiro: bracos esticados, arma levantada na altura do rosto.
      A home e uma vitrine, nao um teste de animacao -- ali o boneco fica
      parado, armado, e as abas continuam mostrando o que o jogador marcou. */
   action=tab==='home'?'idle':selectedMotion.replace('armed-','');
   if(preview.asset){preview.asset.rotation.y=orbit;if(!drag)orbit+=dt*.6;}if(preview.character){preview.character.group.rotation.y=tab==='home'?-.30:orbit;preview.character.group.position.y=action==='jump'?Math.abs(Math.sin(t/440))*.65:0;preview.character.gunMount.visible=armed&&!preview.character.pilot;}preview.character?.animate?.({preview:true,previewClip:preview.character?.pilot?(tab==='characters'?clipSelect.value:'Idle_Loop'):null,moving:['walk','run','crouch-walk','crawl'].includes(action),running:action==='run',crouch:action.startsWith('crouch'),grounded:action!=='jump',vy:action==='jump'?3*Math.cos((t/440)%Math.PI):0,dt,lobbyPose:tab==='home',cross:false,weapon:armed,aim:action==='aim',heldKind:armed?'weapon':null,prone:['prone','crawl','side','kick'].includes(action),lean:action==='lean'?1:action==='side'?-1:0,kickT:action==='kick'?Math.max(0,1.06-(t/1000)%2.2):0,kickSide:1,lookYaw:action==='free'?1.85*Math.sin(t/850):0,emote:null});const zoom=tab==='characters'&&(field24==='eyes'||field24==='hair'||editor.face())&&preview.character;
  if(tab==='home'){cam.position.set(.05,1.15,Math.max(3.68,2.3/cam.aspect));cam.lookAt(0,1.074,0);}else if(zoom){
   const c=preview.character;c.group.updateMatrixWorld(true);
   const center=c.rig.head.getWorldPosition(new THREE.Vector3());center.y+=c.source?.093:.055;
   cam.position.copy(center).add(new THREE.Vector3(0,.013,field24==='eyes'?.46:.86));cam.lookAt(center);
   c.gunMount.visible=false;
   }else if(tab==='characters'&&preview.character?.source){
   const distance=Math.max(action==='jump'?5.14:4.06,2.1/cam.aspect)*previewZoom;
   cam.position.set(1.06,1.34,distance);cam.lookAt(0,action==='jump'?1.35:1.08,0);
  }else{const d=4.7*Math.max(1,1/cam.aspect)*previewZoom;cam.position.set(d*.43,1.55,d);cam.lookAt(0,1.05,0);}
  if(sizeChanged){preview.width=w;preview.height=h;r.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(500000/(w*h))));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}r.render(scene,cam);preview.dirty=false;}requestAnimationFrame(frame);
 }};

 for(const [value,name] of [['armed-walk','Andar com arma'],['armed-run','Correr com arma'],['armed-idle','Arma em repouso'],['free','Visão livre'],['lean','Inclinar'],['prone','Deitar'],['crawl','Rastejar'],['side','De lado'],['kick','Chute deitado']])motionChoice.append(new Option(name,value));
 FortzoneSettings.initLobby();selected();FZ2Progress.paint();setTab('home');
 fetch('assets/credits.json').then(r=>r.json()).then(credits=>{const box=document.getElementById('assetCreditsText');for(const c of credits){const p=document.createElement('p');p.textContent=c.title+' — '+c.author+' · '+c.license+' · '+(c.source||'Original JARVIS')+' · Posicionado/redimensionado; malhas agrupadas e texturas reduzidas em memória.';box.append(p);}}).catch(()=>{});
})();

