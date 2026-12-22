"""Blender 4.x: blender -b --factory-startup -t 2 -P scripts/bake-reference-76.py -- base-motion.gz walk.glb crouch.glb punch.glb turn.glb swat.glb output.json"""
import bpy,sys,json,gzip,hashlib,pathlib
base,walk,crouch,punch,turn,swat,out=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:])
keys=json.loads(gzip.decompress(base.read_bytes()))['keys']
assert len(keys)==27
clips={}; meta={}
for name,file in [('Reference_walk',walk),('Reference_crouch_back',crouch),('Reference_jab',punch),('Reference_turn',turn),('Reference_swat',swat)]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 sc=bpy.context.scene; sc.render.fps=30
 bpy.ops.import_scene.gltf(filepath=str(file))
 arm=next(o for o in sc.objects if o.type=='ARMATURE')
 assert len(arm.pose.bones)==66
 action=arm.animation_data.action
 start,end=map(round,action.frame_range)
 def pos(k):return arm.matrix_world@arm.pose.bones[k].head
 rows=[]
 for frame in range(start,end+1):
  sc.frame_set(frame);row=[]
  for k in keys:
   p=pos(k);row.extend(round(v*1000) for v in (p.x,p.z,-p.y))
  for s in 'lr':
   for f in ['thumb','index','middle','ring','pinky']:
    pts=[pos(f+'_'+k+'_'+s) for k in ('01','02','03','04_leaf')]
    a,b,c=[q-p for p,q in zip(pts,pts[1:])]
    row.append(round(100*min(1,(a.angle(b,0)+b.angle(c,0))/2.55)))
  assert len(row)==91
  rows.append(row)
 clips[name]=rows
 meta[name]={'file':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'frames':len(rows),'duration':(len(rows)-1)/30}
 print(name,meta[name],rows[0][:3],rows[-1][:3])
out.write_text(json.dumps({'fps':30,'keys':keys,'clips':clips,'sources':meta},separators=(',',':'))+'\n')
