const fs=require('fs');
function patch(file,...rules){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
 for(const [a,b] of rules){
  const next=typeof a==='string'?s.replace(a,()=>b):s.replace(a,b);
  if(next===s)throw Error(file+' missing '+a);
  s=next
 }
 fs.writeFileSync(file,s)
}
patch('world.js',['WORLD_SIZE=8000,HALF_WORLD=4000','WORLD_SIZE=32000,HALF_WORLD=16000']);
patch('arena-content.js',
 [/^/,()=>fs.readFileSync(__dirname+'/costa-32.js','utf8')+'\n'],
 [/size:8000,description:'[^']*'/,"size:32000,altitude:480,description:'32 × 32 km · 50 localidades · 5 zonas em 90 min'"],
 ['...coast.towns);','...coast.towns,...Costa32.towns);'],
 ['MAP_ROADS=coast.roads;','MAP_ROADS=coast.roads.concat(Costa32.roads);'],
 [/const step=WORLD_SIZE\/400,[\s\S]*?(?=const a=sample\(ix,iz\))/, `const gx=Costa32.index(x),gz=Costa32.index(z),ix=Math.floor(gx),iz=Math.floor(gz),fx=gx-ix,fz=gz-iz;
 if(!arenaHeightCache)arenaHeightCache=new Float64Array(881*881).fill(NaN);
 const sample=(i,j)=>{
  if(i<0||j<0||i>880||j>880)return arenaBaseHeight(Costa32.coord(i),Costa32.coord(j));
  const k=j*881+i;let v=arenaHeightCache[k];if(!Number.isFinite(v))arenaHeightCache[k]=v=arenaBaseHeight(Costa32.coord(i),Costa32.coord(j));return v
 };
 `],
 [/c=h<0\?[^\n]*?(?=,at=\(z\*512)/,'c=Costa32.mapColor(wx,wz,h)']);
patch('fortzone-coast.js',
 [/\+64\*/g,'+1024*'],
 [/function roadDistance\(x,z\)\{\s*let best=1e12;/,'function roadDistance(x,z){let best=theme?1e12:Costa32.distance(x,z)**2;'],
 ['function height(x,z){','function height(x,z){if(!theme&&Math.max(Math.abs(x),Math.abs(z))>4000)return Costa32.height(x,z);'],
 ['for(const {a,dx,dz,len} of roads){','for(const {a,dx,dz,len} of roads.concat(Costa32.roads)){'],
 ['const rain=training?', 'Costa32.update(env,p,t);const rain=training?'],
 ['lootSpots,roads,details','lootSpots,roads:roads.concat(Costa32.roads),details']);
patch('costa-districts.js',
 ['+512*Math.floor(z/24)','+4096*Math.floor(z/24)'],
 ['const k=i+j*512;', 'const k=i+j*4096;'],
 ['if(!env.theme)for(const [idx,s] of stations.entries())','if(!env.theme)Costa32.districts(env,kit);if(!env.theme)for(const [idx,s] of stations.entries())']);
patch('costa-wild.js',[/\+128\*/g,'+1024*'],['const point=(test)=>','if(!env.theme)Costa32.wild(env,urban,tunnel,rock);const point=(test)=>']);
patch('costa-nature.js',[/\+128\*/g,'+1024*'],
 ['CostaStudio.region(x,z,{snow,lava,forest})','CostaStudio.region(x,z,Costa32.climate(x,z,{snow,lava,forest}))'],
 ['const ventsAt=[];', 'const ventsAt=[];for(let z=-3800;z<3800;z+=155)ventsAt.push({x:-9770+135*Math.sin(z*.004),z});']);
patch('costa-studio.js',[/3980/g,'15980'],['i*128+j','i*512+j'],[/Math.floor\(x\/128\)\*128\+/g,'Math.floor(x/128)*512+'],
 ['8000,8000,400,400','32000,32000,880,880'],
 ['CITIES.forEach((city,i)=>','CITIES.concat(Costa32.landmarks).forEach((city,i)=>'],
 ["const town=CITIES[+$('city').value]","const town=CITIES.concat(Costa32.landmarks)[+$('city').value]"]);
patch('fz2-terrain.js',
 ['n=400,ground=', 'n=880,ground='],
 ['for(let i=0;i<pos.count;i++)pos.setY','Costa32.warp(pos,n);for(let i=0;i<pos.count;i++)pos.setY'],
 ['const step=W>4000?20:10,m=Math.ceil((W+80)/step)','const step=20,m=880'],
 ['for(let i=0;i<p.count;i++)depth[i]=','Costa32.warp(p,m);for(let i=0;i<p.count;i++)depth[i]='],
 ['const edge=m*step/2','const edge=W/2'],[/W\/8\)/g,'W/32)'],
 ['if(!theme&&CostaStudio.items.some','if(!theme||CostaStudio.items.some'],
 ['col=mix(col,col*vec3(.62,.86,.60),fo);',`col=mix(col,col*vec3(.62,.86,.60),fo);
      float dune=smoothstep(4500.,6000.,vW.z+350.*sin(vW.x*.0012))*smoothstep(1200.,3600.,-vW.x+400.*cos(vW.z*.001));
      col=mix(col,vec3(.79,.53,.25)*(.78+.34*n1.r+.05*sin(vW.z*1.6+vW.x*.6)),dune*(1.-max(fo,max(sn,la))));`]);
patch('battle-tactical-map.js',['col=wp?', "col=activeMapId==='costa'?Costa32.mapColor((i+.5)*32000/N-16000,(j+.5)*32000/N-16000,h):wp?"]);
patch('battle-vehicles.js',[/const pair=\[\];\s*for\(let j=0;j<4;j\+\+\)/,'const pair=[];for(let j=0;j<(cityIndex>=26?2:4);j++)'],
 ["if(!ACTIVE_MAP.world)throw Error('Sem vaga segura","if(!ACTIVE_MAP.world&&cityIndex<26)throw Error('Sem vaga segura"]);

patch('zone.js',
 [/this\.phases = \[[\s\S]*?(?=this.phaseIndex = 0;)/,`this.phases = [
      {wait:900,shrink:900,radius:10000,dps:.05},
      {wait:720,shrink:720,radius:5600,dps:.15},
      {wait:540,shrink:540,radius:2700,dps:.4},
      {wait:360,shrink:360,radius:850,dps:1},
      {wait:180,shrink:180,radius:0,dps:3}
    ];
    `],
 ['get dps() {',"get dps() {if(this.state==='done')return 12;"],
 [/const angle = Math.random\(\)[\s\S]*?(?=this.targetRadius = phase.radius;)/,`// Keep every centre dry and the next disk inside both the map and its predecessor.
    let best=-Infinity;
    for(let attempt=0;attempt<96;attempt++){
      const a=Math.random()*2*Math.PI,r=attempt===95?0:Math.random()*maxOffset*.8;
      const x=this.x+Math.cos(a)*r,z=this.z+Math.sin(a)*r;
      if(Math.max(Math.abs(x),Math.abs(z))+phase.radius>HALF_WORLD-80)continue;
      const h=arenaMeshHeight(x,z);
      if(h>best){this.targetX=x;this.targetZ=z;best=h}
      if(h>2.5)break;
    }
    `],
 ['this.timer -= dt;',`if(!(dt>0)||!Number.isFinite(dt))return;
    const rest=Math.max(0,dt-this.timer);
    this.timer=Math.max(0,this.timer-dt);
    if(this.timer<1e-8)this.timer=0;`],
 ['  }\n\n  // sincroniza as malhas','    if(rest>0)this.update(rest);\n  }\n\n  // sincroniza as malhas'],
 ['1, 1, 420, 96','1, 1, 520, 1024'],
 ['float up=smoothstep(130.,8.,w.y)','float up=smoothstep(140.,8.,w.y-cameraPosition.y)']);
patch('game.js',
 ['speed: 40*WORLD_SIZE/800','speed: 185'],
 ['else dmg*=FZ2Modes.damage(source,ent);',"else if(source!=='storm')dmg*=FZ2Modes.damage(source,ent);"],
 ['function update(dt, t) {','function update(dt, t, safeDt=dt) {'],
 ['update(dt, now / 1000);','update(dt, now / 1000, document.hidden||elapsed>2000?dt:Math.max(0,elapsed/1000));'],
 ['game.zone.update(dt);','game.zone.update(safeDt);'],
 ['game.zone.dps * dt','game.zone.dps * safeDt']);
patch('index.html',[/class="lobbyVersion">FORTZONE [\d.]+/,'class="lobbyVersion">FORTZONE 2.8.1']);
patch('fortzone-coast.js',[/else ctx.fillStyle=y<0\?[^;]+;/,"else ctx.fillStyle='rgb('+Costa32.mapColor(X,Z,y).join()+')';"],
 ['for(const {a,b} of roads){ctx','for(const {a,b} of roads.concat(Costa32.roads)){ctx'],
 ['for(const t of towns)ctx.fillRect','for(const t of towns.concat(Costa32.towns))ctx.fillRect']);

// Fix legibility and lot reservations over the expanded grid.
patch('battle-tactical-map.js',
 ['const next=clamp(value,1,4)','const next=clamp(value,1,16)'],
 ['for(const c of CITIES){const v=screen(c.x,c.z);label',`const labels=[];
  for(const c of CITIES){
   const v=screen(c.x,c.z),w=c.name.length*(zoom>1.4?3.9:3.3);
   if(v.x<-w||v.y<0||v.x>S+w||v.y>S+20)continue;
   if(labels.some(l=>Math.abs(l.x-v.x)<l.w+w+8&&Math.abs(l.y-v.y)<17))continue;
   labels.push({...v,w});label`],
 ["byId('tacZone').textContent=z.statusText();",`byId('tacZone').textContent=game.training||game.customRules?.storm===false?'Sem tempestade':z.statusText()+' · '+String(z.dps).replace('.',',')+' PV/s';`],
 ["byId('tacScale').textContent=Math.round(WORLD_SIZE/zoom/8)", "byId('tacScale').textContent=Math.round(WORLD_SIZE/8)"]);
patch('zone.js',["return 'A zona está fechando';","return 'Zona '+(this.phaseIndex+1)+'/5 · fechando em '+Math.floor(Math.ceil(this.timer)/60)+':'+String(Math.ceil(this.timer)%60).padStart(2,'0');"]);
patch('costa-studio.js',['Voar até uma cidade','Cidades e cavernas'],['Ir à cidade','Voar até lá'],
 ['game.worldColliders.some(b=>!b.removed&&!b.supportOnly','nearbyColliders(game.worldColliders,u,w,.45).some(b=>!b.removed&&!b.supportOnly']);

