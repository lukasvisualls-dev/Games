(()=>{
 const status=document.getElementById('assetStatus'),play=document.getElementById('playBtn'),menu=document.getElementById('menu');let pref=battlePreferences(),busy=false,preview=null,mode="solo",tab="home",loaded=false;
 const save=()=>{try{localStorage.setItem('br3d_setup',JSON.stringify(pref));}catch{status.textContent='Seleção aplicada; não foi possível salvá-la neste aparelho.';}};
 const cameraSelect=document.getElementById('lobbyCamera'),sens=document.getElementById('lobbySensitivity');
 const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
 const write=(key,value)=>{try{localStorage.setItem(key,String(value))}catch{}};
 cameraSelect.value=read('br3d_camera','third')==='first'?'first':'third';sens.value=Math.max(25,Math.min(200,Number(read('br3d_sensitivity','100'))||100));
 const sensitivityOutput=document.getElementById('lobbySensitivityValue');sensitivityOutput.textContent=sens.value+'%';
 cameraSelect.addEventListener('change',()=>write('br3d_camera',cameraSelect.value));
 sens.addEventListener('input',()=>{sensitivityOutput.textContent=sens.value+'%';write('br3d_sensitivity',sens.value);});
 function refreshPlay(){play.disabled=busy||!loaded||mode==='duo';}
 function setTab(next){
  tab=next;document.querySelectorAll('[data-lobby-panel]').forEach(p=>p.hidden=p.dataset.lobbyPanel!==next);
  document.querySelectorAll('.lobbyNav [data-lobby-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lobbyTab===next)));
  document.getElementById(next==='characters'?'lobbyPreviewCharacters':'lobbyPreviewHome').append(document.getElementById('characterPreview'));
  if(next!=='settings')window.captureBind=null;
 }
 menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-lobby-tab],[data-lobby-mode]');if(!b)return;
  if(b.dataset.lobbyTab)setTab(b.dataset.lobbyTab);
  else{mode=b.dataset.lobbyMode;document.querySelectorAll('[data-lobby-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lobbyMode===mode)));document.getElementById('lobbyModeHint').hidden=mode!=='duo';refreshPlay();}
 });
 function mapThumbnail(id){
 const palettes={serra:['#a4cee0','#607d65','#354d42'],classic:['#acd7e8','#789c58','#426d43'],tropical:['#a1e4ec','#50a977','#247a68'],islands:['#a3d8ec','#769e67','#366c65']};
 const [sky,land,shade]=palettes[id]||palettes.classic;
 const trees=Array.from({length:22},(_,i)=>{const x=(i*67+19)%320,y=100+(i*37)%70,z=.5+(y-100)/110;return id==='tropical'?'<g transform="translate('+x+' '+y+') scale('+z+')"><path d="M0 0L3 -22" stroke="#826344" stroke-width="4"/><path d="M3 -22Q-12 -33 -20 -20Q-8 -23 3 -22Q17 -37 25 -20Q12 -25 3 -22Q7 -38 0 -39" stroke="#2b7650" stroke-width="5" fill="none"/></g>':'<g transform="translate('+x+' '+y+') scale('+z+')"><path d="M0 -20L-12 0H12Z" fill="'+shade+'"/><path d="M0 -20L0 0H12Z" fill="#244e3f"/><rect x="-2" width="4" height="5" fill="#6b543f"/></g>';}).join('');
 const mountains=id==='serra'?'<path d="M0 105L50 36L91 91L151 16L225 102L280 40L320 105Z" fill="#738d86"/><path d="M91 91L151 16L167 63L151 50L137 67Z" fill="#c9d6cc"/><path d="M225 102L280 40L320 105Z" fill="#4e7168"/>':'<path d="M0 96Q60 42 123 91Q200 42 320 96Z" fill="#79a58c"/>';
 const ground=id==='islands'?'<rect y="90" width="320" height="90" fill="#418ca6"/><path d="M0 115Q65 83 125 109L148 155Q73 180 0 155ZM186 102Q250 76 320 114V170Q244 180 184 149Z" fill="'+land+'" stroke="#d8c59b" stroke-width="5"/><path d="M128 133L195 127" stroke="#797e80" stroke-width="8"/>':id==='tropical'?'<path d="M0 90H320V180H0Z" fill="#389cb5"/><path d="M0 100Q120 75 235 100L320 132V180H0Z" fill="'+land+'" stroke="#dfcb91" stroke-width="6"/>':'<path d="M0 94Q90 82 170 98T320 95V180H0Z" fill="'+land+'"/><path d="M185 95L157 122L225 180H180L132 124L164 95Z" fill="#828b86"/>';
 const houses='<g fill="#d0bca3" stroke="#665d54"><path d="M88 112H108V128H88Z M112 119H136V138H112Z M244 108H265V125H244Z"/><path d="M84 112L98 101L112 112Z M108 119L124 107L140 119Z M240 108L254 97L269 108Z" fill="#a9664c"/></g>';
 return '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustração do mapa '+id+'"><rect width="320" height="180" fill="'+sky+'"/><circle cx="259" cy="28" r="17" fill="#fff1bc" opacity=".85"/>'+mountains+ground+trees+houses+'</svg>';
 }
 const selected=()=>{document.querySelectorAll('[data-map-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapId===pref.mapId)));document.querySelectorAll('[data-character-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.characterId===pref.characterId)));const map=BATTLE_MAPS[pref.mapId],art=document.getElementById('lobbyMapArt');art.className='mapArt map-'+pref.mapId;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());document.getElementById('lobbyMapName').textContent=map.name;document.getElementById('lobbyMapSize').textContent=map.size>=1000?(map.size/1000)+' × '+(map.size/1000)+' km':map.size+' × '+map.size+' m';document.getElementById('lobbyCharacterName').textContent=BATTLE_CHARACTERS[pref.characterId].name;};
 for(const [id,map]of Object.entries(BATTLE_MAPS)){
  const b=document.createElement('button');b.type='button';b.className='mapCard';b.dataset.mapId=id;
  const art=document.createElement('div');art.className='mapArt map-'+id;art.style.setProperty('--map-color',map.color);art.innerHTML=mapThumbnail(art.className.split('map-').pop());
  const title=document.createElement('strong');title.textContent=map.name;const detail=document.createElement('span');detail.textContent=map.description;b.append(art,title,detail);document.getElementById('mapChoices').append(b);
  b.addEventListener('click',async()=>{if(busy)return;busy=true;play.disabled=true;status.textContent=id==='serra'?'Carregando os cenários e a vegetação locais…':'Preparando mapa…';
   try{if(id==='serra')await BattleAssets.prepareScenery();pref.mapId=id;save();selected();status.textContent=BattleAssets.error||map.name+' · 75 bots · seleção salva';}
   catch(e){status.textContent='Falha ao carregar os cenários. Tente novamente ou selecione outro mapa.';console.warn(e);}finally{busy=false;refreshPlay();}
  });
 }
 for(const [id,c]of Object.entries(BATTLE_CHARACTERS)){
  const b=document.createElement('button');b.type='button';b.className='characterChoice';b.dataset.characterId=id;b.textContent=c.name;b.title=c.description;document.getElementById('characterChoices').append(b);
   b.addEventListener('click',()=>{pref.characterId=id;save();selected();showCharacter();status.textContent=c.description+' · seleção salva';});
 }
 function showCharacter(){
  if(!preview)return;if(preview.character){const old=preview.character;preview.scene.remove(old.group);const skeletons=new Set();old.group.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton);if(o.geometry&&!o.userData.sharedBattleGeometry)o.geometry.dispose();});skeletons.forEach(s=>s.dispose());old.mats.forEach(m=>m.dispose());}
  const c=buildImportedCharacter(pref.characterId)||buildCharacter({shirt:0x3fa7ff,pants:0x2b3a52});preview.character=c;c.group.rotation.y=-.28;c.gunMount.add(buildGunMesh(makeWeapon('fuzil',RARITIES[0])));preview.scene.add(c.group);
 }
 window.BattleMenu={ready(){
  if(!battleBridgeCompatible()){play.disabled=true;status.textContent='Atualize o JARVIS para 2.1.276 para jogar com a nova carteira de moedas.';return;}
  loaded=true;refreshPlay();status.textContent=BattleAssets.error||'Pronto · 75 bots em cada partida · escolhas salvas neste aparelho';selected();
  if(preview)return;const cv=document.getElementById('characterPreview'),r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.outputEncoding=THREE.sRGBEncoding;r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(260,290,false);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,260/290,.1,30);cam.position.set(2.9,1.75,4.6);cam.lookAt(0,1.05,0);scene.add(new THREE.HemisphereLight(0xe4f6ff,0x55634c,1.3));const light=new THREE.DirectionalLight(0xffffff,1);light.position.set(3,5,4);scene.add(light);preview={scene,cam,renderer:r,character:null};showCharacter();
  let previous=0;function frame(t){requestAnimationFrame(frame);if(document.hidden||menu.classList.contains('hidden')||t-previous<33)return;const dt=Math.min(.05,(t-previous)/1000);previous=t;const action=tab==='characters'?document.getElementById('previewMotion').value:'idle';if(preview.character)preview.character.group.position.y=action==='jump'?Math.abs(Math.sin(t/440))*.65:0;preview.character?.animate?.({moving:['walk','run','crouch-walk'].includes(action),running:action==='run',crouch:action.startsWith('crouch'),grounded:action!=='jump',vy:action==='jump'?3:0,dt,weapon:action==='aim'||action==='idle'});r.render(scene,cam);}requestAnimationFrame(frame);
 }};
 selected();setTab('home');
 fetch('assets/credits.json').then(r=>r.json()).then(credits=>{const box=document.getElementById('assetCreditsText');for(const c of credits){const p=document.createElement('p');p.textContent=c.title+' — '+c.author+' · '+c.license+' · '+(c.source||'Original JARVIS')+' · Posicionado/redimensionado; malhas agrupadas e texturas reduzidas em memória.';box.append(p);}}).catch(()=>{});
})();
