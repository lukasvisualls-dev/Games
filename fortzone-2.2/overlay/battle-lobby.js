(()=>{
 const status=document.getElementById('assetStatus'),play=document.getElementById('playBtn'),menu=document.getElementById('menu');let pref=battlePreferences(),busy=false,preview=null,mode="solo",tab="home",loaded=false;
 const looks={};
 try{
  const old=JSON.parse(localStorage.getItem('br3d_setup')||'{}').operatorLooks;
  for(const id of Object.keys(BATTLE_CHARACTERS))if(old?.[id])looks[id]=battleCosmetics(old[id]);
 }catch{}
 function remember(){looks[pref.characterId]=battleCosmetics(pref);}
 const save=()=>{remember();try{localStorage.setItem('br3d_setup',JSON.stringify({...pref,operatorLooks:looks}));}catch{status.textContent='Seleção aplicada; não foi possível salvá-la neste aparelho.';}};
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
 cameraSelect.value=read('br3d_camera','third')==='first'?'first':'third';sens.value=Math.max(25,Math.min(200,Number(read('br3d_sensitivity','100'))||100));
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
  document.getElementById(next==='characters'?'lobbyPreviewCharacters':'lobbyPreviewHome').append(document.getElementById('characterPreview'));
  if(next==='profile')BattleProfile.refresh();if(next==='rewards')renderRewards();if(next==='characters')syncWorkspace();
  bar.querySelectorAll('button').forEach(b=>b.classList.toggle('fzActive',b.textContent===({home:'Jogar',characters:workspace==='weapon'?'Arsenal':workspace==='vehicle'?'Garagem':'Vestiário',rewards:'Caixas',profile:'Perfil',friends:'Amigos'}[next])));
  if(preview)showCharacter();
  if(next!=='settings')window.captureBind=null;
 }
 menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-lobby-tab],[data-lobby-mode]');if(!b)return;
  if(b.dataset.lobbyTab==='characters')view('character');else if(b.dataset.lobbyTab)setTab(b.dataset.lobbyTab);
  else{mode=b.dataset.lobbyMode;if(mode==='duo'&&window.fzMatchMode==='training')modeButtons.normal.click();window.fzTeam=mode;document.querySelectorAll('[data-lobby-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lobbyMode===mode)));document.getElementById('lobbyModeHint').hidden=mode!=='duo';refreshPlay();}
 });
 // Shortcuts reuse the wardrobe renderer, saved cosmetics and map controls.
 const bar=document.createElement('div');bar.id='fzNav';let workspace='character';
 menu.querySelector('.lobbyHeader').insertBefore(bar,menu.querySelector('.lobbyHeaderActions'));
 function action(root,name,fn){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;root.append(b);return b;}
 function view(id){
  workspace=id==='weapon'||id.startsWith('preview:')?'weapon':id==='glider'?'glider':id==='character'||id.startsWith('gear:')?'character':'vehicle';cosmeticPreview.value=id;setTab('characters');
  document.querySelector('.wardrobeOptions').scrollTop=0;
 }
 action(bar,'Jogar',()=>setTab('home'));
 action(bar,'Vestiário',()=>view('character'));
 action(bar,'Modos',()=>{setTab('home');FZ2ModePicker.open();});
 action(bar,'Arsenal',()=>view('weapon'));
 action(bar,'Missões',()=>FZ2Progress.open('missoes'));
 action(bar,'Estatísticas',()=>FZ2Progress.open('estatisticas'));
 action(bar,'Perfil',()=>setTab('profile'));
 action(bar,'Garagem',()=>view('litoral'));
 const rewards=document.createElement('section');rewards.className='lobbyContent fz22Rewards';rewards.dataset.lobbyPanel='rewards';rewards.hidden=true;
 rewards.innerHTML='<div class="fz22RewardIntro"><h1>Caixas de operação</h1><p>Ganhe uma caixa gratuita por partida concluída. As recompensas são cosméticas.</p><div class="fz22Crate" aria-hidden="true"><i></i><i></i><b>FZ</b></div><h2 id="fz22CrateCount"></h2><button class="lobbyConfirm" id="fz22OpenCrate">ABRIR CAIXA</button><p role="status" id="fz22RewardMessage"></p></div><div><h2>Minha coleção</h2><div id="fz22RewardCollection"></div></div>';menu.append(rewards);
 function renderRewards(){document.getElementById('fz22CrateCount').textContent=FZ2Progress.crates()+' caixas disponíveis';document.getElementById('fz22OpenCrate').disabled=!FZ2Progress.crates();const grid=document.getElementById('fz22RewardCollection');grid.replaceChildren(...FZ2Progress.crateIds.map(id=>{const card=document.createElement('article'),p=BATTLE_COSMETIC_PALETTES[id];card.innerHTML='<span style="--a:#'+p.body.toString(16).padStart(6,'0')+';--b:#'+p.detail.toString(16).padStart(6,'0')+'"></span><strong>'+p.name+'</strong><small>'+(FZ2Progress.unlocked(id)?'Liberado':'Não coletado')+'</small>';return card;}));}
 document.getElementById('fz22OpenCrate').onclick=()=>{const loot=FZ2Progress.claimCrate();if(!loot)return;rewards.querySelector('.fz22Crate').animate?.([{transform:'scale(1)'},{transform:'scale(1.1) rotate(-3deg)'},{transform:'scale(1)'}],{duration:450});document.getElementById('fz22RewardMessage').textContent='Recebido: '+loot;renderRewards();};
 action(bar,'Caixas',()=>setTab('rewards'));
 const friends=document.createElement('section');friends.className='lobbyContent';friends.dataset.lobbyPanel='friends';friends.hidden=true;
 friends.innerHTML='<h2>AMIGOS · RIVAIS</h2><article class="lobbyCard"><h3>Jogar com amigo</h3><p>Escolha um amigo na lista do JARVIS Games. A partida começa quando ele aceitar o convite.</p><p role="status"></p></article>';
 menu.append(friends);
 action(bar,'Amigos',()=>setTab('friends'));
 document.getElementById('lobbyNews').onclick=()=>{setTab('profile');const news=document.getElementById('releaseNews');news.open=true;news.scrollIntoView({block:'center'});};
 document.getElementById('lobbyCoins').onclick=()=>view('character');
 const connection=navigator.connection;
 const network=()=>document.getElementById('lineTime').textContent=connection?.rtt?'≈ '+connection.rtt+' ms':'LOCAL';
 network();connection?.addEventListener('change',network);
 window.addEventListener('jarvis-battle-coins-change',()=>{if(game?.player)document.querySelector('#lobbyCoins span').textContent=(game.player.nCoinCollected||0).toLocaleString('pt-BR');});
 const message=friends.querySelector('[role=status]');
 action(friends.querySelector('article'),'Abrir lista de amigos',()=>{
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
 for(const [id,label] of [['third','TPP'],['first','FPP']]){const b=action(perspectives,label,()=>{cameraSelect.value=id;cameraSelect.dispatchEvent(new Event('change'));perspectives.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});b.setAttribute('aria-pressed',String(cameraSelect.value===id));}
 cameraSelect.addEventListener('change',()=>{[...perspectives.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(cameraSelect.value==='first'?1:0))));});
 const shortcuts=document.createElement('div');shortcuts.className='fzShortcuts';
 document.querySelector('.wardrobeOptions').prepend(shortcuts);
 for(const [id,label] of [['character','Trajes'],['weapon','Armas'],['glider','Paraquedas'],['litoral','Carro'],['viga','Caminhão']]){
  action(shortcuts,label,()=>view(id));
 }
 const options=document.querySelector('.wardrobeOptions'),stage=document.querySelector('.wardrobePreview');
 const panel=options.closest('.characterPanel'),catalog=document.createElement('div');catalog.id='fz22Catalog';catalog.innerHTML='<h2 id="fz22CatalogTitle"></h2><input id="fz22Search" placeholder="Buscar modelo" aria-label="Buscar modelo"><div id="fz22CatalogItems"></div>';options.insertBefore(catalog,document.getElementById('cosmeticChoices'));
 const tools=document.createElement('div');tools.className='fz22StageTools';for(const child of [...stage.children])if(child.id!=='lobbyPreviewCharacters')tools.append(child);stage.append(tools);
 const help=document.createElement('small');help.className='fz22StageHint';help.textContent='Arraste para girar · role para aproximar';stage.append(help);
 for(const entry of WEAPON_TYPES)document.getElementById('weaponPreviewOptions').append(new Option(entry.name,'preview:'+entry.id));
 const vehicleGroup=document.createElement('optgroup');vehicleGroup.label='Garagem';for(const [id,name] of BattleVehicles.roster)if(!['litoral','viga'].includes(id))vehicleGroup.append(new Option(name,id));cosmeticPreview.append(vehicleGroup);
 const sections=[['character','Trajes'],['weapon','Armas'],['glider','Paraquedas'],['vehicle','Veículos']];const gearnav=document.createElement('div');gearnav.id='fz22GearNav';for(const [id,label] of [['all','Trajes'],['gear','Equipamentos'],['face','Rosto']])action(gearnav,label,()=>{panel.dataset.wardrobePage=id;gearnav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===label)));if(id==='face')document.getElementById('fzEditor').open=true;});options.insertBefore(gearnav,document.getElementById('characterChoices'));panel.dataset.wardrobePage='all';
 function drawCatalog(){const q=document.getElementById('fz22Search').value.toLowerCase(),items=document.getElementById('fz22CatalogItems');const rows=workspace==='weapon'?WEAPON_TYPES.map(w=>['preview:'+w.id,w.name]):workspace==='vehicle'?BattleVehicles.roster.map(([id,name])=>[id,name]):[['glider','Paraquedas de operação']];items.replaceChildren(...rows.filter(([,name])=>name.toLowerCase().includes(q)).map(([id,name])=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(cosmeticPreview.value===id));b.onclick=()=>{cosmeticPreview.value=id;drawCatalog();showCharacter();};return b;}));}
 function syncWorkspace(){panel.dataset.workspace=workspace;options.querySelector('h2').textContent=workspace==='weapon'?'ARSENAL':workspace==='vehicle'?'GARAGEM':workspace==='glider'?'PARAQUEDAS':'VESTIÁRIO';options.querySelector('h1').textContent=workspace==='weapon'?'Selecione uma arma':workspace==='vehicle'?'Seus veículos':workspace==='glider'?'Personalize a queda':'Seu personagem';catalog.hidden=workspace==='character';document.getElementById('fz22CatalogTitle').textContent=workspace==='vehicle'?'Modelos disponíveis':'Coleção';document.getElementById('fz22Search').value='';drawCatalog();shortcuts.querySelectorAll('button').forEach(b=>b.classList.toggle('fzActive',b.textContent===({character:'Trajes',weapon:'Armas',vehicle:'Carro',glider:'Paraquedas'}[workspace])));}
 document.getElementById('fz22Search').oninput=drawCatalog;
 cosmeticPreview.onchange=()=>{const id=cosmeticPreview.value;const next=id==='weapon'||id.startsWith('preview:')?'weapon':id==='glider'?'glider':id==='character'||id.startsWith('gear:')?'character':'vehicle';if(next!==workspace){workspace=next;syncWorkspace();}else drawCatalog();showCharacter();};
 const modes=document.createElement('div');modes.className='fzShortcuts';
 document.getElementById('mapChoices').before(modes);
 action(modes,'Solo',()=>{document.querySelector('[data-lobby-mode="solo"]').click();setTab('home');});
 action(modes,'Rivais',()=>{document.querySelector('[data-lobby-mode="duo"]').click();setTab('friends');});
 action(modes,'Personalizada',()=>{const rules=document.getElementById('customRules');rules.open=true;rules.scrollIntoView({block:'nearest'});});
 action(modes,'Treinamento',()=>{setTab('home');document.getElementById('eventTraining').click();});
 document.getElementById('lobbyModeHint').textContent='Jogar abre uma sala. Use Amigos para convidar pelo JARVIS.';
 const mapIds=Object.keys(BATTLE_MAPS);
 const rotateMap=delta=>{
  if(busy||window.MatchLoad.busy)return;
  const id=mapIds[(mapIds.indexOf(pref.mapId)+delta+mapIds.length)%mapIds.length];
  document.querySelector('[data-map-id="'+id+'"]').click();
 };
 document.getElementById('prevMap').onclick=()=>rotateMap(-1);
 document.getElementById('nextMap').onclick=document.getElementById('lobbyMapArt').onclick=()=>rotateMap(1);

 function mapArtURL(id){return FortzoneCoast.thumbnail(id);}
 function mapThumbnail(id){const safe=Object.hasOwn(BATTLE_MAPS,id)?id:'costa';return '<img src="'+mapArtURL(safe)+'" alt="'+BATTLE_MAPS[safe].name+'" decoding="async">';}
 const variants=document.createElement('div');
 variants.className='kiqVariants';variants.setAttribute('role','group');variants.setAttribute('aria-label','Variante do personagem principal');
 document.getElementById('characterChoices').after(variants);
 let mainId=OperatorKit.variants[pref.characterId]?pref.characterId:'soldier-kiqm';
 let mainChoice;
 for(const id of Object.keys(OperatorKit.variants)){
  const option=document.createElement('button');option.type='button';option.textContent=id.endsWith('m')?'Masculino':'Feminino';option.dataset.variant=id;
  option.onclick=()=>{mainId=id;mainChoice.click();};variants.append(option);
 }
 const selected=()=>{
  variants.hidden=!OperatorKit.variants[pref.characterId];
  for(const b of variants.children)b.setAttribute('aria-pressed',String(b.dataset.variant===pref.characterId));
  mainChoice.dataset.characterId=mainId;
  document.querySelectorAll('[data-map-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapId===pref.mapId)));document.querySelectorAll('[data-character-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.characterId===pref.characterId)));const map=BATTLE_MAPS[pref.mapId];document.getElementById('mapDots').replaceChildren(...mapIds.map(id=>{const dot=document.createElement('i');dot.classList.toggle('current',id===pref.mapId);return dot;}));const art=document.getElementById('lobbyMapArt');art.className='mapArt map-'+pref.mapId;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());document.getElementById('lobbyMapName').textContent=map.name;document.getElementById('lobbyMapSize').textContent=map.size>=1000?(map.size/1000)+' × '+(map.size/1000)+' km':map.size+' × '+map.size+' m';document.getElementById('lobbyCharacterName').textContent=BATTLE_CHARACTERS[pref.characterId].name;BattleProfile.applyBackground();};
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
  if(slot==='soldier-kiqf')continue;
  const id=slot;
  const b=document.createElement('button');b.type='button';b.className='characterChoice';b.dataset.characterId=id;b.textContent=c.name;b.title=c.description;document.getElementById('characterChoices').append(b);
   if(OperatorKit.variants[slot]){mainChoice=b;b.textContent='Principal · Experimental';b.classList.add('kiqMain');}
   b.addEventListener('click',()=>{const id=b===mainChoice?mainId:slot;if(id.startsWith('soldier-')&&!BattleAssets.realism[id]){status.textContent='Arquivo original indisponível';return;}remember();
   if(id!==pref.characterId){
    const next=looks[id]||battleCosmetics({...OperatorKit.defaults(id),weaponSkin:pref.weaponSkin,gliderSkin:pref.gliderSkin,vehicleSkin:pref.vehicleSkin});
    Object.assign(pref,next,{characterId:id});for(const k of ['weaponSkin','gliderSkin','vehicleSkin'])document.getElementById(k).value=pref[k];
   }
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
  const c=buildImportedCharacter(pref.characterId)||buildCharacter({shirt:0x3fa7ff,pants:0x2b3a52});preview.character=c;c.setCosmetics?.(tab==='characters'?{...pref,appearance:editor.profile()}:pref);if(tab==='characters')for(const k of FORTZONE_GEAR_KINDS)attachCharacterEquipment(c,k,wardrobe.previewLevels[k],pref);c.group.rotation.y=-.28;c.gunMount.add(buildGunMesh(makeWeapon('fuzil',RARITIES[0]),pref.weaponSkin));preview.scene.add(c.group);
 }
 window.BattleMenu={home(){setTab('home');},refreshPlay,invite(){friends.querySelector('article button').click();},ready(){
  if(!battleBridgeCompatible()){play.disabled=true;status.textContent='Atualize o JARVIS para 2.1.276 para jogar com a nova carteira de moedas.';return;}
  for(const b of document.querySelectorAll('[data-character-id^="soldier-"]'))b.disabled=!BattleAssets.realism[b.dataset.characterId];if(pref.characterId.startsWith('soldier-')&&!BattleAssets.realism[pref.characterId]){pref.characterId=Object.keys(BATTLE_CHARACTERS).find(id=>BattleAssets.realism[id])||'soldier-caio';save();}loaded=!!BattleAssets.realism[pref.characterId];menu.dataset.ready=String(loaded);wardrobe.setActive(tab==='characters'&&loaded);refreshPlay();if(!loaded){status.textContent='Modelos realistas indisponíveis. Reinstale somente o jogo pelo catálogo.';return;}status.textContent=BattleAssets.error||'Pronto · escolhas salvas neste aparelho';selected();
  if(preview)return;const cv=document.getElementById('characterPreview'),r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.12;r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(260,290,false);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,260/290,.1,30);cam.position.set(2.6,1.65,4.9);cam.lookAt(0,1.09,0);const fill=new THREE.HemisphereLight(0xffe2c0,0x3c2f22,.62),light=new THREE.DirectionalLight(0xffd9b0,1.75),edge=new THREE.DirectionalLight(0xffa640,3.1);{const E=new THREE.Scene(),wall=(c,x,y,z,s)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(s,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(...c)}));o.position.set(x,y,z);E.add(o);};E.background=new THREE.Color(.055,.045,.036);wall([9,5.4,2.4],5,4,-2,1);wall([5,3.6,2.2],-5,3,3,1.1);wall([.5,.36,.2],0,-6,0,4.6);const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(E,.05).texture;pm.dispose();}light.position.set(4,4,2.8);edge.position.set(-4,3,-3);scene.add(fill,light,edge);preview={scene,cam,renderer:r,character:null};showCharacter();
  let orbit=.12,drag=null,previewZoom=1;cv.addEventListener("wheel",e=>{if(tab!=="characters")return;e.preventDefault();previewZoom=clamp(previewZoom*Math.exp(e.deltaY*.001),.8,1.5);},{passive:false});cv.addEventListener('pointerdown',e=>{if(tab!=='characters')return;drag={x:e.clientX,id:e.pointerId};cv.setPointerCapture(e.pointerId);});cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;orbit+=(e.clientX-drag.x)*.012;drag.x=e.clientX;});for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,()=>{drag=null;});
  let previous=0;function frame(t){requestAnimationFrame(frame);if(document.hidden||menu.classList.contains('hidden')||!['home','characters'].includes(tab)||t-previous<16)return;const rect=cv.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;const w=Math.round(rect.width),h=Math.round(rect.height),sizeChanged=preview.width!==w||preview.height!==h;const dt=Math.min(.1,(t-previous)/1000);previous=t;cam.aspect=w/h;const selectedMotion=tab==='characters'?document.getElementById('previewMotion').value:'idle',armed=selectedMotion==='aim'||selectedMotion.startsWith('armed-'),action=selectedMotion.replace('armed-','');if(preview.asset){preview.asset.rotation.y=orbit;if(!drag)orbit+=dt*.6;}if(preview.character){preview.character.group.rotation.y=tab==='home'?.10:orbit;preview.character.group.position.y=action==='jump'?Math.abs(Math.sin(t/440))*.65:0;preview.character.gunMount.visible=armed;}preview.character?.animate?.({preview:true,moving:['walk','run','crouch-walk','crawl'].includes(action),running:action==='run',crouch:action.startsWith('crouch'),grounded:action!=='jump',vy:action==='jump'?3*Math.cos((t/440)%Math.PI):0,dt,lobbyPose:tab==='home',cross:tab==='home',weapon:armed,aim:action==='aim',heldKind:armed?'weapon':null,prone:['prone','crawl','side','kick'].includes(action),lean:action==='lean'?1:action==='side'?-1:0,kickT:action==='kick'?Math.max(0,1.06-(t/1000)%2.2):0,kickSide:1,lookYaw:action==='free'?1.85*Math.sin(t/850):0,emote:OperatorMotion.gestures.includes(action)?action:null});const zoom=tab==='characters'&&editor.face()&&preview.character;
  if(tab==='home'){cam.position.set(.05,1.15,Math.max(3.68,2.3/cam.aspect));cam.lookAt(0,1.074,0);}else if(zoom){
   const c=preview.character;c.group.updateMatrixWorld(true);
   const center=c.rig.head.getWorldPosition(new THREE.Vector3());center.y+=c.source?.093:.055;
   cam.position.copy(center).add(new THREE.Vector3(0,.013,.86));cam.lookAt(center);
   c.gunMount.visible=false;
   }else if(tab==='characters'&&preview.character?.source){
   const distance=Math.max(action==='jump'?5.14:4.06,2.1/cam.aspect)*previewZoom;
   cam.position.set(1.06,1.34,distance);cam.lookAt(0,action==='jump'?1.35:1.08,0);
  }else{const d=4.7*Math.max(1,1/cam.aspect)*previewZoom;cam.position.set(d*.43,1.55,d);cam.lookAt(0,1.05,0);}
  if(sizeChanged){preview.width=w;preview.height=h;r.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(500000/(w*h))));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}r.render(scene,cam);preview.dirty=false;}requestAnimationFrame(frame);
 }};
 const credit=document.createElement('p');credit.textContent='Principal · movimentos KinemIQ / Quaternius CC0 · malhas Microsoft Rocketbox MIT. Caio, Ren, Lia e Nara · Microsoft Rocketbox, © 2020 Microsoft · MIT · assets/operators/LICENSE.txt';document.getElementById('assetCreditsText').append(credit);
 for(const [value,name] of [['armed-walk','Andar com arma'],['armed-run','Correr com arma'],['armed-idle','Arma em repouso'],['free','Visão livre'],['lean','Inclinar'],['prone','Deitar'],['crawl','Rastejar'],['side','De lado'],['kick','Chute deitado']])motionChoice.append(new Option(name,value));
 FortzoneSettings.initLobby();selected();FZ2Progress.paint();setTab('home');
 fetch('assets/credits.json').then(r=>r.json()).then(credits=>{const box=document.getElementById('assetCreditsText');for(const c of credits){const p=document.createElement('p');p.textContent=c.title+' — '+c.author+' · '+c.license+' · '+(c.source||'Original JARVIS')+' · Posicionado/redimensionado; malhas agrupadas e texturas reduzidas em memória.';box.append(p);}}).catch(()=>{});
})();


