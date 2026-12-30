import re,sys,json,struct
from pathlib import Path
root=Path(sys.argv[1])
def edit(name,fn):
 p=root/name
 if not p.exists():
  assert root.name!='.candidate',name
  return
 old=p.read_bytes().decode()
 s=fn(old.replace('\r\n','\n'))
 assert s!=old.replace('\r\n','\n'),name
 if '\r\n' in old:s=s.replace('\n','\r\n')
 p.write_bytes(s.encode())
 print('CHECK',p,len(old)-len(s))
def cut(s,a,b):
 i=s.index(a);return s[:i]+s[s.index(b,i+len(a)):]
for f in ('index.html','multiplayer.json'):edit(f,lambda s:s.replace('3.0.6','3.0.7'))
def coast(s):
 s=s.replace('const importedModels=new Map(),furniture=', 'const furniture=')
 s=cut(s,'  function artModel(', '   const spot={x,z,bounds:new THREE.Sphere(')
 s=s.replace('   const spot={x,z,bounds:new THREE.Sphere(', """  function art(k,x,y,z,w,h,d,yaw=0){
   const id='field:'+k;
   const {size}=models[id]??=FieldKit.parts(k);
   const spot={x,z,bounds:new THREE.Sphere(""",1)
 s=cut(s,"   const k=['wood','window','frame']", '  function doorArt(')
 s=s.replace('  function doorArt(', """   art(['wood','window','frame'][pick(x,z,3)],x,y,z,w,h,.15,yaw);
  }
  function doorArt(""")
 assert 'importedModels' not in s
 return s
edit('fortzone-coast.js',coast)
edit('field-kit.js',lambda s:cut(s,"if(['wood','window','frame'].includes(k))","const rot="))
edit('expedition.js',lambda s:cut(s,'const glass=[];', '\n  }').replace('const [W,H,D]=FieldKit.dims[k];window.scale','const [W,H]=FieldKit.dims[k];window.scale').replace('||c.glass',''))
def blocks(s):
 s=s.replace('glass=null','tallWindows=false')
 s=cut(s,'  const pane=', '  function wall(')
 s=cut(s,'   // 2.4.8: montante','   const ombreira=')
 s=s.replace('sill=glass?', 'sill=tallWindows?').replace('top=glass?', 'top=tallWindows?')
 s=cut(s,'    if(glass){alongX?', '    v(trim,c,b+sill')
 s=cut(s,'  K.glass=', '  K.steel=')
 s=s.replace('p(K.clearGlass,0,1.5,.6,3.7,1.7,.05);','')
 s=s.replace('glass:i%4===3?null:K.clearGlass','tallWindows:i%4!==3').replace('glass:i%2?K.glassBlue:K.glass','tallWindows:true').replace('glass:K.glassBlue','tallWindows:true').replace('glass:K.clearGlass','tallWindows:true')
 s=s.replace('glass:K.glass','tallWindows:true')
 assert 'glass' not in s.lower()
 return s
edit('fz2-maps.js',blocks)
edit('fz2-destroy.js',lambda s:'// Caixas, barris e veículos.\nconst FZ2Destroy=(()=>{\n'+s[s.index(' // Caixas quebram'):s.index(' function update(dt)')]+' return {damage,boom,burn,hurt};\n})();\n')
edit('fz2-fx.js',lambda s:s.replace('FZ2Destroy.blast(x,y,z,r*1.7);','').replace('  FZ2Destroy.update(dt);\n',''))
edit('fz2-audio.js',lambda s:re.sub(r"(?m)^ +case 'glass':.*\n",'',s))
edit('game.js',lambda s:re.sub(r'(?m)^ +if *\(a\.glass\).*\n','',s))
edit('bots.js',lambda s:s.replace('||a.glass',''))
edit('player.js',lambda s:s.replace('&&!a.glass',''))
def net(s):
 s=s.replace(' const glass=game.worldColliders.filter(c=>c.glass);\n','').replace(',glass.length,',',').replace(',ws=[],',',')
 s=s.replace('glass.forEach((c,i)=>{if(c.removed)ws.push(i)});','').replace('glass:ws,','').replace('!ids(body.glass,glass.length)||','')
 return re.sub(r'(?m)^ +for\(const (?:i of body\.glass|cache of \[_texCache\]).*\n','',s)
edit('friend-multiplayer.js',net)
edit('world.js',lambda s:cut(s,'// ---------- texturas procedurais','// Keep the finished floor'))
def frame(p,expected):
 data=p.read_bytes()
 assert data[:4]==b'glTF'
 n=struct.unpack_from('<I',data,12)[0]
 g=json.loads(data[20:20+n])
 raw=data[28+n:]
 assert len(g['buffers'])==1
 def retain(key,keep):
  ids=sorted(set(keep))
  g[key]=[g[key][i] for i in ids]
  return {v:i for i,v in enumerate(ids)}
 mats=retain('materials',[i for i,m in enumerate(g['materials']) if m.get('alphaMode')!='BLEND'])
 assert len(mats)==1
 mids=retain('meshes',[i for i,m in enumerate(g['meshes']) if m['primitives'][0]['material'] in mats])
 nodes=retain('nodes',[i for i,m in enumerate(g['nodes']) if m.get('mesh') in mids])
 assert len(mids)==len(nodes)==expected
 for sc in g['scenes']:sc['nodes']=[nodes[k] for k in sc['nodes'] if k in nodes]
 for node in g['nodes']:
  node['mesh']=mids[node['mesh']]
  if 'children' in node:node['children']=[nodes[k] for k in node['children'] if k in nodes]
 ps=[q for m in g['meshes'] for q in m['primitives']]
 acc=retain('accessors',[i for q in ps for i in list(q['attributes'].values())+([q['indices']] if 'indices' in q else [])])
 for q in ps:
  q['material']=mats[q['material']]
  if 'indices' in q:q['indices']=acc[q['indices']]
  for k,i in q['attributes'].items():q['attributes'][k]=acc[i]
 def textures(o):
  if isinstance(o,dict):
   for k,v in o.items():
    if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:yield v
    else:yield from textures(v)
  if isinstance(o,list):
   for v in o:yield from textures(v)
 links=list(textures(g['materials']))
 tex=retain('textures',[a['index'] for a in links])
 for a in links:a['index']=tex[a['index']]
 ims=retain('images',[t['source'] for t in g['textures']])
 sam=retain('samplers',[t['sampler'] for t in g['textures'] if 'sampler' in t])
 for t in g['textures']:
  t['source']=ims[t['source']]
  if 'sampler' in t:t['sampler']=sam[t['sampler']]
 items=g['accessors']+g['images']
 views=retain('bufferViews',[a['bufferView'] for a in items])
 for a in items:a['bufferView']=views[a['bufferView']]
 blob=bytearray()
 for b in g['bufferViews']:
  assert b['buffer']==0 and not b.get('extensions')
  start=b.get('byteOffset',0)
  b['byteOffset']=len(blob)
  blob.extend(raw[start:start+b['byteLength']])
  blob.extend(bytes(-len(blob)%4))
 g['buffers'][0]['byteLength']=len(blob)
 for k in ('textures','images','samplers'):
  if not g[k]:del g[k]
 meta=json.dumps(g,separators=(',',':')).encode()
 assert all(m.get('alphaMode','OPAQUE')=='OPAQUE' for m in g['materials'])
 for group in ('nodes','meshes','materials'):
  assert not any(re.search(r'glass|_g_',m.get('name',''),re.I) for m in g[group])
 assert all(b['byteOffset']+b['byteLength']<=len(blob) for b in g['bufferViews'])
 meta+=b' '*(-len(meta)%4)
 out=struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(blob),len(meta),b'JSON')+meta+struct.pack('<I4s',len(blob),b'BIN\0')+blob
 print('CHECK frame',p,len(data),len(out))
 p.write_bytes(out)
if root.name!='test307':
 for name,count in [('wood',1),('window',3),('frame',5)]:frame(root/'assets'/'expedition'/(name+'.glb'),count)
