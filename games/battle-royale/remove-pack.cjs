const fs=require('node:fs'),assert=require('node:assert/strict')
const base='assets/expedition/',credits=base+'credits.json'
const meta=JSON.parse(fs.readFileSync(credits))
const entry=Object.keys(meta).find(k=>k.includes('ultimate_animal_pack_100_'))
const names=['bear.glb','boar.glb','fox.glb']
assert.deepEqual([...meta[entry].derived_2_11].sort(),names)
for(const file of names)fs.unlinkSync(base+file)
delete meta[entry]
fs.writeFileSync(credits,JSON.stringify(meta,null,2)+'\n')
function edit(file,...list){
 let s=fs.readFileSync(file,'utf8')
 for(const [from,to=''] of list){const before=s;s=s.replace(from,to);assert.notEqual(s,before,file+' '+from)}
 fs.writeFileSync(file,s)
}
edit('field-kit.js',[/fox:\[[^\]]+\],boar:\[[^\]]+\],bear:\[[^\]]+\],/])
edit('expedition.js',
 [/ const species=\{fox:[\s\S]*?(?= function setup\(g\))/, ` // No expedition animals. Keep the wire format for empty fauna frames.
 function hit(){return false}
 function animalState(){return []}
 function applyAnimals(g,state){return Array.isArray(state)&&state.length===0}
`],
 [/^ +animal\(g,\['fox'.*$/m],
 [/^ +for\(const \[i,k\] of \['fox'.*$/m],
 [",['fox','Raposa'],['boar','Javali'],['bear','Urso']"],
 ["else if(k==='tank'||k==='jet')g.spawnField(k,x,z);else animal(g,k,x,z)",'else g.spawnField(k,x,z)'],
 [/^ +if\(friendBattle.*wildlife\(g,a,dt\);$/m],
 ['track,animal,animalState','track,animalState'])
edit('index.html',["'wildlife-rig.js',"])
fs.unlinkSync('wildlife-rig.js')
for(const file of fs.readdirSync('.',{recursive:true})){
 assert(!/ultimate.animal.pack.*\.glb$/i.test(file),file)
 if(!/\.(js|html|json)$/i.test(file))continue
 const s=fs.readFileSync(file,'utf8')
 assert(!/WildlifeRig\.|Expedition\.animal\(|ultimate.animal.pack|assets\/expedition\/(?:bear|boar|fox)\.glb/i.test(s),file)
}
console.log('Verified removal of Expedition pack, three derived models and legacy rig')
edit('index.html',['FORTZONE 3.0.2','FORTZONE 3.0.3'],['<summary>NOVIDADES DO FORTZONE</summary>','<summary>NOVIDADES DO FORTZONE</summary><p><strong>3.0.3</strong> · Retirados os três modelos do Ultimate Animal Pack.</p>'])
edit('multiplayer.json',['3.0.2','3.0.3'])
