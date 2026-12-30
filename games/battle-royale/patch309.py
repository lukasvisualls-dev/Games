import sys
from pathlib import Path
root=Path(sys.argv[1])
for n in ['index.html','multiplayer.json']:
 p=root/n
 s=p.read_text()
 assert '3.0.8' in s
 s=s.replace('3.0.8','3.0.9',1)
 if n=='index.html':s=s.replace('<summary>NOVIDADES DO FORTZONE</summary>','<summary>NOVIDADES DO FORTZONE</summary><p>3.0.9 · Consultas locais de colisão para jogadores e bots, com suporte a escadas e portas.</p>',1)
 p.write_text(s)
p=root/'build.js'
s=p.read_text()
a=s.index(' const out=(treeColliderNonTrees')
b=s.index('function prepareWorldCollisionIndex',a)
s=s[:a]+''' // Reuse the floor grid for walls and stairs. Preserve insertion order for contacts.
 const extras=treeColliderNonTrees.get(list)||list;
 const source=frameSources309.get(list);
 const index=source&&source.length===extras.length?groundIndexFor(source):groundIndexFor(extras);
 const out=[],x0=x-r,x1=x+r,z0=z-r,z1=z+r;
 const i0=Math.floor(x0/16),i1=Math.floor(x1/16),j0=Math.floor(z0/16),j1=Math.floor(z1/16);
 const multi=i0!==i1||j0!==j1,seen=multi?new Set():null;
 const scan=bucket=>{
  if(!bucket)return;
  for(let i=0;i<bucket.length;i++){
   const a=bucket[i];
   if(a.minX<=x1&&a.maxX>=x0&&a.minZ<=z1&&a.maxZ>=z0&&
      !(lab?.homes===false&&a.labHome)&&!(lab?.cars===false&&a.vehicleId!=null)){
     if(seen){if(seen.has(a))continue;seen.add(a)}
     out.push(a);
   }
  }
 };
 // Vehicles and objects with mutable bounds are always tested at their current position.
 scan(index.live);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)scan(index.cells.get(i+','+j));
 if(out.length>1)out.sort((a,b)=>index.order.get(a)-index.order.get(b));
 seen?.clear();
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
  const cell=grid.get(i+','+j);if(!cell)continue;
  for(const a of cell){
   if(a.removed||(lab?.homes===false&&a.labHome)||(lab?.cars===false&&a.vehicleId!=null))continue;
   if(seen){if(seen.has(a))continue;seen.add(a)}
   out.push(a);
  }
 }
 return out;
}
const frameSources309=new WeakMap();
'''+s[b:]
def swap(x,y):
 global s
 assert s.count(x)==1,x
 s=s.replace(x,y)
swap('const list=(treeColliderNonTrees.get(world)||world).slice();','const source=treeColliderNonTrees.get(world)||world,list=source.slice();frameSources309.set(list,source);')
swap('if(index)return index;', 'if(index&&index.size===extras.length)return index;')
swap('const cells=new Map(),live=[];', 'const cells=new Map(),live=[],order=new Map();')
swap('for(const a of extras){','for(const a of extras){order.set(a,order.size);')
swap('index={cells,live};','index={cells,live,order,size:extras.length};')
swap('const a=list[i];\n  if(!(x>=a.minX','const a=list[i];\n  if((game.lab?.homes===false&&a.labHome)||(game.lab?.cars===false&&a.vehicleId!=null))continue;\n  if(!(x>=a.minX')
swap('const list=game.worldColliders;', 'if(game.lab?.collision===false)return g;\n  const list=game.worldColliders;')
swap('const tryMove=(x,z)=>{','''// One conservative sweep per move instead of scanning for every axis of every substep.
  const span=Math.max(Math.abs(dx),Math.abs(dz));
  const sweep=span<=10?nearbyColliders(colliders,ent.pos.x,ent.pos.z,ent.radius+span+.00001):null;
  const tryMove=(x,z)=>{''')
swap('for(const a of nearbyColliders(colliders,x,z,ent.radius)){','for(const a of sweep||nearbyColliders(colliders,x,z,ent.radius)){')
p.write_text(s)
