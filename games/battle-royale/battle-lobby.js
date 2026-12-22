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
 for(const key of ['weaponSkin','gliderSkin','vehicleSkin']){const sel=document.getElementById(key);for(const [id,p] of Object.entries(BATTLE_COSMETIC_PALETTES))sel.add(new Option(p.name,id));sel.value=pref[key];sel.onchange=()=>{pref[key]=battleCosmeticId(sel.value);if(key==='weaponSkin')pref.weaponPaint='';save();showCharacter();};}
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
  if(next==='profile')BattleProfile.refresh();
  if(preview)showCharacter();
  if(next!=='settings')window.captureBind=null;
 }
 menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-lobby-tab],[data-lobby-mode]');if(!b)return;
  if(b.dataset.lobbyTab)setTab(b.dataset.lobbyTab);
  else{mode=b.dataset.lobbyMode;if(mode==='duo'&&window.fzMatchMode==='training')modeButtons.normal.click();window.fzTeam=mode;document.querySelectorAll('[data-lobby-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lobbyMode===mode)));document.getElementById('lobbyModeHint').hidden=mode!=='duo';refreshPlay();}
 });
 // Shortcuts reuse the wardrobe renderer, saved cosmetics and map controls.
 const bar=document.createElement('div');bar.id='fzNav';
 menu.querySelector('.lobbyHeader').insertBefore(bar,menu.querySelector('.lobbyHeaderActions'));
 function action(root,name,fn){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;root.append(b);return b;}
 function view(id){
  cosmeticPreview.value=id;setTab('characters');
  document.querySelector('.wardrobeOptions').scrollTop=0;
 }
 action(bar,'Jogar',()=>setTab('home'));
 action(bar,'Inventário',()=>view('character'));
 action(bar,'Passe',()=>setTab('profile'));
 action(bar,'Carreira',()=>setTab('profile'));
 action(bar,'Coleção',()=>view('character'));
 action(bar,'Garagem',()=>view('litoral'));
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
  action(shortcuts,label,()=>{cosmeticPreview.value=id;cosmeticPreview.onchange();if(['litoral','viga'].includes(id))document.getElementById('vehicleSkin').scrollIntoView({block:'nearest'});});
 }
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

 function mapArtURL(id){return id==='costa'?FortzoneCoast.thumbnail():'assets/map-previews/'+id+'.webp';}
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
   try{if(tab!=='home'&&id==='costa')await FortzoneCoast.load();pref.mapId=id;save();selected();status.textContent=BattleAssets.error||map.name+' · 75 bots · seleção salva';}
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
  for(const b of document.querySelectorAll('[data-character-id^="soldier-"]'))b.disabled=!BattleAssets.realism[b.dataset.characterId];if(pref.characterId.startsWith('soldier-')&&!BattleAssets.realism[pref.characterId]){pref.characterId=Object.keys(BATTLE_CHARACTERS).find(id=>BattleAssets.realism[id])||'soldier-caio';save();}loaded=!!BattleAssets.realism[pref.characterId];menu.dataset.ready=String(loaded);wardrobe.setActive(tab==='characters'&&loaded);refreshPlay();if(!loaded){status.textContent='Modelos realistas indisponíveis. Reinstale somente o jogo pelo catálogo.';return;}status.textContent=BattleAssets.error||'Pronto · 75 bots em cada partida · escolhas salvas neste aparelho';selected();
  if(preview)return;for(const entry of WEAPON_TYPES)document.getElementById('weaponPreviewOptions').append(new Option(entry.name,'preview:'+entry.id));const cv=document.getElementById('characterPreview'),r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.outputEncoding=THREE.sRGBEncoding;r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(260,290,false);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,260/290,.1,30);cam.position.set(2.6,1.65,4.9);cam.lookAt(0,1.09,0);const fill=new THREE.HemisphereLight(0xffecd4,0x756450,.53),light=new THREE.DirectionalLight(0xffd2a7,1.03),edge=new THREE.DirectionalLight(0xffb553,1.82);light.position.set(4,4,2.8);edge.position.set(-4,3,-3);scene.add(fill,light,edge);preview={scene,cam,renderer:r,character:null};showCharacter();
  let orbit=.12,drag=null;cv.addEventListener('pointerdown',e=>{if(tab!=='characters')return;drag={x:e.clientX,id:e.pointerId};cv.setPointerCapture(e.pointerId);});cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;orbit+=(e.clientX-drag.x)*.012;drag.x=e.clientX;});for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,()=>{drag=null;});
  let previous=0;function frame(t){requestAnimationFrame(frame);if(document.hidden||menu.classList.contains('hidden')||!['home','characters'].includes(tab)||t-previous<16)return;const rect=cv.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;const w=Math.round(rect.width),h=Math.round(rect.height),sizeChanged=preview.width!==w||preview.height!==h;const dt=Math.min(.1,(t-previous)/1000);previous=t;const action=tab==='characters'?document.getElementById('previewMotion').value:'idle';if(preview.asset){preview.asset.rotation.y=orbit;if(!drag)orbit+=dt*.6;}if(preview.character){preview.character.group.rotation.y=tab==='home'?.10:orbit;preview.character.group.position.y=action==='jump'?Math.abs(Math.sin(t/440))*.65:0;preview.character.gunMount.visible=action==='aim';}preview.character?.animate?.({preview:true,moving:['walk','run','crouch-walk','crawl'].includes(action),running:action==='run',crouch:action.startsWith('crouch'),grounded:action!=='jump',vy:action==='jump'?3*Math.cos((t/440)%Math.PI):0,dt,lobbyPose:tab==='home',cross:tab==='home',weapon:action==='aim',prone:['prone','crawl','side','kick'].includes(action),lean:action==='lean'?1:action==='side'?-1:0,kickT:action==='kick'?Math.max(0,1.06-(t/1000)%2.2):0,kickSide:1,lookYaw:action==='free'?1.85*Math.sin(t/850):0,emote:OperatorMotion.gestures.includes(action)?action:null});const zoom=tab==='characters'&&editor.face()&&preview.character;
  if(tab==='home'){cam.position.set(.05,1.15,3.68);cam.lookAt(0,1.074,0);}else if(zoom){
   const c=preview.character;c.group.updateMatrixWorld(true);
   const center=c.rig.head.getWorldPosition(new THREE.Vector3());center.y+=c.source?.093:.055;
   cam.position.copy(center).add(new THREE.Vector3(0,.013,.86));cam.lookAt(center);
   c.gunMount.visible=false;
   }else if(tab==='characters'&&preview.character?.source){
   const distance=Math.max(action==='jump'?5.14:4.06,2.1/cam.aspect);
   cam.position.set(1.06,1.34,distance);cam.lookAt(0,action==='jump'?1.35:1.08,0);
  }else{cam.position.set(2.6,1.65,4.9);cam.lookAt(0,1.09,0);}
  if(sizeChanged){preview.width=w;preview.height=h;r.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(500000/(w*h))));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}r.render(scene,cam);preview.dirty=false;}requestAnimationFrame(frame);
 }};
 const credit=document.createElement('p');credit.textContent='Principal · movimentos KinemIQ / Quaternius CC0 · malhas Microsoft Rocketbox MIT. Caio, Ren, Lia e Nara · Microsoft Rocketbox, © 2020 Microsoft · MIT · assets/operators/LICENSE.txt';document.getElementById('assetCreditsText').append(credit);
 for(const [value,name] of [['free','Visão livre'],['lean','Inclinar'],['prone','Deitar'],['crawl','Rastejar'],['side','De lado'],['kick','Chute deitado']])motionChoice.append(new Option(name,value));
 FortzoneSettings.initLobby();selected();setTab('home');
 fetch('assets/credits.json').then(r=>r.json()).then(credits=>{const box=document.getElementById('assetCreditsText');for(const c of credits){const p=document.createElement('p');p.textContent=c.title+' — '+c.author+' · '+c.license+' · '+(c.source||'Original JARVIS')+' · Posicionado/redimensionado; malhas agrupadas e texturas reduzidas em memória.';box.append(p);}}).catch(()=>{});
})();


