(()=>{
 const status=document.getElementById('assetStatus'),play=document.getElementById('playBtn'),menu=document.getElementById('menu');let pref=battlePreferences(),busy=false,preview=null,mode="solo",tab="home",loaded=false;
 const save=()=>{Object.assign(pref,FortzoneSeason.sanitize(pref));try{localStorage.setItem('br3d_setup',JSON.stringify(pref));}catch{status.textContent='Seleção aplicada; não foi possível salvá-la neste aparelho.';}};
 const wardrobe=FortzoneWardrobe.mount(pref,()=>{save();showCharacter();});
 const cosmeticPreview=document.getElementById('cosmeticPreview'),previewClip=document.getElementById('previewClip'),previewClipLabel=document.getElementById('previewClipLabel');
 for(const [kind,name] of [['helmet','Capacete'],['vest','Colete'],['backpack','Mochila']])for(let level=1;level<=3;level++)document.getElementById('equipmentPreviewOptions').append(new Option(name+' '+level,'gear:'+kind+':'+level));
 previewClip.onchange=()=>{if(!preview?.native)return;const {mixer,clips}=preview.native;mixer.stopAllAction();const clip=clips.find(c=>c.name===previewClip.value);if(clip)mixer.clipAction(clip).reset().play();};
 for(const key of ['weaponSkin','gliderSkin','vehicleSkin']){const sel=document.getElementById(key);for(const [id,p] of Object.entries(BATTLE_COSMETIC_PALETTES))if(!p.seasonReward)sel.add(new Option(p.name,id));sel.value=pref[key];sel.onchange=()=>{pref[key]=battleCosmeticId(sel.value);save();showCharacter();};}
 const emoteChoice=document.getElementById('emoteChoice');emoteChoice.value=pref.emote;emoteChoice.onchange=()=>{pref.emote=emoteChoice.value;save();document.getElementById('previewMotion').value=pref.emote;};
 cosmeticPreview.onchange=()=>showCharacter();
 const cameraSelect=document.getElementById('lobbyCamera'),sens=document.getElementById('lobbySensitivity');
 const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
 const write=(key,value)=>{try{localStorage.setItem(key,String(value))}catch{}};
 cameraSelect.value=read('br3d_camera','third')==='first'?'first':'third';sens.value=Math.max(25,Math.min(200,Number(read('br3d_sensitivity','100'))||100));
 const sensitivityOutput=document.getElementById('lobbySensitivityValue');sensitivityOutput.textContent=sens.value+'%';
 cameraSelect.addEventListener('change',()=>write('br3d_camera',cameraSelect.value));
 sens.addEventListener('input',()=>{sensitivityOutput.textContent=sens.value+'%';write('br3d_sensitivity',sens.value);});
 function refreshPlay(){play.disabled=busy||!loaded||mode==='duo';document.getElementById('customPlay').disabled=busy||!loaded;}
 function setTab(next){
  tab=next;wardrobe.setActive(next==='characters'&&loaded);menu.dataset.lobbyTab=next;menu.scrollTop=0;menu.scrollLeft=0;document.querySelectorAll('[data-lobby-panel]').forEach(p=>p.hidden=p.dataset.lobbyPanel!==next);
  menu.querySelector('.lobbyNav [data-lobby-tab="home"]').hidden=next==='home';
  const slot=next==='home'?document.getElementById('lobbyStatusSlot'):next==='characters'?document.getElementById('wardrobeStatusSlot'):document.querySelector('[data-lobby-panel="'+next+'"]');if(slot&&status.parentElement!==slot)slot.prepend(status);
  document.querySelectorAll('.lobbyNav [data-lobby-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lobbyTab===next)));
  document.getElementById(next==='characters'?'lobbyPreviewCharacters':'lobbyPreviewHome').append(document.getElementById('characterPreview'));
  if(next==='profile')BattleProfile.refresh();if(next==='pass')FortzoneSeason.refresh();
  if(preview)showCharacter();
  if(next!=='settings')window.captureBind=null;
 }
 menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-lobby-tab],[data-lobby-mode]');if(!b)return;
  if(b.dataset.lobbyTab)setTab(b.dataset.lobbyTab);
  else{mode=b.dataset.lobbyMode;document.querySelectorAll('[data-lobby-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lobbyMode===mode)));document.getElementById('lobbyModeHint').hidden=mode!=='duo';refreshPlay();}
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
 action(bar,'Passe',()=>setTab('pass'));
 action(bar,'Carreira',()=>setTab('profile'));
 action(bar,'Coleções',()=>view('character'));
 action(bar,'Garagem',()=>view('sedan'));
 const friends=document.createElement('section');friends.className='lobbyContent';friends.dataset.lobbyPanel='friends';friends.hidden=true;
 friends.innerHTML='<h2>AMIGOS · RIVAIS</h2><article class="lobbyCard"><h3>Jogar com amigo</h3><p>Escolha um amigo na lista do JARVIS Games. A partida começa quando ele aceitar o convite.</p><p role="status"></p></article>';
 menu.append(friends);
 action(bar,'Amigos',()=>setTab('friends'));
 action(bar,'Loja',()=>view('character'));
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
 const modeBar=document.createElement('div');modeBar.className='fzMatchModes';const modeActions=document.querySelector('.lobbyActions');modeActions.prepend(modeBar);
 let selectedMode='normal';const modeButtons={};
 for(const [id,label] of [['normal','Normal'],['ranked','Ranqueado'],['arcade','Arcade'],['training','Treinamento'],['custom','Personalizado']]){const b=action(modeBar,label,()=>{selectedMode=id;window.fzMatchMode=id;Object.entries(modeButtons).forEach(([name,button])=>button.setAttribute('aria-pressed',String(name===id)));if(id==='custom'){setTab('maps');document.getElementById('customRules').open=true;}else if(id==='training')document.getElementById('eventTraining').click();});b.setAttribute('aria-pressed',String(id==='normal'));modeButtons[id]=b;}
 window.fzMatchMode='normal';
 const teamBar=document.querySelector('.lobbyModes');for(const [id,count] of [['solo',1],['duo',2]]){const b=teamBar.querySelector('[data-lobby-mode="'+id+'"]');b.querySelector('svg').outerHTML='<svg class="lobbyActionIcon" viewBox="0 0 48 30" aria-hidden="true">'+Array.from({length:count},(_,i)=>'<g transform="translate('+(24+(i-(count-1)/2)*19)+' 0)" fill="currentColor"><circle cy="6" r="4"/><path d="M-5 12h10l3 10h-4v8h-3v-8h-2v8h-3v-8h-4z"/></g>').join('')+'</svg>';}
 const perspectives=document.createElement('div');perspectives.className='fzMatchModes';modeActions.prepend(perspectives);
 for(const [id,label] of [['third','TPP'],['first','FPP']]){const b=action(perspectives,label,()=>{cameraSelect.value=id;cameraSelect.dispatchEvent(new Event('change'));perspectives.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});b.setAttribute('aria-pressed',String(cameraSelect.value===id));}
 const shortcuts=document.createElement('div');shortcuts.className='fzShortcuts';
 document.querySelector('.wardrobeOptions').prepend(shortcuts);
 for(const [id,label] of [['character','Trajes'],['weapon','Armas'],['glider','Paraquedas'],['sedan','Carro'],['truck','Caminhão']]){
  action(shortcuts,label,()=>{cosmeticPreview.value=id;cosmeticPreview.onchange();if(['sedan','truck'].includes(id))document.getElementById('vehicleSkin').scrollIntoView({block:'nearest'});});
 }
 const modes=document.createElement('div');modes.className='fzShortcuts';
 document.getElementById('mapChoices').before(modes);
 action(modes,'Solo',()=>{document.querySelector('[data-lobby-mode="solo"]').click();setTab('home');});
 action(modes,'Rivais',()=>{document.querySelector('[data-lobby-mode="duo"]').click();setTab('friends');});
 action(modes,'Personalizada',()=>{const rules=document.getElementById('customRules');rules.open=true;rules.scrollIntoView({block:'nearest'});});
 action(modes,'Treinamento',()=>{setTab('home');document.getElementById('eventTraining').click();});
 document.getElementById('lobbyModeHint').textContent='Abra Amigos para convidar um rival.';
 function mapThumbnail(id){const safe=Object.hasOwn(BATTLE_MAPS,id)?id:'classic';return '<img src="assets/map-previews/'+safe+'.webp" alt="'+BATTLE_MAPS[safe].name+'" decoding="async">';}
 const selected=()=>{document.querySelectorAll('[data-map-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapId===pref.mapId)));document.querySelectorAll('[data-character-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.characterId===pref.characterId)));const map=BATTLE_MAPS[pref.mapId];document.querySelector('[data-lobby-panel="home"]').style.setProperty('--lobby-scene','url("assets/map-previews/'+pref.mapId+'.webp")');const art=document.getElementById('lobbyMapArt');art.className='mapArt map-'+pref.mapId;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());document.getElementById('lobbyMapName').textContent=map.name;document.getElementById('lobbyMapSize').textContent=map.size>=1000?(map.size/1000)+' × '+(map.size/1000)+' km':map.size+' × '+map.size+' m';document.getElementById('lobbyCharacterName').textContent=BATTLE_CHARACTERS[pref.characterId].name;BattleProfile.applyBackground();};
 for(const [id,map]of Object.entries(BATTLE_MAPS)){
  const b=document.createElement('button');b.type='button';b.className='mapCard';b.dataset.mapId=id;
  const art=document.createElement('div');art.className='mapArt map-'+id;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());
  const title=document.createElement('strong');title.textContent=map.name;const detail=document.createElement('span');detail.textContent=map.description;b.append(art,title,detail);document.getElementById('mapChoices').append(b);
  b.addEventListener('click',async()=>{if(busy)return;busy=true;refreshPlay();status.textContent=id==='serra'?'Carregando os cenários e a vegetação locais…':'Preparando mapa…';
   try{if(id==='serra')await BattleAssets.prepareScenery();pref.mapId=id;save();selected();status.textContent=BattleAssets.error||map.name+' · 75 bots · seleção salva';}
   catch(e){status.textContent='Falha ao carregar os cenários. Tente novamente ou selecione outro mapa.';console.warn(e);}finally{busy=false;refreshPlay();}
  });
 }
 for(const [id,c]of Object.entries(BATTLE_CHARACTERS)){
  const b=document.createElement('button');b.type='button';b.className='characterChoice';b.dataset.characterId=id;b.textContent=c.name;b.title=c.description;document.getElementById('characterChoices').append(b);
   b.addEventListener('click',()=>{if(id.startsWith('soldier-')&&!BattleAssets.realism[id]){status.textContent='Arquivo original indisponível';return;}pref.characterId=id;save();selected();showCharacter();status.textContent=c.description+' · seleção salva';});
 }
 let previewRevision=0;
 async function showCharacter(){
  if(!preview)return;const rev=++previewRevision;preview.dirty=true;
  previewClipLabel.hidden=true;previewClip.replaceChildren();if(preview.native){preview.native.mixer.stopAllAction();preview.native.mixer.uncacheRoot(preview.native.group);preview.native=null;}if(preview.asset){preview.scene.remove(preview.asset);disposeScene(preview.asset);preview.asset=null;}if(preview.character){const old=preview.character;preview.scene.remove(old.group);disposeScene(old.group);preview.character=null;}
  if(tab!=='home'&&tab!=='characters')return;
  const choice=tab==='characters'?cosmeticPreview.value:'character';
  if(choice!=='character'){let asset,native=null;try{
   if(choice.startsWith('gear:')){const [,kind,level]=choice.split(':');asset=kind==='backpack'?buildBackpackMesh(Number(level),fortzoneGearSkin(pref,kind,Number(level))):buildArmorMesh(makeArmor(kind,Number(level)),fortzoneGearSkin(pref,kind,Number(level)));}
   else if(choice.startsWith('preview:')){native=await BattleAssets.createWeaponPreview(choice.slice(8));asset=native.group;}
   else asset=choice==='weapon'?buildGunMesh(makeWeapon('fuzil',RARITIES[0]),pref.weaponSkin):choice==='glider'?makeGlider(0x3fa7ff,pref.gliderSkin):await BattleVehicles.previewVehicle(choice,pref.vehicleSkin);
  }catch(e){console.warn(e);status.textContent='Não foi possível carregar a prévia 3D.';return;}if(rev!==previewRevision){disposeScene(asset);return;}
  const b=new THREE.Box3().setFromObject(asset),center=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()),wrapper=new THREE.Group(),pivot=new THREE.Group();pivot.position.copy(center).multiplyScalar(-1);pivot.add(asset);wrapper.add(pivot);wrapper.scale.setScalar(2.15/Math.max(.1,size.x,size.y,size.z));wrapper.position.y=1.05;preview.scene.add(wrapper);preview.asset=wrapper;
  if(native){preview.native=native;for(const clip of native.clips)previewClip.append(new Option(clip.name,clip.name));previewClipLabel.hidden=false;previewClip.onchange();status.textContent='Modelo fictício · CC0 · disponível para coleta nas partidas.';}return;}
  const c=buildImportedCharacter(pref.characterId)||buildCharacter({shirt:0x3fa7ff,pants:0x2b3a52});preview.character=c;c.setCosmetics?.(pref);if(tab==='characters')for(const k of FORTZONE_GEAR_KINDS)attachCharacterEquipment(c,k,wardrobe.previewLevels[k],pref);c.group.rotation.y=-.28;c.gunMount.add(buildGunMesh(makeWeapon('fuzil',RARITIES[0]),pref.weaponSkin));preview.scene.add(c.group);
 }
 window.BattleMenu={ready(){
  if(!battleBridgeCompatible()){play.disabled=true;status.textContent='Atualize o JARVIS para 2.1.276 para jogar com a nova carteira de moedas.';return;}
  for(const b of document.querySelectorAll('[data-character-id^="soldier-"]'))b.disabled=!BattleAssets.realism[b.dataset.characterId];if(pref.characterId.startsWith('soldier-')&&!BattleAssets.realism[pref.characterId]){pref.characterId=Object.keys(BATTLE_CHARACTERS).find(id=>BattleAssets.realism[id])||'soldier-male';save();}loaded=!!BattleAssets.realism[pref.characterId];wardrobe.setActive(tab==='characters'&&loaded);refreshPlay();if(!loaded){status.textContent='Modelos realistas indisponíveis. Reinstale somente o jogo pelo catálogo.';return;}status.textContent=BattleAssets.error||'Pronto · 75 bots em cada partida · escolhas salvas neste aparelho';selected();
  if(preview)return;for(const entry of BattleAssets.weaponPreviews)document.getElementById('weaponPreviewOptions').append(new Option(entry.name,'preview:'+entry.id));const cv=document.getElementById('characterPreview'),r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.outputEncoding=THREE.sRGBEncoding;r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(260,290,false);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,260/290,.1,30);cam.position.set(2.6,1.65,4.9);cam.lookAt(0,1.09,0);scene.add(new THREE.HemisphereLight(0xe4f6ff,0x55634c,1.3));const light=new THREE.DirectionalLight(0xffffff,1);light.position.set(3,5,4);scene.add(light);preview={scene,cam,renderer:r,character:null};showCharacter();
  let orbit=-.43,drag=null;cv.addEventListener('pointerdown',e=>{if(tab!=='characters')return;drag={x:e.clientX,id:e.pointerId};cv.setPointerCapture(e.pointerId);});cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;orbit+=(e.clientX-drag.x)*.012;drag.x=e.clientX;});for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,()=>{drag=null;});
  let previous=0;function frame(t){requestAnimationFrame(frame);if(document.hidden||menu.classList.contains('hidden')||!['home','characters'].includes(tab)||t-previous<66)return;const rect=cv.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;const w=Math.round(rect.width),h=Math.round(rect.height),sizeChanged=preview.width!==w||preview.height!==h;if(tab==='home'&&!preview.dirty&&!sizeChanged&&t-previous<100)return;const dt=Math.min(.05,(t-previous)/1000);previous=t;const action=tab==='characters'?document.getElementById('previewMotion').value:'idle';if(preview.asset){preview.asset.rotation.y=orbit;if(!drag)orbit+=dt*.6;}preview.native?.mixer.update(dt);if(preview.character){preview.character.group.rotation.y=orbit;preview.character.group.position.y=action==='jump'?Math.abs(Math.sin(t/440))*.65:0;preview.character.gunMount.visible=['idle','aim'].includes(action);}preview.character?.animate?.({moving:['walk','run','crouch-walk'].includes(action),running:action==='run',crouch:action.startsWith('crouch'),grounded:action!=='jump',vy:action==='jump'?3:0,dt,lobbyPose:action==='idle',weapon:action==='aim'||action==='idle',emote:['hands','wave','dance'].includes(action)?action:null});if(sizeChanged){preview.width=w;preview.height=h;r.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(500000/(w*h))));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}r.render(scene,cam);preview.dirty=false;}requestAnimationFrame(frame);
 }};
 FortzoneSettings.initLobby();selected();setTab('home');
 const passBadge=document.createElement('small');passBadge.id='fzPassBadge';passBadge.hidden=true;document.querySelector('.lobbyPersonal').append(passBadge);
 function syncPassGlider(){
  const select=document.getElementById('gliderSkin');
  for(const option of [...select.options])if(BATTLE_COSMETIC_PALETTES[option.value]?.seasonReward)option.remove();
  for(const [id,entry] of Object.entries(BATTLE_COSMETIC_PALETTES))if(entry.seasonReward&&FortzoneSeason.allowed(id,'parachute'))select.add(new Option(entry.name,id));
  select.value=pref.gliderSkin;
 }
 function passSelection(){
  const row=window.FortzoneSeasonConfig.rewards.find(r=>r.id===pref.passBadge&&r.kind==='badge');
  passBadge.textContent=row?'◈ '+row.name:'';passBadge.hidden=!row;
 }
 FortzoneSeason.mount(r=>{
  if(!FortzoneSeason.allowed(r.id,r.kind))return;
  if(['shirt','boots','gloves'].includes(r.kind)){pref[r.kind+'Skin']=r.id;pref.clothesMask|=1<<FORTZONE_CLOTHES.indexOf(r.kind);}
  else if(r.kind==='backpack'){for(let i=1;i<=3;i++)pref['backpackSkin'+i]=r.id;}
  else if(r.kind==='parachute')pref.gliderSkin=r.id;
  else if(r.kind==='badge')pref.passBadge=r.id;
  syncPassGlider();passSelection();save();showCharacter();document.querySelector('#fortzoneSeasonPanel [role=status]').textContent='Equipado: '+r.name;
 },state=>{
  const safe=FortzoneSeason.sanitize(pref);Object.assign(pref,safe);
  if(state){const restored=battlePreferences();for(const key of Object.keys(restored))if(String(restored[key]).startsWith('fz-s01-'))pref[key]=restored[key];}
  syncPassGlider();passSelection();showCharacter();
 });
 fetch('assets/credits.json').then(r=>r.json()).then(credits=>{const box=document.getElementById('assetCreditsText');for(const c of credits){const p=document.createElement('p');p.textContent=c.title+' — '+c.author+' · '+c.license+' · '+(c.source||'Original JARVIS')+' · Posicionado/redimensionado; malhas agrupadas e texturas reduzidas em memória.';box.append(p);}}).catch(()=>{});
})();



