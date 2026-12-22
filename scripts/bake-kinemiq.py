"""blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/bake-kinemiq.py -- input/motion.zip games/battle-royale/assets/kiq"""
import bpy, hashlib, sys, json, gzip, pathlib, tempfile, zipfile, math
from mathutils import Vector
source, dest = map(pathlib.Path, sys.argv[-2:])
dest.mkdir(exist_ok=True,parents=True)
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=sha(source.read_bytes())
assert digest=='64ca5ab4a92c9da079c5e88ca509391b0a58a24ccf2a1307b16e2f0fc6b23ffc'
origin="https://github.com/Kinemiq/free-game-animations/releases/download/v1.0/KinemIQ_Free_Animations_CC0_GLB.zip"
credits=dict(package=origin,sha256=digest,author='Quaternius / KinemIQ',license='CC0-1.0',version='v1.0',attribution='Optional',files={})
keys=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','head_leaf']
for side in 'lr':
    keys.extend(k+'_'+side for k in ['thigh','calf','foot','ball','upperarm','lowerarm','hand','middle_01','index_01','pinky_01'])
clips={}
with tempfile.TemporaryDirectory() as tmp, zipfile.ZipFile(source) as pack:
    for key in sorted(pack.namelist()):
        if not key.endswith('.glb'):continue
        data=pack.read(key)
        credits['files'][key]=sha(data)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc=bpy.context.scene
        sc.render.fps=30
        file=pathlib.Path(tmp)/'clip.glb'
        file.write_bytes(data)
        bpy.ops.import_scene.gltf(filepath=str(file))
        if key=='KinemIQ_Mannequin.glb':
            arm=next(o for o in sc.objects if o.type=='ARMATURE')
            assert len(arm.pose.bones)==66
            continue
        # The motion-only files have a hierarchy of animated empties. Bake world
        # positions at source frame times, Z up -> Y up, metres -> millimetres.
        assert len([o for o in sc.objects if o.name not in ['Scene','Armature','clip']])>=66
        n=round(max(a.frame_range.y for a in bpy.data.actions))+1
        rows=[]
        for frame in range(n):
            sc.frame_set(frame)
            row=[]
            for k in keys:
                p=sc.objects[k].matrix_world.translation
                row.extend(round(v*1000) for v in (p.x,p.z,-p.y))
            # Each metacarpal gets its own bend channel, independent of hand orientation.
            for s in 'lr':
                for f in ['thumb','index','middle','ring','pinky']:
                    pts=[sc.objects[f+'_'+k+'_'+s].matrix_world.translation for k in ('01','02','03','04_leaf')]
                    a,b,c=[q-p for p,q in zip(pts,pts[1:])]
                    row.append(round(100*min(1,(a.angle(b,0)+b.angle(c,0))/2.55)))
            rows.append(row)
        clips[pathlib.Path(key).stem]=rows
        print(key,n,rows[0][:3],rows[-1][:3],min(v[1] for v in rows),max(v[1] for v in rows))
assert len(clips)==35
payload=json.dumps(dict(keys=keys,fps=30,clips=clips),separators=(',',':')).encode()
(dest/'motion.gz').write_bytes(gzip.compress(payload,mtime=0))
(dest/'CC0.json').write_text(json.dumps(credits,indent=2)+'\n')
