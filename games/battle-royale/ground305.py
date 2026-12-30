from pathlib import Path
import sys
root=Path(sys.argv[1])
for name in ('index.html','multiplayer.json'):
 p=root/name
 b=p.read_bytes()
 assert b'3.0.4' in b
 p.write_bytes(b.replace(b'3.0.4',b'3.0.5'))
p=root/'build.js'
s=p.read_bytes().decode()
a=s.index('  // Point queries touch')
b=s.index('  return g;',a)
s=s[:a]+'''  const list=game.worldColliders;
  const grid=treeColliderIndexes.get(list);
  const extras=grid&&treeColliderNonTrees.get(list);
  if(!extras)return supportHeight(list,x,z,curY,g);
  const key=Math.floor(x/16)+','+Math.floor(z/16);
  const index=groundIndexFor(extras);
  g=supportHeight(index.live,x,z,curY,g);
  g=supportHeight(index.cells.get(key),x,z,curY,g);
  g=supportHeight(grid.get(key),x,z,curY,g);
'''+s[b:]
a=s.index('function groundAt(x, z, curY)')
s=s[:a]+'''// prepareWorldCollisionIndex replaces the extras array on every world edit.
const groundIndexes=new WeakMap();
function groundIndexFor(extras){
 let index=groundIndexes.get(extras);
 if(index)return index;
 const cells=new Map(),live=[];
 for(const a of extras){
  const {minX,maxX,minZ,maxZ}=a;
  // Keep moving bodies, accessors and very large surfaces on the live path.
  if(a.vehicleId!=null||a.door||a.dynamic||a.moving||a.train||a.movable||
     !Number.isFinite(minX+maxX+minZ+maxZ)||maxX-minX>256||maxZ-minZ>256||
     ['minX','minZ','maxX','maxZ'].some(k=>Object.getOwnPropertyDescriptor(a,k)?.get)){
   live.push(a);continue;
  }
  for(let i=Math.floor(minX/16);i<=Math.floor(maxX/16);i++)
  for(let j=Math.floor(minZ/16);j<=Math.floor(maxZ/16);j++){
   const key=i+','+j;
   let bucket=cells.get(key);if(!bucket)cells.set(key,bucket=[]);
   bucket.push(a);
  }
 }
 index={cells,live};groundIndexes.set(extras,index);return index;
}
function supportHeight(list,x,z,curY,g){
 if(!list)return g;
 for(let i=0;i<list.length;i++){
  const a=list[i];
  if(!(x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ)||a.removed||a.bridgeDeck)continue;
  const top=typeof a.surfaceY==='function'?a.surfaceY(x,z):a.top;
  if(top<=curY+.6&&top>g)g=top;
 }
 return g;
}
'''+s[a:]
p.write_bytes(s.encode())
