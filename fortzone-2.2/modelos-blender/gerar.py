import bpy, math, random
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parents[1]
folder=base/'jogo/assets/costa'
random.seed(42)
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,r=.85):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;return m
bark=mat('Casca',(.19,.105,.056)); boards=mat('Madeira gasta',(.29,.22,.15)); rust=mat('Ferro oxidado',(.27,.115,.07)); metal=mat('Aço oxidado',(.26,.31,.33)); paint=mat('Pintura desbotada',(.30,.39,.38)); tire=mat('Borracha',(.055,.06,.056)); window=mat('Vidro opaco',(.10,.16,.18),.35)
def tag(o,name,m):
    o.name=name;o.data.materials.append(m);return o
def limb(a,b,r1,r2,m,name='Ramo',n=7):
    a,b=Vector(a),Vector(b);delta=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=delta.length,location=(a+b)/2)
    o=tag(bpy.context.object,name,m);o.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return o
def foliage(p,s,m,name='Copa'):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=p)
    o=tag(bpy.context.object,name,m);o.scale=s;o.rotation_euler[2]=random.random()*6.28;return o
def box(p,s,m,name='Peça',bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=tag(bpy.context.object,name,m);o.dimensions=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        b=o.modifiers.new('Bordas','BEVEL');b.width=bevel;b.segments=2;bpy.ops.object.modifier_apply(modifier=b.name)
    return o
def export(name):
    # Agrupar por material para o instanciamento eficiente.
    groups={}
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH': groups.setdefault(o.data.materials[0].name,[]).append(o)
    for name0,objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();objs[0].name=name0
    bpy.ops.export_scene.gltf(filepath=str(folder/(name+'.glb')),export_format='GLB')
    bpy.ops.wm.save_as_mainfile(filepath=str(base/'modelos-blender'/(name+'.blend')))
for name,tints in [('tree22oak',[(.13,.26,.065),(.19,.35,.095),(.30,.39,.12)]),('tree22birch',[(.28,.43,.10),(.37,.49,.15),(.23,.37,.08)]),('tree22autumn',[(.40,.17,.043),(.56,.30,.075),(.39,.32,.09)])]:
    clear();h=8.3;tr=mat('Bétula',(.66,.64,.56)) if 'birch' in name else bark
    limb((0,0,0),(.1,0,5.8),.29,.11,tr,'Tronco',10)
    for i in range(7):
        a=i*2.399;z=3.4+i*.49;r=(2.5-i*.13)*(.68 if 'birch' in name else 1)
        p=(math.cos(a)*r,math.sin(a)*r,z+1.65)
        limb((.06,0,z),p,.11,.035,tr)
        for j in range(4):
            f=mat(name+str(j%3),tints[j%3]);x=p[0]+random.uniform(-.7,.7);y=p[1]+random.uniform(-.7,.7)
            foliage((x,y,p[2]+random.uniform(-.2,.65)),(1.1+random.random()*.4,1.18,1.35),f)
    foliage((0,0,7.6),(1.27,1.22,1.5),mat(name+'top',tints[1]))
    export(name)
clear()
for i in range(4):
    o=box((0,0,.17+i*.31),(1.65,.085,.22),boards,'Tábuas',.015);o.rotation_euler.y=random.uniform(-.12,.12)
for x in (-.66,.66):box((x,-.08,.64),(.10,.09,1.25),rust,'Travessa')
export('fz22boards')
clear()
box((0,0,.45),(3.65,1.65,.55),rust,'Chassi',.13);box((-.25,0,.98),(1.85,1.45,.60),paint,'Cabine',.09)
box((.45,0,1.26),(.055,1.28,.34),window,'Vidro',.035)
for x in (-1.15,1.18):
    for y in (-.83,.83):
        o=limb((x,y-.16,.37),(x,y+.16,.37),.38,.38,tire,'Pneu',12)
        limb((x,y-.171,.37),(x,y+.171,.37),.19,.19,metal,'Aro',10)
box((1.47,0,.72),(.46,1.52,.19),paint,'Capô',.04);box((-1.75,0,.38),(.15,1.65,.21),metal,'Para-choque',.03)
export('fz22wreck')
clear()
box((0,0,.31),(.62,.62,.62),paint,'Caixa',.055)
for x in (-.23,.23):box((x,0,.32),(.07,.64,.65),metal,'Aro',.015)
box((0,-.33,.32),(.17,.06,.15),rust,'Fecho',.012)
export('fz22cache')
