from pathlib import Path
import re,sys
root=Path(sys.argv[1])
def read(name): return (root/name).read_bytes().decode()
def save(name,s): (root/name).write_bytes(s.encode())
def cut(s,a,b):
 i=s.index(a)
 return s[:i]+s[s.index(b,i+len(a)):]
def rep(s,a,b):
 assert a in s,a
 return s.replace(a,b)
save('multiplayer.json',rep(read('multiplayer.json'),'3.0.3','3.0.4'))
s=read('index.html').replace('3.0.3','3.0.4').replace('2.11.3','3.0.4')
s=rep(s,"'costa-studio.js',",'')
s=cut(s,'<h3 id="lobbyCharacterName"', '<div id="lobbyStatusSlot"')
s=rep(s,'aria-label="Prévia 3D do personagem"','tabindex="0" aria-label="Prévia 3D. Arraste ou use as setas para girar."')
i=s.index('<div id="loadingMatch"')
j=s.index('</div></div>',i)+12
meter=s[i:j]
s=s[:i]+s[j:]
s=rep(s,'  <!-- Three.js', '  '+meter+'\n  <!-- Three.js')
save('index.html',s)
s=read('menu.js')
s=rep(s,"CostaStudio.install(play);","").replace("['edit','test'].includes(mode)?'normal':mode","mode")
s=cut(s,"if(['edit','test'].includes(mode))","if(mode==='training')")
s=cut(s,"if(mode==='edit')","finishGameMouseCapture();")
s=rep(s,"playBtn.disabled=false;playBtn.textContent='CANCELAR';","playBtn.disabled=true;playBtn.setAttribute('aria-busy','true');")
s=rep(s,'playBtn.innerHTML=original;',"""playBtn.removeAttribute('aria-busy');playBtn.innerHTML=original;""")
s=rep(s,"time.textContent=[","const value=[").replace(".join(':');\n    };",".join(':');\n      if(time.textContent!==value)time.textContent=value;\n    };")
if 'if(time.textContent!==value)' not in s:
 s=rep(s,".join(':');",".join(':');if(time.textContent!==value)time.textContent=value;")
s=rep(s,'setInterval(update,150)','setInterval(update,250)')
save('menu.js',s)
s=read('game.js')
s=rep(s,'if(CostaStudio.editing&&!CostaStudio.walking)return false;','')
s=rep(s,'CostaStudio.begin(options.studio);','')
s=cut(s,'CostaStudio.items.filter(o=>','for (let i = 0; i < botCount; i++)')
s=rep(s,'CostaStudio.loot(game);','')
s=cut(s,'const startStudio=','if(game.training)BattleEvents.training(game);')
s=rep(s,'CostaStudio.close();','')
s=cut(s,'if(CostaStudio.editing){','update(dt, now / 1000')
s=rep(s,'for (const c of game.chests) c.update(dt, t);','for (const c of game.chests) if(c.group.visible||c.opened)c.update(dt, t);')
s=rep(s,'if(true){\n  for(const chest of game.chests)',"const scoped=sniperAiming();\n {\n  for(const chest of game.chests)")
s=s.replace('vehicleRenderRange=sniperAiming()?1280:960','vehicleRenderRange=scoped?1280:960').replace('distance<(sniperAiming()?420:185)','distance<(scoped?420:185)')
s=rep(s,'b.shadow.visible=b.mesh.visible','b.mesh.matrixWorldAutoUpdate=b.mesh.visible;b.shadow.visible=b.mesh.visible')
s=rep(s,'const rain=game.training?0:BattleEvents.weatherAt(t).rain;\n for(const a of friendBattle','const rain=game.training?0:BattleEvents.weatherAt(t).rain;\n for(const a of friendBattle')
s=rep(s,'const scoped=sniperAiming();\n {','const scoped=sniperAiming(),rain=game.training?0:BattleEvents.weatherAt(t).rain;\n {')
s=rep(s,'const swell=game.training?0:BattleEvents.weatherAt(t).rain,vehicleRenderRange','const swell=rain,vehicleRenderRange')
s=rep(s,'const rain=game.training?0:BattleEvents.weatherAt(t).rain;\n for(const a of friendBattle','for(const a of friendBattle')
save('game.js',s)
s=read('arena-content.js')
s=rep(s,"if(CostaStudio.omit({x,z,kind:'warehouse',f:1,serial}))return;","")
s=rep(s,"||CostaStudio.omit({x,z,kind:'cabin',f,serial})","")
s=rep(s,"CostaStudio.height(x,z,FortzoneCoast.height(x,z))","FortzoneCoast.height(x,z)")
s=cut(s,'for(const o of CostaStudio.items){','return cv;')
s=cut(s,'function arenaGroundBase(x,z){','function arenaRoadHeight(x,z)')
s=rep(s,'function arenaRoadHeight(x,z)',"""function arenaGroundBase(x,z,y=arenaMeshHeight(x,z),prior=Infinity){
 if(ACTIVE_MAP.flatRoads)return y;
 const d=arenaRoadDistance(x,z);
 if(y<1.4&&d<=5.05&&prior<.89)return y;
 if(d>=12||(y<1.4&&d>5.05))return y;
 const shoulder=1-smooth01(clamp01((d-5)/7));
 return y+(Math.max(y+.04,1.44)-y)*shoulder;
}
function arenaHeight(x,z){return arenaGroundBase(x,z);}
function arenaActorGround(x,z,prior){return arenaGroundBase(x,z,arenaMeshHeight(x,z),prior);}
function arenaRoadHeight(x,z)""")
save('arena-content.js',s)
s=read('battle-vehicles.js')
s=cut(s,'for(const o of CostaStudio.items)','if(gameRef.training){')
s=rep(s,'studioCar:id=>instantiate(have(id),0,0).group,','')
save('battle-vehicles.js',s)
s=read('costa-districts.js')
s=s[:s.index(' if(!env.theme)CostaStudio.populate')]+s[s.rindex(' function service(idx,s){'):]
s=rep(s,'if(!site.custom&&CostaStudio.omit(site))return;','')
s=rep(s,'if(CostaStudio.omit(site))continue;','')
save('costa-districts.js',s)
s=read('costa-nature.js')
s=rep(s,'typeof CostaStudio==="undefined"?{snow,lava,forest}:CostaStudio.region(x,z,Costa32.climate(x,z,{snow,lava,forest}))','Costa32.climate(x,z,{snow,lava,forest})')
s=re.sub(r" if\(typeof CostaStudio[^\n]*",'',s)
s=rep(s,'const low=p.y<ground(p.x,p.z)+100,lowPlants=p.y<ground(p.x,p.z)+120','const altitude=p.y-ground(p.x,p.z),low=altitude<100,lowPlants=altitude<120')
s=rep(s,'const {m,key}=a,near=Math.hypot(m.position.x-p.x,m.position.z-p.z);m.visible=near<(fine.has(key)?30:180)&&low;if(!m.visible)continue;',"""const {m,key}=a,range=fine.has(key)?30:180;
    const d2=(m.position.x-p.x)**2+(m.position.z-p.z)**2;
    m.matrixWorldAutoUpdate=m.visible=low&&d2<range*range;if(!m.visible)continue;
    const near=Math.sqrt(d2);""")
save('costa-nature.js',s)
s=read('fz2-terrain.js')
s=rep(s,"if(!theme||CostaStudio.items.some(o=>['snow','woods','lava','plain'].includes(o.t)))","if(!theme)")
s=s.replace('studioBiome','coastBiome').replace('vStudio','vCoastBiome').replace('&&!CostaStudio.editing','')
save('fz2-terrain.js',s)
(root/'costa-studio.js').unlink()
s=read('battle-lobby.js')
s=cut(s,' const social=action(', ' if(window.parent!==window)action(friends')
s=rep(s," menu.append(friends);"," menu.append(friends);friends.id='friends23';")
s=rep(s,"social.setAttribute('aria-expanded','false');social.focus()",'''bar.querySelector('[data-nav="home"]').focus()''')
s=rep(s,"social.setAttribute('aria-expanded','true');","")
s=cut(s," const atalhos25="," backdrop24();")
s=rep(s,"document.getElementById('lobbyCharacterName').textContent=BATTLE_CHARACTERS[pref.characterId].name;","")
s=rep(s,'c.group.rotation.y=-.28;',"""// Local uniforms keep the preview lights out of matches.
  if(c.pilot)for(const name of ['Face','Hair','Legs','Torso','Coat']){
   const u=c.model.getObjectByName(name)?.material?.uniforms;
   if(!u?.uKey)continue;
   u.uKey={value:new THREE.Vector3(-.52,.68,.55).normalize()};
   u.uAir={value:new THREE.Color(1.05,.98,.9)};
   u.uDusk={value:new THREE.Color(.76,.79,.88)};
   u.uKeyTint={value:new THREE.Color(1,.955,.90)};
   u.uAura={value:new THREE.Color(.075,.04,.018)};
  }
  c.group.rotation.y=-.12;""")
s=rep(s,'let orbit=.12,drag=null,previewZoom=1;',"""let orbit=.12,personYaw=-.12,drag=null,previewZoom=1;
  function rotateBy(angle){
   if(preview.asset)orbit+=angle;
   else personYaw=(personYaw+angle)%(Math.PI*2);
   preview.dirty=true;
  }
  cv.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();rotateBy(e.key==='ArrowLeft'?-.18:.18);
  };
  """)
s=rep(s,"if(tab!=='characters')return;drag={x:e.clientX,id:e.pointerId};","if(!['home','characters'].includes(tab)||!e.isPrimary||e.button!==0||drag)return;e.preventDefault();drag={x:e.clientX,id:e.pointerId};")
s=rep(s,'orbit+=(e.clientX-drag.x)*.012;','rotateBy((e.clientX-drag.x)*.012);')
s=rep(s,"cv.addEventListener(event,()=>{drag=null;});","cv.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});")
s=rep(s,"tab==='home'?-.30:orbit","personYaw")
s=rep(s,"||t-previous<16","||t-previous<(tab==='home'&&!drag?32:15)")
s=rep(s,"cam.position.set(.05,1.15,Math.max(3.68,2.3/cam.aspect));cam.lookAt(0,1.074,0);","cam.position.set(0,1.09,Math.max(3.54,2.12/cam.aspect));cam.lookAt(0,.968,0);")
s=rep(s,"Math.sqrt(500000/(w*h))","Math.sqrt(820000/(w*h))")
s=rep(s,'play.disabled=!window.MatchLoad?.busy&&(busy||!loaded);','play.disabled=!!window.MatchLoad?.busy||busy||!loaded;')
save('battle-lobby.js',s)
for f in ('campo22.css','campo23.css','lobby25.css','hangar.css'):
 s=read(f)
 s=re.sub(r'(?m)^#menu \.lobbyCharacter \[data-lobby-tab=characters\][^\n]*\n','',s)
 s=re.sub(r'#menu #atalhos25[^{]*\{[^}]*\}','',s)
 s=s.replace('#menu #social23,','').replace(',#menu #social23:hover','')
 s=re.sub(r'#menu #social23\{[^}]*\}','',s)
 if f=='hangar.css':
  s=cut(s,'#loadingMatch{','#rivalLink{')
  s=rep(s,'#rivalLink{',"""#menu.preparing #playBtn{visibility:hidden;pointer-events:none}
#loadingMatch[hidden]{display:none}
#loadingMatch{position:fixed;z-index:10000;left:56%;transform:translateX(-50%);bottom:max(16px,2.8vh);display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;gap:clamp(10px,1.1vw,22px);width:clamp(440px,37vw,720px);max-width:94vw;box-sizing:border-box;background:linear-gradient(90deg,#09080552,#09080580 42%,#09080547);border-block:1px solid #f9d99638;border-radius:4px;color:#fff;text-shadow:0 1px 4px #000,0 0 10px #000;font:600 clamp(14px,1.08vw,21px)/1.15 var(--cond);padding:.56em .92em}
#loadingMatch time{font-variant-numeric:tabular-nums;color:#ffc554;font-size:1.22em}
#loadingMatch button{background:#100e0973;border:1px solid #f2b63294;border-radius:3px;color:#ffd477;font:inherit;cursor:pointer;padding:.46em .88em;margin:0}
#loadingMatch button:hover,#loadingMatch button:focus-visible{background:#f2b632;color:#141009}
@media(max-width:1000px){#loadingMatch{left:50%;bottom:12px;width:min(94vw,480px);gap:10px}}
#rivalLink{""")
  s=rep(s,'#rivalLink a{color:var(--yellow)}','#rivalLink a{color:#ffdb8c}')
 if f=='lobby25.css':
  s=rep(s,'#menu #lobbyPreviewHome:before{background:radial-gradient(ellipse,#000000b8 0%,#00000070 30%,transparent 66%)}',"""#menu #lobbyPreviewHome:before{inset:auto 22% 4.2%;height:5%;pointer-events:none;background:radial-gradient(ellipse,#080401e0 0%,#0a050394 20%,transparent 69%)}
#menu #lobbyPreviewHome canvas,#menu #lobbyPreviewCharacters canvas{touch-action:none;pointer-events:auto;cursor:grab;user-select:none}
#menu #characterPreview:active{cursor:grabbing}
#menu #characterPreview:focus-visible{outline:1px solid #ffc45177;outline-offset:-3px}
#menu #lobbyPreviewHome canvas{filter:drop-shadow(1px 4px 4px #12070269)}""")
 save(f,s)
s=read('fortzone-coast.js')
a=s.index('   const byArea=new Map();',s.index('  function stream('))
b=s.index('  // The asphalt',a)
s=s[:a]+"""   // Keep the original range and visibility for the sun shadow camera.
   // Large instanced batches have no native per-instance frustum test.
   const byArea=new Map(),active=[],shown=[];
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   const sphere=new THREE.Sphere(),bounds=new THREE.Box3();
   for(const spot of spots){
    const key=Math.floor(spot.x/80)+2048*Math.floor(spot.z/80);
    let cell=byArea.get(key);
    if(!cell)byArea.set(key,cell={all:[],near:[],box:new THREE.Box3()});
    cell.all.push(spot);
   }
   streams.push(p=>{
    active.length=0;
    for(let i=Math.floor((p.x-range)/80);i<=Math.floor((p.x+range)/80);i++)
    for(let j=Math.floor((p.z-range)/80);j<=Math.floor((p.z+range)/80);j++){
     const cell=byArea.get(i+2048*j);if(!cell)continue;
     cell.near.length=0;cell.box.makeEmpty();cell.shadow=false;
     for(const spot of cell.all){
      const d=(p.x-spot.x)**2+(p.z-spot.z)**2;
      if(spot.gone||d>Math.min(range,spot.range||range)**2)continue;
      cell.near.push(spot);
      sphere.copy(geometry.boundingSphere).applyMatrix4(spot.mat);
      cell.box.union(sphere.getBoundingBox(bounds));
      if(d<(265+sphere.radius)**2)cell.shadow=true;
     }
     if(cell.near.length)active.push(cell);
    }
   });
   visibility.push(frustum=>{
    let n=0,changed=false;
    for(const cell of active){
     if(!cell.shadow&&frustum&&!frustum.intersectsBox(cell.box))continue;
     for(const spot of cell.near){
      if(shown[n]!==spot.mat){mesh.setMatrixAt(n,spot.mat);shown[n]=spot.mat;changed=true;}
      n++;
     }
    }
    mesh.count=n;mesh.visible=n>0;
    if(changed)mesh.instanceMatrix.needsUpdate=true;
   });
  }
"""+s[b:]
s=rep(s,'candidates.length=0;shown.length=0;','candidates.length=0;')
save('fortzone-coast.js',s)
s=read('build.js')
i=s.index('  for (const a of nearbyColliders(game.worldColliders,x,z))')
j=s.index('  return g;',i)
s=s[:i]+"""  // Point queries touch exactly one grid cell. No per-foot array or Set.
  const list=game.worldColliders,grid=treeColliderIndexes.get(list);
  const dynamic=grid?(treeColliderNonTrees.get(list)||list):list;
  const local=grid?.get(Math.floor(x/16)+','+Math.floor(z/16));
  for(let pass=0;pass<(local?2:1);pass++){
    const candidates=pass?local:dynamic;
    for(let i=0;i<candidates.length;i++){
      const a=candidates[i];
      if(a.removed||a.bridgeDeck||x<a.minX||x>a.maxX||z<a.minZ||z>a.maxZ)continue;
      const top=typeof a.surfaceY==='function'?a.surfaceY(x,z):a.top;
      if(top<=curY+.6&&top>g)g=top;
    }
  }
"""+s[j:]
save('build.js',s)
