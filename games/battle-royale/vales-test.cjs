const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=__dirname,mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=path.join(root,'index.html');if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}let stat;try{stat=fs.statSync(p)}catch{res.writeHead(404).end();return}if(!stat.isFile()){res.writeHead(404).end();return}res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 const errors=[];const host=await browser.newPage({viewport:{width:800,height:550}});host.on('pageerror',e=>errors.push(String(e)));host.on('console',m=>{if(/THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false|GL_INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await host.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await host.waitForFunction(()=>window.__jarvisGameReady===true,{}, {timeout:240000});
 host.on('console',m=>{if(m.text().startsWith('CHECK'))console.log(m.text())});
 const result=await host.evaluate(async()=>{
  const verify=(cond,label)=>{if(!cond)throw Error(label)};
  await FortzoneCoast.load();await FieldKit.preload();renderer.setPixelRatio(.5);
  verify(document.querySelector('#costaStudio'),'studio');
  console.log('CHECK world load');
  startMatch({mapId:'costa',characterId:'anime-pilot'});
  const w=game.world,e=w.details.expansion;
  console.log('CHECK world '+JSON.stringify(e));
  console.log('CHECK transport '+game.vehicles.filter(v=>v.id.startsWith('field-')).map(v=>v.id)+' stations '+game.fieldRail?.stops.length);
  verify(game.fieldRail?.stops.length>=3&&['tank','jet','train'].every(k=>game.vehicles.some(v=>v.id==='field-'+k)),'special transport');
  verify(Object.keys(e.distribution).length===38,'incomplete design or tree distribution '+Object.keys(e.distribution))
  verify(w.urban.occupied(-12000+29,-12000+65),'reserved lot index');
  verify(WORLD_SIZE===32000&&HALF_WORLD===16000&&CITIES.length===50,'size or towns '+CITIES.length);
  verify(e.trees>40000&&e.caves===24&&e.cranes===12&&e.fires>150&&e.farms>=55&&e.stations>40&&e.apartments>100&&e.containers>=450&&e.homes>500&&e.warehouses>=47,'districts');
  for(let i=0;i<=880;i++)verify(Costa32.index(Costa32.coord(i))===i,'grid');
  verify(CostaNature.region(0,-12000).snow===1&&CostaNature.region(11000,12000).forest===1&&CostaNature.region(-12000,100).lava===1&&CostaNature.region(-12000,12000).sand===1,'biomes');
  camera.position.set(0,arenaMeshHeight(0,-12000)+6,-12000);camera.lookAt(0,camera.position.y,-12050);camera.updateMatrixWorld(true);
  w.nature.update(camera.position,2);renderer.render(game.scene,camera);
  const flakes=game.scene.getObjectByName('Precipitation snow'),pixels=flakes.material.map.image.data;
  verify(flakes.count>0&&pixels[3]===0&&pixels[(32*64+32)*4+3]>170&&pixels.at(-1)===0,'soft snow')
  console.log('CHECK AllWeatherJS '+flakes.count+' visible flakes, transparent corners');
  w.nature.update({x:-12000,y:25,z:12000},2.1);verify(!w.nature.weather.group.visible,'snow in desert');
  for(const c of Costa32.caves)for(let z=c.z+32;z>=c.z;z-=.5){
   const x=c.x,y=arenaMeshHeight(x,z);
   const obstacle=nearbyColliders(game.worldColliders,x,z,.32).find(b=>!b.removed&&!b.supportOnly&&b.bottom<y+1.78&&b.top>y+.32&&x+.32>b.minX&&x-.32<b.maxX&&z+.32>b.minZ&&z-.32<b.maxZ);
   verify(!obstacle,'blocked cave '+x+','+z);
  }
  const {ranches,yards}=w.details.valleys
  const tiles=Array(64).fill(0)
  for(const b of w.urban.buildings)tiles[Math.floor((b.x+16000)/4000)+8*Math.floor((b.z+16000)/4000)]++;
  console.log('CHECK houses by tile '+JSON.stringify(tiles));
  verify(tiles.every(n=>n>=25)&&e.forestTiles.every(n=>n>=40),'empty map tile')
  verify(e.settlements>=120&&e.largeHalls>=60&&e.valleyHomes>5000&&e.junkyards>15&&e.wrecks>450&&e.curbs>1000,'urban expansion');
  verify(ranches.length>=4&&e.props>50&&e.rice>40000&&e.fruitTrees>90&&e.flowers>50&&e.beds>=28,'fields')
  verify(w.nature.animals.filter(a=>a.pen).length===ranches.length*10,'livestock')
  verify(Costa32.lakes.every(l=>arenaMeshHeight(l.x,l.z)<0),'lake floor');
  verify(w.details.waterfall&&e.riverside>500&&game.scene.getObjectByName('Cachoeira do Mel'),'falls');
  for(let x=-14900;x<=14900;x+=100)verify(arenaMeshHeight(x,Costa32.streamZ(x))<0,'river break '+x)
  for(let x=-3700;x<=3700;x+=40)verify(arenaMeshHeight(x,4000)>0,'south seam '+x)
  for(const r of Costa32.routes.filter(r=>r.kind==='arterial')){
   let both=false
   for(let s=290;s<r.len-250;s+=40)if([-8,8].every(side=>{
    const {x,z}=r.sample(s,side);return nearbyColliders(game.worldColliders,x,z,1).some(b=>b.highway32&&b.minX<=x+1&&b.maxX>=x-1&&b.minZ<=z+1&&b.maxZ>=z-1)
   })){both=true;break}
   verify(both,'fences')
  }
  const f=ranches[0]
  for(const [x,z] of [[f.x,f.z+45],[4700,-4490],[yards[0].x,yards[0].z+40]]){
   camera.position.set(x,arenaMeshHeight(x,z)+22,z);camera.lookAt(x,12,z-60);camera.updateMatrixWorld(true);
   w.update(camera.position,12,false,camera);renderer.render(game.scene,camera);verify(!renderer.getContext().getError(),'valley WebGL')
  }
  verify(e.rice>0,'paddy');console.log('CHECK paddy '+JSON.stringify(f)+' character '+game.player.height);

  const p=game.player,hp=p.hp;for(let i=0;i<60;i++)damageEntity(p,game.zone.dps,'storm',false);
  verify(Math.abs(hp-p.hp-3)<1e-6,'storm hp '+(hp-p.hp));p.hp=hp;
  let zone=game.zone,at=0;
  for(const [i,seconds] of [1800,1440,1080,720,360].entries()){
   verify(zone.phaseIndex===i&&zone.state==='waiting'&&zone.dps===[.05,.15,.4,1,3][i],'phase '+i);
   verify(Math.hypot(zone.targetX-zone.x,zone.targetZ-zone.z)+zone.targetRadius<=zone.radius+1e-6&&arenaMeshHeight(zone.targetX,zone.targetZ)>0,'unsafe target');
   for(let j=0;j<seconds;j++){zone.update(1);at++;if(j===seconds/2-1)verify(zone.state==='shrinking','close '+i)}
  }
  verify(at===5400&&zone.state==='done'&&zone.radius===0&&zone.dps===12,'ending');
  console.log('CHECK storm '+at);
  for(const [x,z] of [[12220,40],[0,-2880],[-12490,-11483]]){
   const y=arenaMeshHeight(x,z);camera.position.set(x,y+35,z);camera.lookAt(x,y,z-65);
   w.update(camera.position,2,false,camera);renderer.render(game.scene,camera);
   verify(!renderer.getContext().getError()&&renderer.info.render.calls>0,'webgl');
  }
  const cv=document.createElement('canvas');cv.width=1600;cv.height=1380;
  const c=cv.getContext('2d'),px=x=>40+(x+16000)*.04,py=z=>60+(z+16000)*.04;
  c.fillStyle='#101e27';c.fillRect(0,0,1600,1380);
  c.drawImage(buildBattleMapTexture(),40,60,1280,1280);
  const txt=(s,x,y,f=18,fill='#fff',align='left')=>{
   c.font='bold '+f+'px sans-serif';c.textAlign=align;c.fillStyle=fill;c.fillText(s,x,y)
  };
  txt('FORTZONE     /     COSTA BOREAL',40,40,26);txt('32 × 32 km     •     1.024 km²',1320,40,19,'#ffcf68','right');
  for(let i=0;i<=8;i++){
   c.strokeStyle='#ffffff44';c.lineWidth=1;c.beginPath();
   c.moveTo(40+i*160,60);c.lineTo(40+i*160,1340);c.moveTo(40,60+i*160);c.lineTo(1320,60+i*160);c.stroke()
  }
  c.fillStyle='#b8c290a9';for(const {x,z} of w.urban.buildings)c.fillRect(px(x)-.8,py(z)-.8,1.6,1.6);
  for(const {a,b,kind} of MAP_ROADS){
   c.strokeStyle='#f1e2bcaf';c.lineWidth=kind==='valley'?.9:kind==='arterial'?2.1:1.1;c.beginPath();
   c.moveTo(px(a.x),py(a.z));c.lineTo(px(b.x),py(b.z));c.stroke()
  }
  for(const {x,z} of Costa32.caves)txt('▲',px(x),py(z)+4,14,'#ffcd6e','center');
  for(const {x,z,name,id} of CITIES){
   const X=px(x),Y=py(z);
   c.fillStyle='#fff';c.fillRect(X-3,Y-3,6,6);
   if(id<26&&![3,7,12,22].includes(id))continue;
   c.font='bold 17px sans-serif';c.textAlign='center';c.strokeStyle='#101e27';c.lineWidth=4;c.strokeText(name,X,Y-10);txt(name,X,Y-10,17,'#fff','center')
  }
  for(const {x,z,name,metro} of Costa32.hamlets)if(metro){c.lineWidth=4;c.strokeStyle='#092032';c.font='bold 18px sans-serif';c.textAlign='center';c.strokeText(name,px(x),py(z)-13);txt(name,px(x),py(z)-13,18,'#ffde9d','center')}
  for(const a of ranches)txt('★',px(a.x),py(a.z)+5,24,'#fff464','center')
  for(const a of yards)txt('■',px(a.x),py(a.z)+5,14,'#ff985e','center')
  txt('◆',px(4700),py(-4559),20,'#60f8ff','center')
  txt('★   Arroz e pomar',1350,790,17,'#fff464');txt('■   Ferro-velho',1350,820,17,'#ff985e');txt('◆   Cachoeira',1350,850,17,'#60f8ff');
  txt('NORTE  ↑',1350,90,22,'#ffcf68');
  txt('REGIÕES',1350,190,17,'#afbecc');
  [['Neve','#d8e5f0'],['Vulcânica','#733d31'],['Deserto','#d0ab6e'],['Floresta','#285839'],['Campo','#6c804d'],['Água','#1f404f']].forEach(([name,color],i)=>{
   c.fillStyle=color;c.fillRect(1350,218+i*45,24,24);txt(name,1390,237+i*45)
  });
  txt('●   Localidade',1350,560);txt('▲   Nova caverna',1350,604,18,'#ffcd6e');
  txt('Cada quadrado',1350,720);txt('mede 4 × 4 km',1350,746);
  txt('TEMPESTADE',1350,900,17,'#afbecc');
  ['1   •   30 min','2   •   24 min','3   •   18 min','4   •   12 min','5   •   6 min'].forEach((s,i)=>txt(s,1350,950+i*44,21));
  txt('Total de 90 min',1350,1198,21,'#ffcf68');
  txt('após o pouso',1350,1226);
  const map=cv.toDataURL().split(',')[1];
  return {map,at,e,vehicles:game.vehicles.length};
 });
 fs.writeFileSync('/tmp/Costa-Boreal.png',Buffer.from(result.map,'base64'));delete result.map;
 console.log(result);assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});

