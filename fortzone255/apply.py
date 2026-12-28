from pathlib import Path
import shutil,sys
src=Path(__file__).resolve().parent
def patch(f,*pairs):
 p=Path(f);s=p.read_text()
 for a,b in pairs:
  assert s.count(a)==1,(f,a,s.count(a))
  s=s.replace(a,b)
 p.write_text(s)
shutil.copy(src/'effects.js','effects.js')
d=Path('assets/boreal');d.mkdir(exist_ok=True)
repo=Path(sys.argv[1])
for n in ['coastal_pine.glb','woodland_oak.glb']:shutil.copy(repo/'experiments/vegetation_grass/demo/assets/trees'/n,d/n)
for n in ['LICENSE','THIRD_PARTY_NOTICES.md']:shutil.copy(repo/n,d/n)
patch('index.html',("'anime-pilot.js'","'effects.js','anime-pilot.js'"),('FORTZONE 2.5.4','FORTZONE 2.5.5 — TESTE'))
patch('multiplayer.json',('2.5.4','2.5.5'),('"content":32','"content":33'))
patch('friend-multiplayer.js',('const content=32;','const content=33;'))
patch('game.js',('  updateCamera(dt);','  BorealFX.tick(game,dt);updateCamera(dt);'))
patch('anime-pilot.js',('speed, 0, clock, dt','speed, BorealFX.gust.value, clock, dt'),('c *= 1.0 + gBright;', '''c += vec3(.045,.062,.11)*pow(1.-facing,3.)*(hair+.45*cloth)*(.45+.55*lit);
    c *= 1.0 + gBright;'''))
patch('fz2-weather.js',('const force=.42+rain','BorealFX.weather({rain},e.time,dt);const force=.42+BorealFX.gust.value*.7+rain'),('vec3(2.4,0.,.9)','vec3(2.4+rain*(1.4+.65*sin(clock*.8)),0.,.9+rain)'))
patch('fz2-render.js',('float h=q.y,corte=mix(.63,.41,cover);','float h=q.y,corte=mix(.63,.41,cover)-gloom*.066;'),('q.xz*.70-w*.6','q.xz*.70-w*(.6+h*gloom*1.3)'),('transformed.xz+=fzS*fzH*fzDir;', '''transformed.xz+=fzS*fzH*fzDir;
     vec2 away=fzXZ-cameraPosition.xz;
     transformed.xz+=away*max(0.,1.-length(away)/1.65)*fzH*.44*step(.14,${scale.toFixed(4)});'''))
patch('fz2-terrain.js',('w=position;d=depthM;', '''w=position;d=depthM;
     float swell=dot(w.xz,vec2(.157,.113))-clock*1.46;
     w.y+=(.052+.078*storm)*sin(swell)*smoothstep(.0,1.3,d);'''),('vec3 n=normalize(vec3(-s.x*1.9','''s+=vec2(.157,.113)*(.052+.078*storm)*cos(dot(w.xz,vec2(.157,.113))-clock*1.46);
     if(storm>.03&&dist<60.){vec2 cell=w.xz*2.3;float phase=fract(clock*1.7+texture2D(noiseMap,floor(cell)*.018).r*17.);
      vec2 ripple=fract(cell)-.5;float radius=length(ripple);
      s+=ripple*storm*(1.-phase)*.45*(1.-smoothstep(.0,.055,abs(radius-phase*.46)));}
     vec3 n=normalize(vec3(-s.x*1.9'''))
patch('fortzone-coast.js',('raiz.updateMatrixWorld(true);\n   for(const no of raiz.children)',"""for(const [num,name] of [[28,'woodland_oak'],[29,'coastal_pine']]){
    const extra=(await loader.loadAsync('assets/boreal/'+name+'.glb')).scene;
    extra.name='arv'+num;raiz.add(extra);
   }
   raiz.updateMatrixWorld(true);
   for(const no of raiz.children)"""),('  function piece(material,',"""  const rainPane=BorealFX.surface(new THREE.MeshStandardMaterial({color:0xb3d9ea,roughness:.12,transparent:true,opacity:.075,depthWrite:false}),true);
  function piece(material,"""),('piece(slate,x+X,y+b+1.73,z+Z,.05','piece(rainPane,x+X,y+b+1.73,z+Z,meiaParede-3.15,1.35,.018);\n      piece(slate,x+X,y+b+1.73,z+Z,.05'))
patch('fz2-bosque.js',('copa:[4,','copa:[28,4,'),('copaAlta:[4,','copaAlta:[28,4,'),('conifera:[12,','conifera:[29,12,'),('n<=27;n++){','n<=29;n++){'),('n<=27;n++)for','n<=29;n++)for'))
patch('fleet-models.js',('m.envMapIntensity=1.3;','m.envMapIntensity=1.3;BorealFX.surface(m,true);'),('m.metalness=.15;m.roughness=.22;','m.metalness=.15;m.roughness=.22;BorealFX.surface(m,false);'),('mats[key].name=key;',"""mats[key].name=key;
   if(key==='reflector'||key==='rainPane')BorealFX.surface(mats[key],key==='rainPane');"""),("3.34,1.53,.096,0x1d3b44,'steel'","3.34,1.53,.096,0x1d3b44,'rainPane'"),("10.38,.46,.233,c,'paint'","10.38,.46,.233,c,'reflector'"))
patch('weapons.js',('cyl(r,.155,blue?0x1855aa:0xf1efe3);',"""const shell=cyl(r,.155,blue?0x95ccff:0xf1efe3);Object.assign(shell.material,{transparent:true,opacity:.25,depthWrite:false,roughness:.12});BorealFX.bottle(g,r,blue);"""),('cyl(r+.001,.077,','cyl(r+.001,.046,'))
patch('fortzone-coast.js',("extra.name='arv'+num;", """extra.traverse(o=>{
     if(!o.isMesh||o.geometry.attributes.color)return;
     const rgb=new Float32Array(3*o.geometry.attributes.position.count).fill(1);
     o.geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    });
    extra.name='arv'+num;"""))
