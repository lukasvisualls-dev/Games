// Pre-bake WeedsJS models once. The client needs neither WebGPU nor a network connection.
import fs from 'node:fs'
import {growTree} from './weeds/src/trees.js'
import {createPlantGeometry} from './weeds/src/geometry.js'
const out={},b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
function pack(g){
 const p=g.getAttribute('position'),c=g.getAttribute('color')
 if(!p||!c||!p.count||p.count>65535||!p.array.every(Number.isFinite))throw Error(g.name+' invalid plant')
 const v=new Int16Array(p.count*3),rgb=new Uint8Array(v.length)
 for(let j=0;j<p.count;j++)for(let k=0;k<3;k++){
  v[j*3+k]=Math.round(1000*p.array[j*p.itemSize+k])
  rgb[j*3+k]=Math.round(255*Math.min(1,Math.max(0,c.array[j*c.itemSize+k])))
 }
 const idx=g.index?new Uint16Array(g.index.array):Uint16Array.from({length:p.count},(_,i)=>i)
 return {p:b64(v),c:b64(rgb),i:b64(idx)}
}
for(const [i,key] of ['apple','pear','cherry','citrus'].entries()){
 const t=growTree(key,{detail:'mid',seed:145+i,fruit:.92,blossom:.07})
 out[key]=[pack(t.wood),pack(t.leaves)]
}
for(const key of ['strawberry','blueberry','gooseberry','raspberry','fig','oxeyeDaisy','lavender','calendula','dahlia','shrubRose','tomato','cabbage','redCurrant','carrot']){
 out[key]=[pack(createPlantGeometry(key,{variant:1,lod:'near',maturity:.97,growth:1}))]
}
fs.copyFileSync('weeds/LICENSE','.candidate/WeedsJS-LICENSE.txt')
fs.writeFileSync('orchard.data','const BorealPlants='+JSON.stringify(out)+';\n')
console.log('WeedsJS',Object.keys(out))
import {compile} from './geolo/src/index.js'
import {geometry} from './geolo/src/three.js'
const geology=[]
for(const [i,kind] of ['drum','boulder','slab','boulder','drum'].entries()){
 const {cells}=compile({seed:143+i,lod:'mid',pieces:[{id:'costa'+i,kind,rock:['basalt','granite','sandstone','limestone','basalt'][i],size:[2,2,2]}]})
 const g=geometry(cells[0]),b=g.boundingBox
 g.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,-(b.min.z+b.max.z)/2)
 g.scale(1/(b.max.x-b.min.x),1/(b.max.y-b.min.y),1/(b.max.z-b.min.z))
 geology.push(pack(g))
}
fs.copyFileSync('geolo/LICENSE','.candidate/GeoloJS-LICENSE.txt')
fs.appendFileSync('orchard.data','const BorealRocks='+JSON.stringify(geology)+';\n')
// Isolate WateryJS's renderer-independent spillway for the classic client.
const flow=fs.readFileSync('water/src/plunge.js','utf8')
const core=flow.slice(flow.indexOf('const g=9.81'),flow.indexOf('// One free sheet')).replaceAll('export ','')
if(!core.includes('function createSpillway'))throw Error('spillway')
fs.appendFileSync('orchard.data','const ValeSpillway=(()=>{\n'+core+'\nreturn createSpillway})();\n')
fs.copyFileSync('water/LICENSE','.candidate/WateryJS-LICENSE.txt')
import {buildObject,planObject} from './everyday/src/index.js'
import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three'
import {buildStructure} from './structures/src/structure.js'
fs.copyFileSync('structures/LICENSE','.candidate/KonstruktJS-LICENSE.txt')
const everyday={}
for(const name of ['wheelbarrow','wateringCan','handPump','mailbox','dustbin','bikeRack','foldingChair','crate','bollard','pergola','road']){
 const object=name==='pergola'?buildStructure('pergola',[{x:-3.9,z:0},{x:0,z:-.45},{x:3.9,z:0}],{width:2.2,height:2.5,bay:2.6,trellis:'left'},()=>0):
 name==='road'?buildStructure('road',[{x:-8,z:0},{x:0,z:.45},{x:8,z:0}],{width:2.5,sidewalk:'both',sidewalkPattern:'slabs',sidewalkWidth:1},()=>0):
 buildObject(planObject(name,{seed:1981}),{lod:'mid'})
 const pos=[],colors=[],indices=[],v=new Vector3()
 object.group.updateMatrixWorld(true)
 object.group.traverseVisible(o=>{
  if(!o.isMesh||o.isInstancedMesh)return
  const g=o.geometry,base=pos.length/3,p=g.getAttribute('position'),col=[o.material].flat()[0].color??{r:.6,g:.43,b:.25},tint=g.getAttribute("color")
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);pos.push(v.x,v.y,v.z);colors.push(col.r*(tint?.getX(j)??1),col.g*(tint?.getY(j)??1),col.b*(tint?.getZ(j)??1))
  }
  for(let j=0;j<(g.index?.count??p.count);j++)indices.push(base+(g.index?g.index.getX(j):j))
 })
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('color',new Float32BufferAttribute(colors,3));g.setIndex(indices)
 everyday[name]=pack(g);object.dispose()
}
fs.appendFileSync('orchard.data','const BorealProps='+JSON.stringify(everyday)+';\n')
fs.copyFileSync('everyday/LICENSE','.candidate/AlltagJS-LICENSE.txt')
