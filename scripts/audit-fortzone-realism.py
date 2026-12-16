import json, pathlib, struct, hashlib, sys, subprocess
from urllib.parse import urlparse
root=pathlib.Path('realism-audit')
root.mkdir(exist_ok=True)
manifest=json.loads(pathlib.Path('games/battle-royale/realism-assets-candidate.json').read_text())
reports=[]
for a in manifest['assets']:
    f=root/a['file']
    out={'id':a['id'],'source':a['source'],'license':a['license']}
    try:
        assert urlparse(a['url']).hostname in ('grab3d.com','cdn.mint.gg')
        subprocess.run(['curl','--fail','--location','--proto','=https','--max-redirs','4','--connect-timeout','15','--max-time','120','--max-filesize','80000000','--retry','1','--output',str(f),a['url']],check=True)
        b=f.read_bytes()
        assert len(b)>=20 and len(b)<=80000000
        magic,version,size,chunk,kind=struct.unpack_from('<4sIIII',b)
        assert magic==b'glTF' and version==2 and size==len(b) and kind==0x4e4f534a and chunk<=len(b)-20
        j=json.loads(b[20:20+chunk])
        assert all('uri' not in v or v['uri'].startswith('data:') for v in j.get('buffers',[])+j.get('images',[])), 'external dependency'
        nodes=j.get('nodes',[]); access=j.get('accessors',[])
        triangles=0
        for mesh in j.get('meshes',[]):
            for p in mesh['primitives']:
                assert p.get('mode',4)==4,'nontriangle primitive'
                triangles+=access[p.get('indices',p['attributes']['POSITION'])]['count']//3
        skins=j.get('skins',[])
        bones=sorted({nodes[n].get('name',str(n)) for s in skins for n in s['joints']})
        clips=[{'name':v.get('name',''),'channels':len(v['channels'])} for v in j.get('animations',[])]
        out.update(bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),triangles=triangles,meshes=[m.get('name','') for m in j.get('meshes',[])],nodes=[{k:n[k] for k in ('name','mesh','skin','children') if k in n} for n in nodes],bones=bones,animations=clips,materials=[{'name':m.get('name',''),'pbr':m.get('pbrMetallicRoughness',{}),'normal':m.get('normalTexture')} for m in j.get('materials',[])],images=len(j.get('images',[])),extensions=j.get('extensionsRequired',[]))
        assert triangles>0 and j.get('images'),'missing geometry or textures'
        if a.get('expectedTriangles'): assert triangles==a['expectedTriangles'], 'triangle count differs from source'
        if a.get('sha256'): assert hashlib.sha256(b).hexdigest()==a['sha256'], 'asset digest differs'
        if a['rigged']:
            assert len(bones)>=18 and any('walk' in c['name'].lower() for c in clips) and any('run' in c['name'].lower() for c in clips),'missing skeleton or locomotion'
            assert any('JOINTS_0' in p['attributes'] and 'WEIGHTS_0' in p['attributes'] for m in j['meshes'] for p in m['primitives']),'missing skin weights'
        out['status']='asset-inspected'
    except Exception as e:
        out.update(status='blocked',error=str(e))
        if f.exists(): f.unlink()
    reports.append(out)
    print(json.dumps({k:v for k,v in out.items() if k not in ('nodes','materials')},ensure_ascii=False))
(root/'report.json').write_text(json.dumps({'assets':reports,'manualEquipment':manifest['pendingManual'],'note':'No in-game integration or visual approval implied. Baked helmet/vest and bone sockets require inspection.'},indent=2,ensure_ascii=False))
if any(r['status']!='asset-inspected' for r in reports):sys.exit(1)
