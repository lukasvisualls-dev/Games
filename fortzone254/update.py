"""Apply only to verified FORTZONE 2.5.3. Require the original rig and clips before enabling Anime Pilot."""
from pathlib import Path
import json
def rep(f,a,b):
 p=Path(f);raw=p.read_bytes();nl=b'\r\n' if b'\r\n' in raw else b'\n';s=raw.decode().replace('\r\n','\n')
 if s.count(a)!=1: raise ValueError(f'{f}: anchor count {s.count(a)} for {a[:80]}')
 p.write_bytes(s.replace(a,b).replace('\n',nl.decode()).encode())
rep('index.html',"'fortzone-human.js','battle-assets.js'","'fortzone-human.js','anime-pilot.js','battle-assets.js'")
rep('arena-content.js','const BATTLE_CHARACTERS={...OperatorKit.models};',"const BATTLE_CHARACTERS={...OperatorKit.models,'anime-pilot':{name:'Anime Pilot',description:'Personagem original de Andrew DiZenzo · movimentos próprios · MIT'}};")
rep('battle-assets.js','await Promise.all([KinemIQ.load(),OperatorSurface.load()])','await Promise.all([KinemIQ.load(),OperatorSurface.load(),AnimePilot.load()])')
rep('battle-assets.js'," });\n})();"," });\n if(AnimePilot.ready)BattleAssets.realism[AnimePilot.id]=true;\n})();")
rep('battle-assets.js','function buildImportedCharacter(id){','function buildImportedCharacter(id){\n if(id===AnimePilot.id)return AnimePilot.create();')
rep('battle-lobby.js',"const selected=()=>{","""const pilotPerspective=document.createElement('div');pilotPerspective.className='kiqVariants';pilotPerspective.id='animePilotPerspective';pilotPerspective.hidden=true;
 pilotPerspective.setAttribute('role','group');pilotPerspective.setAttribute('aria-label','Perspectiva da Anime Pilot');
 document.getElementById('characterChoices').after(pilotPerspective);
 for(const [id,label]of [['first','Primeira pessoa'],['third','Terceira pessoa']]){
  const b=document.createElement('button');b.type='button';b.dataset.perspective=id;b.textContent=label;
  b.onclick=()=>{AnimePilot.setPreference(id);selected();showCharacter();};pilotPerspective.append(b);
 }
 const pilotClips=document.createElement('label');pilotClips.className='lobbyCamera';pilotClips.hidden=true;pilotClips.textContent='Animação original ';const clipSelect=document.createElement('select');clipSelect.id='animePilotClip';
 for(const [key,label]of [['Idle_Loop','Parada'],['Stroll_Loop','Passeio'],['Walk_Loop','Caminhar'],['Trot_Loop','Trote'],['Jog_Loop','Corrida leve'],['Run_Loop','Corrida'],['Sprint_Loop','Sprint'],['Jump_Start','Salto'],['Jump_Land','Aterrissagem'],['Dash','Arranque'],['Shot','Disparo'],['Guard','Defesa'],['Helm_Loop','Postura de comando'],['Idle_Glove','Ajustar luva'],['Idle_Look','Olhar ao redor']])clipSelect.add(new Option(label,key));
 pilotClips.append(clipSelect);motionChoice.parentElement.after(pilotClips);
 const selected=()=>{
  const pilot=pref.characterId===AnimePilot.id;pilotClips.hidden=!pilot;motionChoice.parentElement.hidden=pilot;emoteChoice.parentElement.hidden=pilot;
  document.getElementById('fortzoneWardrobe').hidden=pilot;document.getElementById('fzEditor').hidden=pilot;
  pilotPerspective.hidden=pref.characterId!==AnimePilot.id;
  for(const b of pilotPerspective.children)b.setAttribute('aria-pressed',String(b.dataset.perspective===AnimePilot.preference()));
  """)
rep('battle-lobby.js',"b.addEventListener('click',()=>{const id=b===mainChoice?mainId:slot;if(id.startsWith('soldier-')","b.addEventListener('click',()=>{const id=b===mainChoice?mainId:slot;if(id===AnimePilot.id&&!AnimePilot.ready){status.textContent='Anime Pilot: modelo original ainda não instalado.';return;}if(id.startsWith('soldier-')")
rep('battle-lobby.js',"if(pref.characterId.startsWith('soldier-')&&!BattleAssets.realism[pref.characterId])","if(!BattleAssets.realism[pref.characterId])")
rep("battle-lobby.js","loaded=!!BattleAssets.realism[pref.characterId]","document.querySelector('[data-character-id=\"anime-pilot\"]').disabled=!AnimePilot.ready;loaded=!!BattleAssets.realism[pref.characterId]")
rep('battle-lobby.js',"c.gunMount.add(buildGunMesh(makeWeapon('fuzil',RARITIES[0]),pref.weaponSkin));","if(!c.pilot)c.gunMount.add(buildGunMesh(makeWeapon('fuzil',RARITIES[0]),pref.weaponSkin));")
rep('battle-lobby.js',"preview.character.gunMount.visible=armed;","preview.character.gunMount.visible=armed&&!preview.character.pilot;")
rep('battle-lobby.js',"{preview:true,moving:","{preview:true,previewClip:preview.character?.pilot?(tab==='characters'?clipSelect.value:'Idle_Loop'):null,moving:")
# Native upstream animations only; current match mechanics are unaffected.
rep('player.js','this.firstPerson=true;this.vehicleFirstPerson=true;','this.firstPerson=characterId!==AnimePilot.id||AnimePilot.preference()===\'first\';this.vehicleFirstPerson=true;')
rep('player.js','updateHeldVisual(dt=.016){','updateHeldVisual(dt=.016){\n    if(this.char.pilot)return;')
rep('player.js','passoClipe(moving,swimming,dt,emote){','passoClipe(moving,swimming,dt,emote){\n    if(this.char.pilot)return;')
rep('player.js',"if(!this.char.kiq&&(swimming||this.boia))","if(!this.char.pilot&&!this.char.kiq&&(swimming||this.boia))")
rep('player.js',"const temClipe=typeof OperatorAnim!=='undefined'&&OperatorAnim.pronto&&","const temClipe=!this.char.pilot&&typeof OperatorAnim!=='undefined'&&OperatorAnim.pronto&&")
rep('game.js',"function updateFirstPersonView(dt=.016){","function updateFirstPersonView(dt=.016){\n if(game.player.char.pilot){if(game.fpView)game.fpView.group.visible=false;return;}")
rep('game.js',"p.firstPerson=true;p.vehicleFirstPerson=false;","p.firstPerson=!p.char.pilot||AnimePilot.preference()==='first';p.vehicleFirstPerson=false;")
rep('game.js',"p.shoulderBlend=0;p.shoulderView=false;p.mesh.visible=false;","""p.shoulderBlend=0;p.shoulderView=false;p.mesh.visible=false;
  if(p.char.pilot){
    p.mesh.visible=p.alive;p.char.firstPerson(p.firstPerson);
    if(p.firstPerson||sniperAiming()){
      p.mesh.updateMatrixWorld(true);const eye=p.char.rig.head.getWorldPosition(new THREE.Vector3());
      // The camera is placed just forward of the original head and never uses foreign hands.
      eye.y+=.115;eye.addScaledVector(forwardVec(game.camYaw,0),.075);
      const prop=p.char.gunMount.children[0];
      if(sniperAiming())p.mesh.visible=false;
      else if(standardAiming()&&prop?.userData.pilotSight){
        const sight=prop.localToWorld(new THREE.Vector3().fromArray(prop.userData.pilotSight));
        const shift=sight.sub(eye);eye.add(shift.addScaledVector(f,-shift.dot(f)));
      }
      camera.position.copy(eye);camera.lookAt(eye.clone().addScaledVector(f,10));return;
    }
    // Keep the shoulder camera inside the navigable space, shortening against walls.
    const anchor=new THREE.Vector3(p.pos.x,p.pos.y+1.42,p.pos.z);
    const desired=anchor.clone().addScaledVector(f,-3.2).addScaledVector(right,.48);desired.y+=.48;
    const probe=anchor.clone();let best=anchor.clone();
    for(let i=1;i<=24;i++){
      probe.copy(anchor).lerp(desired,i/24);
      if(probe.y<terrainHeight(probe.x,probe.z)+.18||BattleAssets.solidAt(probe.x,probe.z,probe.y,.18)||nearbyColliders(game.worldColliders,probe.x,probe.z,.18).some(a=>!a.removed&&!a.supportOnly&&probe.y<coastContact(a,probe.x,probe.z,.18)+.18&&probe.y>=(a.bottom??-Infinity)-.18&&circleRectOverlapXZ(probe.x,probe.z,.18,a)))break;
      best.copy(probe);
    }
    p.shoulderView=true;camera.position.copy(best);camera.lookAt(anchor.clone().addScaledVector(f,16));return;
  }""")
rep('game.js',"if(vehicle){\n    p.mesh.visible=true;","if(vehicle){\n    p.char.firstPerson?.(false);p.mesh.visible=true;")
# New operator IDs must not be offered to a client with old content.
rep('friend-multiplayer.js','const content=31;','const content=32;')
p=Path('CREDITOS-E-LICENCAS.md')
p.write_text(p.read_text()+'\n## Anime Pilot (adaptação para Three.js)\nAndrew DiZenzo — MIT — https://github.com/andrewtdiz/anime-pilot/tree/acd77b1dc71295ae664a1c0c40779b85bf34cda2. Texturas e código originais, sem as imagens de referência excluídas da licença.\n')
rep('battle-lobby.js',"for(const b of document.querySelectorAll('#characterChoices button,.kiqVariants button'))tile(b.textContent,b.getAttribute('aria-pressed')==='true',()=>b.click()).disabled=b.disabled;", """for(const b of document.querySelectorAll('#characterChoices button,.kiqVariants button')){
     if(b.parentElement===pilotPerspective&&pref.characterId!==AnimePilot.id)continue;
     if(b.parentElement===variants&&pref.characterId===AnimePilot.id)continue;
     const card=tile(b.textContent,b.getAttribute('aria-pressed')==='true',()=>b.click());card.disabled=b.disabled;
     if(b.parentElement===pilotPerspective){
       const tag=document.createElement('strong');tag.textContent=b.dataset.perspective==='first'?'1ª':'3ª';
       tag.style.cssText='display:block;font-size:1.65em;color:#ffca48;margin-bottom:.35em';card.firstChild.replaceWith(tag);
     }
   }""")
rep('player.js','refreshArmor(){\n    const kinds=', 'refreshArmor(){\n    if(this.char.pilot)return;\n    const kinds=')
rep('fortzone-models.js','return {gear,viewHands,roundedBox,','return {gear,viewHands,sightCenter,roundedBox,')
rep('player.js',"if (it) this.char.gunMount.add(it.kind==='weapon'?buildGunMesh(it,this.cosmetics?.weaponSkin,true,this.cosmetics?.weaponPaint):it.kind==='heal'?buildHealMesh(it,true):buildItemMesh(it));","""if(it){
      const prop=it.kind==='weapon'?buildGunMesh(it,this.cosmetics?.weaponSkin,true,this.cosmetics?.weaponPaint):it.kind==='heal'?buildHealMesh(it,true):buildItemMesh(it);
      if(this.char.pilot&&it.kind==='weapon'){
        prop.updateMatrixWorld(true);
        prop.userData.pilotSight=FortzoneModels.sightCenter(prop,new THREE.Box3().setFromObject(prop),it).toArray();
      }
      this.char.gunMount.add(prop);
    }""")
rep('game.js','const f = forwardVec(game.camYaw, game.camPitch);\n  const p=(sniperAiming()',"""const f=game.player.char.pilot?camera.getWorldDirection(new THREE.Vector3()):forwardVec(game.camYaw, game.camPitch);
  const p=game.player.char.pilot?camera.position.clone():(sniperAiming()""")
rep('index.html','FORTZONE 2.5.3','FORTZONE 2.5.4')
rep('multiplayer.json','"version":"2.5.3"','"version":"2.5.4"')
rep('multiplayer.json','"content":31','"content":32')
