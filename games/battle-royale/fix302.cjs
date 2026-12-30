const fs=require('fs');
function patch(file,list){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
 for(const [a,b] of list){if(!s.includes(a))throw Error(file+' missing '+a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('index.html',[['FORTZONE 3.0.1','FORTZONE 3.0.2'],['<summary>NOVIDADES DO FORTZONE</summary>','<summary>NOVIDADES DO FORTZONE</summary><p><strong>3.0.2 · COSTA BOREAL</strong> · Terreno simplificado em altitude, resolução automática mais rápida sob carga e cabos do paraquedas prolongados até os ombros.</p>']])
patch('multiplayer.json',[['3.0.1','3.0.2']])
patch('player.js',[['line(cords,riser,new THREE.Vector3(side*.21,1.63,.10));','if(c===0||c===cells-1)line(cords,riser,new THREE.Vector3(side*.135,1.30,.02));']])
patch('fz2-render.js',[
['function dynamic(ms){',`let slowFrames302=0;
 function dynamic(ms){
  const overloaded=ms>42&&ms<1500&&FortzoneSettings.get('dynres')==='on'&&game?.mapId==='costa';
  slowFrames302=overloaded?slowFrames302+1:0;
  if(slowFrames302>=5&&dyn.scale>.56){
   dyn.scale=Math.max(.56,dyn.scale-.22);dyn.wait=0;slowFrames302=0;return;
  }`]])
patch('fz2-terrain.js',[
['scopeDetail={value:1}', 'airLOD302={value:0},scopeDetail={value:1}'],
['scopeDetail,fzS:', 'airLOD302,scopeDetail,fzS:'],
['wet,iceLook,scopeDetail;', 'wet,iceLook,scopeDetail,airLOD302;'],
['vec3 ca=mix(',`vec3 ca,cb,cr;vec3 q=vW*fzS.z;
    if(airLOD302>.5){
      ca=texture2D(A,rot*ua*.171).rgb*tA;
      cb=texture2D(B,rot*ub*.193).rgb*tB;
      cr=texture2D(R,q.xz*.21).rgb*tR;
    }else{
    ca=mix(`],
['vec3 cb=mix(', 'cb=mix('],
['vec3 q=vW*fzS.z;\n    vec3 cr=texture2D','cr=texture2D'],
['vec3 cs=special.rgb;', '}\n    vec3 cs=special.rgb;'],
['{vec3 na=(texture2D(An','if(airLOD302<.5){vec3 na=(texture2D(An'],
['function update(t,rain,dt){clock.value=t;',`function update(t,rain,dt){
  const p=game?.player;
  airLOD302.value=game?.mapId==='costa'&&p&&['bus','freefall','glider'].includes(p.phase)&&!game.events?.spectator&&!CostaStudio.editing&&p.pos.y-arenaMeshHeight(p.pos.x,p.pos.z)>(airLOD302.value?95:120)?1:0;
  clock.value=t;`],
['return {landscape,surface,update,wet,smooth,scopeDetail}', 'return {landscape,surface,update,wet,smooth,scopeDetail,airLOD302}']])
patch('game.js',[
['const base=b.detailedCharacter?240:215;', 'const base=FZ2Terrain.airLOD302.value?(b.detailedCharacter?110:95):(b.detailedCharacter?240:215);'],
['const interval=near||b.phase===',`const farFlight=!near&&b.phase==='air'&&!friendBattle&&FZ2Terrain.airLOD302.value;
        const interval=farFlight ? .065+(b.index%7)*.006:near||b.phase===`]])
patch('bots.js',[['if (!high && !this.glider) {', 'if (!high && !this.glider && (friendBattle||!FZ2Terrain.airLOD302.value||this.pos.distanceToSquared(game.player.pos)<130*130)) {']])
