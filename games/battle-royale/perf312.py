import re,sys
from pathlib import Path
root=Path(sys.argv[1])
def edit(name,fn):
 p=root/name
 old=p.read_bytes().decode()
 s=fn(old.replace('\r\n','\n'))
 assert s!=old.replace('\r\n','\n'),name
 if '\r\n' in old:s=s.replace('\n','\r\n')
 p.write_bytes(s.encode())
 print('CHECK',p,len(s)-len(old))
def span(s,a,b,new):
 i=s.index(a);return s[:i]+new+s[s.index(b,i+len(a)):]
def rep(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
edit('index.html',lambda s:rep(rep(s,'FORTZONE 3.0.11','FORTZONE 3.0.12'),'<p>3.0.11 ·','<p>3.0.12 · Renderização por proximidade, vegetação e sombras locais. A distância de visão continua ajustável em Vídeo.</p><p>3.0.11 ·'))
edit('multiplayer.json',lambda s:re.sub(r'3\.0\.1[01]\b','3.0.12',s))
def game(s):
 s=rep(s,'  const scene = new THREE.Scene();\n  scene.fog','''  const scene = new THREE.Scene();
  // The identity root must not force matrix updates on every sleeping subtree.
  scene.matrixAutoUpdate=false;
  scene.fog''')
 s=span(s,'    const far=6500*','    renderSniper(dt);','')
 s=rep(s,'    updateBattleLOD();\n','')
 s=rep(s,'    camera.updateMatrixWorld();positionDriverPanel();','    updateBattleLOD();\n    camera.updateMatrixWorld();positionDriverPanel();')
 s=rep(s,'function updateBattleLOD(){','''// Only changes drawing. AI, ballistics, collision queries and the map keep the entire world.
function localView(p,scoped){
 const scale=FortzoneSettings.get('distance')/100;
 const height=Math.max(0,camera.position.y-arenaMeshHeight(p.x,p.z));
 const high=height>85;
 const range=scoped?720:high?680:Math.round(480*scale);
 const far=Math.ceil((high?Math.max(1120,height*1.7+450):scoped?960:range+175)/32)*32;
 const near=game.player.firstPerson?.10:.28;
 if(camera.far!==far||camera.near!==near){camera.far=far;camera.near=near;camera.updateProjectionMatrix();}
 return range;
}
function updateBattleLOD(){''')
 s=rep(s,' game.world?.update?.(p,t,game.training,camera);',''' const scoped=sniperAiming(),range=localView(p,scoped);
 game.world?.update?.(p,t,game.training,camera,range,scoped);''')
 s=rep(s,' const scoped=sniperAiming(),rain=',' const rain=')
 s=rep(s,'<130*130,chest','<72*72,chest')
 s=rep(s,'vehicleRenderRange=scoped?1280:960','vehicleRenderRange=range')
 s=rep(s,'(scoped?420:185)','(scoped?230:92)')
 s=span(s,'  const empty=new THREE.Matrix4().makeScale(0,0,0);game.bots.forEach',"  yield 'Distribuindo itens';", '''  for(const b of game.bots)b.lodTint=new THREE.Color(b.colorHex).lerp(new THREE.Color(0xb0aaa0),.16);
  game.botLOD.count=0;scene.add(game.botLOD);

''')
 s=rep(s,' for(let i=0;i<game.bots.length;i++){const b=game.bots[i],distance=', ''' let distant=0;
 const detail=botDetailRange(),limit2=(range-24)**2;
 for(let i=0;i<game.bots.length;i++){const b=game.bots[i],distance=''')
 s=rep(s,"distance>botDetailRange(b)**2;", "distance>detail**2;")
 s=rep(s,'if(far&&!b.wild){','if(far&&!b.wild&&distance<limit2){')
 s=span(s,'  }else matrix.makeScale(0,0,0);game.botLOD.setMatrixAt(i,matrix);'," if(game.mapId==='serra')", '''   game.botLOD.setMatrixAt(distant,matrix);game.botLOD.setColorAt(distant,b.lodTint??(b.lodTint=new THREE.Color(b.colorHex)));distant++;
  }
 }
 game.botLOD.visible=distant>0;game.botLOD.count=distant;
 if(distant){game.botLOD.instanceMatrix.needsUpdate=true;game.botLOD.instanceColor.needsUpdate=true;}
''')
 s=rep(s,"if(lastGraphicsScene!==game.scene||now-lastGraphics>10000){lastGraphics=now;lastGraphicsScene=game.scene;FortzoneSettings.applyScene(game.scene);}",'if(lastGraphicsScene!==game.scene){\n     lastGraphics=now;lastGraphicsScene=game.scene;FortzoneSettings.applyScene(game.scene);\n    }else if(now-lastGraphics>10000){\n     lastGraphics=now;FortzoneSettings.applyScene(game.scene,true);\n    }')
 s=rep(s,'return Math.min(300,base*zoom);','return zoom>1?Math.min(300,base*zoom):Math.min(100,base*.65);')
 s=rep(s,'l.mesh.visible=Math.hypot(l.x-g.player.pos.x,z-g.player.pos.z)<220;', '''const focus=g.events?.spectator&&g.events.target?.alive?g.events.target:g.player;
  l.mesh.matrixWorldAutoUpdate=l.mesh.visible=(l.x-focus.pos.x)**2+(z-focus.pos.z)**2<115**2;''')
 return s
edit('game.js',game)
def render(s):
 s=rep(s,'const local=game.mapId===\'costa\';\n  if(local){','{')
 s=rep(s,'local?Math.min(42,quality.shadowRange*.62):quality.shadowRange','Math.min(32,quality.shadowRange*.46)')
 s=rep(s,'near:1,far:420','near:112,far:259')
 s=rep(s,'(local?Math.max(2,quality.shadowEvery):quality.shadowEvery)','Math.max(3,quality.shadowEvery)')
 s=rep(s,'{low:1024,normal:2048,ultra:4096}','{low:512,normal:1024,ultra:2048}')
 s=rep(s,'   renderer.setClearColor(f.color);','''   // Ease into the horizon before the local camera clips the world.
   const end=camLimit();
   f.near=Math.min(f.near,end*.46);f.far=Math.min(f.far,end);
   renderer.setClearColor(f.color);''')
 s=rep(s,' function atmosphere(e,w,dt){',''' function camLimit(){
  const h=Math.max(0,camera.position.y-arenaMeshHeight(camera.position.x,camera.position.z));
  return h>85?Math.max(1070,h*1.7+400):sniperAiming()?900:480*FortzoneSettings.get('distance')/100+130;
 }
 function atmosphere(e,w,dt){''')
 s=span(s,' const dyn={scale:',' const sunPos=', ''' const dyn={scale:1,ema:16,wait:0,slow:0,stable:0};
 function dynamic(ms){
  if(FortzoneSettings.get('dynres')!=='on'){dyn.scale=1;dyn.slow=dyn.stable=dyn.wait=0;dyn.ema=16;return;}
  if(!(ms>0&&ms<1500)||document.hidden)return;
  const goal=1000/Math.min(50,Number(FortzoneSettings.get('fpslimit'))||50);
  dyn.ema+=(Math.min(ms,125)-dyn.ema)*.12;
  dyn.slow=ms>goal*1.15?dyn.slow+1:0;
  dyn.stable=dyn.ema<goal*.87?dyn.stable+ms:0;
  dyn.wait=Math.max(0,dyn.wait-ms);
  if(!dyn.wait&&dyn.slow>=5&&dyn.ema>goal*1.16&&dyn.scale>.58){
   dyn.scale=Math.max(.58,dyn.scale-(dyn.ema>goal*2?.16:.08));dyn.wait=900;dyn.slow=0;
  }else if(!dyn.wait&&dyn.stable>3500&&dyn.scale<1){
   dyn.scale=Math.min(1,dyn.scale+.06);dyn.wait=3000;dyn.stable=0;
  }
 }
''')
 return s
edit('fz2-render.js',render)
def terrain(s):
 s=rep(s,"const mesh=new THREE.Mesh(g,mat);if(!water)mesh.receiveShadow=true;mesh.name=name;scene.add(mesh);","""const mesh=new THREE.Mesh(g,mat);
   mesh.receiveShadow=!water;mesh.name=name;mesh.matrixAutoUpdate=false;
   if(shared)shared(mesh);
   (scene.localTiles??=[]).push(mesh);scene.add(mesh);""")
 s=s.replace("sectors(scene,ctx.shared,", "sectors(scene,null,").replace("false,W/32);","false,Math.min(512,W/32));").replace("true,W/32);","true,Math.min(512,W/32));")
 s=rep(s,'return {landscape,surface,update,wet,smooth,scopeDetail};','''return {landscape,surface,update,wet,smooth,scopeDetail,sectors};''')
 return s
edit('fz2-terrain.js',terrain)
def coast(s):
 s=rep(s,'{ultra:4096,normal:2048}[shading]||1024','{ultra:2048,normal:1024}[shading]||512')
 s=rep(s,"  const road=shared(new THREE.Mesh(asphalt,mats[6]));road.receiveShadow=true;road.name='Costa · estradas';scene.add(road);","""  // Index-only chunks reuse the original surface attributes, including seams and UVs.
  FZ2Terrain.sectors(scene,shared,asphalt,mats[6],'Costa · estradas',false,320);
  const nearbyTiles=[];
  streams.push(p=>{
   for(const tile of nearbyTiles)tile.visible=false;
   nearbyTiles.length=0;
   for(const tile of scene.localTiles){
    const b=tile.geometry.boundingBox;
    const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);
    const radius=tile.name==='Costa · estradas'?p.range+96:p.far+80;
    if(dx*dx+dz*dz<=radius*radius)nearbyTiles.push(tile);
    else tile.visible=false;
   }
  });
  visibility.push(f=>{for(const tile of nearbyTiles)tile.visible=!f||f.intersectsBox(tile.geometry.boundingBox);});""")
 s=rep(s,'range:Math.max(w,d,h)<2.76&&Math.min(w,d,h)<.10?175:1150','range:Math.max(w,d,h)<1.1?64:Math.max(w,d,h)<2.76&&Math.min(w,d,h)<.10?96:1150')
 s=rep(s,"     if(p.kind==='rug')continue;", """     for(const spot of spots)spot.range=42;
     if(p.kind==='rug')continue;""")
 s=rep(s,'  const spotCells=new WeakMap();','''  // r149 uses one instance count for both the depth pass and the main pass.
  // Pack local casters first. Restore the full count before the colour pass.
  const shadowBatches=[];
  const before=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
   before.apply(this,args);
   if(sun?.castShadow&&sun.shadow.needsUpdate&&renderer.shadowMap.enabled)
    for(const m of shadowBatches)if(m.visible&&m.castShadow)m.count=m.userData.casters;
  };
  function fullBatch(){this.count=this.userData.total;}
  function finishBatch(m,n,casters,changed){
   m.userData.total=m.count=n;m.visible=n>0;
   m.userData.casters=casters;m.castShadow=casters>0;
   if(changed&&n){m.instanceMatrix.updateRange.count=n*16;m.instanceMatrix.needsUpdate=true;}
  }
  const spotCells=new WeakMap();''')
 s=rep(s,'   mesh.count=0;mesh.castShadow=range>26;', '''   mesh.matrixAutoUpdate=false;
   mesh.onBeforeRender=fullBatch;shadowBatches.push(mesh);
   mesh.count=0;mesh.castShadow=false;''')
 s=rep(s,'    const candidates=[],shown=[];', '''    const furniture=/^field:(chair|table|armchair|sideboard|nightstand|cabinet|wardrobe|sofa|counter)$|bed|chair|drawer|shelf|table|stove|sofa/i.test(labId);
    const trim=/^field:(wood|window|frame)$/.test(labId);
    const candidates=[],shown=[];''')
 s=rep(s,'     if(!p.high)for(let i=Math.floor((p.x-range)/128);','''     const radius=Math.min(range,furniture?42:trim?64:p.scoped?range:range>200?260:84);
     if(!p.high&&(!furniture||p.height<36))for(let i=Math.floor((p.x-radius)/128);''')
 s=s.replace('p.x+range)/128','p.x+radius)/128').replace('p.z-range)/128','p.z-radius)/128').replace('p.z+range)/128','p.z+radius)/128')
 s=rep(s,'if(!s.gone&&d<=range*range)','if(!s.gone&&d+p.height*p.height<=Math.min(radius,s.range||radius)**2)')
 s=rep(s,'     let n=0,changed=false;\n     for(const s of candidates){','''     let n=0,changed=false,casters=0;
     for(const s of candidates){''')
 s=rep(s,'      if(shown[n]!==s.mat){','''      if(!trim&&s.distance<24*24)casters++;
      if(shown[n]!==s.mat){''')
 s=rep(s,'     mesh.count=n;mesh.visible=n>0;\n     if(changed)mesh.instanceMatrix.needsUpdate=true;','     finishBatch(mesh,n,casters,changed);')
 s=span(s,'   // Keep the original range','  // The asphalt shares','''   const byArea=new Map(),active=[],shown=[],local=[];
   if(!geometry.boundingSphere)geometry.computeBoundingSphere();
   const sphere=new THREE.Sphere(),bounds=new THREE.Box3();
   for(const spot of spots){
    const key=Math.floor(spot.x/80)+2048*Math.floor(spot.z/80);
    let cell=byArea.get(key);
    if(!cell)byArea.set(key,cell={all:[],near:[],box:new THREE.Box3()});
    cell.all.push(spot);
   }
   streams.push(p=>{
    active.length=local.length=0;
    const radius=Math.min(range,p.range);
    for(let i=Math.floor((p.x-radius)/80);i<=Math.floor((p.x+radius)/80);i++)
    for(let j=Math.floor((p.z-radius)/80);j<=Math.floor((p.z+radius)/80);j++){
     const cell=byArea.get(i+2048*j);if(!cell)continue;
     cell.near.length=0;cell.box.makeEmpty();
     for(const spot of cell.all){
      const d=(p.x-spot.x)**2+(p.z-spot.z)**2;
      if(spot.gone||d>radius*radius||d+Math.min(p.height,120)**2>spot.range**2)continue;
      sphere.copy(geometry.boundingSphere).applyMatrix4(spot.mat);
      if(p.height<60&&d<(42+sphere.radius)**2){local.push(spot);continue;}
      cell.near.push(spot);cell.box.union(sphere.getBoundingBox(bounds));
     }
     if(cell.near.length)active.push(cell);
    }
   });
   visibility.push(frustum=>{
    let n=0,changed=false;
    for(const spot of local){
     if(shown[n]!==spot.mat){mesh.setMatrixAt(n,spot.mat);shown[n]=spot.mat;changed=true;}
     n++;
    }
    for(const cell of active){
     if(frustum&&!frustum.intersectsBox(cell.box))continue;
     for(const spot of cell.near){
      if(shown[n]!==spot.mat){mesh.setMatrixAt(n,spot.mat);shown[n]=spot.mat;changed=true;}
      n++;
     }
    }
    finishBatch(mesh,n,local.length,changed);
   });
  }
''')
 s=rep(s,'  function update(p,t,training=false,view=null){','''  let lastRange=0,lastFar=0,lastBand=-1;
  function update(p,t,training=false,view=null,range=480,scoped=false){''')
 s=span(s,'   const ground=arenaMeshHeight(p.x,p.z),high=', '   lx=p.x;', '''   const ground=arenaMeshHeight(p.x,p.z),height=Number.isFinite(p.y)?Math.max(0,p.y-ground):0,high=height>85;
   const far=view?.far||672,band=Math.floor(Math.min(height,130)/5);
   if(!dirty&&high===above&&lastBand===band&&lastRange===range&&lastFar===far&&(p.x-lx)**2+(p.z-lz)**2<(high?900:16))return cull(view);
   above=high;lastRange=range;lastFar=far;lastBand=band;
   const eye={x:p.x,z:p.z,high,height,range,far,scoped};for(const fn of streams)fn(eye);
''')
 return s
edit('fortzone-coast.js',coast)
def wild(s):
 s=rep(s,' const grass=new THREE.InstancedMesh(plant(false),',' const grass=new THREE.InstancedMesh(plant(false,18),')
 s=rep(s,'plant(false,8)','plant(false,5)')
 s=rep(s,' let lastX,lastZ;',''' // Cache contiguous runs per meadow cell. Turning the camera only repacks
 // runs that enter or leave the frustum, never resamples the terrain.
 const fields=[grass,flowers,farGrass].map(m=>({m,runs:[],shown:[],matrices:new Float32Array(m.instanceMatrix.array.length),colors:new Float32Array(m.instanceMatrix.count*3)}));
 let lastX,lastZ;
 visibility.push(f=>{
  if(lastX==null)return;
  for(const a of fields){
   const m=a.m;let n=0,j=0,changed=false;
   for(const r of a.runs){
    if(f&&!f.intersectsBox(r.box))continue;
    if(a.shown[j]!==r||r.at!==n){
     a.shown[j]=r;r.at=n;changed=true;
     m.instanceMatrix.array.set(a.matrices.subarray(r.start*16,r.end*16),n*16);
     m.instanceColor.array.set(a.colors.subarray(r.start*3,r.end*3),n*3);
    }
    j++;n+=r.end-r.start;
   }
   a.shown.length=j;m.count=n;m.visible=n>0;
   if(changed){m.instanceMatrix.updateRange.count=n*16;m.instanceColor.updateRange.count=n*3;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;}
  }
 });''')
 s=rep(s,'if(p.high||!meadowStyle)','if(p.height>42||!meadowStyle)')
 s=rep(s,'  brush.clear();','  for(const a of fields)a.runs.length=a.shown.length=0;\n  brush.clear();')
 s=rep(s,"farR=quality==='low'?82:quality==='high'?132:112","farR=quality==='low'?57:quality==='high'?86:72")
 s=rep(s,'   let seed=(Math.imul(a,49157)','''   for(const field of fields)field.start=field.m.count;
   let minY=Infinity,maxY=-Infinity;
   let seed=(Math.imul(a,49157)''')
 s=rep(s,'    dummy.position.set(X,y-.032,Z);','''    if(y<minY)minY=y;if(y>maxY)maxY=y;
    dummy.position.set(X,y-.032,Z);''')
 s=rep(s,'  }\n  for(const m of [grass,flowers,farGrass]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}', '''   if(minY<=maxY){
    const box=new THREE.Box3(new THREE.Vector3(a*12-2,minY-1,b*12-2),new THREE.Vector3(a*12+14,maxY+3,b*12+14));
    for(const field of fields)if(field.m.count>field.start)field.runs.push({box,start:field.start,end:field.m.count,at:-1});
   }
  }
  for(const a of fields){
   const m=a.m;a.matrices.set(m.instanceMatrix.array.subarray(0,m.count*16));
   if(m.count)a.colors.set(m.instanceColor.array.subarray(0,m.count*3));
  }''')
 s=rep(s,'const {cells,geo,material,range,count,shadow}=batch;', 'const {cells,geo,material,range:maxRange,count,shadow}=batch;')
 s=rep(s,'  let X,Z;\n  streams.push(p=>{','''  let X,Z,previous;
  streams.push(p=>{
   const range=Math.min(p.range,maxRange,material===spray?80:Infinity);''')
 s=rep(s,'if(a===X&&b===Z)return;', 'if(a===X&&b===Z&&previous===range)return;previous=range;')
 return s
edit('costa-wild.js',wild)
def nature(s):
 s=rep(s,'  weather.group.visible=false;', '''  weather.group.visible=false;
  // Keep immutable plant transforms. Each refresh compacts only nearby plants.
  for(const group of chunks){
   group.matrixWorldAutoUpdate=false;
   for(const m of group.children)m.localPlants=m.instanceMatrix.array.slice();
  }''')
 s=rep(s,'for(const g of chunks)g.visible=lowPlants&&Math.hypot(g.position.x-p.x,g.position.z-p.z)<330;', '''for(const g of chunks){
    const dx=g.position.x-p.x,dz=g.position.z-p.z;
    g.matrixWorldAutoUpdate=g.visible=lowPlants&&altitude<60&&dx*dx+dz*dz<225*225;
    if(!g.visible)continue;
    for(const m of g.children){
     const a=m.localPlants;let n=0,changed=false;
     for(let i=0;i<a.length;i+=16){
      if((dx+a[i+12])**2+(dz+a[i+14])**2>65*65)continue;
      const b=m.instanceMatrix.array,j=16*n++;
      if(b[j+12]!==a[i+12]||b[j+14]!==a[i+14]){b.set(a.subarray(i,i+16),j);changed=true;}
     }
     m.count=n;m.visible=n>0;if(changed)m.instanceMatrix.needsUpdate=true;
    }
   }''')
 s=rep(s,'range=fine.has(key)?30:180','range=fine.has(key)?24:90')
 return s
edit('costa-nature.js',nature)
def bosque(s):
 s=rep(s,"p.high?3000:q==='low'?800:q==='high'?1900:1450,q==='low'?155:q==='high'?330:250","p.high?p.far-48:p.range+36,q==='low'?88:q==='high'?154:120")
 s=rep(s,'const R=faixa.value.x*zoomMax+14','const R=faixa.value.x*(p.scoped?zoomMax:1.6)+14')
 s=rep(s,'if(!s.gone&&d<(s.moita?105*105:r2))','if(!s.gone&&d<(s.moita?Math.min(r2,105*105):r2))')
 return s
edit('fz2-bosque.js',bosque)
edit('battle-vehicles.js',lambda s:rep(rep(s,'stationRenderRange=sniperAiming()?900:650','stationRenderRange=sniperAiming()?480:215'),'s.art.visible=(s.x-p.x)','s.art.matrixWorldAutoUpdate=s.art.visible=(s.x-p.x)'))
def props(s):
 s=rep(s,'  if(now()>(g.propTick||0)){g.propTick=now()+.22;', '''  const p=g.events?.spectator&&g.events.target?.alive?g.events.target.pos:g.player.pos;
  const scoped=sniperAiming(),range=scoped?720:480*FortzoneSettings.get('distance')/100;
  if(now()>(g.propTick||0)||range!==g.propRange||Math.abs(p.x-g.propX)+Math.abs(p.z-g.propZ)>12){
   g.propTick=now()+.22;g.propRange=range;g.propX=p.x;g.propZ=p.z;
   ''')
 s=s.replace('o.position.distanceToSquared(g.player.pos)','o.position.distanceToSquared(p)').replace('(o.userData.range||150)**2','Math.min(range,o.userData.range||55)**2').replace('d<150**2','d<90**2').replace('d>=150**2&&d<750**2','d>=90**2&&d<range**2')
 return s
edit('expedition.js',props)

def settings(s):
 s=rep(s,'function applyScene(scene){','function applyScene(scene,onlyVisible=false){')
 s=rep(s,'  scene.traverse(o=>{if(o.userData.fzContactShadow)', '''  const visited=new Set();
  scene[onlyVisible?'traverseVisible':'traverse'](o=>{if(o.userData.fzContactShadow)''')
 s=rep(s,'[o.material])if(m){for(const prop','[o.material])if(m&&!visited.has(m)){visited.add(m);for(const prop')
 return s
edit('fortzone-settings.js',settings)
# Ensure both the ZIP and main disable the shadow pass immediately when changed in the menu.
edit('game.js',lambda s:rep(s,"if(game.highShadow310)renderer.shadowMap.enabled=false;","if(game.highShadow310||FortzoneSettings.get('shadows')==='off')renderer.shadowMap.enabled=false;"))
