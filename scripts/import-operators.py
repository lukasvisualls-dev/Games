"""Build external operator meshes in Blender, using only pinned MIT assets.
Run python scripts/import-operators.py [source-cache] [output-directory].
The original animation clips and armatures are never exported to the game.
"""
import concurrent.futures, gzip, hashlib, json, pathlib, shutil, subprocess, sys, urllib.request
from pathlib import Path

actors = {'caio':('Male_Adult_09','m017'), 'ren':('Male_Adult_11','m001'),
          'lia':('Female_Adult_08','f008'), 'nara':('Female_Adult_17','f006')}
legs = {'female':'Sports_Female_02', 'male':'Sports_Male_01'}

def prepare():
    from PIL import Image
    source = Path(sys.argv[1] if len(sys.argv)>1 else 'rocketbox-cache').resolve()
    output = Path(sys.argv[2] if len(sys.argv)>2 else 'battle-package/assets/operators').resolve()
    source.mkdir(exist_ok=True)
    output.mkdir(parents=True, exist_ok=True)
    lock= json.loads(Path(__file__).with_name('rocketbox-lock.json').read_text())
    def fetch(entry):
        path, expected = entry
        f=source/Path(path).name
        if not f.exists():
            url='https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/'+lock['commit']+'/'+path
            for attempt in range(4):
                try:
                    with urllib.request.urlopen(url,timeout=120) as response:
                        data=response.read()
                    break
                except OSError:
                    if attempt==3: raise
            if hashlib.sha256(data).hexdigest()!=expected: raise ValueError(path)
            f.write_bytes(data)
        if hashlib.sha256(f.read_bytes()).hexdigest()!=expected: raise ValueError(path)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        list(pool.map(fetch,lock['files'].items()))
    shutil.copyfile(source/'LICENSE.md',output/'LICENSE.txt')
    for name,(actor,texture) in actors.items():
        for part in ['head_color','head_normal','body_color','body_normal','opacity_color']:
            f=source/(texture+'_'+part+'.tga')
            if part=='opacity_color' and name=='ren':continue
            img=Image.open(f)
            if part=='opacity_color':
                img.thumbnail((1024,1024),Image.Resampling.LANCZOS)
                img.save(output/(name+'-hair.png'))
            else:
                img.thumbnail((1536,1536),Image.Resampling.LANCZOS)
                img.convert('RGB').save(output/(name+'-'+part+'.jpg'),quality=94,subsampling=0)
    subprocess.run(['blender','-b','--factory-startup','--threads','2','--python-exit-code','1','-P',__file__,'--',str(source),str(output)],check=True)

def export():
    import bpy
    source,output=map(Path,sys.argv[-2:])
    def read(label,lower=False):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.fbx(filepath=str(source/(label+'_facial.fbx')),use_anim=False,use_image_search=False)
        obj=next(o for o in bpy.context.scene.objects if o.type=='MESH' and 'hipoly' in o.name)
        arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
        def vec(v):
            return [round(x,6) for x in (v.x,v.z,-v.y)]
        # Preserve landmarks and weight fields in world coordinates, not bone transforms.
        keys=[b.name.replace('Bip01 ','') for b in arm.data.bones]
        joints={k:vec(arm.matrix_world@b.head_local) for k,b in zip(keys,arm.data.bones)}
        mesh=obj.data
        uv=mesh.uv_layers.active.data
        mesh.calc_loop_triangles()
        blink=mesh.shape_keys.key_blocks.get('AU_45_Blink')
        assert blink and len(keys)>=75
        data={}
        for tri in mesh.loop_triangles:
            mat=mesh.materials[tri.material_index].name.split('_')[1].split('.')[0]
            if lower and (mat!='body' or min((obj.matrix_world@mesh.vertices[i].co).z for i in tri.vertices)>.81): continue
            face=[]
            for loop in tri.loops:
                i=mesh.loops[loop].vertex_index
                v=mesh.vertices[i]
                xyz=vec(obj.matrix_world@v.co)
                delta=vec(obj.matrix_world.to_3x3()@(blink.data[i].co-v.co))
                weights=sorted([(keys.index(obj.vertex_groups[g.group].name[6:]),round(g.weight,6)) for g in v.groups if g.weight>.00001],key=lambda w:-w[1])[:4]
                assert weights
                face.append([*xyz,*vec(obj.matrix_world.to_3x3()@v.normal.normalized()),*[round(x,6) for x in uv[loop].uv],*delta,weights])
            data.setdefault(mat,[]).append(face)
        return joints,data
    extra={sex:read(label,True) for sex,label in legs.items()}
    for name,(label,texture) in actors.items():
        joints,parts=read(label)
        sex='female' if texture[0]=='f' else 'male'
        ref,leg=extra[sex]
        assert all(max(abs(a-b) for a,b in zip(joints[k],ref[k]))<.001 for k in ('L Foot','L Calf','R Foot'))
        for tri in leg['body']:
            for v in tri:
                v[-1]=[(list(joints).index(list(ref)[idx]),w) for idx,w in v[-1]]
        parts['bare']=leg['body']
        # Deduplicate UV/normal splits, retaining sparse skin influences.
        def compact(tris):
            rows=[];index=[];seen={}
            for tri in tris:
                for v in tri:
                    key=tuple(v[:11])
                    if key not in seen:
                        seen[key]=len(rows)
                        rows.append(v)
                    index.append(seen[key])
            return [rows,index]
        payload={'name':label,'sex':sex,'landmarks':joints,'parts':{k:compact(v) for k,v in parts.items()}}
        assert any(abs(v[9])>.001 for v in payload['parts']['head'][0])
        (output/(name+'.bin')).write_bytes(gzip.compress(json.dumps(payload,separators=(',',':')).encode(),mtime=0))
        print('Rocketbox',name,{k:len(v[0]) for k,v in payload['parts'].items()})
if __name__=='__main__':
    if '--' in sys.argv: export()
    else: prepare()
