"""Fetch a fixed set of public CC0 texture files, no API or runtime requests."""
import hashlib, json, pathlib, sys, time, urllib.request
root = pathlib.Path(sys.argv[1])
root.mkdir(parents=True,exist_ok=True)
lock = pathlib.Path(__file__).with_name("costa-materials.json")
pinned = json.loads(lock.read_text()) if lock.exists() else {}
records={}
for name, size in [('mossy_rock', '2k'), ('aerial_rocks_02', '4k'), ('rough_plaster_brick', '2k')]:
    for part in ['diff', 'nor_gl', 'rough']:
        key = f'{name}-{part}.jpg'
        url = f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/{size}/{name}/{name}_{part}_{size}.jpg'
        for attempt in range(3):
            try:
                if len(sys.argv)>2 and pinned:
                    data=(pathlib.Path(sys.argv[2])/key).read_bytes()
                else:
                    with urllib.request.urlopen(url, timeout=40) as response:
                        data=response.read(23000001)
                assert data.startswith(b'\xff\xd8') and len(data)<23000000
                break
            except Exception as exc:
                if attempt == 2:
                    if pinned: raise
                    print('Missing',url,exc)
                    data=None
                else: time.sleep(2)
        if not data: continue
        digest = hashlib.sha256(data).hexdigest()
        if pinned: assert pinned[key]['sha256']==digest, key
        records[key]=dict(url=url,source='https://polyhaven.com/a/'+name,license='CC0-1.0',sha256=digest,size=len(data))
        print(key,len(data),digest,flush=True)
        (root/key).write_bytes(data)
if pinned: assert records==pinned
(root/lock.name).write_text(json.dumps(records,indent=2)+'\n')
if pinned:
    from PIL import Image
    for key, record in records.items():
        path=root/key
        with Image.open(path) as img:
            width=4096 if 'aerial' in key else 2048
            assert img.size==(width,width)
            # Preserve native 4K colour while keeping normals/roughness at 2K.
            if width==4096 and 'diff' not in key: img=img.resize((2048,2048),Image.Resampling.LANCZOS)
            img.save(path,quality=89,optimize=True,subsampling=0)
            record['resolution']=img.width
        record['packagedSHA256']=hashlib.sha256(path.read_bytes()).hexdigest()
    (root/lock.name).write_text(json.dumps(records,indent=2)+'\n')
