from pathlib import Path
import re,sys
root=Path(sys.argv[1])
def read(f):return (root/f).read_bytes().decode()
def save(f,s): (root/f).write_bytes(s.encode())
def cut(s,a,b):
 i=s.index(a)
 return s[:i]+s[s.index(b,i+len(a)):]
def changes(f,pairs):
 s=read(f)
 for a,b in pairs:
  assert a in s,(f,a)
  s=s.replace(a,b)
 save(f,s)
changes('multiplayer.json',[('3.0.5','3.0.6')])
changes('index.html',[('3.0.5','3.0.6'),("'rail-network.js',",'')])
s=read('field-kit.js')
s=s[:s.index(' function createRail(')]+''' return {preload,model,parts,find,gear,mounts,expand,seedEquipment,spawnSpecial,dims};
})();
'''
s=cut(s,'train?[(i%2','jet?[')
s=s.replace('cover, transport and railway','cover and transport').replace('train:[3.6,4.2,18.5],','').replace(",'train'",'').replace(",train:'train-rig'",'')
s=s.replace("train=k==='train',",'').replace("train?8:",'').replace("train?'Trem Expresso':",'').replace(',train,jet',',jet').replace('tank||train','tank').replace('train?650:','').replace('train?34:','').replace('max:jet?75:tank?18:52','max:jet?75:18').replace('g.installRail=()=>createRail(g,vehicles,api);','').replace("Vila da Estação","Vila do Mirante")
save('field-kit.js',s)
r=read('rail-network.js')
planner=r[r.index(' const V=THREE.Vector3,span='):r.index(' function build(g,stations)')].replace(' const V=THREE.Vector3,span=', ' const span=').replace(' function planner(g)',' function roadPlanner(g)')
s=read('expedition.js')
s=cut(s,'  if(v.train){','  if(!v.tank)return;')
s=cut(s,'  if(v.train&&v.railWheels)','  if(v.tank&&v.treads)')
s=cut(s,' function track(g,points)',' function prop(g,k,')
s=s.replace(' function districtRoads(g)',planner+' function districtRoads(g)').replace('RailNetwork.planner(g)','roadPlanner(g)').replace('prepareWorldCollisionIndex(g.worldColliders);g.installRail?.();','').replace(",['Estação',g.fieldRail?.points[0].x+5,g.fieldRail?.points[0].z]",'').replace('engines,track,animalState','engines,animalState')
save('expedition.js',s)
(root/'rail-network.js').unlink()
s=read('battle-vehicles.js')
s=re.sub(r"(?m)^ +if\([nv]\.train\)return [^\n]+\n",'',s)
s=s.replace("FieldKit.advance(game,dt,setPose,sync);",'').replace('FieldKit.animate(game,p);','').replace('if(!v.train)','').replace('v.train?null:','').replace('&&!v.train','').replace('||v.train','').replace('v.train||','')
save('battle-vehicles.js',s)
changes('battle-tactical-map.js',[('FieldKit.drawRail(ctx,screen,game);',''),('v.train||',''),("v.train?'#eec478':",'')])
changes('game.js',[('FieldKit.dispose(g);','Expedition.dispose(g);'),('!vehicle.train&&',''),('||vehicle.train',''),("vehicle.train?'Passageiro '+(p.vehicleSeat+1):",''),("vehicle.train?(vehicle.speed<.5?'Parado · embarque':'Em movimento'):",''),('(v.train?690:vehicleRenderRange)','vehicleRenderRange')])
changes('build.js',[('||a.train||','||')])
s=read("audio.js").replace('trainRolling:750,trainIdle:310,','').replace("||name.startsWith('train')",'')
save('audio.js',re.sub(r"(?m)^ +case 'train(Rolling|Idle)':[^\n]*\n",'',s))
if (root/'fz2-maps.js').exists():
 s=read('fz2-maps.js')
 s=cut(s,'    // Ferrovia com vagões.', '    underground(K,pits[0],C[1]);')
 s=s.replace('Pátio Ferroviário','Pátio Central').replace('contêineres, galpões, obra e ferrovia','contêineres, galpões e obra')
 s=cut(s,'     if(p.metro){','     else for(let i=0;i<6;i++)piece(0xd8c25c')
 s=s.replace('     else for(let i=0;i<6;i++)piece(0xd8c25c','     for(let i=0;i<(p.a-3)/3;i++)piece(0xd8c25c').replace('Estação Zero','Galeria Central').replace(',metro:true','').replace(',{clear:p.metro?0:null}','').replace("'metro'","'galeria'").replace('metrô e garagens','galeria e garagens')
 save('fz2-maps.js',s)
for p in (root/'assets').rglob('*'):
 if p.is_file() and re.fullmatch(r'(?:train(?:-?rig|-?lod)?|railway|locomotive|trainIdle|trainRolling)\.(?:glb|ogg|mp3|wav|gltf|bin)',p.name,re.I):
  print('Removed',p);p.unlink()
