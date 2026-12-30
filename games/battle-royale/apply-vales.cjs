const fs=require('fs'),read=n=>fs.readFileSync(n,'utf8').replaceAll('\r\n','\n')
function patch(name,...rules){
 let s=read(name)
 for(const [a,b] of rules){
  const t=s.replace(a,()=>b);if(t===s)throw Error('Missing '+a+' in '+name);s=t
 }
 fs.writeFileSync(name,s)
}
patch('arena-content.js',[/const Costa32=\(\(\)=>\{[\s\S]*?return \{towns,roads,landmarks,caves,[^\n]+\n\}\)\(\);/,read('../orchard.data')+read(__dirname+'/vales.js')],
 [/32 × 32 km · até 62 localidades[^']*/,'32 × 32 km · Cidades, rios e fazendas · 90 min'])
patch('fortzone-coast.js',
 ['function height(x,z){if(!theme&&Math.max(Math.abs(x),Math.abs(z))>4000)return Costa32.height(x,z);',
 `function height(x,z){
    if(theme)return island(x,z);
    if(Math.max(Math.abs(x),Math.abs(z))>4000)return Costa32.height(x,z);
    return Costa32.interior(x,z,island(x,z))
   }
   function island(x,z){`],
 ['for(const {a,dx,dz,len} of roads.concat(Costa32.roads)){','for(const {a,dx,dz,len,n0,n1,kind:roadKind} of roads.concat(Costa32.roads)){'],
 ['const xx=x+nx*off,zz=z+nz*off;',`const normal=i===0?n0:i===n?n1:null;
     const xx=x+(normal?normal[0]:nx)*off,zz=z+(normal?normal[1]:nz)*off;`],
 ['markings.push(smooth((Math.min(i,n-i)*len/n-17)/14));','markings.push(n0?1:smooth((Math.min(i,n-i)*len/n-17)/14));'],
 ['if(deck){\n     const yaw=', 'if(deck&&(!n1||i<n)){\n     const yaw='])

patch('costa-districts.js',['Object.assign(details,{counts,cargo:', 'env.fillValleys?.();Object.assign(details,{counts,cargo:'])
patch('costa-nature.js', ['const dummy=new THREE.Object3D();',`
  // Grazing groups stay within the two paddocks on each farm.
  for(const p of env.ranches||[])for(const key of ['sheep','horse']){
   if(!CostaMotion[key]||!CostaAssets.animals[key])throw Error('animal '+key);
   for(let j=0;j<5;j++){
    const r=rig(key,geo('animals',key),material),m=r.mesh,x=p.x-25,z=p.z-(key==='sheep'?40:14);
    m.position.set(x-14+j*7,ground(x,z),z+3*Math.sin(j*5));m.visible=false;root.add(m);
    animals.push({key,r,m,x,z,phase:random()*6.28,clock:0,mode:'idle',pen:true})
   }
  }
  const dummy=new THREE.Object3D();`],
 ['if(valid(key,x,z)){m.position.set',`if(a.pen?Math.abs(x-a.x)<17.8&&Math.abs(z-a.z)<7.9:valid(key,x,z)){m.position.set`],
 ['if(Math.hypot(m.position.x-a.x,m.position.z-a.z)>45)','if(a.pen?(Math.abs(m.position.x-a.x)>16||Math.abs(m.position.z-a.z)>6.6):Math.hypot(m.position.x-a.x,m.position.z-a.z)>45)'])
patch('battle-tactical-map.js',
 ['for(const {a,b} of MAP_ROADS){line(',`for(const {a,b} of MAP_ROADS){if(Math.min(a.x,b.x)>at.x+span||Math.max(a.x,b.x)<at.x-span||Math.min(a.z,b.z)>at.z+span||Math.max(a.z,b.z)<at.z-span)continue;line(`],
 ['for(const c of [...CITIES,...(game.fieldDistricts||[])]){\n   const v=screen',`for(const c of activeMapId==='costa'?[{name:'Ilha do Mel',x:0,z:0},...Costa32.landmarks.filter(c=>c.name==='Cachoeira do Mel'||c.metro||c.name.startsWith('Fazenda do Arroz')||zoom>=2.4&&(c.name.startsWith('Ferro-velho')||c.name.startsWith('Moinho '))),...CITIES,...(game.fieldDistricts||[]),...(zoom>=2.4?Costa32.hamlets:[])]:[...CITIES,...(game.fieldDistricts||[])]){
   const v=screen`],
 ['c.lineWidth=3.5;c.strokeStyle=',"c.lineWidth=2;c.strokeStyle="])
patch('index.html',['class="lobbyVersion">FORTZONE 2.9.0','class="lobbyVersion">FORTZONE 2.9.1'])

patch('costa-nature.js',['i=new Uint16Array(b(a.i).buffer)','i=new (a.wide?Uint32Array:Uint16Array)(b(a.i).buffer)'])
patch('costa-nature.js',
 [/const sg=new THREE.BufferGeometry\(\),sp=new Float32Array\(180\*3\);[^\n]+/, `const weather=BorealWeather({scene:root,quality:'medium',seed:290,groundAt:(x,z)=>Math.max(0,ground(x,z)),
   roofAt(x,z){
    let roof=null;
    for(const b of (cells.get(Math.floor(x/80)+1024*Math.floor(z/80))||[]))if(!b.removed&&b.maxX-b.minX>2&&b.maxZ-b.minZ>2&&x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&(roof===null||b.top>roof))roof=b.top;
    return roof
   }});
  weather.group.visible=false;`],
 ['return {animals,chunks,vents,update(p,t){','return {weather,animals,chunks,vents,update(p,t){'],
 [/snow.visible=region\(p.x,p.z\).snow>\.55[^\n]+/,`const strength=low?Math.max(0,(region(p.x,p.z).snow-.39)/.61):0;
   weather.group.visible=strength>0;
   if(strength)weather.update(camera,{time:t,season:'winter',snow:strength,wind:.34,windX:1.1+.45*Math.sin(t*.22),windZ:.41*Math.cos(t*.16)},dt);`])

const labels=read(__dirname+'/vales.js').match(/const designs=\{[\s\S]+?(?= const assets=new Map)/)[0];
patch('costa-studio.js',
 ['const buildings=Object.keys(types)',labels+'Object.assign(types,designs,species);const buildings=Object.keys(types)'],
 ["'Construções':buildings.concat('cargo','station'),",`'Construções':buildings.concat('cargo','station'),
 'Konstrukt':Object.keys(designs),
 'Árvores':Object.keys(species),`],
 [' if(structure(t)){',` if(Object.hasOwn(designs,t)||Object.hasOwn(species,t)){
  for(const {geo,m} of Costa32.models(t))piece(m,0,0,0,1,1,1,0,0,0,geo);
  if(registry)Costa32.bounds(t,solid)
 }else if(structure(t)){`],
 ['if(structure(o)||','if(structure(o.t)||Object.hasOwn(designs,o.t)||Object.hasOwn(species,o.t)||'],
 ['if(structure(draft[i].t)||','if(structure(draft[i].t)||Object.hasOwn(designs,draft[i].t)||Object.hasOwn(species,draft[i].t)||'])

patch('battle-vehicles.js',["if(!support)throw Error('Fundeio sem profundidade",`if(!support&&activeMapId==='costa'){
    // Shoreline moved. Find a tested berth near the closest river bank or natural lake.
    const sites=Costa32.lakes.map(l=>({x:l.x,z:l.z-l.d*.60}));
    for(let i=-13500;i<=13500;i+=410){
     sites.push({x:i,z:Costa32.streamZ(i)+55},{x:i,z:Costa32.streamZ(i)-55});
     if(i>-3600)sites.push({x:Costa32.forkX(i)+46,z:i})
    }
    const d=a=>Math.hypot(a.x-x,a.z-z);
    for(const q of sites.sort((a,b)=>d(a)-d(b))){
     if(Costa32.distance(q.x,q.z)<25||vehicles.some(u=>u.watercraft&&Math.hypot(u.home.x-q.x,u.home.z-q.z)<65))continue;
     const floor=fit(q.x,q.z,yaw,0,0);if(!floor)continue;
     if(nearbyColliders(gameRef.worldColliders,q.x,q.z,6).some(b=>!b.removed&&q.x>b.minX-4&&q.x<b.maxX+4&&q.z>b.minZ-4&&q.z<b.maxZ+4&&b.top>-.65))continue;
     support=floor;x=q.x;z=q.z;v.home={x,z};break
    }
   }
   if(!support)throw Error('Fundeio sem profundidade`])
