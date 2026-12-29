const fs=require('fs');
function patch(file,...pairs){
 let s=fs.readFileSync(file,'utf8');
 for(const [a,b] of pairs){if(!s.includes(a))throw Error(file+' missing '+a);s=s.replace(a,b)}
 fs.writeFileSync(file,s)
}
patch('index.html',["'arena-content.js'","'costa-studio.js','arena-content.js'"],['</head>','<style>[data-lobby-mode=duo],#friends23,#social23,#rivalLink{display:none!important}</style></head>']);
patch('friend-multiplayer.js',['function connect(options){','function connect(options){throw Error("Multiplayer desativado nesta edição solo");']);
patch('menu.js',['window.joinLocalRival=()=>{','window.joinLocalRival=()=>{return;'],['async function play(mode){','CostaStudio.install(play);async function play(mode){'],['window.fzMatchMode=mode;', "window.fzTeam='solo';window.fzMatchMode=['edit','test'].includes(mode)?'normal':mode;"],["if(mode==='training')Object.assign", "if(['edit','test'].includes(mode))Object.assign(options,{mapId:'costa',studio:mode,mode:'classico',ranked:false,customRules:null});if(mode==='training')Object.assign"],['end(job);finishGameMouseCapture();',"end(job);if(mode==='edit'){mouseCapturePreparing=false;CostaStudio.open()}else finishGameMouseCapture();"]);
patch('game.js',['function canCaptureGameMouse(){','function canCaptureGameMouse(){if(CostaStudio.editing)return false;'],['const preferences=battlePreferences();selectBattleMap','CostaStudio.begin(options.studio);const preferences=battlePreferences();selectBattleMap'],['BattleEvents.init(game);','CostaStudio.loot(game);BattleEvents.init(game);'],['window.quitToMenu = function () {','window.quitToMenu = function () {CostaStudio.close();'],['update(dt, now / 1000);','if(CostaStudio.editing){CostaStudio.frame(dt,now/1000);requestAnimationFrame(frame);return;}update(dt, now / 1000);']);
patch('arena-content.js',['const y=FortzoneCoast.height(x,z);','const y=CostaStudio.height(x,z,FortzoneCoast.height(x,z));']);
patch('costa-nature.js',['return {snow,lava,forest}', 'return typeof CostaStudio==="undefined"?{snow,lava,forest}:CostaStudio.region(x,z,{snow,lava,forest})']);
patch('fortzone-coast.js',['const env={scene,bosque','const env={mato,scene,bosque']);
patch('costa-districts.js',['function building(site){','function building(site){if(!site.custom&&CostaStudio.omit(site))return;'],['for(const [i,site] of classic.entries()){','for(const [i,site] of classic.entries()){if(CostaStudio.omit(site))continue;'],['if(!env.theme)for(const [idx,s] of stations.entries())','if(!env.theme)CostaStudio.populate(env,building,cargo,reserve,stations);if(!env.theme)for(const [idx,s] of stations.entries())']);
patch('battle-vehicles.js',['// One bay per road model','// One bay per road model'],['if(gameRef.training){\n   // One bay'.replace('\n',fs.readFileSync('battle-vehicles.js','utf8').includes('\r\n')?'\r\n':'\n'),`for(const o of CostaStudio.items)if(o.t.endsWith('25')){
 const v=instantiate(have(o.t),vehicles.length,0),yaw=o.a*Math.PI/180,fit=groundFit(v,o.x,o.z,yaw,0,true);
 if(!fit||!footprint(v,o.x,o.z,yaw,fit.y,gameRef.worldColliders,fit)){disposeScene(v.group);continue}
 setPose(v,o.x,o.z,yaw,fit);v.fuel=o.v;gameRef.scene.add(v.group);gameRef.worldColliders.push(v.collider);vehicles.push(v);register(v);
 }
 if(gameRef.training){
   // One bay`]);

patch('game.js',['for (let i = 0; i < botCount; i++) {',"CostaStudio.items.filter(o=>o.t==='bot').slice(0,botCount).forEach((o,i)=>landingSites[i]={x:o.x,z:o.z});for (let i = 0; i < botCount; i++) {"],['FZ2Modes.setup(game);', "FZ2Modes.setup(game);const startStudio=CostaStudio.items.filter(o=>o.t==='spawn').at(-1);if(startStudio&&options.studio==='test'){const {x,z}=startStudio;game.player.startFreefall();game.player.pos.set(x,terrainHeight(x,z)+.2,z);game.player.vy=0;game.player.land();game.player.mesh.visible=true;game.player.mesh.position.copy(game.player.pos);}"]);
patch('arena-content.js',['ctx.putImageData(image,0,0);',`ctx.putImageData(image,0,0);
 for(const o of CostaStudio.items){
 const px=n=>256+n*512/WORLD_SIZE;
 if(o.t==='road'||o.t==='dirt'){
 ctx.strokeStyle=o.t==='road'?'#42464a':'#b47d45';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(px(o.x),px(o.z));ctx.lineTo(px(o.X),px(o.Z));ctx.stroke()
 }else if(o.t==='spawn'||o.t==='warehouse'||o.t==='house'){ctx.fillStyle=o.t==='spawn'?'#ffd948':'#dcc293';ctx.fillRect(px(o.x)-1,px(o.z)-1,3,3)}
 }`]);
patch('fz2-terrain.js',
 ['attribute vec4 splat;', 'attribute vec3 studioBiome;varying vec3 vStudio;attribute vec4 splat;'],
 ['vSplat=splat;', 'vStudio=studioBiome;vSplat=splat;'],
 ['uniform float wet,iceLook;', 'varying vec3 vStudio;uniform float wet,iceLook;'],
 ['col=mix(col,vec3(.72', 'if(vStudio.x>-.1){sn=vStudio.x;la=vStudio.y;fo=vStudio.z;}col=mix(col,vec3(.72'],
 ["ground.setAttribute('splat',",`const biome=new Float32Array(pos.count*3).fill(-1);
 if(!theme&&CostaStudio.items.some(o=>['snow','woods','lava','plain'].includes(o.t))){
 for(let i=0;i<pos.count;i++){const b=CostaNature.region(pos.getX(i),pos.getZ(i));biome.set([b.snow,b.lava,b.forest],3*i)}
 }
 ground.setAttribute('studioBiome',new THREE.BufferAttribute(biome,3));
 ground.setAttribute('splat',`]);
patch('costa-nature.js',['for(let z=-1050;z<1250;z+=110){const x=-2500+115*Math.sin(z*.004),y=ground(x,z);',`const ventsAt=[];for(let z=-1050;z<1250;z+=110)ventsAt.push({x:-2500+115*Math.sin(z*.004),z});
 if(typeof CostaStudio!=='undefined')ventsAt.push(...CostaStudio.items.filter(o=>o.t==='lava'));
 for(const {x,z} of ventsAt){const y=ground(x,z);`]);