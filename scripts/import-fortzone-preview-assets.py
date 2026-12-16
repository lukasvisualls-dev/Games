"""Build-time import of licensed fictional game props, preview only."""
import concurrent.futures, hashlib, json, pathlib, struct, urllib.request
root=pathlib.Path('battle-package/assets/weapon-previews')
root.mkdir(parents=True,exist_ok=True)
def fetch(url,limit):
    req=urllib.request.Request(url,headers={'User-Agent':'FORTZONE preview import'})
    with urllib.request.urlopen(req,timeout=40) as r: content=r.read(limit+1)
    assert len(content)<=limit
    return content
pack=json.loads(fetch('https://3dassets.dev/api/v1/packs/arctic-station-fps-kit',8000000))['data']
assets={int(a['id']):a for a in pack['assets']}
def inspect(i):
    a=assets[i]
    assert a['license']['slug']=='cc0-1.0' and a['category']['slug']=='weapons-tools'
    url=f'https://cdn.3dassets.dev/assets/{i}/v1/model.glb'
    assert a['cdnUrl']==url
    b=fetch(url,6000000)
    magic,v,size,n,kind=struct.unpack_from('<4sIIII',b)
    assert magic==b'glTF' and v==2 and size==len(b) and kind==0x4e4f534a and n<=size-20
    data=json.loads(b[20:20+n])
    assert all('uri' not in x or x['uri'].startswith('data:') for x in data.get('buffers',[])+data.get('images',[]))
    clips=[c['name'] for c in data.get('animations',[])]
    assert set(clips)==set(a['stats']['animations']) and clips and not data.get('skins')
    triangles=sum(data['accessors'][p.get('indices',p['attributes']['POSITION'])]['count']//3 for m in data['meshes'] for p in m['primitives'] if p.get('mode',4)==4)
    assert 0<triangles<=150000
    file=f'{i}.glb'
    (root/file).write_bytes(b)
    return {'id':str(i),'file':file,'name':a['title'].replace(' (Arctic Station FPS Kit)',''),'source':a['url'],'license':'CC0-1.0','author':'3D Assets','sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'triangles':triangles,'clips':clips,'textures':len(data.get('images',[])),'aiGenerated':True,'previewOnly':True}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: rows=list(pool.map(inspect,range(28497,28509)))
assert len(rows)==12
(root/'catalog.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
path=root.parent/'credits.json'
credits=json.loads(path.read_text())
for a in rows: credits.append({**a,'title':a['name'],'file':'weapon-previews/'+a['file']})
path.write_text(json.dumps(credits,ensure_ascii=False,indent=2))
print(json.dumps(rows,ensure_ascii=False))
