const fs=require('fs');
function patch(file,list){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
 for(const [a,b] of list){if(!s.includes(a))throw Error(file+' missing '+a);s=s.replace(a,()=>b)}
 fs.writeFileSync(file,s)
}
patch('index.html',[['FORTZONE 3.0.0','FORTZONE 3.0.1'],['<summary>NOVIDADES DO FORTZONE</summary>','<summary>NOVIDADES DO FORTZONE</summary><p><strong>3.0.1 · DESEMPENHO</strong> · Removemos os círculos no terreno e o tecido solto perto do personagem. A neblina reduz a carga em momentos de queda de FPS.</p>']])
patch('multiplayer.json',[['3.0.0','3.0.1']])
patch('game.js',[['lastGraphicsScene!==game.scene||now-lastGraphics>10000','lastGraphicsScene!==game.scene'],['lastGraphics=now;lastGraphicsScene','lastGraphicsScene'],['lastGraphics=0,lastGraphicsScene','lastGraphicsScene']])
