"""Data-only importer for a fixed selection of Poly Haven CC0 assets."""
import sys, json, io, hashlib, time, struct
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlparse,unquote
from PIL import Image
out=Path("coast-assets")
out.mkdir(exist_ok=True)
models=['wooden_crate_01','sofa_02','modern_arm_chair_01','shrub_01','pine_tree_01','grass_medium_01']
materials=['grass_path_3','coast_sand_01','rocky_terrain','brick_wall_001','roof_tiles_14','wood_floor_worn','asphalt_02']
manifest=[]
def download(url):
    if urlparse(url).scheme!='https' or urlparse(url).hostname not in {'api.polyhaven.com','dl.polyhaven.org','dl.polyhaven.com'}:
        raise ValueError('unapproved source')
    req=Request(url,headers={'User-Agent':'FORTZONE/1.5.61 (https://github.com/lukasvisualls-dev/Games; CC0 game art importer)'})
    for i in range(3):
        try:
            with urlopen(req,timeout=45) as res:
                b=res.read(60000001)
            if len(b)>60000000: raise ValueError('asset too large')
            return b
        except Exception:
            if i==2:raise
            time.sleep(2**i)
def api(route):
    time.sleep(.5)
    return json.loads(download('https://api.polyhaven.com/'+route))
def getfile(f):
    b=download(f['url'])
    if len(b)!=f['size']:raise ValueError('Unexpected payload length')
    sources.append({'url':f['url'],'sha256':hashlib.sha256(b).hexdigest()})
    return b
def model(files):
    f=files['gltf']['1k']['gltf']
    g=json.loads(getfile(f))
    assert g['asset']['version']=='2.0'
    assert set(g.get('extensionsRequired',[]))<={'KHR_texture_transform'},g.get('extensionsRequired')
    parts={unquote(k).split('/')[-1]:v for k,v in f['include'].items()}
    def pull(r):
        name=unquote(r.pop('uri')).split('/')[-1]
        return getfile(parts[name])
    assert len(g['buffers'])==1
    binary=bytearray(pull(g['buffers'][0]))
    for image in g['images']:
        data=pull(image)
        img=Image.open(io.BytesIO(data))
        if img.format not in ['JPEG','PNG']:raise ValueError(img.format)
        binary.extend(b'\0'*(-len(binary)%4))
        image.update(bufferView=len(g['bufferViews']),mimeType='image/'+img.format.lower())
        g['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(data)})
        binary.extend(data)
    g['buffers'][0]['byteLength']=len(binary)
    binary.extend(b'\0'*(-len(binary)%4))
    meta=json.dumps(g,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    return struct.pack('<4sIIII',b'glTF',2,len(meta)+len(binary)+28,len(meta),0x4e4f534a)+meta+struct.pack('<II',len(binary),0x004e4942)+binary
def record(name,data,model=False):
    (out/name).write_bytes(data)
    manifest.append(dict(id=key,category='model' if model else 'surface',file=name,author=list(info['authors']),license='CC0-1.0',source='https://polyhaven.com/a/'+key,revision=info.get('date_published'),resolution='1k',derivation='embedded glTF buffers and textures' if model else 'original jpeg',lod='near' if model else 'mipmaps',inputs=list(sources),bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
    print('CC0',name,len(data),list(info['authors']),flush=True)
additional=['pine_tree_01','tree_small_02','WoodenTable_01','WoodenChair_01','Shelf_01','GothicBed_01','Barrel_02','electric_stove','drawer_cabinet','modular_electricity_poles']
if '--extra' in sys.argv:materials=[];models=additional
elif '--all' in sys.argv:models+=additional
for key in materials+models:
    try:
        info=api('info/'+key)
        assert info['authors'] and info.get('license','CC0') in ('CC0','CC0-1.0')
        files=api('files/'+key)
        if key in models:
            sources=[]
            record(key+'.glb',model(files),True)
        else:
            for kind in ['Diffuse','nor_gl','Rough']:
                sources=[]
                data=getfile(files[kind]['1k']['jpg'])
                Image.open(io.BytesIO(data)).verify()
                record(key+'-'+kind+'.jpg',data)
    except Exception as e:
        print('UNAVAILABLE',key,str(e)[:160],flush=True)
(out/'credits.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
assert len(manifest)>=(3 if '--extra' in sys.argv else 10) and sum(r['category']=='model' for r in manifest)>=2,'insufficient verified CC0 inputs'
