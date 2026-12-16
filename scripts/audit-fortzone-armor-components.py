"""Inspect welded connected components of the original skinned soldiers without editing assets."""
import collections, json, pathlib, struct, sys
def inspect(path):
    data=path.read_bytes()
    magic,version,length,n,kind=struct.unpack_from('<4sIIII',data)
    assert magic==b'glTF' and version==2 and length==len(data) and kind==0x4e4f534a
    doc=json.loads(data[20:20+n])
    size,kind=struct.unpack_from('<II',data,20+n)
    assert kind==0x004e4942
    raw=memoryview(data)[28+n:28+n+size]
    def accessor(idx):
        a=doc['accessors'][idx];v=doc['bufferViews'][a['bufferView']]
        assert v.get('buffer',0)==0 and 'sparse' not in a
        typ={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]
        count={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        fmt=struct.Struct('<'+typ*count)
        offset=v.get('byteOffset',0)+a.get('byteOffset',0)
        stride=v.get('byteStride',fmt.size)
        return [fmt.unpack_from(raw,offset+i*stride) for i in range(a['count'])]
    mesh=doc['meshes'][0]['primitives'][0]
    pos=accessor(mesh['attributes']['POSITION'])
    ids=[v[0] for v in accessor(mesh['indices'])] if 'indices' in mesh else list(range(len(pos)))
    assert mesh.get('mode',4)==4 and len(ids)%3==0
    parent=list(range(len(pos)));sizes=[1]*len(pos)
    def find(a):
        while parent[a]!=a:
            parent[a]=parent[parent[a]];a=parent[a]
        return a
    def union(a,b):
        a,b=find(a),find(b)
        if a==b:return
        if sizes[a]<sizes[b]:a,b=b,a
        parent[b]=a;sizes[a]+=sizes[b]
    welded={}
    for i,p in enumerate(pos):
        key=tuple(round(x,5) for x in p)
        if key in welded:union(i,welded[key])
        else:welded[key]=i
    for i in range(0,len(ids),3):union(ids[i],ids[i+1]);union(ids[i],ids[i+2])
    components=collections.defaultdict(list)
    for i in set(ids):components[find(i)].append(i)
    faces=collections.Counter(find(ids[i]) for i in range(0,len(ids),3))
    rows=[]
    for root,vertices in components.items():
        points=[pos[i] for i in vertices]
        lo=[min(p[k] for p in points) for k in range(3)]
        hi=[max(p[k] for p in points) for k in range(3)]
        rows.append(dict(vertices=len(vertices),triangles=faces[root],minimum=lo,maximum=hi,firstVertex=min(vertices)))
    rows.sort(key=lambda x:-x['triangles'])
    return {'vertices':len(pos),'triangles':len(ids)//3,'componentCount':len(rows),'components':rows[:120]}
root=pathlib.Path(sys.argv[1])
report={n:inspect(root/n) for n in ['soldier-rigged.glb','female-soldier-rigged.glb']}
pathlib.Path('armor-component-audit.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
